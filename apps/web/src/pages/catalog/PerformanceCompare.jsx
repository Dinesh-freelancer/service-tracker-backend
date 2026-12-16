import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Activity, RotateCcw } from 'lucide-react';
import {
    ResponsiveContainer,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ReferenceLine
} from 'recharts';
import { catalogApi } from '../../utils/catalogApi';
import { Card, BackLink, errToast, selectCls } from './shared';
import { formatPrice } from './PerformanceSection';

const COLORS = ['#2563eb', '#dc2626', '#16a34a', '#9333ea', '#ea580c'];

function sortedPoints(pts) {
    return (Array.isArray(pts) ? pts : [])
        .map(p => ({ discharge: Number(p.discharge), head: Number(p.head) }))
        .filter(p => !Number.isNaN(p.discharge) && !Number.isNaN(p.head))
        .sort((a, b) => a.discharge - b.discharge);
}

// Linearly interpolate Head (m) at a given Discharge (LPM)
function headAtDischarge(points, q) {
    const pts = sortedPoints(points);
    if (pts.length < 2) return null;
    if (q < pts[0].discharge || q > pts[pts.length - 1].discharge) return null;
    for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        if (q >= a.discharge && q <= b.discharge) {
            if (b.discharge === a.discharge) return a.head;
            const t = (q - a.discharge) / (b.discharge - a.discharge);
            return a.head + t * (b.head - a.head);
        }
    }
    return null;
}

// Linearly interpolate Discharge (LPM) at a given Head (m)
function dischargeAtHead(points, h) {
    const pts = sortedPoints(points);
    if (pts.length < 2) return null;
    let bestQ = null;
    for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const minH = Math.min(a.head, b.head);
        const maxH = Math.max(a.head, b.head);
        if (h >= minH && h <= maxH) {
            let q;
            if (b.head === a.head) q = Math.max(a.discharge, b.discharge);
            else {
                const t = (h - a.head) / (b.head - a.head);
                q = a.discharge + t * (b.discharge - a.discharge);
            }
            if (bestQ === null || q > bestQ) bestQ = q;
        }
    }
    return bestQ;
}

const PerformanceCompare = () => {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [mode, setMode] = useState('best_discharge'); // 'best_discharge' | 'duty_point'
    const [targetHead, setTargetHead] = useState('');
    const [targetDischarge, setTargetDischarge] = useState('');
    const [minPrice, setMinPrice] = useState('');
    const [maxPrice, setMaxPrice] = useState('');
    const [phase, setPhase] = useState('');
    const [type, setType] = useState('');
    const [make, setMake] = useState('');
    const [sortBy, setSortBy] = useState('best');
    const [selectedIds, setSelectedIds] = useState([]);

    useEffect(() => {
        setLoading(true);
        catalogApi('/performance/compare')
            .then(data => {
                setItems(data);
                // Pre-select up to first 3 items for immediate visual comparison
                setSelectedIds(data.slice(0, 3).map(d => d.PerformanceId));
            })
            .catch(errToast)
            .finally(() => setLoading(false));
    }, []);

    const makes = useMemo(() => {
        const set = new Set();
        items.forEach(i => {
            if (i.PumpMake) set.add(i.PumpMake);
            if (i.MotorMake) set.add(i.MotorMake);
            if (!i.PumpMake && i.Make) set.add(i.Make);
        });
        return Array.from(set).sort();
    }, [items]);

    const tHead = targetHead !== '' && !Number.isNaN(Number(targetHead)) ? Number(targetHead) : null;
    const tQ = targetDischarge !== '' && !Number.isNaN(Number(targetDischarge)) ? Number(targetDischarge) : null;
    const pMin = minPrice !== '' && !Number.isNaN(Number(minPrice)) ? Number(minPrice) : null;
    const pMax = maxPrice !== '' && !Number.isNaN(Number(maxPrice)) ? Number(maxPrice) : null;

    const results = useMemo(() => {
        const enriched = items.map(item => {
            const calcQ = tHead !== null ? dischargeAtHead(item.CurvePoints, tHead) : null;
            const calcH = tQ !== null ? headAtDischarge(item.CurvePoints, tQ) : null;
            return { ...item, calcQ, calcH };
        });

        const filtered = enriched.filter(item => {
            if (phase && item.Phase !== phase) return false;
            if (type && item.Type !== type) return false;
            if (make && item.Make !== make && item.PumpMake !== make && item.MotorMake !== make) return false;
            if (pMin !== null && (item.SellingPrice === null || item.SellingPrice < pMin)) return false;
            if (pMax !== null && (item.SellingPrice === null || item.SellingPrice > pMax)) return false;

            if (mode === 'best_discharge') {
                if (tHead !== null && item.calcQ === null) return false;
            } else {
                // Duty point mode: must meet or exceed target head at target discharge
                if (tHead !== null && tQ !== null) {
                    if (item.calcH === null || item.calcH < tHead) return false;
                } else if (tHead !== null) {
                    if (item.calcQ === null) return false;
                } else if (tQ !== null) {
                    if (item.calcH === null) return false;
                }
            }
            return true;
        });

        const numAsc = (a, b) => {
            if (a === null && b === null) return 0;
            if (a === null) return 1;
            if (b === null) return -1;
            return a - b;
        };
        const numDesc = (a, b) => {
            if (a === null && b === null) return 0;
            if (a === null) return 1;
            if (b === null) return -1;
            return b - a;
        };

        return [...filtered].sort((a, b) => {
            if (sortBy === 'price_asc') return numAsc(a.SellingPrice, b.SellingPrice);
            if (sortBy === 'hp_asc') return numAsc(a.Hp, b.Hp);
            if (sortBy === 'current_asc') return numAsc(a.RatedCurrent, b.RatedCurrent);
            // Default 'best' sort depends on mode
            if (mode === 'best_discharge') {
                if (tHead !== null) {
                    const diff = numDesc(a.calcQ, b.calcQ);
                    if (diff !== 0) return diff;
                }
                return numAsc(a.SellingPrice, b.SellingPrice);
            }
            // Duty point mode: cheapest first, then lowest HP
            const pDiff = numAsc(a.SellingPrice, b.SellingPrice);
            if (pDiff !== 0) return pDiff;
            return numAsc(a.Hp, b.Hp);
        });
    }, [items, mode, tHead, tQ, pMin, pMax, phase, type, make, sortBy]);

    const toggleSelect = (id) => {
        setSelectedIds(prev => {
            if (prev.includes(id)) return prev.filter(x => x !== id);
            if (prev.length >= 5) return prev;
            return [...prev, id];
        });
    };

    const selectedItems = useMemo(
        () => results.filter(r => selectedIds.includes(r.PerformanceId)),
        [results, selectedIds]
    );

    // Build merged X-axis dataset for Recharts overlay
    const chartData = useMemo(() => {
        if (!selectedItems.length) return [];
        const qSet = new Set();
        selectedItems.forEach(item => {
            sortedPoints(item.CurvePoints).forEach(pt => qSet.add(pt.discharge));
        });
        const allQ = Array.from(qSet).sort((a, b) => a - b);
        return allQ.map(q => {
            const row = { discharge: q };
            selectedItems.forEach(item => {
                const exact = sortedPoints(item.CurvePoints).find(p => p.discharge === q);
                if (exact) row[`p_${item.PerformanceId}`] = exact.head;
            });
            return row;
        });
    }, [selectedItems]);

    const resetFilters = () => {
        setTargetHead('');
        setTargetDischarge('');
        setMinPrice('');
        setMaxPrice('');
        setPhase('');
        setType('');
        setMake('');
        setSortBy('best');
    };

    return (
        <div className="space-y-4">
            <BackLink to="/dashboard/catalog">Catalog</BackLink>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h1 className="text-2xl font-bold flex items-center gap-2">
                        <Activity className="text-blue-600" size={24} /> Performance Compare
                    </h1>
                    <p className="text-sm text-slate-500">Find the best pumpset or pump–motor combination for a target head, discharge, and budget.</p>
                </div>
                <button onClick={resetFilters} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 text-sm">
                    <RotateCcw size={14} /> Reset filters
                </button>
            </div>

            {/* Mode selector & Filters */}
            <Card title="Search Criteria">
                <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => { setMode('best_discharge'); setSortBy('best'); }}
                            className={`px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors ${
                                mode === 'best_discharge'
                                    ? 'bg-blue-600 text-white border-blue-600'
                                    : 'border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700'
                            }`}
                        >
                            Best Discharge for Head &amp; Price
                        </button>
                        <button
                            type="button"
                            onClick={() => { setMode('duty_point'); setSortBy('best'); }}
                            className={`px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors ${
                                mode === 'duty_point'
                                    ? 'bg-blue-600 text-white border-blue-600'
                                    : 'border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700'
                            }`}
                        >
                            Best Price / Lowest HP for Duty Point
                        </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-sm">
                        <div>
                            <label className="block text-xs font-medium text-slate-500 mb-1">Target Head (m)</label>
                            <input type="number" step="any" placeholder="e.g. 35" value={targetHead} onChange={e => setTargetHead(e.target.value)} className={selectCls} />
                        </div>
                        {mode === 'duty_point' && (
                            <div>
                                <label className="block text-xs font-medium text-slate-500 mb-1">Target Discharge (LPM)</label>
                                <input type="number" step="any" placeholder="e.g. 15" value={targetDischarge} onChange={e => setTargetDischarge(e.target.value)} className={selectCls} />
                            </div>
                        )}
                        <div>
                            <label className="block text-xs font-medium text-slate-500 mb-1">Min Price (₹)</label>
                            <input type="number" step="any" placeholder="Any" value={minPrice} onChange={e => setMinPrice(e.target.value)} className={selectCls} />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-500 mb-1">Max Price (₹)</label>
                            <input type="number" step="any" placeholder="Any" value={maxPrice} onChange={e => setMaxPrice(e.target.value)} className={selectCls} />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-500 mb-1">Phase</label>
                            <select value={phase} onChange={e => setPhase(e.target.value)} className={selectCls}>
                                <option value="">All phases</option>
                                <option value="1-PHASE">1-PHASE</option>
                                <option value="3-PHASE">3-PHASE</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-500 mb-1">Type</label>
                            <select value={type} onChange={e => setType(e.target.value)} className={selectCls}>
                                <option value="">All types</option>
                                <option value="PUMPSET">Combined pumpset</option>
                                <option value="COMBO">Pump + Motor pair</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-500 mb-1">Make</label>
                            <select value={make} onChange={e => setMake(e.target.value)} className={selectCls}>
                                <option value="">All makes</option>
                                {makes.map(m => <option key={m} value={m}>{m}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-500 mb-1">Sort by</label>
                            <select value={sortBy} onChange={e => setSortBy(e.target.value)} className={selectCls}>
                                <option value="best">{mode === 'best_discharge' ? 'Best Discharge' : 'Best Price (then HP)'}</option>
                                <option value="price_asc">Lowest Price</option>
                                <option value="hp_asc">Lowest HP</option>
                                <option value="current_asc">Lowest Rated Current</option>
                            </select>
                        </div>
                    </div>
                </div>
            </Card>

            {/* Overlay Curve Comparison Chart */}
            <Card title={`Curve Overlay (${selectedItems.length}/5 selected)`}>
                {selectedItems.length === 0 ? (
                    <p className="text-center text-sm text-slate-500 py-8">Tick up to 5 options in the table below to compare their Head vs Discharge curves.</p>
                ) : (
                    <div style={{ width: '100%', height: 320 }}>
                        <ResponsiveContainer>
                            <LineChart data={chartData} margin={{ top: 10, right: 24, left: 6, bottom: 20 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} />
                                <XAxis
                                    dataKey="discharge"
                                    type="number"
                                    domain={['dataMin', 'dataMax']}
                                    label={{ value: 'Discharge (LPM)', position: 'insideBottom', offset: -12, fontSize: 12 }}
                                    tick={{ fontSize: 11 }}
                                />
                                <YAxis
                                    type="number"
                                    domain={[0, 'auto']}
                                    label={{ value: 'Head (m)', angle: -90, position: 'insideLeft', fontSize: 12 }}
                                    tick={{ fontSize: 11 }}
                                />
                                <Tooltip
                                    formatter={(val, name) => [`${Number(val).toFixed(1)} m`, name]}
                                    labelFormatter={(lbl) => `Discharge: ${lbl} LPM`}
                                />
                                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 12 }} />
                                {tHead !== null && (
                                    <ReferenceLine y={tHead} stroke="#64748b" strokeDasharray="5 5" label={{ value: `Target ${tHead}m`, position: 'right', fontSize: 11 }} />
                                )}
                                {mode === 'duty_point' && tQ !== null && (
                                    <ReferenceLine x={tQ} stroke="#64748b" strokeDasharray="5 5" label={{ value: `${tQ} LPM`, position: 'top', fontSize: 11 }} />
                                )}
                                {selectedItems.map((item, idx) => (
                                    <Line
                                        key={item.PerformanceId}
                                        type="monotone"
                                        dataKey={`p_${item.PerformanceId}`}
                                        name={item.Title}
                                        stroke={COLORS[idx % COLORS.length]}
                                        strokeWidth={2.5}
                                        dot={{ r: 3.5 }}
                                        connectNulls
                                    />
                                ))}
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </Card>

            {/* Results Table */}
            <Card title={`Matching Options (${results.length})`}>
                {loading ? (
                    <div className="p-8 flex justify-center"><Loader2 className="animate-spin" /></div>
                ) : (
                    <table className="w-full text-sm">
                        <thead className="bg-slate-50 dark:bg-slate-700/50 text-left text-xs text-slate-500">
                            <tr>
                                <th className="p-2.5 w-8">Plot</th>
                                <th className="p-2.5">Model / Combination</th>
                                <th className="p-2.5">HP / Phase</th>
                                {mode === 'best_discharge' && tHead !== null && (
                                    <th className="p-2.5 text-blue-600">Discharge @ {tHead}m</th>
                                )}
                                {mode === 'duty_point' && tQ !== null && (
                                    <th className="p-2.5 text-blue-600">Head @ {tQ} LPM</th>
                                )}
                                <th className="p-2.5">Head Range</th>
                                <th className="p-2.5">Max Flow</th>
                                <th className="p-2.5">Current (Rated / Max)</th>
                                <th className="p-2.5">Cable / Start</th>
                                <th className="p-2.5">Price (MRP)</th>
                            </tr>
                        </thead>
                        <tbody>
                            {results.map(item => {
                                const checked = selectedIds.includes(item.PerformanceId);
                                const colorIdx = selectedItems.findIndex(s => s.PerformanceId === item.PerformanceId);
                                return (
                                    <tr key={item.PerformanceId} className="border-t border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/30">
                                        <td className="p-2.5">
                                            <input
                                                type="checkbox"
                                                checked={checked}
                                                disabled={!checked && selectedIds.length >= 5}
                                                onChange={() => toggleSelect(item.PerformanceId)}
                                            />
                                        </td>
                                        <td className="p-2.5">
                                            <div className="flex items-center gap-2">
                                                {colorIdx >= 0 && <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[colorIdx % COLORS.length] }} />}
                                                <div>
                                                    <Link to={`/dashboard/catalog/variants/${item.VariantId}`} className="text-blue-600 hover:underline font-medium">
                                                        {item.Title}
                                                    </Link>
                                                    <div className="text-xs text-slate-400">{item.Subtitle}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-2.5 whitespace-nowrap">
                                            {item.Hp !== null ? `${item.Hp} HP` : '-'}
                                            {item.Phase ? <span className="block text-xs text-slate-400">{item.Phase}</span> : null}
                                        </td>
                                        {mode === 'best_discharge' && tHead !== null && (
                                            <td className="p-2.5 font-semibold text-blue-600 whitespace-nowrap">
                                                {item.calcQ !== null ? `${item.calcQ.toFixed(1)} LPM` : '-'}
                                            </td>
                                        )}
                                        {mode === 'duty_point' && tQ !== null && (
                                            <td className="p-2.5 font-semibold text-blue-600 whitespace-nowrap">
                                                {item.calcH !== null ? (
                                                    <>
                                                        {item.calcH.toFixed(1)} m
                                                        {tHead !== null && <span className="block text-xs text-emerald-600">+{(item.calcH - tHead).toFixed(1)} m margin</span>}
                                                    </>
                                                ) : '-'}
                                            </td>
                                        )}
                                        <td className="p-2.5 whitespace-nowrap">
                                            {item.MinHeadM !== null && item.MaxHeadM !== null ? `${item.MinHeadM}–${item.MaxHeadM} m` : '-'}
                                        </td>
                                        <td className="p-2.5 whitespace-nowrap">
                                            {item.MaxDischargeLpm !== null ? `${item.MaxDischargeLpm} LPM` : '-'}
                                        </td>
                                        <td className="p-2.5 whitespace-nowrap">
                                            {item.RatedCurrent !== null ? `${item.RatedCurrent} A` : '-'}
                                            {item.MaxCurrent !== null ? ` / ${item.MaxCurrent} A` : ''}
                                        </td>
                                        <td className="p-2.5 text-xs">
                                            <div>{item.CableSize || '-'}</div>
                                            <div className="text-slate-400">{item.StartingMethod || ''}</div>
                                        </td>
                                        <td className="p-2.5 font-medium whitespace-nowrap">{formatPrice(item.SellingPrice)}</td>
                                    </tr>
                                );
                            })}
                            {!results.length && (
                                <tr>
                                    <td colSpan={10} className="p-8 text-center text-slate-500">
                                        {items.length === 0
                                            ? 'No performance charts have been added yet. Open a combined pumpset variant or a pump–motor pairing to add one.'
                                            : 'No matching pumpsets or pairings meet these criteria.'}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                )}
            </Card>
        </div>
    );
};

export default PerformanceCompare;

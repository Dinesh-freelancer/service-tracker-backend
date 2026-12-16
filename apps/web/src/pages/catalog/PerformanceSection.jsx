import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, Pencil, Loader2, Activity } from 'lucide-react';
import {
    ResponsiveContainer,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip
} from 'recharts';
import toast from 'react-hot-toast';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { catalogApi } from '../../utils/catalogApi';
import { Card, AddBtn, errToast, selectCls } from './shared';

const emptyPoint = () => ({ discharge: '', head: '' });

export const formatPrice = (val) => {
    if (val === null || val === undefined || val === '') return '-';
    return `₹${Number(val).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
};

export const PerformanceCurveChart = ({ points, height = 240 }) => {
    const data = (Array.isArray(points) ? points : [])
        .map(p => ({ discharge: Number(p.discharge), head: Number(p.head) }))
        .filter(p => !Number.isNaN(p.discharge) && !Number.isNaN(p.head))
        .sort((a, b) => a.discharge - b.discharge);

    if (data.length < 2) {
        return (
            <div className="h-40 flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-lg">
                Add at least 2 discharge vs head points to view the curve.
            </div>
        );
    }

    return (
        <div style={{ width: '100%', height }}>
            <ResponsiveContainer>
                <LineChart data={data} margin={{ top: 10, right: 20, left: 4, bottom: 18 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} />
                    <XAxis
                        dataKey="discharge"
                        type="number"
                        domain={['dataMin', 'dataMax']}
                        label={{ value: 'Discharge (LPM)', position: 'insideBottom', offset: -10, fontSize: 12 }}
                        tick={{ fontSize: 11 }}
                    />
                    <YAxis
                        dataKey="head"
                        type="number"
                        domain={[0, 'auto']}
                        label={{ value: 'Head (m)', angle: -90, position: 'insideLeft', fontSize: 12 }}
                        tick={{ fontSize: 11 }}
                    />
                    <Tooltip
                        formatter={(val) => [`${val} m`, 'Head']}
                        labelFormatter={(lbl) => `Discharge: ${lbl} LPM`}
                    />
                    <Line
                        type="monotone"
                        dataKey="head"
                        stroke="#2563eb"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: '#2563eb' }}
                        activeDot={{ r: 6 }}
                    />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
};

const PerformanceView = ({ perf }) => {
    const specs = [
        ['Rated Current', perf.RatedCurrent !== null && perf.RatedCurrent !== undefined ? `${Number(perf.RatedCurrent)} A` : null],
        ['Max Current', perf.MaxCurrent !== null && perf.MaxCurrent !== undefined ? `${Number(perf.MaxCurrent)} A` : null],
        ['Cable Size', perf.CableSize],
        ['Starting Method', perf.StartingMethod],
        ['Selling Price / MRP', perf.SellingPrice !== null && perf.SellingPrice !== undefined ? formatPrice(perf.SellingPrice) : null],
    ].filter(([, v]) => v);

    const points = Array.isArray(perf.CurvePoints) ? perf.CurvePoints : [];

    return (
        <div className="space-y-4">
            {specs.length > 0 && (
                <dl className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 text-sm bg-slate-50 dark:bg-slate-700/30 p-3 rounded-lg">
                    {specs.map(([k, v]) => (
                        <div key={k}>
                            <dt className="text-xs text-slate-500">{k}</dt>
                            <dd className="font-semibold">{v}</dd>
                        </div>
                    ))}
                </dl>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 items-start">
                <div className="lg:col-span-3">
                    <PerformanceCurveChart points={points} height={240} />
                </div>
                <div className="lg:col-span-2 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                    <table className="w-full text-sm">
                        <thead className="bg-slate-50 dark:bg-slate-700/50 text-left text-xs text-slate-500">
                            <tr>
                                <th className="px-3 py-2">Discharge (LPM)</th>
                                <th className="px-3 py-2">Head (m)</th>
                            </tr>
                        </thead>
                        <tbody>
                            {points.map((pt, i) => (
                                <tr key={i} className="border-t border-slate-100 dark:border-slate-700">
                                    <td className="px-3 py-1.5">{pt.discharge}</td>
                                    <td className="px-3 py-1.5">{pt.head}</td>
                                </tr>
                            ))}
                            {!points.length && (
                                <tr><td colSpan={2} className="px-3 py-4 text-center text-xs text-slate-400">No curve points entered.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {perf.Notes && <p className="text-sm text-slate-600 dark:text-slate-300">{perf.Notes}</p>}
        </div>
    );
};

const PerformanceForm = ({ initial, onSave, onCancel, saving }) => {
    const [f, setF] = useState({
        RatedCurrent: initial?.RatedCurrent ?? '',
        MaxCurrent: initial?.MaxCurrent ?? '',
        CableSize: initial?.CableSize ?? '',
        StartingMethod: initial?.StartingMethod ?? '',
        SellingPrice: initial?.SellingPrice ?? '',
        Notes: initial?.Notes ?? ''
    });
    const [points, setPoints] = useState(() => {
        if (Array.isArray(initial?.CurvePoints) && initial.CurvePoints.length > 0) {
            return initial.CurvePoints.map(p => ({ discharge: String(p.discharge), head: String(p.head) }));
        }
        return [emptyPoint(), emptyPoint()];
    });

    const set = (k, v) => setF(p => ({ ...p, [k]: v }));
    const updatePt = (idx, field, val) => setPoints(prev => prev.map((p, i) => (i === idx ? { ...p, [field]: val } : p)));
    const addPt = () => setPoints(prev => [...prev, emptyPoint()]);
    const removePt = (idx) => setPoints(prev => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : [emptyPoint()]));

    const previewPts = points
        .filter(p => p.discharge.trim() !== '' && p.head.trim() !== '')
        .map(p => ({ discharge: Number(p.discharge), head: Number(p.head) }))
        .filter(p => !Number.isNaN(p.discharge) && !Number.isNaN(p.head));

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave({ ...f, CurvePoints: points });
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <Input label="Rated Current (A)" type="number" step="0.01" value={f.RatedCurrent} onChange={e => set('RatedCurrent', e.target.value)} />
                <Input label="Max Current (A)" type="number" step="0.01" value={f.MaxCurrent} onChange={e => set('MaxCurrent', e.target.value)} />
                <Input label="Cable Size" placeholder="e.g. 2.5 sq.mm" value={f.CableSize} onChange={e => set('CableSize', e.target.value)} />
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Starting Method</label>
                    <input
                        type="text"
                        list="starting-method-presets"
                        placeholder="e.g. DOL, Star-Delta"
                        value={f.StartingMethod}
                        onChange={e => set('StartingMethod', e.target.value)}
                        className={selectCls}
                    />
                    <datalist id="starting-method-presets">
                        <option value="DOL" />
                        <option value="Star-Delta" />
                        <option value="CSCR" />
                        <option value="CSR" />
                        <option value="PSC" />
                        <option value="Soft Starter" />
                        <option value="VFD" />
                    </datalist>
                </div>
                <Input label="Selling Price / MRP (₹)" type="number" step="0.01" value={f.SellingPrice} onChange={e => set('SellingPrice', e.target.value)} />
                <Input label="Notes" value={f.Notes} onChange={e => set('Notes', e.target.value)} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                <div className="space-y-2">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Discharge vs Head Points</label>
                    <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                        <table className="w-full text-xs">
                            <thead className="bg-slate-50 dark:bg-slate-700/60 text-slate-500 dark:text-slate-300">
                                <tr>
                                    <th className="text-left px-2 py-1.5">Discharge (LPM)</th>
                                    <th className="text-left px-2 py-1.5">Head (m)</th>
                                    <th className="w-8"></th>
                                </tr>
                            </thead>
                            <tbody>
                                {points.map((pt, idx) => (
                                    <tr key={idx} className="border-t border-slate-100 dark:border-slate-700">
                                        <td className="p-1.5">
                                            <input
                                                type="number"
                                                step="any"
                                                placeholder="e.g. 0"
                                                value={pt.discharge}
                                                onChange={e => updatePt(idx, 'discharge', e.target.value)}
                                                className="w-full p-1.5 rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-white"
                                            />
                                        </td>
                                        <td className="p-1.5">
                                            <input
                                                type="number"
                                                step="any"
                                                placeholder="e.g. 39"
                                                value={pt.head}
                                                onChange={e => updatePt(idx, 'head', e.target.value)}
                                                className="w-full p-1.5 rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-white"
                                            />
                                        </td>
                                        <td className="p-1 text-center">
                                            <button type="button" onClick={() => removePt(idx)} className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded">
                                                <Trash2 size={14} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <button type="button" onClick={addPt} className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1">
                        <Plus size={14} /> Add Point
                    </button>
                </div>

                <div className="space-y-2">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Live Curve Preview</label>
                    <PerformanceCurveChart points={previewPts} height={220} />
                </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
                {onCancel && <button type="button" onClick={onCancel} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm">Cancel</button>}
                <div className="w-40"><Button type="submit" isLoading={saving}>Save Performance</Button></div>
            </div>
        </form>
    );
};

// Embedded card on VariantDetail for combined PUMPSET variants
export const VariantPerformanceCard = ({ variantId, admin }) => {
    const [perf, setPerf] = useState(undefined);
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);

    const load = useCallback(async () => {
        try { setPerf(await catalogApi(`/performance/variant/${variantId}`)); } catch (e) { setPerf(null); }
    }, [variantId]);

    useEffect(() => { load(); }, [load]);

    const save = async (payload) => {
        setSaving(true);
        try {
            const saved = await catalogApi(`/performance/variant/${variantId}`, { method: 'PUT', body: payload });
            setPerf(saved);
            setEditing(false);
            toast.success('Performance chart saved');
        } catch (err) { errToast(err); } finally { setSaving(false); }
    };

    const remove = async () => {
        if (!window.confirm('Delete this performance chart?')) return;
        try {
            await catalogApi(`/performance/variant/${variantId}`, { method: 'DELETE' });
            setPerf(null);
            toast.success('Performance chart deleted');
        } catch (err) { errToast(err); }
    };

    return (
        <Card
            title="Performance Chart"
            action={admin && (
                perf ? (
                    <div className="flex gap-2">
                        <button onClick={() => setEditing(true)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 text-xs"><Pencil size={13} /> Edit</button>
                        <button onClick={remove} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-300 text-red-600 text-xs"><Trash2 size={13} /> Delete</button>
                    </div>
                ) : (
                    <AddBtn onClick={() => setEditing(true)}>Add performance</AddBtn>
                )
            )}
        >
            {perf === undefined ? (
                <div className="p-4 flex justify-center"><Loader2 className="animate-spin text-slate-400" /></div>
            ) : perf ? (
                <PerformanceView perf={perf} />
            ) : (
                <p className="text-center text-sm text-slate-500 py-2">No performance data recorded yet.</p>
            )}

            <Modal isOpen={editing} onClose={() => setEditing(false)} title="Performance Chart" maxWidth="max-w-4xl">
                <PerformanceForm initial={perf} onSave={save} onCancel={() => setEditing(false)} saving={saving} />
            </Modal>
        </Card>
    );
};

// Modal opened from a pairing row in CompatSection for PUMP <-> MOTOR combinations
export const CompatPerformanceModal = ({ compat, title, admin, onClose, onChanged }) => {
    const [perf, setPerf] = useState(undefined);
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!compat) return;
        setPerf(undefined);
        setEditing(false);
        catalogApi(`/performance/compat/${compat.CompatId}`)
            .then(data => {
                setPerf(data);
                if (!data && admin) setEditing(true);
            })
            .catch(() => setPerf(null));
    }, [compat, admin]);

    const save = async (payload) => {
        setSaving(true);
        try {
            const saved = await catalogApi(`/performance/compat/${compat.CompatId}`, { method: 'PUT', body: payload });
            setPerf(saved);
            setEditing(false);
            toast.success('Performance chart saved');
            if (onChanged) onChanged();
        } catch (err) { errToast(err); } finally { setSaving(false); }
    };

    const remove = async () => {
        if (!window.confirm('Delete this pairing performance chart?')) return;
        try {
            await catalogApi(`/performance/compat/${compat.CompatId}`, { method: 'DELETE' });
            setPerf(null);
            toast.success('Performance chart deleted');
            if (onChanged) onChanged();
            onClose();
        } catch (err) { errToast(err); }
    };

    return (
        <Modal isOpen={!!compat} onClose={onClose} title={`Performance — ${title || ''}`} maxWidth="max-w-4xl">
            {perf === undefined ? (
                <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-slate-400" /></div>
            ) : editing ? (
                <PerformanceForm initial={perf} onSave={save} onCancel={() => (perf ? setEditing(false) : onClose())} saving={saving} />
            ) : perf ? (
                <div className="space-y-4">
                    <PerformanceView perf={perf} />
                    {admin && (
                        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                            <button onClick={() => setEditing(true)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 text-sm"><Pencil size={14} /> Edit</button>
                            <button onClick={remove} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-300 text-red-600 text-sm"><Trash2 size={14} /> Delete</button>
                        </div>
                    )}
                </div>
            ) : (
                <div className="p-6 text-center space-y-2">
                    <Activity className="mx-auto text-slate-400" size={28} />
                    <p className="text-sm text-slate-500">No performance data recorded for this pump-motor combination yet.</p>
                </div>
            )}
        </Modal>
    );
};

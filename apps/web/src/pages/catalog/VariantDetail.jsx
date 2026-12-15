import React, { useEffect, useState, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Loader2, Pencil, Trash2, Star, Activity } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { catalogApi, isCatalogAdmin } from '../../utils/catalogApi';
import { Card, AddBtn, PartsSection, DocumentsSection, BackLink, errToast, selectCls } from './shared';
import { KindBadge } from './CatalogList';
import VariantForm from './VariantForm';
import { VariantPerformanceCard, CompatPerformanceModal } from './PerformanceSection';
import {
    WiresBuilder,
    SlotTurnsBuilder,
    emptyWire,
    emptySlotTurn,
    normalizeWires,
    cleanWires,
    syncLegacyFromWires,
    getDisplayWires,
    normalizeSlotTurns,
    cleanSlotTurns,
    formatSlotTurns
} from '../../components/jobs/WindingBuilders';

const emptyWinding = {
    Label: 'Standard', IsStandard: false, slots: '', core_length: '', core_dia: '', connection_type: 'NONE',
    wires_run: [emptyWire()],
    wires_start: [emptyWire()],
    wires_3phase: [emptyWire()],
    slot_turns_run: [emptySlotTurn()],
    slot_turns_start: [emptySlotTurn()],
    slot_turns_3phase: [emptySlotTurn()],
    weight: '', weight_run: '', weight_start: '', notes: ''
};

const WindingModal = ({ isOpen, onClose, initial, variant, onSaved }) => {
    const [f, setF] = useState(emptyWinding);
    const [fallbackPhase, setFallbackPhase] = useState('3-PHASE');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        const w = initial ? { ...emptyWinding, ...initial } : { ...emptyWinding };
        w.wires_run = normalizeWires(initial?.wires_run, {
            swg: initial?.swg_run, turns: initial?.turns_run, wire_id: initial?.wire_id_run, wire_od: initial?.wire_od_run
        });
        w.wires_start = normalizeWires(initial?.wires_start, {
            swg: initial?.swg_start, turns: initial?.turns_start, wire_id: initial?.wire_id_start, wire_od: initial?.wire_od_start
        });
        w.wires_3phase = normalizeWires(initial?.wires_3phase, {
            swg: initial?.swg_3phase, turns: initial?.turns_3phase, wire_id: initial?.wire_id_3phase, wire_od: initial?.wire_od_3phase
        });
        w.slot_turns_run = normalizeSlotTurns(initial?.slot_turns_run);
        w.slot_turns_start = normalizeSlotTurns(initial?.slot_turns_start);
        w.slot_turns_3phase = normalizeSlotTurns(initial?.slot_turns_3phase);
        setF(w);
        setFallbackPhase(variant?.Phase || initial?.phase || '3-PHASE');
    }, [isOpen, initial, variant]);

    const effectivePhase = variant?.Phase || fallbackPhase;
    const is1Phase = effectivePhase === '1-PHASE';
    const set = (k, v) => setF(p => ({ ...p, [k]: v }));

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        const cleanedRun = is1Phase ? cleanWires(f.wires_run) : null;
        const cleanedStart = is1Phase ? cleanWires(f.wires_start) : null;
        const cleaned3ph = is1Phase ? null : cleanWires(f.wires_3phase);

        const body = {
            Label: f.Label,
            IsStandard: f.IsStandard,
            slots: f.slots,
            core_length: f.core_length,
            core_dia: f.core_dia,
            connection_type: f.connection_type,
            notes: f.notes,
            hp: variant?.Hp ?? null,
            kw: variant?.Kw ?? null,
            phase: effectivePhase,
            wires_run: cleanedRun,
            wires_start: cleanedStart,
            wires_3phase: cleaned3ph,
            ...syncLegacyFromWires(cleanedRun, 'run'),
            ...syncLegacyFromWires(cleanedStart, 'start'),
            ...syncLegacyFromWires(cleaned3ph, '3phase'),
            slot_turns_run: is1Phase ? cleanSlotTurns(f.slot_turns_run) : null,
            slot_turns_start: is1Phase ? cleanSlotTurns(f.slot_turns_start) : null,
            slot_turns_3phase: is1Phase ? null : cleanSlotTurns(f.slot_turns_3phase),
            weight: is1Phase ? null : f.weight,
            weight_run: is1Phase ? f.weight_run : null,
            weight_start: is1Phase ? f.weight_start : null,
        };
        try {
            if (initial) await catalogApi(`/windings/${initial.WindingId}`, { method: 'PUT', body });
            else await catalogApi(`/variants/${variant.VariantId}/windings`, { method: 'POST', body });
            toast.success('Winding saved');
            onClose(); onSaved();
        } catch (err) { errToast(err); } finally { setBusy(false); }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={initial ? 'Edit winding' : 'Add winding'} maxWidth="max-w-5xl">
            <form onSubmit={submit} className="space-y-4">
                <div className="flex flex-wrap items-center gap-3 text-xs bg-slate-50 dark:bg-slate-700/40 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700">
                    <span className="text-slate-500">From variant:</span>
                    <span className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 font-medium">HP: {variant?.Hp ?? '-'}</span>
                    <span className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 font-medium">kW: {variant?.Kw ?? '-'}</span>
                    {variant?.Phase ? (
                        <span className="px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-medium">{variant.Phase}</span>
                    ) : (
                        <span className="inline-flex items-center gap-2 text-amber-600">
                            Phase not set on variant:
                            <select className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                                value={fallbackPhase} onChange={e => setFallbackPhase(e.target.value)}>
                                <option value="1-PHASE">1-PHASE</option>
                                <option value="3-PHASE">3-PHASE</option>
                            </select>
                        </span>
                    )}
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                    <Input label="Label *" required value={f.Label || ''} onChange={e => set('Label', e.target.value)} />
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Total Slots</label>
                        <input
                            type="number"
                            list="catalog-slots-presets"
                            value={f.slots ?? ''}
                            onChange={e => set('slots', e.target.value)}
                            className={selectCls}
                        />
                        <datalist id="catalog-slots-presets">
                            <option value="18" />
                            <option value="24" />
                            <option value="36" />
                        </datalist>
                    </div>
                    <Input label="Core Length (mm)" type="number" step="0.01" value={f.core_length ?? ''} onChange={e => set('core_length', e.target.value)} />
                    <Input label="Core Dia (mm)" type="number" step="0.01" value={f.core_dia ?? ''} onChange={e => set('core_dia', e.target.value)} />
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Connection</label>
                        <select className={selectCls} value={f.connection_type || 'NONE'} onChange={e => set('connection_type', e.target.value)}>
                            <option value="NONE">None</option>
                            <option value="STAR">Star</option>
                            <option value="DELTA">Delta</option>
                        </select>
                    </div>
                    <label className="text-sm flex items-end gap-2 pb-2">
                        <input type="checkbox" checked={!!f.IsStandard} onChange={e => set('IsStandard', e.target.checked)} /> Standard winding
                    </label>
                </div>

                {is1Phase ? (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div className="bg-blue-50/50 dark:bg-blue-900/10 p-4 rounded-xl border border-blue-100 dark:border-blue-800/30 space-y-3">
                            <h4 className="font-semibold text-sm text-blue-800 dark:text-blue-300 border-b border-blue-200 dark:border-blue-800/50 pb-1.5">Main / Run Winding</h4>
                            <WiresBuilder title="Wires (SWG & Turns)" rows={f.wires_run} onChange={val => set('wires_run', val)} />
                            <div>
                                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Weight Run (Kgs)</label>
                                <input type="number" step="0.001" value={f.weight_run ?? ''} onChange={e => set('weight_run', e.target.value)}
                                    className="w-full p-2 rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-white" />
                            </div>
                            <SlotTurnsBuilder title="Slot Pitch & Turns" rows={f.slot_turns_run} onChange={val => set('slot_turns_run', val)} />
                        </div>

                        <div className="bg-orange-50/50 dark:bg-orange-900/10 p-4 rounded-xl border border-orange-100 dark:border-orange-800/30 space-y-3">
                            <h4 className="font-semibold text-sm text-orange-800 dark:text-orange-300 border-b border-orange-200 dark:border-orange-800/50 pb-1.5">Auxiliary / Start Winding</h4>
                            <WiresBuilder title="Wires (SWG & Turns)" rows={f.wires_start} onChange={val => set('wires_start', val)} />
                            <div>
                                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Weight Start (Kgs)</label>
                                <input type="number" step="0.001" value={f.weight_start ?? ''} onChange={e => set('weight_start', e.target.value)}
                                    className="w-full p-2 rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-white" />
                            </div>
                            <SlotTurnsBuilder title="Slot Pitch & Turns" rows={f.slot_turns_start} onChange={val => set('slot_turns_start', val)} />
                        </div>
                    </div>
                ) : (
                    <div className="bg-purple-50/50 dark:bg-purple-900/10 p-4 rounded-xl border border-purple-100 dark:border-purple-800/30 space-y-3">
                        <h4 className="font-semibold text-sm text-purple-800 dark:text-purple-300 border-b border-purple-200 dark:border-purple-800/50 pb-1.5">3-Phase Winding Details</h4>
                        <WiresBuilder title="Wires (SWG & Turns)" rows={f.wires_3phase} onChange={val => set('wires_3phase', val)} />
                        <div className="max-w-xs">
                            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Weight (Kgs)</label>
                            <input type="number" step="0.001" value={f.weight ?? ''} onChange={e => set('weight', e.target.value)}
                                className="w-full p-2 rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-white" />
                        </div>
                        <div className="md:w-2/3">
                            <SlotTurnsBuilder title="Slot Pitch & Turns" rows={f.slot_turns_3phase} onChange={val => set('slot_turns_3phase', val)} />
                        </div>
                    </div>
                )}

                <Input label="Notes" value={f.notes ?? ''} onChange={e => set('notes', e.target.value)} />
                <Button type="submit" isLoading={busy}>Save winding</Button>
            </form>
        </Modal>
    );
};

const WindingCard = ({ w, variant, admin, onEdit, onDelete }) => {
    const phase = variant?.Phase || w.phase;
    const hp = variant?.Hp ?? w.hp;
    const kw = variant?.Kw ?? w.kw;
    const is1Phase = phase === '1-PHASE';

    const sections = is1Phase
        ? [
            {
                label: 'Run',
                wires: getDisplayWires(w.wires_run, { swg: w.swg_run, turns: w.turns_run, wire_id: w.wire_id_run, wire_od: w.wire_od_run }),
                slotTurns: w.slot_turns_run,
                weight: w.weight_run
            },
            {
                label: 'Start',
                wires: getDisplayWires(w.wires_start, { swg: w.swg_start, turns: w.turns_start, wire_id: w.wire_id_start, wire_od: w.wire_od_start }),
                slotTurns: w.slot_turns_start,
                weight: w.weight_start
            }
        ]
        : [
            {
                label: '3-Phase',
                wires: getDisplayWires(w.wires_3phase, { swg: w.swg_3phase, turns: w.turns_3phase, wire_id: w.wire_id_3phase, wire_od: w.wire_od_3phase }),
                slotTurns: w.slot_turns_3phase,
                weight: w.weight
            }
        ];

    const activeSections = sections.filter(s => s.wires.length > 0 || (Array.isArray(s.slotTurns) && s.slotTurns.length > 0) || (s.weight !== null && s.weight !== undefined && s.weight !== ''));

    return (
        <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-3 mb-3">
            <div className="flex items-center justify-between">
                <div className="font-medium flex items-center gap-2">
                    {w.Label}{w.IsStandard ? <span className="inline-flex items-center gap-1 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full"><Star size={10} /> Standard</span> : null}
                </div>
                {admin && <div className="flex gap-3"><button onClick={() => onEdit(w)}><Pencil size={14} /></button><button className="text-red-500" onClick={() => onDelete(w)}><Trash2 size={14} /></button></div>}
            </div>
            <p className="text-xs text-slate-500 mt-1">
                {[hp && `${Number(hp)} HP`, kw && `${Number(kw)} kW`, phase, w.slots && `${w.slots} slots`, w.core_length && `Core L: ${Number(w.core_length)} mm`, w.core_dia && `Core Dia: ${Number(w.core_dia)} mm`, w.connection_type && w.connection_type !== 'NONE' && w.connection_type].filter(Boolean).join(' · ')}
            </p>
            {activeSections.length > 0 && (
                <table className="w-full text-sm mt-2">
                    <thead className="text-left text-slate-500">
                        <tr><th></th><th>SWG</th><th>Turns</th><th>ID</th><th>OD</th><th>Pitch &amp; Turns</th><th>Weight (kg)</th></tr>
                    </thead>
                    <tbody>
                        {activeSections.map(s => {
                            const wireList = s.wires.length ? s.wires : [{ swg: '-', turns: '-', wire_id: '-', wire_od: '-' }];
                            return wireList.map((wire, idx) => (
                                <tr key={`${s.label}-${idx}`} className="border-t border-slate-100 dark:border-slate-700">
                                    {idx === 0 && (
                                        <td rowSpan={wireList.length} className="py-1 font-medium align-top">
                                            {s.label}
                                            {wireList.length > 1 && <span className="block text-[11px] font-normal text-slate-400">{wireList.length} wires</span>}
                                        </td>
                                    )}
                                    <td className="py-1">{wire.swg !== '' && wire.swg !== null && wire.swg !== undefined ? wire.swg : '-'}</td>
                                    <td>{wire.turns !== '' && wire.turns !== null && wire.turns !== undefined ? wire.turns : '-'}</td>
                                    <td>{wire.wire_id !== '' && wire.wire_id !== null && wire.wire_id !== undefined ? wire.wire_id : '-'}</td>
                                    <td>{wire.wire_od !== '' && wire.wire_od !== null && wire.wire_od !== undefined ? wire.wire_od : '-'}</td>
                                    {idx === 0 && <td rowSpan={wireList.length} className="align-top py-1">{formatSlotTurns(s.slotTurns)}</td>}
                                    {idx === 0 && <td rowSpan={wireList.length} className="align-top py-1">{s.weight ?? '-'}</td>}
                                </tr>
                            ));
                        })}
                    </tbody>
                </table>
            )}
            {w.notes && <p className="text-sm mt-2">{w.notes}</p>}
        </div>
    );
};

const CompatSection = ({ variant, admin, reload }) => {
    const [open, setOpen] = useState(false);
    const [q, setQ] = useState('');
    const [cands, setCands] = useState([]);
    const [searching, setSearching] = useState(false);
    const [picked, setPicked] = useState(null);
    const [notes, setNotes] = useState('');
    const [saving, setSaving] = useState(false);
    const [perfCompat, setPerfCompat] = useState(null);
    const otherKind = variant.Kind === 'PUMP' ? 'MOTOR' : 'PUMP';
    const otherLabel = otherKind === 'MOTOR' ? 'motor' : 'pump';
    const linkedIds = new Set((variant.compat || []).map(c => c.VariantId));

    const closeModal = () => {
        setOpen(false);
        setQ('');
        setPicked(null);
        setNotes('');
    };

    useEffect(() => {
        if (!open) return;
        let cancelled = false;
        setSearching(true);
        const t = setTimeout(() => {
            catalogApi(`/compat/candidates?kind=${otherKind}&q=${encodeURIComponent(q)}`)
                .then(rows => { if (!cancelled) setCands(rows); })
                .catch(errToast)
                .finally(() => { if (!cancelled) setSearching(false); });
        }, 200);
        return () => { cancelled = true; clearTimeout(t); };
    }, [open, q, otherKind]);

    const add = async (e) => {
        e.preventDefault();
        if (!picked) return toast.error(`Select a ${otherLabel} variant first`);
        setSaving(true);
        const body = variant.Kind === 'PUMP'
            ? { PumpVariantId: variant.VariantId, MotorVariantId: picked.VariantId, Notes: notes }
            : { PumpVariantId: picked.VariantId, MotorVariantId: variant.VariantId, Notes: notes };
        try {
            await catalogApi('/compat', { method: 'POST', body });
            toast.success('Pairing added');
            closeModal();
            reload();
        } catch (err) { errToast(err); } finally { setSaving(false); }
    };

    const remove = async (id) => {
        if (!window.confirm('Remove this pairing?')) return;
        try { await catalogApi(`/compat/${id}`, { method: 'DELETE' }); reload(); } catch (err) { errToast(err); }
    };

    const title = variant.Kind === 'PUMP' ? 'Compatible motors' : 'Compatible pumps';
    return (
        <Card title={title} action={admin && <AddBtn onClick={() => setOpen(true)}>Add pairing</AddBtn>}>
            <ul className="space-y-2 text-sm">
                {variant.compat.map(c => (
                    <li key={c.CompatId} className="flex flex-wrap items-center justify-between gap-2 py-1 border-b last:border-b-0 border-slate-100 dark:border-slate-700/60">
                        <span><Link className="text-blue-600 hover:underline" to={`/dashboard/catalog/variants/${c.VariantId}`}>{c.Make} {c.Model} / {c.VariantCode}</Link>
                            {c.Hp ? ` · ${Number(c.Hp)} HP` : ''}{c.Notes ? <span className="text-slate-500"> — {c.Notes}</span> : null}</span>
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={() => setPerfCompat(c)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                                    c.HasPerformance
                                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-300'
                                        : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700/40'
                                }`}
                            >
                                <Activity size={13} /> {c.HasPerformance ? 'Performance' : (admin ? 'Add performance' : 'No curve')}
                            </button>
                            {admin && <button className="text-red-500" onClick={() => remove(c.CompatId)}><Trash2 size={14} /></button>}
                        </div>
                    </li>
                ))}
                {!variant.compat.length && <li className="text-center text-slate-500 py-2">No pairings yet.</li>}
            </ul>
            <Modal isOpen={open} onClose={closeModal} title={`Add compatible ${otherLabel}`} maxWidth="max-w-lg">
                <form onSubmit={add} className="space-y-3">
                    {picked ? (
                        <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 flex items-center justify-between text-sm">
                            <div>
                                <div className="font-medium text-slate-900 dark:text-white">{picked.Make} {picked.Model} / {picked.VariantCode}</div>
                                <div className="text-xs text-slate-500">
                                    {[picked.Hp && `${Number(picked.Hp)} HP`, picked.Phase].filter(Boolean).join(' · ') || otherKind}
                                </div>
                            </div>
                            <button type="button" className="text-xs text-blue-600 hover:underline" onClick={() => setPicked(null)}>Change</button>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <Input
                                label={`Search ${otherLabel} variants`}
                                value={q}
                                onChange={e => setQ(e.target.value)}
                                placeholder="Search by make, model, variant code or HP..."
                            />
                            <div className="border border-slate-200 dark:border-slate-700 rounded-lg max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700">
                                {searching ? (
                                    <div className="p-4 flex justify-center text-slate-400"><Loader2 size={18} className="animate-spin" /></div>
                                ) : cands.length === 0 ? (
                                    <div className="p-4 text-center text-xs text-slate-500">
                                        {q.trim()
                                            ? `No ${otherLabel} variants match "${q.trim()}".`
                                            : `No ${otherLabel} variants found. Create a model with kind "${otherKind}" and add a variant first.`}
                                    </div>
                                ) : (
                                    cands.map(c => {
                                        const already = linkedIds.has(c.VariantId);
                                        return (
                                            <button
                                                type="button"
                                                key={c.VariantId}
                                                disabled={already}
                                                onClick={() => setPicked(c)}
                                                className={`w-full text-left px-3 py-2 text-sm flex items-center justify-between transition-colors ${
                                                    already
                                                        ? 'opacity-50 cursor-not-allowed bg-slate-50 dark:bg-slate-800/50'
                                                        : 'hover:bg-blue-50 dark:hover:bg-slate-700'
                                                }`}
                                            >
                                                <div>
                                                    <div className="font-medium text-slate-900 dark:text-white">{c.Make} {c.Model} / {c.VariantCode}</div>
                                                    <div className="text-xs text-slate-500">{[c.Hp && `${Number(c.Hp)} HP`, c.Phase].filter(Boolean).join(' · ')}</div>
                                                </div>
                                                {already ? (
                                                    <span className="text-xs text-slate-400">Already paired</span>
                                                ) : (
                                                    <span className="text-xs text-blue-600">Select</span>
                                                )}
                                            </button>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    )}
                    <Input label="Notes (adapter, coupling, etc.)" value={notes} onChange={e => setNotes(e.target.value)} />
                    <Button type="submit" isLoading={saving} disabled={!picked}>Add pairing</Button>
                </form>
            </Modal>
            <CompatPerformanceModal
                compat={perfCompat}
                title={perfCompat ? `${variant.Make} ${variant.Model} (${variant.VariantCode}) + ${perfCompat.Make} ${perfCompat.Model} (${perfCompat.VariantCode})` : ''}
                admin={admin}
                onClose={() => setPerfCompat(null)}
                onChanged={reload}
            />
        </Card>
    );
};

const VariantDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const admin = isCatalogAdmin();
    const [v, setV] = useState(null);
    const [editOpen, setEditOpen] = useState(false);
    const [windingModal, setWindingModal] = useState({ open: false, w: null });

    const load = useCallback(async () => {
        try { setV(await catalogApi(`/variants/${id}`)); } catch (e) { errToast(e); }
    }, [id]);
    useEffect(() => { load(); }, [load]);

    if (!v) return <div className="p-8 flex justify-center"><Loader2 className="animate-spin" /></div>;

    const hasWinding = v.Kind !== 'PUMP';
    const hasPumpSpecs = v.Kind !== 'MOTOR';
    const save = async (data) => {
        try {
            await catalogApi(`/variants/${id}`, { method: 'PUT', body: data });
            toast.success('Saved'); setEditOpen(false); load();
        } catch (err) { errToast(err); }
    };
    const remove = async () => {
        if (!window.confirm('Delete this variant with its windings, parts and pairings?')) return;
        try { await catalogApi(`/variants/${id}`, { method: 'DELETE' }); navigate(`/dashboard/catalog/models/${v.ModelId}`); } catch (err) { errToast(err); }
    };
    const delWinding = async (w) => {
        if (!window.confirm(`Delete winding "${w.Label}"?`)) return;
        try { await catalogApi(`/windings/${w.WindingId}`, { method: 'DELETE' }); load(); } catch (err) { errToast(err); }
    };

    const specs = [
        ['HP', v.Hp], ['kW', v.Kw], ['Phase', v.Phase], ['Voltage', v.Voltage], ['RPM', v.Rpm],
        ...(hasPumpSpecs ? [['Head (m)', v.HeadM], ['Flow (LPM)', v.FlowLpm], ['Stages', v.Stages], ['Outlet', v.OutletSize], ['Impeller', v.ImpellerType]] : []),
        ['List price', v.ListPrice]
    ].filter(([, val]) => val !== null && val !== undefined && val !== '');

    return (
        <div className="space-y-4">
            <BackLink to={`/dashboard/catalog/models/${v.ModelId}`}>{v.Make} {v.Model}</BackLink>
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                    <h1 className="text-2xl font-bold">{v.Make} {v.Model} <span className="text-slate-400">/</span> {v.VariantCode}</h1>
                    <div className="mt-1"><KindBadge kind={v.Kind} /></div>
                </div>
                {admin && (
                    <div className="flex gap-2">
                        <button onClick={() => setEditOpen(true)} className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm"><Pencil size={14} /> Edit</button>
                        <button onClick={remove} className="px-3 py-2 rounded-lg border border-red-300 text-red-600 text-sm">Delete</button>
                    </div>
                )}
            </div>

            <Card title="Specifications">
                <dl className="grid grid-cols-2 md:grid-cols-5 gap-3 text-sm">
                    {specs.map(([k, val]) => <div key={k}><dt className="text-slate-500">{k}</dt><dd className="font-medium">{String(val)}</dd></div>)}
                    {!specs.length && <span className="text-slate-500">No specs entered.</span>}
                </dl>
                {v.Notes && <p className="text-sm mt-3">{v.Notes}</p>}
            </Card>

            {hasWinding && (
                <Card title="Winding details" action={admin && <AddBtn onClick={() => setWindingModal({ open: true, w: null })}>Add winding</AddBtn>}>
                    {v.windings.map(w => <WindingCard key={w.WindingId} w={w} variant={v} admin={admin} onEdit={(w) => setWindingModal({ open: true, w })} onDelete={delWinding} />)}
                    {!v.windings.length && <p className="text-center text-slate-500">No windings yet.</p>}
                    {v.windings.length > 0 && !v.windings.some(w => w.IsStandard) && <p className="text-xs text-amber-600">No standard winding is marked.</p>}
                </Card>
            )}

            {v.Kind === 'PUMPSET' && <VariantPerformanceCard variantId={v.VariantId} admin={admin} />}
            {v.Kind !== 'PUMPSET' && <CompatSection variant={v} admin={admin} reload={load} />}
            <PartsSection parts={v.parts} scope="VariantId" scopeId={v.VariantId} admin={admin} reload={load} variantMode />
            <DocumentsSection documents={v.documents} scope="VariantId" scopeId={v.VariantId} admin={admin} reload={load} variantMode />

            <Modal isOpen={editOpen} onClose={() => setEditOpen(false)} title="Edit variant" maxWidth="max-w-2xl">
                <VariantForm initial={v} kind={v.Kind} onSubmit={save} />
            </Modal>
            <WindingModal isOpen={windingModal.open} initial={windingModal.w} variant={v}
                onClose={() => setWindingModal({ open: false, w: null })} onSaved={load} />
        </div>
    );
};

export default VariantDetail;

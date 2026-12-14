import React, { useEffect, useState, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Loader2, Pencil, Trash2, Star, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { catalogApi, isCatalogAdmin } from '../../utils/catalogApi';
import { Card, AddBtn, PartsSection, DocumentsSection, BackLink, errToast, selectCls } from './shared';
import { KindBadge } from './CatalogList';
import VariantForm from './VariantForm';

const normalizeSlotTurns = (data) => {
    if (!Array.isArray(data) || data.length === 0) return [{ pitch: '', turns: '' }];
    return data.map((item, idx) => (
        item && typeof item === 'object'
            ? { pitch: item.pitch ?? '', turns: item.turns ?? '' }
            : { pitch: String(idx + 1), turns: String(item ?? '') }
    ));
};

const formatSlotTurns = (data) => {
    if (!Array.isArray(data) || data.length === 0) return '-';
    return data.map(item => (
        item && typeof item === 'object'
            ? `${item.pitch}: ${item.turns}`
            : String(item)
    )).join(', ');
};

const SlotTurnsBuilder = ({ title, rows, onChange }) => {
    const safeRows = rows && rows.length ? rows : [{ pitch: '', turns: '' }];
    const handleRowChange = (index, field, value) => {
        onChange(safeRows.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
    };
    const addRow = () => onChange([...safeRows, { pitch: '', turns: '' }]);
    const removeRow = (index) => {
        const next = safeRows.filter((_, i) => i !== index);
        onChange(next.length ? next : [{ pitch: '', turns: '' }]);
    };

    return (
        <div className="space-y-2 mt-3">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{title}</label>
            <div className="border border-slate-200 dark:border-slate-600 rounded-lg overflow-hidden bg-white dark:bg-slate-800">
                <table className="w-full text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-700/60 text-slate-500 dark:text-slate-300">
                        <tr>
                            <th className="text-left px-2 py-1.5 font-medium">Pitch (e.g. 1-8)</th>
                            <th className="text-left px-2 py-1.5 font-medium">Turns</th>
                            <th className="w-8"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {safeRows.map((row, index) => (
                            <tr key={index} className="border-t border-slate-100 dark:border-slate-700">
                                <td className="p-1.5">
                                    <input
                                        type="text"
                                        placeholder="e.g. 1-8"
                                        value={row.pitch}
                                        onChange={(e) => handleRowChange(index, 'pitch', e.target.value)}
                                        className="w-full p-1.5 rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-white"
                                    />
                                </td>
                                <td className="p-1.5">
                                    <input
                                        type="number"
                                        placeholder="Turns"
                                        value={row.turns}
                                        onChange={(e) => handleRowChange(index, 'turns', e.target.value)}
                                        className="w-full p-1.5 rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-white"
                                    />
                                </td>
                                <td className="p-1 text-center">
                                    <button
                                        type="button"
                                        onClick={() => removeRow(index)}
                                        className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <button
                type="button"
                onClick={addRow}
                className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1"
            >
                <Plus size={14} /> Add Row
            </button>
        </div>
    );
};

const emptyWinding = {
    Label: 'Standard', IsStandard: false, slots: '', connection_type: 'NONE',
    swg_run: '', swg_start: '', swg_3phase: '',
    wire_id_run: '', wire_od_run: '',
    wire_id_start: '', wire_od_start: '',
    wire_id_3phase: '', wire_od_3phase: '',
    turns_run: '', turns_start: '', turns_3phase: '',
    slot_turns_run: [{ pitch: '', turns: '' }],
    slot_turns_start: [{ pitch: '', turns: '' }],
    slot_turns_3phase: [{ pitch: '', turns: '' }],
    weight: '', weight_run: '', weight_start: '', notes: ''
};

const cleanSlotTurns = (rows) => {
    if (!Array.isArray(rows)) return null;
    const valid = rows
        .map(r => ({ pitch: String(r.pitch || '').trim(), turns: String(r.turns || '').trim() }))
        .filter(r => r.pitch !== '' && r.turns !== '');
    return valid.length ? valid : null;
};

const WindingModal = ({ isOpen, onClose, initial, variant, onSaved }) => {
    const [f, setF] = useState(emptyWinding);
    const [fallbackPhase, setFallbackPhase] = useState('3-PHASE');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        const w = initial ? { ...emptyWinding, ...initial } : { ...emptyWinding };
        w.slot_turns_run = normalizeSlotTurns(initial?.slot_turns_run);
        w.slot_turns_start = normalizeSlotTurns(initial?.slot_turns_start);
        w.slot_turns_3phase = normalizeSlotTurns(initial?.slot_turns_3phase);
        setF(w);
        setFallbackPhase(variant?.Phase || initial?.phase || '3-PHASE');
    }, [isOpen, initial, variant]);

    const effectivePhase = variant?.Phase || fallbackPhase;
    const is1Phase = effectivePhase === '1-PHASE';
    const set = (k, v) => setF(p => ({ ...p, [k]: v }));
    const num = (k, label, step = 'any') => (
        <div key={k}>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">{label}</label>
            <input
                type="number"
                step={step}
                value={f[k] ?? ''}
                onChange={e => set(k, e.target.value)}
                className="w-full p-2 rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-white"
            />
        </div>
    );

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        const body = {
            ...f,
            hp: variant?.Hp ?? null,
            kw: variant?.Kw ?? null,
            phase: effectivePhase,
            slot_turns_run: is1Phase ? cleanSlotTurns(f.slot_turns_run) : null,
            slot_turns_start: is1Phase ? cleanSlotTurns(f.slot_turns_start) : null,
            slot_turns_3phase: is1Phase ? null : cleanSlotTurns(f.slot_turns_3phase),
        };
        if (is1Phase) {
            body.swg_3phase = null; body.wire_id_3phase = null; body.wire_od_3phase = null;
            body.turns_3phase = null; body.weight = null;
        } else {
            body.swg_run = null; body.swg_start = null;
            body.wire_id_run = null; body.wire_od_run = null;
            body.wire_id_start = null; body.wire_od_start = null;
            body.turns_run = null; body.turns_start = null;
            body.weight_run = null; body.weight_start = null;
        }
        try {
            if (initial) await catalogApi(`/windings/${initial.WindingId}`, { method: 'PUT', body });
            else await catalogApi(`/variants/${variant.VariantId}/windings`, { method: 'POST', body });
            toast.success('Winding saved');
            onClose(); onSaved();
        } catch (err) { errToast(err); } finally { setBusy(false); }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={initial ? 'Edit winding' : 'Add winding'} maxWidth="max-w-4xl">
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

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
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
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-blue-50/50 dark:bg-blue-900/10 p-4 rounded-xl border border-blue-100 dark:border-blue-800/30 space-y-3">
                            <h4 className="font-semibold text-sm text-blue-800 dark:text-blue-300 border-b border-blue-200 dark:border-blue-800/50 pb-1.5">Main / Run Winding</h4>
                            <div className="grid grid-cols-2 gap-3">
                                {num('swg_run', 'SWG', '1')}
                                {num('turns_run', 'Total Turns', '1')}
                                {num('wire_id_run', 'Wire ID (mm)', '0.001')}
                                {num('wire_od_run', 'Wire OD (mm)', '0.001')}
                                <div className="col-span-2">{num('weight_run', 'Weight Run (Kgs)', '0.001')}</div>
                            </div>
                            <SlotTurnsBuilder title="Slot Pitch & Turns" rows={f.slot_turns_run} onChange={val => set('slot_turns_run', val)} />
                        </div>

                        <div className="bg-orange-50/50 dark:bg-orange-900/10 p-4 rounded-xl border border-orange-100 dark:border-orange-800/30 space-y-3">
                            <h4 className="font-semibold text-sm text-orange-800 dark:text-orange-300 border-b border-orange-200 dark:border-orange-800/50 pb-1.5">Auxiliary / Start Winding</h4>
                            <div className="grid grid-cols-2 gap-3">
                                {num('swg_start', 'SWG', '1')}
                                {num('turns_start', 'Total Turns', '1')}
                                {num('wire_id_start', 'Wire ID (mm)', '0.001')}
                                {num('wire_od_start', 'Wire OD (mm)', '0.001')}
                                <div className="col-span-2">{num('weight_start', 'Weight Start (Kgs)', '0.001')}</div>
                            </div>
                            <SlotTurnsBuilder title="Slot Pitch & Turns" rows={f.slot_turns_start} onChange={val => set('slot_turns_start', val)} />
                        </div>
                    </div>
                ) : (
                    <div className="bg-purple-50/50 dark:bg-purple-900/10 p-4 rounded-xl border border-purple-100 dark:border-purple-800/30 space-y-3">
                        <h4 className="font-semibold text-sm text-purple-800 dark:text-purple-300 border-b border-purple-200 dark:border-purple-800/50 pb-1.5">3-Phase Winding Details</h4>
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                            {num('swg_3phase', 'SWG', '1')}
                            {num('turns_3phase', 'Total Turns', '1')}
                            {num('wire_id_3phase', 'Wire ID (mm)', '0.001')}
                            {num('wire_od_3phase', 'Wire OD (mm)', '0.001')}
                            {num('weight', 'Weight (Kgs)', '0.001')}
                        </div>
                        <div className="md:w-1/2">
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
    const candidateRows = is1Phase
        ? [
            ['Run', w.swg_run, w.wire_id_run, w.wire_od_run, w.turns_run, w.slot_turns_run, w.weight_run],
            ['Start', w.swg_start, w.wire_id_start, w.wire_od_start, w.turns_start, w.slot_turns_start, w.weight_start]
        ]
        : [
            ['3-Phase', w.swg_3phase, w.wire_id_3phase, w.wire_od_3phase, w.turns_3phase, w.slot_turns_3phase, w.weight]
        ];
    const rows = candidateRows.filter(r => r.slice(1).some(x => (Array.isArray(x) ? x.length > 0 : x !== null && x !== undefined && x !== '')));
    return (
        <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-3 mb-3">
            <div className="flex items-center justify-between">
                <div className="font-medium flex items-center gap-2">
                    {w.Label}{w.IsStandard ? <span className="inline-flex items-center gap-1 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full"><Star size={10} /> Standard</span> : null}
                </div>
                {admin && <div className="flex gap-3"><button onClick={() => onEdit(w)}><Pencil size={14} /></button><button className="text-red-500" onClick={() => onDelete(w)}><Trash2 size={14} /></button></div>}
            </div>
            <p className="text-xs text-slate-500 mt-1">
                {[hp && `${Number(hp)} HP`, kw && `${Number(kw)} kW`, phase, w.slots && `${w.slots} slots`, w.connection_type && w.connection_type !== 'NONE' && w.connection_type].filter(Boolean).join(' · ')}
            </p>
            {rows.length > 0 && (
                <table className="w-full text-sm mt-2">
                    <thead className="text-left text-slate-500"><tr><th></th><th>SWG</th><th>ID</th><th>OD</th><th>Turns</th><th>Pitch &amp; Turns</th><th>Weight (kg)</th></tr></thead>
                    <tbody>{rows.map(r => (
                        <tr key={r[0]} className="border-t border-slate-100 dark:border-slate-700">
                            <td className="py-1 font-medium">{r[0]}</td><td>{r[1] ?? '-'}</td><td>{r[2] ?? '-'}</td><td>{r[3] ?? '-'}</td><td>{r[4] ?? '-'}</td>
                            <td>{formatSlotTurns(r[5])}</td><td>{r[6] ?? '-'}</td>
                        </tr>))}</tbody>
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
    const [pick, setPick] = useState('');
    const [notes, setNotes] = useState('');
    const otherKind = variant.Kind === 'PUMP' ? 'MOTOR' : 'PUMP';
    useEffect(() => {
        if (!open) return;
        const t = setTimeout(() => catalogApi(`/compat/candidates?kind=${otherKind}&q=${encodeURIComponent(q)}`).then(setCands).catch(() => {}), 200);
        return () => clearTimeout(t);
    }, [open, q, otherKind]);
    const add = async (e) => {
        e.preventDefault();
        if (!pick) return toast.error('Select a variant');
        const body = variant.Kind === 'PUMP'
            ? { PumpVariantId: variant.VariantId, MotorVariantId: Number(pick), Notes: notes }
            : { PumpVariantId: Number(pick), MotorVariantId: variant.VariantId, Notes: notes };
        try { await catalogApi('/compat', { method: 'POST', body }); setOpen(false); setPick(''); setNotes(''); reload(); } catch (err) { errToast(err); }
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
                    <li key={c.CompatId} className="flex items-center justify-between">
                        <span><Link className="text-blue-600 hover:underline" to={`/dashboard/catalog/variants/${c.VariantId}`}>{c.Make} {c.Model} / {c.VariantCode}</Link>
                            {c.Hp ? ` · ${Number(c.Hp)} HP` : ''}{c.Notes ? <span className="text-slate-500"> — {c.Notes}</span> : null}</span>
                        {admin && <button className="text-red-500" onClick={() => remove(c.CompatId)}><Trash2 size={14} /></button>}
                    </li>
                ))}
                {!variant.compat.length && <li className="text-center text-slate-500 py-2">No pairings yet.</li>}
            </ul>
            <Modal isOpen={open} onClose={() => setOpen(false)} title={`Add compatible ${otherKind.toLowerCase()}`}>
                <form onSubmit={add} className="space-y-3">
                    <Input label="Search" value={q} onChange={e => setQ(e.target.value)} placeholder="make, model or variant code" />
                    <select className={selectCls} size={6} value={pick} onChange={e => setPick(e.target.value)}>
                        {cands.map(c => <option key={c.VariantId} value={c.VariantId}>{c.Make} {c.Model} / {c.VariantCode}{c.Hp ? ` (${Number(c.Hp)} HP)` : ''}</option>)}
                    </select>
                    <Input label="Notes (adapter, coupling, etc.)" value={notes} onChange={e => setNotes(e.target.value)} />
                    <Button type="submit">Add</Button>
                </form>
            </Modal>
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

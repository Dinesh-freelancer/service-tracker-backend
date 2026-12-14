import React, { useEffect, useState, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Loader2, Pencil, Trash2, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { catalogApi, isCatalogAdmin } from '../../utils/catalogApi';
import { Card, AddBtn, PartsSection, DocumentsSection, BackLink, errToast, selectCls } from './shared';
import { KindBadge } from './CatalogList';
import VariantForm from './VariantForm';

const SECTIONS = [
    ['run', 'Run'], ['start', 'Start'], ['3phase', '3-Phase']
];

const emptyWinding = { Label: 'Standard', IsStandard: false, phase: '', connection_type: 'NONE' };

const WindingModal = ({ isOpen, onClose, initial, variantId, onSaved }) => {
    const [f, setF] = useState(emptyWinding);
    const [busy, setBusy] = useState(false);
    useEffect(() => {
        if (!isOpen) return;
        const w = initial ? { ...initial } : { ...emptyWinding };
        ['slot_turns_run', 'slot_turns_start', 'slot_turns_3phase'].forEach(k => {
            if (Array.isArray(w[k])) w[k] = w[k].join(', ');
        });
        setF(w);
    }, [isOpen, initial]);
    const set = (k, v) => setF(p => ({ ...p, [k]: v }));
    const num = (k, label) => <Input key={k} label={label} type="number" step="any" value={f[k] ?? ''} onChange={e => set(k, e.target.value)} />;

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        const body = { ...f };
        let bad = false;
        ['slot_turns_run', 'slot_turns_start', 'slot_turns_3phase'].forEach(k => {
            if (typeof body[k] === 'string') {
                const s = body[k].trim();
                body[k] = s ? s.split(/[,\s]+/).filter(Boolean).map(Number) : null;
                if (body[k] && body[k].some(Number.isNaN)) bad = true;
            }
        });
        if (bad) { setBusy(false); toast.error('Slot turns must be comma separated numbers'); return; }
        try {
            if (initial) await catalogApi(`/windings/${initial.WindingId}`, { method: 'PUT', body });
            else await catalogApi(`/variants/${variantId}/windings`, { method: 'POST', body });
            toast.success('Winding saved');
            onClose(); onSaved();
        } catch (err) { errToast(err); } finally { setBusy(false); }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={initial ? 'Edit winding' : 'Add winding'} maxWidth="max-w-3xl">
            <form onSubmit={submit} className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <Input label="Label *" required value={f.Label || ''} onChange={e => set('Label', e.target.value)} />
                    {num('hp', 'HP')}{num('kw', 'kW')}{num('slots', 'Slots')}
                    <div>
                        <label className="block text-sm font-medium mb-1">Phase</label>
                        <select className={selectCls} value={f.phase || ''} onChange={e => set('phase', e.target.value)}>
                            <option value="">-</option><option>1-PHASE</option><option>3-PHASE</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Connection</label>
                        <select className={selectCls} value={f.connection_type || 'NONE'} onChange={e => set('connection_type', e.target.value)}>
                            <option>NONE</option><option>STAR</option><option>DELTA</option>
                        </select>
                    </div>
                    {num('weight', 'Total weight')}
                    <label className="text-sm flex items-end gap-2 pb-2"><input type="checkbox" checked={!!f.IsStandard} onChange={e => set('IsStandard', e.target.checked)} /> Standard winding</label>
                </div>
                {SECTIONS.map(([s, label]) => (
                    <fieldset key={s} className="border border-slate-200 dark:border-slate-700 rounded-lg p-3">
                        <legend className="px-2 text-sm font-semibold">{label}</legend>
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                            {num(`swg_${s}`, 'SWG')}{num(`wire_id_${s}`, 'Wire ID')}{num(`wire_od_${s}`, 'Wire OD')}{num(`turns_${s}`, 'Turns')}
                            {s !== '3phase' ? num(`weight_${s}`, 'Weight') : <span />}
                        </div>
                        <div className="mt-3">
                            <Input label="Slot turns (comma separated)" value={f[`slot_turns_${s}`] ?? ''} onChange={e => set(`slot_turns_${s}`, e.target.value)} />
                        </div>
                    </fieldset>
                ))}
                <Input label="Notes" value={f.notes ?? ''} onChange={e => set('notes', e.target.value)} />
                <Button type="submit" isLoading={busy}>Save winding</Button>
            </form>
        </Modal>
    );
};

const WindingCard = ({ w, admin, onEdit, onDelete }) => {
    const rows = [
        ['Run', w.swg_run, w.wire_id_run, w.wire_od_run, w.turns_run, w.slot_turns_run, w.weight_run],
        ['Start', w.swg_start, w.wire_id_start, w.wire_od_start, w.turns_start, w.slot_turns_start, w.weight_start],
        ['3-Phase', w.swg_3phase, w.wire_id_3phase, w.wire_od_3phase, w.turns_3phase, w.slot_turns_3phase, null]
    ].filter(r => r.slice(1).some(x => x !== null && x !== undefined && x !== ''));
    return (
        <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-3 mb-3">
            <div className="flex items-center justify-between">
                <div className="font-medium flex items-center gap-2">
                    {w.Label}{w.IsStandard ? <span className="inline-flex items-center gap-1 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full"><Star size={10} /> Standard</span> : null}
                </div>
                {admin && <div className="flex gap-3"><button onClick={() => onEdit(w)}><Pencil size={14} /></button><button className="text-red-500" onClick={() => onDelete(w)}><Trash2 size={14} /></button></div>}
            </div>
            <p className="text-xs text-slate-500 mt-1">
                {[w.hp && `${Number(w.hp)} HP`, w.kw && `${Number(w.kw)} kW`, w.phase, w.slots && `${w.slots} slots`, w.connection_type !== 'NONE' && w.connection_type, w.weight && `${Number(w.weight)} kg`].filter(Boolean).join(' · ')}
            </p>
            {rows.length > 0 && (
                <table className="w-full text-sm mt-2">
                    <thead className="text-left text-slate-500"><tr><th></th><th>SWG</th><th>ID</th><th>OD</th><th>Turns</th><th>Slot turns</th><th>Weight</th></tr></thead>
                    <tbody>{rows.map(r => (
                        <tr key={r[0]} className="border-t border-slate-100 dark:border-slate-700">
                            <td className="py-1 font-medium">{r[0]}</td><td>{r[1] ?? '-'}</td><td>{r[2] ?? '-'}</td><td>{r[3] ?? '-'}</td><td>{r[4] ?? '-'}</td>
                            <td>{Array.isArray(r[5]) ? r[5].join(', ') : (r[5] ?? '-')}</td><td>{r[6] ?? '-'}</td>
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
                    {v.windings.map(w => <WindingCard key={w.WindingId} w={w} admin={admin} onEdit={(w) => setWindingModal({ open: true, w })} onDelete={delWinding} />)}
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
            <WindingModal isOpen={windingModal.open} initial={windingModal.w} variantId={v.VariantId}
                onClose={() => setWindingModal({ open: false, w: null })} onSaved={load} />
        </div>
    );
};

export default VariantDetail;

import React, { useEffect, useState, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Loader2, Pencil } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { catalogApi, isCatalogAdmin, KIND_LABELS } from '../../utils/catalogApi';
import { Card, AddBtn, PartsSection, DocumentsSection, BackLink, errToast, selectCls } from './shared';
import { KindBadge } from './CatalogList';
import VariantForm from './VariantForm';

const ModelDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const admin = isCatalogAdmin();
    const [model, setModel] = useState(null);
    const [editOpen, setEditOpen] = useState(false);
    const [form, setForm] = useState({});
    const [variantOpen, setVariantOpen] = useState(false);

    const load = useCallback(async () => {
        try { setModel(await catalogApi(`/models/${id}`)); } catch (e) { errToast(e); }
    }, [id]);
    useEffect(() => { load(); }, [load]);

    if (!model) return <div className="p-8 flex justify-center"><Loader2 className="animate-spin" /></div>;

    const saveModel = async (e) => {
        e.preventDefault();
        try {
            await catalogApi(`/models/${id}`, { method: 'PUT', body: form });
            toast.success('Saved'); setEditOpen(false); load();
        } catch (err) { errToast(err); }
    };
    const removeModel = async () => {
        if (!window.confirm('Delete this model with all its variants, windings, parts and documents? This cannot be undone. (Tip: deactivate it instead.)')) return;
        try { await catalogApi(`/models/${id}`, { method: 'DELETE' }); navigate('/dashboard/catalog'); } catch (err) { errToast(err); }
    };
    const addVariant = async (data) => {
        try {
            const r = await catalogApi(`/models/${id}/variants`, { method: 'POST', body: data });
            toast.success('Variant created');
            navigate(`/dashboard/catalog/variants/${r.VariantId}`);
        } catch (err) { errToast(err); }
    };

    return (
        <div className="space-y-4">
            <BackLink to="/dashboard/catalog">Catalog</BackLink>
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                    <h1 className="text-2xl font-bold">{model.Make} {model.Model}</h1>
                    <div className="mt-1 flex items-center gap-2"><KindBadge kind={model.Kind} />{!model.IsActive && <span className="text-xs text-slate-500">Inactive</span>}</div>
                    {model.Description && <p className="text-sm text-slate-500 mt-2">{model.Description}</p>}
                </div>
                {admin && (
                    <div className="flex gap-2">
                        <button onClick={() => { setForm({ Make: model.Make, Model: model.Model, Kind: model.Kind, Description: model.Description || '', IsActive: model.IsActive, IsSellable: model.IsSellable }); setEditOpen(true); }}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm"><Pencil size={14} /> Edit</button>
                        <button onClick={removeModel} className="px-3 py-2 rounded-lg border border-red-300 text-red-600 text-sm">Delete</button>
                    </div>
                )}
            </div>

            <Card title="Variants" action={admin && <AddBtn onClick={() => setVariantOpen(true)}>Add variant</AddBtn>}>
                <table className="w-full text-sm">
                    <thead className="text-left text-slate-500"><tr><th className="py-1">Code</th><th>HP</th><th>Phase</th>
                        {model.Kind !== 'MOTOR' && <><th>Head</th><th>Flow</th><th>Stages</th><th>Outlet</th></>}
                        {model.Kind !== 'PUMP' && <th>Windings</th>}<th></th></tr></thead>
                    <tbody>
                        {model.variants.map(v => (
                            <tr key={v.VariantId} className="border-t border-slate-100 dark:border-slate-700">
                                <td className="py-2"><Link className="text-blue-600 hover:underline font-medium" to={`/dashboard/catalog/variants/${v.VariantId}`}>{v.VariantCode}</Link></td>
                                <td>{v.Hp ?? '-'}</td><td>{v.Phase || '-'}</td>
                                {model.Kind !== 'MOTOR' && <><td>{v.HeadM || '-'}</td><td>{v.FlowLpm || '-'}</td><td>{v.Stages ?? '-'}</td><td>{v.OutletSize || '-'}</td></>}
                                {model.Kind !== 'PUMP' && <td>{v.WindingCount}</td>}
                                <td>{!v.IsActive && <span className="text-xs text-slate-400">inactive</span>}</td>
                            </tr>
                        ))}
                        {!model.variants.length && <tr><td colSpan={9} className="py-4 text-center text-slate-500">No variants yet.</td></tr>}
                    </tbody>
                </table>
            </Card>

            <PartsSection parts={model.parts} scope="ModelId" scopeId={model.ModelId} admin={admin} reload={load} />
            <DocumentsSection documents={model.documents} scope="ModelId" scopeId={model.ModelId} admin={admin} reload={load} />

            <Modal isOpen={editOpen} onClose={() => setEditOpen(false)} title="Edit model">
                <form onSubmit={saveModel} className="space-y-3">
                    <Input label="Make" required value={form.Make || ''} onChange={e => setForm({ ...form, Make: e.target.value })} />
                    <Input label="Model" required value={form.Model || ''} onChange={e => setForm({ ...form, Model: e.target.value })} />
                    <div>
                        <label className="block text-sm font-medium mb-1">Kind</label>
                        <select className={selectCls} value={form.Kind || ''} onChange={e => setForm({ ...form, Kind: e.target.value })}>
                            {Object.entries(KIND_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                        </select>
                    </div>
                    <Input label="Description" value={form.Description || ''} onChange={e => setForm({ ...form, Description: e.target.value })} />
                    <label className="text-sm flex items-center gap-2"><input type="checkbox" checked={!!form.IsActive} onChange={e => setForm({ ...form, IsActive: e.target.checked })} /> Active</label>
                    <label className="text-sm flex items-center gap-2"><input type="checkbox" checked={!!form.IsSellable} onChange={e => setForm({ ...form, IsSellable: e.target.checked })} /> Sellable (future)</label>
                    <Button type="submit">Save</Button>
                </form>
            </Modal>

            <Modal isOpen={variantOpen} onClose={() => setVariantOpen(false)} title="Add variant" maxWidth="max-w-2xl">
                <VariantForm kind={model.Kind} onSubmit={addVariant} submitLabel="Create variant" />
            </Modal>
        </div>
    );
};

export default ModelDetail;

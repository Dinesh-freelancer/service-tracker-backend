import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Loader2, Upload, Tags, Search, Activity } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { catalogApi, isCatalogAdmin, KIND_LABELS } from '../../utils/catalogApi';

export const selectCls = 'w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500';

const KindBadge = ({ kind }) => {
    const colors = { PUMPSET: 'bg-purple-100 text-purple-700', PUMP: 'bg-blue-100 text-blue-700', MOTOR: 'bg-amber-100 text-amber-700' };
    return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${colors[kind]}`}>{KIND_LABELS[kind]}</span>;
};
export { KindBadge };

const CatalogList = () => {
    const admin = isCatalogAdmin();
    const [models, setModels] = useState([]);
    const [makes, setMakes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({ q: '', kind: '', make: '', active: '1' });
    const [open, setOpen] = useState(false);
    const [form, setForm] = useState({ Make: '', Model: '', Kind: 'PUMPSET', Description: '' });
    const [saving, setSaving] = useState(false);

    const load = async () => {
        setLoading(true);
        try {
            const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v !== '')).toString();
            setModels(await catalogApi(`/models?${qs}`));
        } catch (e) { toast.error(e.message); } finally { setLoading(false); }
    };

    useEffect(() => { catalogApi('/makes').then(setMakes).catch(() => {}); }, [models.length]);
    useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); /* eslint-disable-next-line */ }, [filters]);

    const save = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await catalogApi('/models', { method: 'POST', body: form });
            toast.success('Model created');
            setOpen(false);
            setForm({ Make: '', Model: '', Kind: 'PUMPSET', Description: '' });
            load();
        } catch (err) { toast.error(err.message); } finally { setSaving(false); }
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-2xl font-bold">Pump &amp; Motor Catalog</h1>
                <div className="flex flex-wrap gap-2">
                    <Link to="/dashboard/catalog/compare" className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-blue-300 text-blue-600 dark:border-blue-700 dark:text-blue-400 text-sm font-medium"><Activity size={16} /> Compare performance</Link>
                    {admin && (
                        <>
                            <Link to="/dashboard/catalog/roles" className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm"><Tags size={16} /> Part roles</Link>
                            <Link to="/dashboard/catalog/import" className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm"><Upload size={16} /> Import</Link>
                            <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-blue-600 text-white text-sm"><Plus size={16} /> Add model</button>
                        </>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <div className="relative sm:col-span-2">
                    <Search size={16} className="absolute left-3 top-3 text-slate-400" />
                    <input className={`${selectCls} pl-9`} placeholder="Search make, model or variant code" value={filters.q}
                        onChange={e => setFilters({ ...filters, q: e.target.value })} />
                </div>
                <select className={selectCls} value={filters.kind} onChange={e => setFilters({ ...filters, kind: e.target.value })}>
                    <option value="">All kinds</option>
                    {Object.entries(KIND_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
                <select className={selectCls} value={filters.make} onChange={e => setFilters({ ...filters, make: e.target.value })}>
                    <option value="">All makes</option>
                    {makes.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
            </div>
            <label className="text-sm flex items-center gap-2">
                <input type="checkbox" checked={filters.active === '1'} onChange={e => setFilters({ ...filters, active: e.target.checked ? '1' : '' })} /> Active only
            </label>

            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-x-auto">
                {loading ? <div className="p-8 flex justify-center"><Loader2 className="animate-spin" /></div> : (
                    <table className="w-full text-sm">
                        <thead className="bg-slate-50 dark:bg-slate-700/50 text-left">
                            <tr><th className="p-3">Make</th><th className="p-3">Model</th><th className="p-3">Kind</th><th className="p-3">Variants</th><th className="p-3">Status</th></tr>
                        </thead>
                        <tbody>
                            {models.map(m => (
                                <tr key={m.ModelId} className="border-t border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/30">
                                    <td className="p-3">{m.Make}</td>
                                    <td className="p-3"><Link className="text-blue-600 hover:underline font-medium" to={`/dashboard/catalog/models/${m.ModelId}`}>{m.Model}</Link></td>
                                    <td className="p-3"><KindBadge kind={m.Kind} /></td>
                                    <td className="p-3">{m.VariantCount}</td>
                                    <td className="p-3">{m.IsActive ? 'Active' : <span className="text-slate-400">Inactive</span>}</td>
                                </tr>
                            ))}
                            {!models.length && <tr><td colSpan={5} className="p-8 text-center text-slate-500">No models found.</td></tr>}
                        </tbody>
                    </table>
                )}
            </div>

            <Modal isOpen={open} onClose={() => setOpen(false)} title="Add model">
                <form onSubmit={save} className="space-y-3">
                    <Input label="Make" required value={form.Make} onChange={e => setForm({ ...form, Make: e.target.value })} />
                    <Input label="Model (family)" required value={form.Model} onChange={e => setForm({ ...form, Model: e.target.value })} />
                    <div>
                        <label className="block text-sm font-medium mb-1">Kind</label>
                        <select className={selectCls} value={form.Kind} onChange={e => setForm({ ...form, Kind: e.target.value })}>
                            {Object.entries(KIND_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                        </select>
                        <p className="text-xs text-slate-500 mt-1">Combined = motor and pump in one body. Pump / Motor = separate units that can be paired.</p>
                    </div>
                    <Input label="Description" value={form.Description} onChange={e => setForm({ ...form, Description: e.target.value })} />
                    <Button type="submit" isLoading={saving}>Create</Button>
                </form>
            </Modal>
        </div>
    );
};

export default CatalogList;

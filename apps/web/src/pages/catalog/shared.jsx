import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { catalogApi, searchInventory } from '../../utils/catalogApi';

export const selectCls = 'w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500';

export const Card = ({ title, action, children }) => (
    <section className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
        <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-700">
            <h2 className="font-semibold">{title}</h2>{action}
        </div>
        <div className="p-4 overflow-x-auto">{children}</div>
    </section>
);

export const AddBtn = ({ onClick, children }) => (
    <button onClick={onClick} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-sm"><Plus size={14} /> {children}</button>
);

export const errToast = (e) => toast.error(e.message || 'Something went wrong');

// ---------- Compatible parts section (model- or variant-scoped) ----------
export const PartsSection = ({ parts, scope, scopeId, admin, reload, variantMode }) => {
    const [open, setOpen] = useState(false);
    const [roles, setRoles] = useState([]);
    const [search, setSearch] = useState('');
    const [results, setResults] = useState([]);
    const [form, setForm] = useState({ PartId: '', RoleId: '', QtyPerUnit: 1, Notes: '' });
    const [picked, setPicked] = useState(null);

    useEffect(() => { if (open) catalogApi('/part-roles').then(setRoles).catch(errToast); }, [open]);
    useEffect(() => {
        if (!open || search.trim().length < 2) { setResults([]); return; }
        const t = setTimeout(() => searchInventory(search).then(setResults).catch(() => {}), 250);
        return () => clearTimeout(t);
    }, [search, open]);

    const add = async (e) => {
        e.preventDefault();
        if (!picked) return toast.error('Pick an inventory item');
        try {
            await catalogApi('/parts', { method: 'POST', body: { ...form, PartId: picked.PartId, [scope]: scopeId } });
            toast.success('Part linked');
            setOpen(false); setPicked(null); setSearch(''); setForm({ PartId: '', RoleId: '', QtyPerUnit: 1, Notes: '' });
            reload();
        } catch (err) { errToast(err); }
    };
    const remove = async (id) => {
        if (!window.confirm('Remove this part link?')) return;
        try { await catalogApi(`/parts/${id}`, { method: 'DELETE' }); reload(); } catch (err) { errToast(err); }
    };

    return (
        <Card title="Compatible spare parts" action={admin && <AddBtn onClick={() => setOpen(true)}>Add part</AddBtn>}>
            <table className="w-full text-sm">
                <thead className="text-left text-slate-500"><tr><th className="py-1">Role</th><th>Part</th><th>Qty</th><th>In stock</th><th>Notes</th><th></th></tr></thead>
                <tbody>
                    {parts.map(p => (
                        <tr key={p.CatalogPartId} className="border-t border-slate-100 dark:border-slate-700">
                            <td className="py-2">{p.RoleName || '-'}</td>
                            <td>{p.PartName}{p.PartMake ? ` · ${p.PartMake}` : ''}{p.PartSize ? ` · ${p.PartSize}` : ''}
                                {variantMode && p.Inherited ? <span className="ml-2 text-xs text-slate-400">(model-wide)</span> : null}</td>
                            <td>{Number(p.QtyPerUnit)}</td>
                            <td className={Number(p.QuantityInStock) > 0 ? 'text-green-600' : 'text-red-500'}>{Number(p.QuantityInStock)} {p.Unit}</td>
                            <td>{p.Notes}</td>
                            <td className="text-right">{admin && (!variantMode || !p.Inherited) && <button onClick={() => remove(p.CatalogPartId)} className="text-red-500"><Trash2 size={14} /></button>}</td>
                        </tr>
                    ))}
                    {!parts.length && <tr><td colSpan={6} className="py-4 text-center text-slate-500">No parts linked yet.</td></tr>}
                </tbody>
            </table>
            <Modal isOpen={open} onClose={() => setOpen(false)} title="Link inventory part">
                <form onSubmit={add} className="space-y-3">
                    {picked ? (
                        <div className="p-2 rounded bg-slate-100 dark:bg-slate-700 text-sm flex justify-between">
                            <span>{picked.PartName} {picked.Make} {picked.Size}</span>
                            <button type="button" className="text-blue-600" onClick={() => setPicked(null)}>change</button>
                        </div>
                    ) : (
                        <div>
                            <Input label="Search inventory" placeholder="Type at least 2 characters" value={search} onChange={e => setSearch(e.target.value)} />
                            <div className="max-h-40 overflow-y-auto mt-1">
                                {results.map(r => (
                                    <button type="button" key={r.PartId} onClick={() => setPicked(r)}
                                        className="block w-full text-left px-2 py-1 text-sm hover:bg-slate-100 dark:hover:bg-slate-700 rounded">
                                        {r.PartName} {r.Make} {r.Size}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                    <div>
                        <label className="block text-sm font-medium mb-1">Role</label>
                        <select className={selectCls} value={form.RoleId} onChange={e => setForm({ ...form, RoleId: e.target.value })}>
                            <option value="">(none)</option>
                            {roles.map(r => <option key={r.RoleId} value={r.RoleId}>{r.RoleName}</option>)}
                        </select>
                    </div>
                    <Input label="Quantity per unit" type="number" step="0.01" value={form.QtyPerUnit} onChange={e => setForm({ ...form, QtyPerUnit: e.target.value })} />
                    <Input label="Notes" value={form.Notes} onChange={e => setForm({ ...form, Notes: e.target.value })} />
                    <Button type="submit">Link part</Button>
                </form>
            </Modal>
        </Card>
    );
};

// ---------- Documents section ----------
export const DocumentsSection = ({ documents, scope, scopeId, admin, reload, variantMode }) => {
    const [open, setOpen] = useState(false);
    const [form, setForm] = useState({ DocType: 'Manual', EmbedTag: '', Description: '' });
    const add = async (e) => {
        e.preventDefault();
        try {
            await catalogApi('/documents', { method: 'POST', body: { ...form, [scope]: scopeId } });
            setOpen(false); setForm({ DocType: 'Manual', EmbedTag: '', Description: '' }); reload();
        } catch (err) { errToast(err); }
    };
    const remove = async (id) => {
        if (!window.confirm('Delete this document link?')) return;
        try { await catalogApi(`/documents/${id}`, { method: 'DELETE' }); reload(); } catch (err) { errToast(err); }
    };
    const href = (d) => { const m = d.EmbedTag.match(/https?:\/\/[^\s"'<>]+/); return m ? m[0] : null; };
    return (
        <Card title="Documents" action={admin && <AddBtn onClick={() => setOpen(true)}>Add link</AddBtn>}>
            <ul className="space-y-2 text-sm">
                {documents.map(d => (
                    <li key={d.DocId} className="flex items-center justify-between">
                        <span><span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-xs mr-2">{d.DocType}</span>
                            {href(d) ? <a className="text-blue-600 hover:underline inline-flex items-center gap-1" href={href(d)} target="_blank" rel="noreferrer">{d.Description || href(d)} <ExternalLink size={12} /></a> : (d.Description || d.EmbedTag)}
                            {variantMode && d.ModelId && !d.VariantId ? <span className="ml-2 text-xs text-slate-400">(model-wide)</span> : null}
                        </span>
                        {admin && (!variantMode || d.VariantId) && <button onClick={() => remove(d.DocId)} className="text-red-500"><Trash2 size={14} /></button>}
                    </li>
                ))}
                {!documents.length && <li className="text-center text-slate-500 py-2">No documents.</li>}
            </ul>
            <Modal isOpen={open} onClose={() => setOpen(false)} title="Add document link">
                <form onSubmit={add} className="space-y-3">
                    <div>
                        <label className="block text-sm font-medium mb-1">Type</label>
                        <select className={selectCls} value={form.DocType} onChange={e => setForm({ ...form, DocType: e.target.value })}>
                            {['Manual', 'Datasheet', 'ExplodedView', 'Other'].map(t => <option key={t}>{t}</option>)}
                        </select>
                    </div>
                    <Input label="Link / embed tag" required value={form.EmbedTag} onChange={e => setForm({ ...form, EmbedTag: e.target.value })} />
                    <Input label="Description" value={form.Description} onChange={e => setForm({ ...form, Description: e.target.value })} />
                    <Button type="submit">Add</Button>
                </form>
            </Modal>
        </Card>
    );
};

export const BackLink = ({ to, children }) => <Link to={to} className="text-sm text-blue-600 hover:underline">&larr; {children}</Link>;

import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Input from '../../components/ui/Input';
import { catalogApi, isCatalogAdmin } from '../../utils/catalogApi';
import { Card, BackLink, errToast } from './shared';

const PartRoles = () => {
    const admin = isCatalogAdmin();
    const [roles, setRoles] = useState([]);
    const [name, setName] = useState('');
    const [editing, setEditing] = useState({});

    const load = () => catalogApi('/part-roles').then(setRoles).catch(errToast);
    useEffect(() => { load(); }, []);

    const add = async (e) => {
        e.preventDefault();
        try { await catalogApi('/part-roles', { method: 'POST', body: { RoleName: name, SortOrder: (roles.length + 1) } }); setName(''); load(); } catch (err) { errToast(err); }
    };
    const rename = async (r) => {
        const v = editing[r.RoleId];
        if (v === undefined || v === r.RoleName) return;
        try { await catalogApi(`/part-roles/${r.RoleId}`, { method: 'PUT', body: { RoleName: v } }); toast.success('Renamed'); setEditing({}); load(); } catch (err) { errToast(err); }
    };
    const remove = async (r) => {
        if (!window.confirm(`Delete role "${r.RoleName}"?`)) return;
        try { await catalogApi(`/part-roles/${r.RoleId}`, { method: 'DELETE' }); load(); } catch (err) { errToast(err); }
    };

    return (
        <div className="space-y-4 max-w-2xl">
            <BackLink to="/dashboard/catalog">Catalog</BackLink>
            <h1 className="text-2xl font-bold">Part roles</h1>
            <p className="text-sm text-slate-500">Roles describe what a part does on a pump or motor (e.g. Mechanical Seal, Bearing DE). A role in use cannot be deleted.</p>
            {admin && (
                <form onSubmit={add} className="flex gap-2 items-end">
                    <div className="flex-1"><Input label="New role" required value={name} onChange={e => setName(e.target.value)} /></div>
                    <button className="px-4 py-2 rounded-lg bg-blue-600 text-white">Add</button>
                </form>
            )}
            <Card title="Roles">
                <ul className="divide-y divide-slate-100 dark:divide-slate-700">
                    {roles.map(r => (
                        <li key={r.RoleId} className="py-2 flex items-center gap-3 text-sm">
                            {admin ? <input className="flex-1 bg-transparent border-b border-transparent focus:border-blue-500 outline-none"
                                value={editing[r.RoleId] ?? r.RoleName} onChange={e => setEditing({ ...editing, [r.RoleId]: e.target.value })} onBlur={() => rename(r)} />
                                : <span className="flex-1">{r.RoleName}</span>}
                            <span className="text-slate-400">{r.UsageCount} link(s)</span>
                            {admin && <button className="text-red-500" onClick={() => remove(r)}><Trash2 size={14} /></button>}
                        </li>
                    ))}
                </ul>
            </Card>
        </div>
    );
};

export default PartRoles;

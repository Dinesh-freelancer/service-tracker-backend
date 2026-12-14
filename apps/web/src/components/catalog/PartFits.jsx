import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { catalogApi } from '../../utils/catalogApi';

// Lists catalog models/variants an inventory part is linked to
const PartFits = ({ partId }) => {
    const [rows, setRows] = useState(null);
    useEffect(() => {
        setRows(null);
        catalogApi(`/fits/${partId}`).then(setRows).catch(() => setRows([]));
    }, [partId]);
    if (!rows) return <div className="p-6 text-center"><Loader2 className="animate-spin mx-auto" /></div>;
    if (!rows.length) return <div className="p-6 text-center text-sm text-slate-500">This part is not linked to any catalog model yet.</div>;
    return (
        <div className="max-h-72 overflow-y-auto border rounded-lg dark:border-slate-700">
            <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300"><tr><th className="p-2">Model</th><th className="p-2">Variant</th><th className="p-2">Role</th><th className="p-2">Qty</th></tr></thead>
                <tbody>
                    {rows.map(r => (
                        <tr key={r.CatalogPartId} className="border-t dark:border-slate-700">
                            <td className="p-2"><Link className="text-blue-600 hover:underline" to={`/dashboard/catalog/models/${r.ModelId}`}>{r.Make} {r.Model}</Link></td>
                            <td className="p-2">{r.VariantId ? <Link className="text-blue-600 hover:underline" to={`/dashboard/catalog/variants/${r.VariantId}`}>{r.VariantCode}</Link> : <span className="text-slate-400">all variants</span>}</td>
                            <td className="p-2">{r.RoleName || '-'}</td><td className="p-2">{Number(r.QtyPerUnit)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default PartFits;

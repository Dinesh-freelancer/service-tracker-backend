import React, { useEffect, useState } from 'react';
import { Download, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { catalogApi, downloadTemplate } from '../../utils/catalogApi';
import { Card, BackLink, errToast } from './shared';

const toBase64 = (file) => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1]);
    r.onerror = reject;
    r.readAsDataURL(file);
});

const CatalogImport = () => {
    const [guide, setGuide] = useState([]);
    const [file, setFile] = useState(null);
    const [stubs, setStubs] = useState(false);
    const [busy, setBusy] = useState(false);
    const [report, setReport] = useState(null);
    const [done, setDone] = useState(false);

    useEffect(() => { catalogApi('/import/guide').then(setGuide).catch(errToast); }, []);

    const run = async (commit) => {
        if (!file) return toast.error('Choose an .xlsx file first');
        setBusy(true);
        try {
            const body = { file: await toBase64(file), createStubParts: stubs };
            const out = await catalogApi(`/import/${commit ? 'commit' : 'validate'}`, { method: 'POST', body });
            setReport(out);
            if (commit) { setDone(true); toast.success('Import completed'); }
        } catch (err) {
            if (err.data && err.data.results) setReport(err.data);
            errToast(err);
        } finally { setBusy(false); }
    };

    const errors = report ? report.results.filter(r => r.status === 'error') : [];
    const csv = () => {
        const lines = ['Sheet,Row,Status,Message', ...report.results.map(r => [r.sheet, r.row, r.status, `"${(r.message || '').replace(/"/g, '""')}"`].join(','))];
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
        a.download = 'catalog_import_report.csv';
        a.click();
    };

    return (
        <div className="space-y-4">
            <BackLink to="/dashboard/catalog">Catalog</BackLink>
            <h1 className="text-2xl font-bold">Bulk import</h1>

            <Card title="How it works">
                <ol className="list-decimal pl-5 text-sm space-y-1">
                    <li>Download the template and fill the sheets you need (Models, Variants, Windings, Parts, Compat, Docs).</li>
                    <li>Rows link by name: <b>Make + Model</b> (+ <b>VariantCode</b>). Parts link to inventory by name + make + size.</li>
                    <li>Upload the file and click <b>Validate</b> to preview what will be created or updated. Nothing is saved yet.</li>
                    <li>If there are no errors, click <b>Import</b>. If any row has an error nothing is saved.</li>
                    <li>Re-uploading updates existing rows; blank cells are left unchanged.</li>
                </ol>
                <button onClick={() => downloadTemplate().catch(errToast)} className="mt-3 inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm"><Download size={16} /> Download template</button>
            </Card>

            <Card title="Upload">
                <div className="space-y-3">
                    <input type="file" accept=".xlsx" onChange={e => { setFile(e.target.files[0] || null); setReport(null); setDone(false); }} />
                    <label className="text-sm flex items-center gap-2"><input type="checkbox" checked={stubs} onChange={e => setStubs(e.target.checked)} /> Create missing inventory items as stubs (flagged "needs review")</label>
                    <div className="flex gap-2">
                        <button disabled={busy || !file} onClick={() => run(false)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 disabled:opacity-50">Validate</button>
                        <button disabled={busy || !file || !report || errors.length > 0 || done} onClick={() => run(true)} className="px-4 py-2 rounded-lg bg-blue-600 text-white disabled:opacity-50">Import</button>
                        {busy && <Loader2 className="animate-spin self-center" />}
                    </div>
                </div>
            </Card>

            {report && (
                <Card title={done ? 'Import completed' : 'Preview'} action={<button onClick={csv} className="text-sm text-blue-600">Download report</button>}>
                    <p className="text-sm mb-3">
                        <span className="text-green-600">{report.summary.create} to create</span> · <span className="text-blue-600">{report.summary.update} to update</span> · <span className={report.summary.error ? 'text-red-600 font-medium' : ''}>{report.summary.error} errors</span>
                    </p>
                    <table className="w-full text-sm">
                        <thead className="text-left text-slate-500"><tr><th>Sheet</th><th>Row</th><th>Result</th><th>Message</th></tr></thead>
                        <tbody>
                            {[...errors, ...report.results.filter(r => r.status !== 'error')].map((r, i) => (
                                <tr key={i} className="border-t border-slate-100 dark:border-slate-700">
                                    <td className="py-1">{r.sheet}</td><td>{r.row}</td>
                                    <td>{r.status === 'error' ? <span className="text-red-600 inline-flex items-center gap-1"><XCircle size={14} /> error</span> : <span className="text-green-600 inline-flex items-center gap-1"><CheckCircle2 size={14} /> {r.status}</span>}</td>
                                    <td>{r.message}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Card>
            )}

            <Card title="Column guide">
                <div className="space-y-5">
                    {guide.map(s => (
                        <div key={s.sheet}>
                            <h3 className="font-semibold">{s.sheet} <span className="text-xs font-normal text-slate-500">(required: {s.required.join(', ')})</span></h3>
                            <table className="w-full text-sm mt-1">
                                <tbody>
                                    {s.columns.filter(c => c.description || c.required).map(c => (
                                        <tr key={c.name} className="border-t border-slate-100 dark:border-slate-700">
                                            <td className="py-1 pr-3 font-mono whitespace-nowrap">{c.name}{c.required ? ' *' : ''}</td>
                                            <td className="text-slate-600 dark:text-slate-400">{c.description}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            <p className="text-xs text-slate-500 mt-1">Example: {s.example.join(' | ')}</p>
                        </div>
                    ))}
                </div>
            </Card>
        </div>
    );
};

export default CatalogImport;

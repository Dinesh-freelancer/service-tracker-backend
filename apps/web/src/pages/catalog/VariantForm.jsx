import React, { useState } from 'react';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { selectCls } from './shared';

const FIELDS = [
    ['VariantCode', 'Variant code *', 'text'], ['Hp', 'HP', 'number'], ['Kw', 'kW', 'number'], ['Voltage', 'Voltage', 'text'], ['Rpm', 'RPM', 'number'],
    ['HeadM', 'Head (m)', 'text'], ['FlowLpm', 'Flow (LPM)', 'text'], ['Stages', 'Stages', 'number'], ['OutletSize', 'Outlet size', 'text'],
    ['ImpellerType', 'Impeller type', 'text'], ['ListPrice', 'List price (future sales)', 'number']
];

const VariantForm = ({ initial = {}, kind, onSubmit, submitLabel = 'Save' }) => {
    const [f, setF] = useState({ VariantCode: '', Phase: '', Notes: '', ...initial });
    const [busy, setBusy] = useState(false);
    const set = (k, v) => setF(p => ({ ...p, [k]: v }));
    const showPump = kind !== 'MOTOR';
    const showMotor = kind !== 'PUMP';
    const visible = FIELDS.filter(([k]) => {
        if (['HeadM', 'FlowLpm', 'Stages', 'OutletSize', 'ImpellerType'].includes(k)) return showPump;
        if (['Hp', 'Kw', 'Voltage', 'Rpm'].includes(k)) return showMotor || true;
        return true;
    });
    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        try { await onSubmit(f); } finally { setBusy(false); }
    };
    return (
        <form onSubmit={submit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
                {visible.map(([k, label, type]) => (
                    <Input key={k} label={label} type={type} step={type === 'number' ? 'any' : undefined} required={k === 'VariantCode'}
                        value={f[k] ?? ''} onChange={e => set(k, e.target.value)} />
                ))}
                <div>
                    <label className="block text-sm font-medium mb-1">Phase</label>
                    <select className={selectCls} value={f.Phase || ''} onChange={e => set('Phase', e.target.value)}>
                        <option value="">-</option><option>1-PHASE</option><option>3-PHASE</option>
                    </select>
                </div>
            </div>
            <Input label="Notes" value={f.Notes ?? ''} onChange={e => set('Notes', e.target.value)} />
            <label className="text-sm flex items-center gap-2"><input type="checkbox" checked={f.IsActive === undefined ? true : !!f.IsActive} onChange={e => set('IsActive', e.target.checked)} /> Active</label>
            <Button type="submit" isLoading={busy}>{submitLabel}</Button>
        </form>
    );
};

export default VariantForm;

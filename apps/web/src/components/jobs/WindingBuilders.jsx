import React from 'react';
import { Plus, Trash2 } from 'lucide-react';

export const emptyWire = () => ({ swg: '', turns: '', wire_id: '', wire_od: '' });
export const emptySlotTurn = () => ({ pitch: '', turns: '' });

export const normalizeWires = (wires, legacy = {}) => {
    if (Array.isArray(wires) && wires.length > 0) {
        return wires.map(w => ({
            swg: w?.swg ?? '',
            turns: w?.turns ?? '',
            wire_id: w?.wire_id ?? '',
            wire_od: w?.wire_od ?? ''
        }));
    }
    const hasLegacy = [legacy.swg, legacy.turns, legacy.wire_id, legacy.wire_od]
        .some(v => v !== null && v !== undefined && v !== '');
    if (hasLegacy) {
        return [{
            swg: legacy.swg ?? '',
            turns: legacy.turns ?? '',
            wire_id: legacy.wire_id ?? '',
            wire_od: legacy.wire_od ?? ''
        }];
    }
    return [emptyWire()];
};

export const cleanWires = (rows) => {
    if (!Array.isArray(rows)) return null;
    const valid = rows
        .map(r => ({
            swg: String(r.swg ?? '').trim(),
            turns: String(r.turns ?? '').trim(),
            wire_id: String(r.wire_id ?? '').trim(),
            wire_od: String(r.wire_od ?? '').trim()
        }))
        .filter(r => r.swg !== '' || r.turns !== '' || r.wire_id !== '' || r.wire_od !== '');
    return valid.length ? valid : null;
};

export const syncLegacyFromWires = (wires, suffix) => {
    const first = Array.isArray(wires) && wires.length > 0 ? wires[0] : null;
    const numOrNull = (v) => (v !== undefined && v !== null && String(v).trim() !== '' && !Number.isNaN(Number(v)) ? Number(v) : null);
    return {
        [`swg_${suffix}`]: first ? numOrNull(first.swg) : null,
        [`turns_${suffix}`]: first ? numOrNull(first.turns) : null,
        [`wire_id_${suffix}`]: first ? numOrNull(first.wire_id) : null,
        [`wire_od_${suffix}`]: first ? numOrNull(first.wire_od) : null
    };
};

export const getDisplayWires = (wires, legacy = {}) => {
    if (Array.isArray(wires) && wires.length > 0) return wires;
    const hasLegacy = [legacy.swg, legacy.turns, legacy.wire_id, legacy.wire_od]
        .some(v => v !== null && v !== undefined && v !== '');
    return hasLegacy ? [legacy] : [];
};

export const normalizeSlotTurns = (data) => {
    if (!Array.isArray(data) || data.length === 0) return [emptySlotTurn()];
    return data.map((item, idx) => (
        item && typeof item === 'object'
            ? { pitch: item.pitch ?? '', turns: item.turns ?? '' }
            : { pitch: String(idx + 1), turns: String(item ?? '') }
    ));
};

export const cleanSlotTurns = (rows) => {
    if (!Array.isArray(rows)) return null;
    const valid = rows
        .map(r => ({ pitch: String(r.pitch ?? '').trim(), turns: String(r.turns ?? '').trim() }))
        .filter(r => r.pitch !== '' && r.turns !== '');
    return valid.length ? valid : null;
};

export const formatSlotTurns = (data) => {
    if (!Array.isArray(data) || data.length === 0) return '-';
    return data.map(item => (
        item && typeof item === 'object'
            ? `${item.pitch}: ${item.turns}`
            : String(item)
    )).join(', ');
};

export const WiresBuilder = ({ title = 'Wires (SWG & Turns)', rows, onChange }) => {
    const safeRows = rows && rows.length ? rows : [emptyWire()];
    const handleRowChange = (index, field, value) => {
        onChange(safeRows.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
    };
    const addRow = () => onChange([...safeRows, emptyWire()]);
    const removeRow = (index) => {
        const next = safeRows.filter((_, i) => i !== index);
        onChange(next.length ? next : [emptyWire()]);
    };

    return (
        <div className="space-y-1.5">
            <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{title}</label>
                <span className="text-[11px] text-slate-400">Add rows for double / triple / mixed gauges</span>
            </div>
            <div className="border border-slate-200 dark:border-slate-600 rounded-lg overflow-x-auto bg-white dark:bg-slate-800">
                <table className="w-full text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-700/60 text-slate-500 dark:text-slate-300">
                        <tr>
                            <th className="text-left px-2 py-1.5 font-medium">SWG</th>
                            <th className="text-left px-2 py-1.5 font-medium">Turns</th>
                            <th className="text-left px-2 py-1.5 font-medium">Wire ID (mm)</th>
                            <th className="text-left px-2 py-1.5 font-medium">Wire OD (mm)</th>
                            <th className="w-8"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {safeRows.map((row, index) => (
                            <tr key={index} className="border-t border-slate-100 dark:border-slate-700">
                                <td className="p-1.5">
                                    <input
                                        type="number"
                                        step="any"
                                        placeholder="e.g. 21.5"
                                        value={row.swg}
                                        onChange={(e) => handleRowChange(index, 'swg', e.target.value)}
                                        className="w-full min-w-[70px] p-1.5 rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-white"
                                    />
                                </td>
                                <td className="p-1.5">
                                    <input
                                        type="number"
                                        step="any"
                                        placeholder="Turns"
                                        value={row.turns}
                                        onChange={(e) => handleRowChange(index, 'turns', e.target.value)}
                                        className="w-full min-w-[70px] p-1.5 rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-white"
                                    />
                                </td>
                                <td className="p-1.5">
                                    <input
                                        type="number"
                                        step="0.001"
                                        placeholder="ID"
                                        value={row.wire_id}
                                        onChange={(e) => handleRowChange(index, 'wire_id', e.target.value)}
                                        className="w-full min-w-[70px] p-1.5 rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-white"
                                    />
                                </td>
                                <td className="p-1.5">
                                    <input
                                        type="number"
                                        step="0.001"
                                        placeholder="OD"
                                        value={row.wire_od}
                                        onChange={(e) => handleRowChange(index, 'wire_od', e.target.value)}
                                        className="w-full min-w-[70px] p-1.5 rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-white"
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
                <Plus size={14} /> Add Wire
            </button>
        </div>
    );
};

export const SlotTurnsBuilder = ({ title = 'Slot Pitch & Turns', rows, onChange }) => {
    const safeRows = rows && rows.length ? rows : [emptySlotTurn()];
    const handleRowChange = (index, field, value) => {
        onChange(safeRows.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
    };
    const addRow = () => onChange([...safeRows, emptySlotTurn()]);
    const removeRow = (index) => {
        const next = safeRows.filter((_, i) => i !== index);
        onChange(next.length ? next : [emptySlotTurn()]);
    };

    return (
        <div className="space-y-1.5 mt-3">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{title}</label>
            <div className="border border-slate-200 dark:border-slate-600 rounded-lg overflow-hidden bg-white dark:bg-slate-800">
                <table className="w-full text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-700/60 text-slate-500 dark:text-slate-300">
                        <tr>
                            <th className="text-left px-2 py-1.5 font-medium">Pitch (e.g. 1-8)</th>
                            <th className="text-left px-2 py-1.5 font-medium">Turns (e.g. 40 or 20+20)</th>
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
                                        type="text"
                                        placeholder="e.g. 40 or 20+20"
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

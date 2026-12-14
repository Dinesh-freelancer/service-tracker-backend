import React, { useState, useEffect } from 'react';
import { Save, Loader2, Database, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import {
    WiresBuilder,
    SlotTurnsBuilder,
    emptyWire,
    emptySlotTurn,
    normalizeWires,
    cleanWires,
    syncLegacyFromWires,
    normalizeSlotTurns,
    cleanSlotTurns
} from './WindingBuilders';

const WindingDetails = ({ assetId, phase, defaultHp }) => {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [formData, setFormData] = useState({
        hp: defaultHp || '',
        kw: '',
        phase: phase || '3-PHASE',
        connection_type: 'NONE',
        slots: '',
        core_length: '',
        core_dia: '',
        wires_run: [emptyWire()],
        wires_start: [emptyWire()],
        wires_3phase: [emptyWire()],
        slot_turns_run: [emptySlotTurn()],
        slot_turns_start: [emptySlotTurn()],
        slot_turns_3phase: [emptySlotTurn()],
        weight: '', weight_run: '', weight_start: '',
        notes: ''
    });

    const apiUrl = import.meta.env.VITE_API_URL || '';
    const token = localStorage.getItem('token');

    const hydrate = (data, prev) => ({
        ...prev,
        ...data,
        hp: data.hp ?? '',
        kw: data.kw ?? '',
        slots: data.slots ?? '',
        core_length: data.core_length ?? '',
        core_dia: data.core_dia ?? '',
        weight: data.weight ?? '',
        weight_run: data.weight_run ?? '',
        weight_start: data.weight_start ?? '',
        wires_run: normalizeWires(data.wires_run, {
            swg: data.swg_run, turns: data.turns_run, wire_id: data.wire_id_run, wire_od: data.wire_od_run
        }),
        wires_start: normalizeWires(data.wires_start, {
            swg: data.swg_start, turns: data.turns_start, wire_id: data.wire_id_start, wire_od: data.wire_od_start
        }),
        wires_3phase: normalizeWires(data.wires_3phase, {
            swg: data.swg_3phase, turns: data.turns_3phase, wire_id: data.wire_id_3phase, wire_od: data.wire_od_3phase
        }),
        slot_turns_run: normalizeSlotTurns(data.slot_turns_run),
        slot_turns_start: normalizeSlotTurns(data.slot_turns_start),
        slot_turns_3phase: normalizeSlotTurns(data.slot_turns_3phase),
    });

    useEffect(() => {
        const fetchDetails = async () => {
            if (!assetId) {
                setLoading(false);
                return;
            }
            try {
                const res = await fetch(`${apiUrl}/winding-details/asset/${assetId}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    if (data && Object.keys(data).length > 0) {
                        setFormData(prev => hydrate(data, prev));
                    }
                }
            } catch (err) {
                console.error('Failed to load winding details', err);
            } finally {
                setLoading(false);
            }
        };
        fetchDetails();
    }, [assetId, token, apiUrl]);

    useEffect(() => {
        if (phase) {
            setFormData(prev => ({ ...prev, phase }));
        }
    }, [phase]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleFieldChange = (name, val) => {
        setFormData(prev => ({ ...prev, [name]: val }));
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const is1Phase = formData.phase === '1-PHASE';
            const cleanedRun = is1Phase ? cleanWires(formData.wires_run) : null;
            const cleanedStart = is1Phase ? cleanWires(formData.wires_start) : null;
            const cleaned3ph = is1Phase ? null : cleanWires(formData.wires_3phase);

            const payload = {
                hp: formData.hp,
                kw: formData.kw,
                phase: formData.phase,
                connection_type: formData.connection_type,
                slots: formData.slots,
                core_length: formData.core_length,
                core_dia: formData.core_dia,
                notes: formData.notes,
                wires_run: cleanedRun,
                wires_start: cleanedStart,
                wires_3phase: cleaned3ph,
                ...syncLegacyFromWires(cleanedRun, 'run'),
                ...syncLegacyFromWires(cleanedStart, 'start'),
                ...syncLegacyFromWires(cleaned3ph, '3phase'),
                slot_turns_run: is1Phase ? cleanSlotTurns(formData.slot_turns_run) : null,
                slot_turns_start: is1Phase ? cleanSlotTurns(formData.slot_turns_start) : null,
                slot_turns_3phase: is1Phase ? null : cleanSlotTurns(formData.slot_turns_3phase),
                weight: is1Phase ? null : formData.weight,
                weight_run: is1Phase ? formData.weight_run : null,
                weight_start: is1Phase ? formData.weight_start : null,
            };

            const res = await fetch(`${apiUrl}/winding-details/asset/${assetId}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(payload)
            });

            if (!res.ok) {
                const errorData = await res.json();
                throw new Error(errorData.error || 'Failed to save details');
            }

            const updatedData = await res.json();
            if (updatedData && Object.keys(updatedData).length > 0) {
                setFormData(prev => hydrate(updatedData, prev));
            }

            toast.success('Winding details saved successfully');
        } catch (err) {
            toast.error(err.message);
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-slate-400" /></div>;

    if (!assetId) {
        return (
            <div className="p-8 text-center bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700">
                <AlertCircle className="mx-auto text-amber-500 mb-2" size={32} />
                <p className="text-slate-600 dark:text-slate-300">Winding details cannot be loaded because no Asset is linked to this job.</p>
            </div>
        );
    }

    const is1Phase = formData.phase === '1-PHASE';

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Database className="text-pink-500" size={20} />
                        Winding Specifications <span className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded ml-2">{formData.phase}</span>
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Technical details for motor rewinding.</p>
                </div>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
                {/* General Specs */}
                <div className="bg-slate-50 dark:bg-slate-700/30 p-4 rounded-xl grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-700 dark:text-slate-300">HP</label>
                        <input type="number" step="0.01" name="hp" value={formData.hp} onChange={handleChange} className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-700 dark:text-slate-300">KW</label>
                        <input type="number" step="0.01" name="kw" value={formData.kw} onChange={handleChange} className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-700 dark:text-slate-300">Total Slots</label>
                        <input
                            type="number"
                            name="slots"
                            list="slots-presets"
                            value={formData.slots}
                            onChange={handleChange}
                            className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
                        />
                        <datalist id="slots-presets">
                            <option value="18" />
                            <option value="24" />
                            <option value="36" />
                        </datalist>
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-700 dark:text-slate-300">Core Length (mm)</label>
                        <input type="number" step="0.01" name="core_length" value={formData.core_length} onChange={handleChange} className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-700 dark:text-slate-300">Core Dia (mm)</label>
                        <input type="number" step="0.01" name="core_dia" value={formData.core_dia} onChange={handleChange} className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1 text-slate-700 dark:text-slate-300">Connection Type</label>
                        <select name="connection_type" value={formData.connection_type} onChange={handleChange} className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white">
                            <option value="NONE">None</option>
                            <option value="STAR">Star</option>
                            <option value="DELTA">Delta</option>
                        </select>
                    </div>
                </div>

                {/* Phase Specific Fields */}
                {is1Phase ? (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Run Winding */}
                        <div className="bg-blue-50/50 dark:bg-blue-900/10 p-4 rounded-xl border border-blue-100 dark:border-blue-800/30 space-y-4">
                            <h4 className="font-semibold text-blue-800 dark:text-blue-300 border-b border-blue-200 dark:border-blue-800/50 pb-2">Main / Run Winding</h4>
                            <WiresBuilder
                                title="Wires (SWG & Turns)"
                                rows={formData.wires_run}
                                onChange={(val) => handleFieldChange('wires_run', val)}
                            />
                            <div>
                                <label className="block text-xs text-slate-500 mb-1">Weight Run (Kgs)</label>
                                <input type="number" step="0.001" name="weight_run" value={formData.weight_run} onChange={handleChange} className="w-full p-2 rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700" />
                            </div>
                            <SlotTurnsBuilder title="Slot Pitch & Turns" rows={formData.slot_turns_run} onChange={(val) => handleFieldChange('slot_turns_run', val)} />
                        </div>

                        {/* Start Winding */}
                        <div className="bg-orange-50/50 dark:bg-orange-900/10 p-4 rounded-xl border border-orange-100 dark:border-orange-800/30 space-y-4">
                            <h4 className="font-semibold text-orange-800 dark:text-orange-300 border-b border-orange-200 dark:border-orange-800/50 pb-2">Auxiliary / Start Winding</h4>
                            <WiresBuilder
                                title="Wires (SWG & Turns)"
                                rows={formData.wires_start}
                                onChange={(val) => handleFieldChange('wires_start', val)}
                            />
                            <div>
                                <label className="block text-xs text-slate-500 mb-1">Weight Start (Kgs)</label>
                                <input type="number" step="0.001" name="weight_start" value={formData.weight_start} onChange={handleChange} className="w-full p-2 rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700" />
                            </div>
                            <SlotTurnsBuilder title="Slot Pitch & Turns" rows={formData.slot_turns_start} onChange={(val) => handleFieldChange('slot_turns_start', val)} />
                        </div>
                    </div>
                ) : (
                    <div className="bg-purple-50/50 dark:bg-purple-900/10 p-4 rounded-xl border border-purple-100 dark:border-purple-800/30 max-w-3xl space-y-4">
                        <h4 className="font-semibold text-purple-800 dark:text-purple-300 border-b border-purple-200 dark:border-purple-800/50 pb-2">3-Phase Winding Details</h4>
                        <WiresBuilder
                            title="Wires (SWG & Turns)"
                            rows={formData.wires_3phase}
                            onChange={(val) => handleFieldChange('wires_3phase', val)}
                        />
                        <div className="max-w-xs">
                            <label className="block text-xs text-slate-500 mb-1">Weight (Kgs)</label>
                            <input type="number" step="0.001" name="weight" value={formData.weight} onChange={handleChange} className="w-full p-2 rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700" />
                        </div>
                        <div className="md:w-2/3">
                            <SlotTurnsBuilder title="Slot Pitch & Turns" rows={formData.slot_turns_3phase} onChange={(val) => handleFieldChange('slot_turns_3phase', val)} />
                        </div>
                    </div>
                )}

                {/* Notes */}
                <div className="bg-slate-50 dark:bg-slate-700/30 p-4 rounded-xl">
                    <label className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-300">Additional Notes</label>
                    <textarea
                        name="notes"
                        value={formData.notes}
                        onChange={handleChange}
                        rows={3}
                        className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-pink-500"
                        placeholder="Any special remarks..."
                    />
                </div>

                <div className="flex justify-end">
                    <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex items-center gap-2 px-6 py-2.5 bg-pink-600 hover:bg-pink-700 text-white rounded-lg font-medium shadow-sm transition-colors disabled:opacity-50"
                    >
                        {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                        Save Winding Details
                    </button>
                </div>
            </form>
        </div>
    );
};

export default WindingDetails;

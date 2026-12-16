const ExcelJS = require('exceljs');
const pool = require('../db');
const { httpError, wrap, insertRow, updateRow, WINDING_FIELDS, KINDS, DOC_TYPES } = require('./catalogController');

// ---------- sheet definitions (also drive the template + in-UI guide) ----------
const WINDING_COLS = ['hp', 'kw', 'phase', 'slots', 'core_length', 'core_dia', 'connection_type', 'swg_run', 'swg_start', 'swg_3phase',
    'wire_id_run', 'wire_od_run', 'wire_id_start', 'wire_od_start', 'wire_id_3phase', 'wire_od_3phase',
    'turns_run', 'turns_start', 'turns_3phase', 'slot_turns_run', 'slot_turns_start', 'slot_turns_3phase',
    'wires_run', 'wires_start', 'wires_3phase',
    'weight', 'weight_run', 'weight_start', 'notes'];

const SHEETS = {
    Models: {
        columns: ['Make', 'Model', 'Kind', 'Description', 'IsSellable', 'IsActive'],
        required: ['Make', 'Model', 'Kind'],
        help: {
            Make: 'Brand name, e.g. Kirloskar', Model: 'Base model / family name', Kind: 'PUMPSET (motor+pump in one body), PUMP or MOTOR',
            Description: 'Free text', IsSellable: 'Yes/No (default No)', IsActive: 'Yes/No (default Yes)'
        },
        example: ['Kirloskar', 'Kosmo', 'PUMPSET', 'Monoblock', 'No', 'Yes']
    },
    Variants: {
        columns: ['Make', 'Model', 'VariantCode', 'Hp', 'Kw', 'Phase', 'Voltage', 'Rpm', 'HeadM', 'FlowLpm', 'Stages', 'OutletSize', 'ImpellerType', 'ListPrice', 'Notes'],
        required: ['Make', 'Model', 'VariantCode'],
        help: {
            Make: 'Must match a model (in this file or already in the catalog)', Model: 'Same as above', VariantCode: 'Unique within the model, e.g. 1HP-1PH',
            Hp: 'Number', Kw: 'Number', Phase: '1-PHASE or 3-PHASE (1 / 3 also accepted)', Voltage: 'e.g. 230V', Rpm: 'Number',
            HeadM: 'Head in metres, e.g. 30 or 20-40', FlowLpm: 'Flow, e.g. 100 LPM', Stages: 'Number', OutletSize: 'e.g. 1 inch',
            ImpellerType: 'e.g. Radial, Mixed flow', ListPrice: 'Number (for future sales)', Notes: 'Free text'
        },
        example: ['Kirloskar', 'Kosmo', '1HP-1PH', 1, 0.75, '1-PHASE', '230V', 2880, '30', '100 LPM', '', '1 inch', 'Radial', '', '']
    },
    Windings: {
        columns: ['Make', 'Model', 'VariantCode', 'Label', 'IsStandard', ...WINDING_COLS],
        required: ['Make', 'Model', 'VariantCode', 'Label'],
        help: {
            Label: 'Name of this winding option, e.g. Standard / Alt 1. (Variant + Label identifies the row)', IsStandard: 'Yes for the standard winding (only one per variant)',
            phase: 'Optional (defaults from variant): 1-PHASE or 3-PHASE', connection_type: 'STAR, DELTA or NONE',
            slot_turns_run: 'Pitch:Turns pairs, e.g. 1-8:40, 1-10:40',
            slot_turns_start: 'Pitch:Turns pairs, e.g. 1-8:30, 1-10:35',
            slot_turns_3phase: 'Pitch:Turns pairs, e.g. 1-8:45, 1-10:45',
            wires_run: 'Multi-wire SWG:Turns[:ID:OD], e.g. 21.5:40, 22:35',
            wires_start: 'Multi-wire SWG:Turns[:ID:OD], e.g. 24:30, 25:30',
            wires_3phase: 'Multi-wire SWG:Turns[:ID:OD], e.g. 21.5:40, 22:40, 22:40',
            hp: 'Optional (defaults from variant)', kw: 'Optional (defaults from variant)', slots: 'Number', core_length: 'Core length in mm', core_dia: 'Core diameter in mm', swg_run: 'Number (decimals ok, e.g. 21.5)', swg_start: 'Number (decimals ok)', swg_3phase: 'Number (decimals ok)',
            wire_id_run: 'Number', wire_od_run: 'Number', wire_id_start: 'Number', wire_od_start: 'Number', wire_id_3phase: 'Number', wire_od_3phase: 'Number',
            turns_run: 'Number', turns_start: 'Number', turns_3phase: 'Number', weight: 'Number', weight_run: 'Number', weight_start: 'Number', notes: 'Free text'
        },
        example: ['Kirloskar', 'Kosmo', '1HP-1PH', 'Standard', 'Yes', 1, 0.75, '1-PHASE', 24, 'NONE', 21, 24]
    },
    Parts: {
        columns: ['Make', 'Model', 'VariantCode', 'PartName', 'PartMake', 'PartSize', 'Role', 'QtyPerUnit', 'Notes'],
        required: ['Make', 'Model', 'PartName'],
        help: {
            VariantCode: 'Leave blank to apply the part to ALL variants of the model', PartName: 'Inventory item name (must already exist unless stub creation is ticked)',
            PartMake: 'Inventory item make (blank if none)', PartSize: 'Inventory item size (blank if none)', Role: 'e.g. Mechanical Seal. New roles are created automatically',
            QtyPerUnit: 'Number (default 1)', Notes: 'Free text'
        },
        example: ['Kirloskar', 'Kosmo', '', '6204 Bearing', 'SKF', '', 'Bearing DE', 1, '']
    },
    Compat: {
        columns: ['PumpMake', 'PumpModel', 'PumpVariantCode', 'MotorMake', 'MotorModel', 'MotorVariantCode', 'Notes'],
        required: ['PumpMake', 'PumpModel', 'PumpVariantCode', 'MotorMake', 'MotorModel', 'MotorVariantCode'],
        help: { Notes: 'Adapter / coupling / fitting remarks' },
        example: ['Kirloskar', 'KDS Pump End', '7.5HP-6in', 'Kirloskar', '6in Submersible Motor', '7.5HP-3PH', 'Needs coupling kit']
    },
    Docs: {
        columns: ['Make', 'Model', 'VariantCode', 'DocType', 'Link', 'Description'],
        required: ['Make', 'Model', 'Link'],
        help: { VariantCode: 'Leave blank to attach to the model', DocType: 'Manual, Datasheet, ExplodedView or Other', Link: 'URL or embed tag' },
        example: ['Kirloskar', 'Kosmo', '', 'Manual', 'https://example.com/manual.pdf', 'Owner manual']
    }
};

const NUMERIC = new Set(['Hp', 'Kw', 'Rpm', 'Stages', 'ListPrice', 'QtyPerUnit', 'hp', 'kw', 'slots', 'core_length', 'core_dia', 'swg_run', 'swg_start', 'swg_3phase',
    'wire_id_run', 'wire_od_run', 'wire_id_start', 'wire_od_start', 'wire_id_3phase', 'wire_od_3phase', 'turns_run', 'turns_start',
    'turns_3phase', 'weight', 'weight_run', 'weight_start']);

// ---------- cell helpers ----------
function cellText(v) {
    if (v === null || v === undefined) return '';
    if (typeof v === 'object') {
        if (v instanceof Date) return v.toISOString();
        if (v.text !== undefined) return String(v.text).trim();
        if (v.richText) return v.richText.map(t => t.text).join('').trim();
        if (v.result !== undefined) return String(v.result).trim();
        if (v.hyperlink) return String(v.hyperlink).trim();
        return String(v).trim();
    }
    return String(v).trim();
}

function toBool(s, dflt) {
    if (s === '' || s === undefined) return dflt;
    return /^(1|y|yes|true)$/i.test(String(s));
}

function normPhase(s) {
    if (!s) return null;
    if (/^1/.test(s)) return '1-PHASE';
    if (/^3/.test(s)) return '3-PHASE';
    throw new Error(`Invalid phase "${s}" (use 1-PHASE or 3-PHASE)`);
}

// Convert a raw row (strings) to typed values; blank cells are omitted (= leave unchanged on update)
function typed(raw, cols) {
    const out = {};
    for (const c of cols) {
        const s = raw[c];
        if (s === '' || s === undefined) continue;
        if (NUMERIC.has(c)) {
            const n = Number(s);
            if (Number.isNaN(n)) throw new Error(`${c} must be a number (got "${s}")`);
            out[c] = n;
        } else out[c] = s;
    }
    return out;
}

async function readWorkbook(buffer) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer);
    const data = {};
    for (const name of Object.keys(SHEETS)) {
        const ws = wb.getWorksheet(name);
        data[name] = [];
        if (!ws) continue;
        const headers = {};
        ws.getRow(1).eachCell((cell, col) => { headers[col] = cellText(cell.value); });
        ws.eachRow((row, rowNumber) => {
            if (rowNumber === 1) return;
            const raw = {};
            let any = false;
            Object.entries(headers).forEach(([col, h]) => {
                if (!h) return;
                const t = cellText(row.getCell(Number(col)).value);
                raw[h] = t;
                if (t) any = true;
            });
            if (any) data[name].push({ rowNumber, raw });
        });
    }
    return data;
}

// ---------- core import ----------
async function runImport(conn, data, opts) {
    const results = [];
    const add = (sheet, row, status, message) => results.push({ sheet, row, status, message: message || '' });

    const modelCache = new Map();   // "make|model" -> { ModelId, Kind }
    const variantCache = new Map(); // "make|model|code" -> { VariantId, Kind }
    const key = (...p) => p.map(x => String(x).trim().toLowerCase()).join('|');

    async function findModel(make, model) {
        const k = key(make, model);
        if (modelCache.has(k)) return modelCache.get(k);
        const [[m]] = await conn.query('SELECT ModelId, Kind FROM catalog_models WHERE Make = ? AND Model = ?', [make, model]);
        modelCache.set(k, m || null);
        return m || null;
    }
    async function findVariant(make, model, code) {
        const k = key(make, model, code);
        if (variantCache.has(k)) return variantCache.get(k);
        const m = await findModel(make, model);
        let v = null;
        if (m) {
            const [[row]] = await conn.query('SELECT VariantId FROM catalog_variants WHERE ModelId = ? AND VariantCode = ?', [m.ModelId, code]);
            if (row) v = { VariantId: row.VariantId, Kind: m.Kind, ModelId: m.ModelId };
        }
        variantCache.set(k, v);
        return v;
    }
    const need = (sheet, raw, row) => {
        const missing = SHEETS[sheet].required.filter(c => !raw[c]);
        if (missing.length) throw new Error(`Missing required: ${missing.join(', ')}`);
    };

    // Models
    for (const { rowNumber, raw } of data.Models) {
        try {
            need('Models', raw);
            const kind = raw.Kind.toUpperCase();
            if (!KINDS.includes(kind)) throw new Error(`Kind must be ${KINDS.join('/')}`);
            const existing = await findModel(raw.Make, raw.Model);
            const fields = { Description: raw.Description || undefined };
            if (raw.IsSellable !== '') fields.IsSellable = toBool(raw.IsSellable, false) ? 1 : 0;
            if (raw.IsActive !== '') fields.IsActive = toBool(raw.IsActive, true) ? 1 : 0;
            Object.keys(fields).forEach(k => fields[k] === undefined && delete fields[k]);
            if (existing) {
                if (existing.Kind !== kind) throw new Error(`Model exists with kind ${existing.Kind}; cannot change to ${kind} via import`);
                await updateRow(conn, 'catalog_models', 'ModelId', existing.ModelId, fields);
                add('Models', rowNumber, 'update');
            } else {
                const id = await insertRow(conn, 'catalog_models', { Make: raw.Make, Model: raw.Model, Kind: kind, IsSellable: 0, IsActive: 1, ...fields });
                modelCache.set(key(raw.Make, raw.Model), { ModelId: id, Kind: kind });
                add('Models', rowNumber, 'create');
            }
        } catch (e) { add('Models', rowNumber, 'error', e.message); }
    }

    // Variants
    const VCOLS = ['Hp', 'Kw', 'Voltage', 'Rpm', 'HeadM', 'FlowLpm', 'Stages', 'OutletSize', 'ImpellerType', 'ListPrice', 'Notes'];
    for (const { rowNumber, raw } of data.Variants) {
        try {
            need('Variants', raw);
            const m = await findModel(raw.Make, raw.Model);
            if (!m) throw new Error(`Model "${raw.Make} ${raw.Model}" not found`);
            const fields = typed(raw, VCOLS);
            if (raw.Phase) fields.Phase = normPhase(raw.Phase);
            const existing = await findVariant(raw.Make, raw.Model, raw.VariantCode);
            if (existing) {
                await updateRow(conn, 'catalog_variants', 'VariantId', existing.VariantId, fields);
                add('Variants', rowNumber, 'update');
            } else {
                const id = await insertRow(conn, 'catalog_variants', { ModelId: m.ModelId, VariantCode: raw.VariantCode, ...fields });
                variantCache.set(key(raw.Make, raw.Model, raw.VariantCode), { VariantId: id, Kind: m.Kind, ModelId: m.ModelId });
                add('Variants', rowNumber, 'create');
            }
        } catch (e) { add('Variants', rowNumber, 'error', e.message); }
    }

    // Windings
    const standardSeen = new Map();
    for (const { rowNumber, raw } of data.Windings) {
        try {
            need('Windings', raw);
            const v = await findVariant(raw.Make, raw.Model, raw.VariantCode);
            if (!v) throw new Error(`Variant "${raw.Make} ${raw.Model} / ${raw.VariantCode}" not found`);
            if (v.Kind === 'PUMP') throw new Error('Windings cannot be added to a PUMP variant');
            const fields = typed(raw, WINDING_COLS.filter(c => !c.startsWith('slot_turns') && !c.startsWith('wires_') && c !== 'phase' && c !== 'connection_type' && c !== 'notes'));
            if (raw.phase) fields.phase = normPhase(raw.phase);
            if (raw.connection_type) {
                const ct = raw.connection_type.toUpperCase();
                if (!['STAR', 'DELTA', 'NONE'].includes(ct)) throw new Error('connection_type must be STAR, DELTA or NONE');
                fields.connection_type = ct;
            }
            if (raw.notes) fields.notes = raw.notes;
            for (const f of ['slot_turns_run', 'slot_turns_start', 'slot_turns_3phase']) {
                if (raw[f]) {
                    const str = raw[f].trim();
                    if (str.startsWith('[')) {
                        try {
                            const parsed = JSON.parse(str);
                            if (!Array.isArray(parsed)) throw new Error();
                            fields[f] = JSON.stringify(parsed);
                        } catch (_) { throw new Error(`${f} has invalid JSON`); }
                    } else if (str.includes(':')) {
                        const pairs = str.split(',').map(s => s.trim()).filter(Boolean).map(p => {
                            const [pitch, turns] = p.split(':').map(x => x.trim());
                            if (!pitch || !turns) throw new Error(`${f} must use Pitch:Turns format (e.g. 1-8:40, 1-10:40)`);
                            return { pitch, turns };
                        });
                        fields[f] = JSON.stringify(pairs);
                    } else {
                        const arr = str.split(/[,\s]+/).filter(Boolean).map(Number);
                        if (arr.some(Number.isNaN)) throw new Error(`${f} must use Pitch:Turns format (e.g. 1-8:40, 1-10:40)`);
                        fields[f] = JSON.stringify(arr.map((t, idx) => ({ pitch: String(idx + 1), turns: String(t) })));
                    }
                }
            }
            for (const f of ['wires_run', 'wires_start', 'wires_3phase']) {
                if (raw[f]) {
                    const str = raw[f].trim();
                    if (str.startsWith('[')) {
                        try {
                            const parsed = JSON.parse(str);
                            if (!Array.isArray(parsed)) throw new Error();
                            fields[f] = JSON.stringify(parsed);
                        } catch (_) { throw new Error(`${f} has invalid JSON`); }
                    } else {
                        const list = str.split(',').map(s => s.trim()).filter(Boolean).map(item => {
                            const [swg, turns, wire_id, wire_od] = item.split(':').map(x => (x || '').trim());
                            if (!swg) throw new Error(`${f} must use SWG:Turns format (e.g. 21.5:40, 22:35)`);
                            return { swg, turns: turns || '', wire_id: wire_id || '', wire_od: wire_od || '' };
                        });
                        fields[f] = JSON.stringify(list);
                    }
                }
            }
            const isStd = raw.IsStandard !== '' ? toBool(raw.IsStandard, false) : undefined;
            if (isStd !== undefined) fields.IsStandard = isStd ? 1 : 0;
            const [[existing]] = await conn.query('SELECT WindingId FROM catalog_windings WHERE VariantId = ? AND Label = ?', [v.VariantId, raw.Label]);
            let id;
            if (existing) {
                await updateRow(conn, 'catalog_windings', 'WindingId', existing.WindingId, fields);
                id = existing.WindingId;
                add('Windings', rowNumber, 'update');
            } else {
                const [[cnt]] = await conn.query('SELECT COUNT(*) c FROM catalog_windings WHERE VariantId = ?', [v.VariantId]);
                if (cnt.c === 0 && fields.IsStandard === undefined) fields.IsStandard = 1;
                id = await insertRow(conn, 'catalog_windings', { VariantId: v.VariantId, Label: raw.Label, ...fields });
                add('Windings', rowNumber, 'create');
            }
            if (fields.IsStandard === 1) {
                if (standardSeen.get(v.VariantId)) throw new Error('More than one standard winding for this variant in the file');
                standardSeen.set(v.VariantId, true);
                await conn.query('UPDATE catalog_windings SET IsStandard = 0 WHERE VariantId = ? AND WindingId <> ?', [v.VariantId, id]);
            }
        } catch (e) {
            const last = results[results.length - 1];
            if (last && last.sheet === 'Windings' && last.row === rowNumber && last.status !== 'error') last.status = 'error', last.message = e.message;
            else add('Windings', rowNumber, 'error', e.message);
        }
    }

    // Parts
    const roleCache = new Map();
    async function roleId(name) {
        const k = name.toLowerCase();
        if (roleCache.has(k)) return roleCache.get(k);
        const [[r]] = await conn.query('SELECT RoleId FROM catalog_part_roles WHERE RoleName = ?', [name]);
        let id = r ? r.RoleId : await insertRow(conn, 'catalog_part_roles', { RoleName: name, SortOrder: 100 });
        roleCache.set(k, id);
        return id;
    }
    for (const { rowNumber, raw } of data.Parts) {
        try {
            need('Parts', raw);
            const m = await findModel(raw.Make, raw.Model);
            if (!m) throw new Error(`Model "${raw.Make} ${raw.Model}" not found`);
            let variantId = null;
            if (raw.VariantCode) {
                const v = await findVariant(raw.Make, raw.Model, raw.VariantCode);
                if (!v) throw new Error(`Variant "${raw.VariantCode}" not found`);
                variantId = v.VariantId;
            }
            let [[part]] = await conn.query('SELECT PartId FROM inventory WHERE PartName = ? AND Make = ? AND Size = ?', [raw.PartName, raw.PartMake || '', raw.PartSize || '']);
            let note = '';
            if (!part) {
                if (!opts.createStubParts) throw new Error(`Inventory item "${raw.PartName}" / "${raw.PartMake}" / "${raw.PartSize}" not found`);
                const pid = await insertRow(conn, 'inventory', { PartName: raw.PartName, Make: raw.PartMake || '', Size: raw.PartSize || '', Notes: 'Needs review (created from catalog import)' });
                part = { PartId: pid };
                note = 'inventory stub created';
            }
            const rid = raw.Role ? await roleId(raw.Role) : null;
            const qty = raw.QtyPerUnit ? Number(raw.QtyPerUnit) : null;
            if (qty !== null && Number.isNaN(qty)) throw new Error('QtyPerUnit must be a number');
            const scope = variantId ? 'VariantId' : 'ModelId';
            const scopeVal = variantId || m.ModelId;
            const [[existing]] = await conn.query(
                `SELECT CatalogPartId FROM catalog_parts WHERE PartId = ? AND ${scope} = ? AND (RoleId <=> ?)`, [part.PartId, scopeVal, rid]);
            if (existing) {
                const f = {};
                if (qty !== null) f.QtyPerUnit = qty;
                if (raw.Notes) f.Notes = raw.Notes;
                await updateRow(conn, 'catalog_parts', 'CatalogPartId', existing.CatalogPartId, f);
                add('Parts', rowNumber, 'update', note);
            } else {
                await insertRow(conn, 'catalog_parts', { PartId: part.PartId, RoleId: rid, [scope]: scopeVal, QtyPerUnit: qty === null ? 1 : qty, Notes: raw.Notes || null });
                add('Parts', rowNumber, 'create', note);
            }
        } catch (e) { add('Parts', rowNumber, 'error', e.message); }
    }

    // Compat
    for (const { rowNumber, raw } of data.Compat) {
        try {
            need('Compat', raw);
            const p = await findVariant(raw.PumpMake, raw.PumpModel, raw.PumpVariantCode);
            const mo = await findVariant(raw.MotorMake, raw.MotorModel, raw.MotorVariantCode);
            if (!p) throw new Error('Pump variant not found');
            if (!mo) throw new Error('Motor variant not found');
            if (p.Kind !== 'PUMP') throw new Error('Pump side must belong to a PUMP model');
            if (mo.Kind !== 'MOTOR') throw new Error('Motor side must belong to a MOTOR model');
            const [[existing]] = await conn.query('SELECT CompatId FROM catalog_compat WHERE PumpVariantId = ? AND MotorVariantId = ?', [p.VariantId, mo.VariantId]);
            if (existing) {
                if (raw.Notes) await updateRow(conn, 'catalog_compat', 'CompatId', existing.CompatId, { Notes: raw.Notes });
                add('Compat', rowNumber, 'update');
            } else {
                await insertRow(conn, 'catalog_compat', { PumpVariantId: p.VariantId, MotorVariantId: mo.VariantId, Notes: raw.Notes || null });
                add('Compat', rowNumber, 'create');
            }
        } catch (e) { add('Compat', rowNumber, 'error', e.message); }
    }

    // Docs
    for (const { rowNumber, raw } of data.Docs) {
        try {
            need('Docs', raw);
            const m = await findModel(raw.Make, raw.Model);
            if (!m) throw new Error(`Model "${raw.Make} ${raw.Model}" not found`);
            let variantId = null;
            if (raw.VariantCode) {
                const v = await findVariant(raw.Make, raw.Model, raw.VariantCode);
                if (!v) throw new Error(`Variant "${raw.VariantCode}" not found`);
                variantId = v.VariantId;
            }
            let docType = 'Other';
            if (raw.DocType) {
                docType = DOC_TYPES.find(t => t.toLowerCase() === raw.DocType.toLowerCase());
                if (!docType) throw new Error(`DocType must be ${DOC_TYPES.join('/')}`);
            }
            const [[existing]] = await conn.query(
                'SELECT DocId FROM catalog_documents WHERE EmbedTag = ? AND (ModelId <=> ?) AND (VariantId <=> ?)',
                [raw.Link, variantId ? null : m.ModelId, variantId]);
            if (existing) {
                await updateRow(conn, 'catalog_documents', 'DocId', existing.DocId, { DocType: docType, Description: raw.Description || null });
                add('Docs', rowNumber, 'update');
            } else {
                await insertRow(conn, 'catalog_documents', {
                    ModelId: variantId ? null : m.ModelId, VariantId: variantId, DocType: docType, EmbedTag: raw.Link,
                    Description: raw.Description || null, CreatedBy: opts.userId || null
                });
                add('Docs', rowNumber, 'create');
            }
        } catch (e) { add('Docs', rowNumber, 'error', e.message); }
    }

    return results;
}

async function processFile(req, commit) {
    const { file, createStubParts } = req.body;
    if (!file) throw httpError(400, 'No file supplied');
    const buffer = Buffer.from(String(file).replace(/^data:.*?;base64,/, ''), 'base64');
    let data;
    try { data = await readWorkbook(buffer); } catch (e) { throw httpError(400, 'Could not read the file. Please upload an .xlsx file based on the template.'); }
    const total = Object.values(data).reduce((a, r) => a + r.length, 0);
    if (!total) throw httpError(400, 'No data rows found. Fill the template sheets and try again.');

    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();
        const results = await runImport(conn, data, { createStubParts: !!createStubParts, userId: req.user && req.user.UserId });
        const errors = results.filter(r => r.status === 'error').length;
        // Validate = dry run (always roll back). Commit only when error-free so the file is applied atomically.
        if (commit && errors === 0) await conn.commit(); else await conn.rollback();
        return {
            committed: commit && errors === 0,
            summary: {
                create: results.filter(r => r.status === 'create').length,
                update: results.filter(r => r.status === 'update').length,
                error: errors
            },
            results
        };
    } catch (e) {
        await conn.rollback();
        throw e;
    } finally {
        conn.release();
    }
}

const validateImport = wrap(async (req, res) => res.json(await processFile(req, false)));
const commitImport = wrap(async (req, res) => {
    const out = await processFile(req, true);
    if (!out.committed) return res.status(422).json({ ...out, message: 'Fix the errors and try again. Nothing was saved.' });
    res.json(out);
});

const importGuide = wrap(async (req, res) => {
    res.json(Object.entries(SHEETS).map(([name, s]) => ({
        sheet: name, required: s.required,
        columns: s.columns.map(c => ({ name: c, required: s.required.includes(c), description: (s.help && s.help[c]) || '' })),
        example: s.example
    })));
});

const downloadTemplate = wrap(async (req, res) => {
    const wb = new ExcelJS.Workbook();
    const info = wb.addWorksheet('Instructions');
    info.columns = [{ width: 110 }];
    [
        'Pump & Motor Catalog bulk import',
        '',
        '1. Fill in the sheets you need (Models, Variants, Windings, Parts, Compat, Docs). Leave unused sheets empty. Do not rename sheets or columns.',
        '2. Rows are linked by name, not by ID: Make + Model (+ VariantCode). Models must exist (in this file or already in the catalog) before variants, etc.',
        '3. Re-uploading updates existing rows (matched by Make+Model, +VariantCode, winding Label, part+role). Blank cells are left unchanged.',
        '4. Parts refer to existing inventory items by PartName + PartMake + PartSize. Tick "create missing inventory items" on upload to create stubs.',
        '5. Upload the file on the Import page. You will see a preview of what will be created/updated and any errors. Nothing is saved until you confirm.',
        '6. If any row has an error, nothing is saved. Fix the rows and upload again.',
        'Hover over a column header for a description. Column details and examples are also shown on the Import page.'
    ].forEach((t, i) => { const r = info.addRow([t]); if (i === 0) r.font = { bold: true, size: 14 }; });

    for (const [name, s] of Object.entries(SHEETS)) {
        const ws = wb.addWorksheet(name);
        ws.addRow(s.columns);
        ws.getRow(1).font = { bold: true };
        s.columns.forEach((c, i) => {
            const cell = ws.getRow(1).getCell(i + 1);
            if (s.required.includes(c)) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFE699' } };
            if (s.help && s.help[c]) cell.note = s.help[c];
            ws.getColumn(i + 1).width = Math.max(14, c.length + 4);
        });
        ws.views = [{ state: 'frozen', ySplit: 1 }];
    }
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="catalog_import_template.xlsx"');
    await wb.xlsx.write(res);
    res.end();
});

module.exports = { validateImport, commitImport, importGuide, downloadTemplate, runImport, readWorkbook };

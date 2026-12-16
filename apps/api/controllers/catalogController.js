const pool = require('../db');

// ---------- helpers ----------
const MODEL_FIELDS = ['Make', 'Model', 'Kind', 'Description', 'IsSellable', 'IsActive'];
const VARIANT_FIELDS = ['VariantCode', 'Hp', 'Kw', 'Phase', 'Voltage', 'Rpm', 'HeadM', 'FlowLpm', 'Stages',
    'OutletSize', 'ImpellerType', 'InventoryPartId', 'ListPrice', 'Notes', 'IsActive'];
const WINDING_FIELDS = ['Label', 'IsStandard', 'hp', 'kw', 'phase', 'slots', 'core_length', 'core_dia', 'connection_type', 'swg_run', 'swg_start',
    'swg_3phase', 'wire_id_run', 'wire_od_run', 'wire_id_start', 'wire_od_start', 'wire_id_3phase', 'wire_od_3phase',
    'turns_run', 'turns_start', 'turns_3phase', 'slot_turns_run', 'slot_turns_start', 'slot_turns_3phase',
    'wires_run', 'wires_start', 'wires_3phase',
    'weight', 'weight_run', 'weight_start', 'notes'];
const JSON_FIELDS = ['slot_turns_run', 'slot_turns_start', 'slot_turns_3phase', 'wires_run', 'wires_start', 'wires_3phase'];
const KINDS = ['PUMPSET', 'PUMP', 'MOTOR'];
const DOC_TYPES = ['Manual', 'Datasheet', 'ExplodedView', 'Other'];

function httpError(status, message) {
    const e = new Error(message);
    e.statusCode = status;
    return e;
}

function wrap(fn) {
    return async (req, res, next) => {
        try {
            await fn(req, res);
        } catch (err) {
            if (err.code === 'ER_DUP_ENTRY') err = httpError(409, 'A record with the same unique key already exists');
            else if (err.code === 'ER_NO_REFERENCED_ROW_2') err = httpError(400, 'Referenced record does not exist');
            else if (err.code === 'ER_ROW_IS_REFERENCED_2') err = httpError(409, 'Record is in use and cannot be deleted');
            next(err);
        }
    };
}

function pick(body, fields) {
    const out = {};
    for (const f of fields) {
        if (body[f] === undefined) continue;
        let v = body[f];
        if (v === '') v = null;
        if (JSON_FIELDS.includes(f) && v !== null && typeof v !== 'string') v = JSON.stringify(v);
        if (typeof v === 'boolean') v = v ? 1 : 0;
        out[f] = v;
    }
    return out;
}

async function insertRow(conn, table, data) {
    const cols = Object.keys(data);
    const [r] = await conn.query(
        `INSERT INTO ${table} (${cols.map(c => `\`${c}\``).join(',')}) VALUES (${cols.map(() => '?').join(',')})`,
        cols.map(c => data[c]));
    return r.insertId;
}

async function updateRow(conn, table, idCol, id, data) {
    const cols = Object.keys(data);
    if (!cols.length) return;
    await conn.query(`UPDATE ${table} SET ${cols.map(c => `\`${c}\` = ?`).join(',')} WHERE ${idCol} = ?`,
        [...cols.map(c => data[c]), id]);
}

async function getVariantWithModel(conn, variantId) {
    const [rows] = await conn.query(
        `SELECT v.*, m.Make, m.Model, m.Kind FROM catalog_variants v
         JOIN catalog_models m ON m.ModelId = v.ModelId WHERE v.VariantId = ?`, [variantId]);
    return rows[0];
}

function parseWinding(w) {
    JSON_FIELDS.forEach(f => {
        if (typeof w[f] === 'string') { try { w[f] = JSON.parse(w[f]); } catch (e) { /* keep */ } }
    });
    return w;
}

async function clearOtherStandard(conn, variantId, keepId) {
    await conn.query('UPDATE catalog_windings SET IsStandard = 0 WHERE VariantId = ? AND WindingId <> ?', [variantId, keepId || 0]);
}

// ---------- models ----------
const listModels = wrap(async (req, res) => {
    const { q, kind, active, make } = req.query;
    const where = [];
    const params = [];
    if (q) {
        where.push(`(m.Make LIKE ? OR m.Model LIKE ? OR EXISTS (SELECT 1 FROM catalog_variants vv WHERE vv.ModelId = m.ModelId AND vv.VariantCode LIKE ?))`);
        params.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    if (kind && KINDS.includes(kind)) { where.push('m.Kind = ?'); params.push(kind); }
    if (make) { where.push('m.Make = ?'); params.push(make); }
    if (active !== undefined && active !== '') { where.push('m.IsActive = ?'); params.push(active === '1' || active === 'true' ? 1 : 0); }
    const [rows] = await pool.query(
        `SELECT m.*, (SELECT COUNT(*) FROM catalog_variants v WHERE v.ModelId = m.ModelId) AS VariantCount
         FROM catalog_models m ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
         ORDER BY m.Make, m.Model`, params);
    res.json(rows);
});

const getModel = wrap(async (req, res) => {
    const id = req.params.id;
    const [[model]] = await pool.query('SELECT * FROM catalog_models WHERE ModelId = ?', [id]);
    if (!model) throw httpError(404, 'Model not found');
    const [variants] = await pool.query(
        `SELECT v.*, (SELECT COUNT(*) FROM catalog_windings w WHERE w.VariantId = v.VariantId) AS WindingCount
         FROM catalog_variants v WHERE v.ModelId = ? ORDER BY v.Hp, v.VariantCode`, [id]);
    const [parts] = await pool.query(
        `SELECT cp.*, i.PartName, i.Make AS PartMake, i.Size AS PartSize, i.Unit, i.QuantityInStock, r.RoleName
         FROM catalog_parts cp JOIN inventory i ON i.PartId = cp.PartId
         LEFT JOIN catalog_part_roles r ON r.RoleId = cp.RoleId
         WHERE cp.ModelId = ? ORDER BY r.SortOrder, i.PartName`, [id]);
    const [documents] = await pool.query('SELECT * FROM catalog_documents WHERE ModelId = ? ORDER BY CreatedAt DESC', [id]);
    res.json({ ...model, variants, parts, documents });
});

const createModel = wrap(async (req, res) => {
    const data = pick(req.body, MODEL_FIELDS);
    if (!data.Make || !data.Model) throw httpError(400, 'Make and Model are required');
    if (!KINDS.includes(data.Kind)) throw httpError(400, `Kind must be one of ${KINDS.join(', ')}`);
    const id = await insertRow(pool, 'catalog_models', data);
    res.status(201).json({ ModelId: id });
});

const updateModel = wrap(async (req, res) => {
    const data = pick(req.body, MODEL_FIELDS);
    if (data.Kind !== undefined && !KINDS.includes(data.Kind)) throw httpError(400, `Kind must be one of ${KINDS.join(', ')}`);
    if (data.Kind) {
        const [[cur]] = await pool.query('SELECT Kind FROM catalog_models WHERE ModelId = ?', [req.params.id]);
        if (cur && cur.Kind !== data.Kind) {
            const [[w]] = await pool.query(
                'SELECT COUNT(*) c FROM catalog_windings w JOIN catalog_variants v ON v.VariantId = w.VariantId WHERE v.ModelId = ?', [req.params.id]);
            if (data.Kind === 'PUMP' && w.c > 0) throw httpError(400, 'Remove the windings before changing the kind to PUMP');
        }
    }
    await updateRow(pool, 'catalog_models', 'ModelId', req.params.id, data);
    res.json({ message: 'Updated' });
});

const deleteModel = wrap(async (req, res) => {
    await pool.query('DELETE FROM catalog_models WHERE ModelId = ?', [req.params.id]);
    res.json({ message: 'Deleted' });
});

// ---------- variants ----------
const getVariant = wrap(async (req, res) => {
    const id = req.params.id;
    const variant = await getVariantWithModel(pool, id);
    if (!variant) throw httpError(404, 'Variant not found');
    const [windings] = await pool.query('SELECT * FROM catalog_windings WHERE VariantId = ? ORDER BY IsStandard DESC, Label', [id]);
    const [parts] = await pool.query(
        `SELECT cp.*, i.PartName, i.Make AS PartMake, i.Size AS PartSize, i.Unit, i.QuantityInStock, r.RoleName,
                (cp.VariantId IS NULL) AS Inherited
         FROM catalog_parts cp JOIN inventory i ON i.PartId = cp.PartId
         LEFT JOIN catalog_part_roles r ON r.RoleId = cp.RoleId
         WHERE cp.VariantId = ? OR cp.ModelId = ?
         ORDER BY r.SortOrder, i.PartName`, [id, variant.ModelId]);
    const [documents] = await pool.query(
        'SELECT * FROM catalog_documents WHERE VariantId = ? OR ModelId = ? ORDER BY CreatedAt DESC', [id, variant.ModelId]);
    // Compatibility: if this is a pump, list motors; if a motor, list pumps.
    const [asPump] = await pool.query(
        `SELECT c.CompatId, c.Notes, v.VariantId, v.VariantCode, v.Hp, v.Phase, m.Make, m.Model, 'MOTOR' AS OtherKind,
                (p.PerformanceId IS NOT NULL) AS HasPerformance
         FROM catalog_compat c JOIN catalog_variants v ON v.VariantId = c.MotorVariantId
         JOIN catalog_models m ON m.ModelId = v.ModelId
         LEFT JOIN catalog_performance p ON p.CompatId = c.CompatId
         WHERE c.PumpVariantId = ?`, [id]);
    const [asMotor] = await pool.query(
        `SELECT c.CompatId, c.Notes, v.VariantId, v.VariantCode, v.Hp, v.Phase, m.Make, m.Model, 'PUMP' AS OtherKind,
                (p.PerformanceId IS NOT NULL) AS HasPerformance
         FROM catalog_compat c JOIN catalog_variants v ON v.VariantId = c.PumpVariantId
         JOIN catalog_models m ON m.ModelId = v.ModelId
         LEFT JOIN catalog_performance p ON p.CompatId = c.CompatId
         WHERE c.MotorVariantId = ?`, [id]);
    res.json({ ...variant, windings: windings.map(parseWinding), parts, documents, compat: [...asPump, ...asMotor] });
});

const createVariant = wrap(async (req, res) => {
    const [[model]] = await pool.query('SELECT ModelId FROM catalog_models WHERE ModelId = ?', [req.params.modelId]);
    if (!model) throw httpError(404, 'Model not found');
    const data = pick(req.body, VARIANT_FIELDS);
    if (!data.VariantCode) throw httpError(400, 'VariantCode is required');
    data.ModelId = req.params.modelId;
    const id = await insertRow(pool, 'catalog_variants', data);
    res.status(201).json({ VariantId: id });
});

const updateVariant = wrap(async (req, res) => {
    const data = pick(req.body, VARIANT_FIELDS);
    if (data.VariantCode !== undefined && !data.VariantCode) throw httpError(400, 'VariantCode is required');
    await updateRow(pool, 'catalog_variants', 'VariantId', req.params.id, data);
    res.json({ message: 'Updated' });
});

const deleteVariant = wrap(async (req, res) => {
    await pool.query('DELETE FROM catalog_variants WHERE VariantId = ?', [req.params.id]);
    res.json({ message: 'Deleted' });
});

// ---------- windings ----------
const createWinding = wrap(async (req, res) => {
    const variant = await getVariantWithModel(pool, req.params.variantId);
    if (!variant) throw httpError(404, 'Variant not found');
    if (variant.Kind === 'PUMP') throw httpError(400, 'Windings can only be added to motor or combined pumpset variants');
    const data = pick(req.body, WINDING_FIELDS);
    if (!data.Label) data.Label = 'Standard';
    if (data.hp === undefined || data.hp === null) data.hp = variant.Hp;
    if (data.kw === undefined || data.kw === null) data.kw = variant.Kw;
    if (data.phase === undefined || data.phase === null) data.phase = variant.Phase;
    data.VariantId = variant.VariantId;
    const [[existing]] = await pool.query('SELECT COUNT(*) c FROM catalog_windings WHERE VariantId = ?', [variant.VariantId]);
    if (existing.c === 0) data.IsStandard = 1; // first winding is standard by default
    const id = await insertRow(pool, 'catalog_windings', data);
    if (data.IsStandard) await clearOtherStandard(pool, variant.VariantId, id);
    res.status(201).json({ WindingId: id });
});

const updateWinding = wrap(async (req, res) => {
    const [[w]] = await pool.query('SELECT VariantId FROM catalog_windings WHERE WindingId = ?', [req.params.id]);
    if (!w) throw httpError(404, 'Winding not found');
    const variant = await getVariantWithModel(pool, w.VariantId);
    const data = pick(req.body, WINDING_FIELDS);
    if (data.Label !== undefined && !data.Label) throw httpError(400, 'Label is required');
    if (variant) {
        if (data.hp === undefined) data.hp = variant.Hp;
        if (data.kw === undefined) data.kw = variant.Kw;
        if (data.phase === undefined) data.phase = variant.Phase;
    }
    await updateRow(pool, 'catalog_windings', 'WindingId', req.params.id, data);
    if (data.IsStandard) await clearOtherStandard(pool, w.VariantId, req.params.id);
    res.json({ message: 'Updated' });
});

const deleteWinding = wrap(async (req, res) => {
    await pool.query('DELETE FROM catalog_windings WHERE WindingId = ?', [req.params.id]);
    res.json({ message: 'Deleted' });
});

// ---------- compatibility ----------
const createCompat = wrap(async (req, res) => {
    const { PumpVariantId, MotorVariantId, Notes } = req.body;
    const pump = await getVariantWithModel(pool, PumpVariantId);
    const motor = await getVariantWithModel(pool, MotorVariantId);
    if (!pump || !motor) throw httpError(400, 'Pump or motor variant not found');
    if (pump.Kind !== 'PUMP') throw httpError(400, 'Pump side must be a variant of a PUMP model');
    if (motor.Kind !== 'MOTOR') throw httpError(400, 'Motor side must be a variant of a MOTOR model');
    const id = await insertRow(pool, 'catalog_compat', { PumpVariantId, MotorVariantId, Notes: Notes || null });
    res.status(201).json({ CompatId: id });
});

const updateCompat = wrap(async (req, res) => {
    await updateRow(pool, 'catalog_compat', 'CompatId', req.params.id, { Notes: req.body.Notes || null });
    res.json({ message: 'Updated' });
});

const deleteCompat = wrap(async (req, res) => {
    await pool.query('DELETE FROM catalog_compat WHERE CompatId = ?', [req.params.id]);
    res.json({ message: 'Deleted' });
});

// Variants of the opposite kind to pick from when adding compatibility
const listCompatCandidates = wrap(async (req, res) => {
    const kind = req.query.kind === 'MOTOR' ? 'MOTOR' : 'PUMP';
    const words = String(req.query.q || '').trim().split(/\s+/).filter(Boolean);
    const where = ['m.Kind = ?'];
    const params = [kind];
    for (const w of words) {
        where.push(`CONCAT_WS(' ', m.Make, m.Model, v.VariantCode, COALESCE(v.Hp, ''), COALESCE(v.Phase, '')) LIKE ?`);
        params.push(`%${w}%`);
    }
    const [rows] = await pool.query(
        `SELECT v.VariantId, v.VariantCode, v.Hp, v.Phase, m.Make, m.Model
         FROM catalog_variants v JOIN catalog_models m ON m.ModelId = v.ModelId
         WHERE ${where.join(' AND ')}
         ORDER BY m.Make, m.Model, v.VariantCode LIMIT 50`, params);
    res.json(rows);
});

// ---------- part roles ----------
const listRoles = wrap(async (req, res) => {
    const [rows] = await pool.query(
        `SELECT r.*, (SELECT COUNT(*) FROM catalog_parts p WHERE p.RoleId = r.RoleId) AS UsageCount
         FROM catalog_part_roles r ORDER BY r.SortOrder, r.RoleName`);
    res.json(rows);
});

const createRole = wrap(async (req, res) => {
    const name = (req.body.RoleName || '').trim();
    if (!name) throw httpError(400, 'RoleName is required');
    const id = await insertRow(pool, 'catalog_part_roles', { RoleName: name, SortOrder: Number(req.body.SortOrder) || 0 });
    res.status(201).json({ RoleId: id });
});

const updateRole = wrap(async (req, res) => {
    const data = {};
    if (req.body.RoleName !== undefined) {
        const name = (req.body.RoleName || '').trim();
        if (!name) throw httpError(400, 'RoleName is required');
        data.RoleName = name;
    }
    if (req.body.SortOrder !== undefined) data.SortOrder = Number(req.body.SortOrder) || 0;
    await updateRow(pool, 'catalog_part_roles', 'RoleId', req.params.id, data);
    res.json({ message: 'Updated' });
});

const deleteRole = wrap(async (req, res) => {
    const [[u]] = await pool.query('SELECT COUNT(*) c FROM catalog_parts WHERE RoleId = ?', [req.params.id]);
    if (u.c > 0) throw httpError(409, `Role is used by ${u.c} part link(s) and cannot be deleted`);
    await pool.query('DELETE FROM catalog_part_roles WHERE RoleId = ?', [req.params.id]);
    res.json({ message: 'Deleted' });
});

// ---------- compatible parts ----------
const createPart = wrap(async (req, res) => {
    const { PartId, RoleId, ModelId, VariantId, QtyPerUnit, Notes } = req.body;
    if (!PartId) throw httpError(400, 'PartId is required');
    if ((!ModelId && !VariantId) || (ModelId && VariantId)) throw httpError(400, 'Provide exactly one of ModelId or VariantId');
    const id = await insertRow(pool, 'catalog_parts', {
        PartId, RoleId: RoleId || null, ModelId: ModelId || null, VariantId: VariantId || null,
        QtyPerUnit: QtyPerUnit === undefined || QtyPerUnit === '' ? 1 : QtyPerUnit, Notes: Notes || null
    });
    res.status(201).json({ CatalogPartId: id });
});

const updatePart = wrap(async (req, res) => {
    const data = {};
    ['RoleId', 'QtyPerUnit', 'Notes'].forEach(f => {
        if (req.body[f] !== undefined) data[f] = req.body[f] === '' ? null : req.body[f];
    });
    await updateRow(pool, 'catalog_parts', 'CatalogPartId', req.params.id, data);
    res.json({ message: 'Updated' });
});

const deletePart = wrap(async (req, res) => {
    await pool.query('DELETE FROM catalog_parts WHERE CatalogPartId = ?', [req.params.id]);
    res.json({ message: 'Deleted' });
});

// Which catalog models/variants an inventory part fits
const getPartFits = wrap(async (req, res) => {
    const [rows] = await pool.query(
        `SELECT cp.CatalogPartId, cp.QtyPerUnit, cp.Notes, r.RoleName,
                m.ModelId, m.Make, m.Model, m.Kind, v.VariantId, v.VariantCode
         FROM catalog_parts cp
         LEFT JOIN catalog_part_roles r ON r.RoleId = cp.RoleId
         LEFT JOIN catalog_variants v ON v.VariantId = cp.VariantId
         JOIN catalog_models m ON m.ModelId = COALESCE(cp.ModelId, v.ModelId)
         WHERE cp.PartId = ? ORDER BY m.Make, m.Model, v.VariantCode`, [req.params.partId]);
    res.json(rows);
});

// ---------- documents ----------
const createDocument = wrap(async (req, res) => {
    const { ModelId, VariantId, DocType, EmbedTag, Description } = req.body;
    if ((!ModelId && !VariantId) || (ModelId && VariantId)) throw httpError(400, 'Provide exactly one of ModelId or VariantId');
    if (!EmbedTag || !String(EmbedTag).trim()) throw httpError(400, 'A link / embed tag is required');
    if (DocType && !DOC_TYPES.includes(DocType)) throw httpError(400, `DocType must be one of ${DOC_TYPES.join(', ')}`);
    const id = await insertRow(pool, 'catalog_documents', {
        ModelId: ModelId || null, VariantId: VariantId || null, DocType: DocType || 'Other',
        EmbedTag: String(EmbedTag).trim(), Description: Description || null, CreatedBy: req.user ? req.user.UserId || null : null
    });
    res.status(201).json({ DocId: id });
});

const deleteDocument = wrap(async (req, res) => {
    await pool.query('DELETE FROM catalog_documents WHERE DocId = ?', [req.params.id]);
    res.json({ message: 'Deleted' });
});

// filter helper data
const listMakes = wrap(async (req, res) => {
    const [rows] = await pool.query('SELECT DISTINCT Make FROM catalog_models ORDER BY Make');
    res.json(rows.map(r => r.Make));
});

// ---------- performance charts ----------
const PERF_FIELDS = ['RatedCurrent', 'MaxCurrent', 'CableSize', 'StartingMethod', 'SellingPrice', 'Notes'];

function parsePerformance(row) {
    if (!row) return null;
    if (typeof row.CurvePoints === 'string') {
        try { row.CurvePoints = JSON.parse(row.CurvePoints); } catch (e) { row.CurvePoints = []; }
    }
    if (!Array.isArray(row.CurvePoints)) row.CurvePoints = [];
    return row;
}

function buildPerfPayload(body) {
    const data = pick(body, PERF_FIELDS);
    let points = [];
    if (Array.isArray(body.CurvePoints)) {
        for (const pt of body.CurvePoints) {
            if (pt === null || pt === undefined) continue;
            const dStr = pt.discharge === undefined || pt.discharge === null ? '' : String(pt.discharge).trim();
            const hStr = pt.head === undefined || pt.head === null ? '' : String(pt.head).trim();
            if (dStr === '' && hStr === '') continue;
            const discharge = Number(dStr);
            const head = Number(hStr);
            if (Number.isNaN(discharge) || Number.isNaN(head)) {
                throw httpError(400, 'Every curve point must have valid numeric discharge (LPM) and head (m)');
            }
            points.push({ discharge, head });
        }
    }
    points.sort((a, b) => a.discharge - b.discharge);
    data.CurvePoints = points.length ? JSON.stringify(points) : null;
    if (points.length) {
        data.MinHeadM = Math.min(...points.map(p => p.head));
        data.MaxHeadM = Math.max(...points.map(p => p.head));
        data.MaxDischargeLpm = Math.max(...points.map(p => p.discharge));
    } else {
        data.MinHeadM = null;
        data.MaxHeadM = null;
        data.MaxDischargeLpm = null;
    }
    return data;
}

const getVariantPerformance = wrap(async (req, res) => {
    const [[row]] = await pool.query('SELECT * FROM catalog_performance WHERE VariantId = ?', [req.params.variantId]);
    res.json(parsePerformance(row));
});

const saveVariantPerformance = wrap(async (req, res) => {
    const variant = await getVariantWithModel(pool, req.params.variantId);
    if (!variant) throw httpError(404, 'Variant not found');
    if (variant.Kind !== 'PUMPSET') throw httpError(400, 'Variant performance is only for combined PUMPSET variants; for pumps/motors attach it to a pairing');
    const data = buildPerfPayload(req.body);
    const [[existing]] = await pool.query('SELECT PerformanceId FROM catalog_performance WHERE VariantId = ?', [variant.VariantId]);
    if (existing) {
        await updateRow(pool, 'catalog_performance', 'PerformanceId', existing.PerformanceId, data);
    } else {
        await insertRow(pool, 'catalog_performance', { VariantId: variant.VariantId, ...data });
    }
    const [[saved]] = await pool.query('SELECT * FROM catalog_performance WHERE VariantId = ?', [variant.VariantId]);
    res.json(parsePerformance(saved));
});

const deleteVariantPerformance = wrap(async (req, res) => {
    await pool.query('DELETE FROM catalog_performance WHERE VariantId = ?', [req.params.variantId]);
    res.json({ message: 'Deleted' });
});

const getCompatPerformance = wrap(async (req, res) => {
    const [[row]] = await pool.query('SELECT * FROM catalog_performance WHERE CompatId = ?', [req.params.compatId]);
    res.json(parsePerformance(row));
});

const saveCompatPerformance = wrap(async (req, res) => {
    const [[compat]] = await pool.query('SELECT CompatId FROM catalog_compat WHERE CompatId = ?', [req.params.compatId]);
    if (!compat) throw httpError(404, 'Pairing not found');
    const data = buildPerfPayload(req.body);
    const [[existing]] = await pool.query('SELECT PerformanceId FROM catalog_performance WHERE CompatId = ?', [compat.CompatId]);
    if (existing) {
        await updateRow(pool, 'catalog_performance', 'PerformanceId', existing.PerformanceId, data);
    } else {
        await insertRow(pool, 'catalog_performance', { CompatId: compat.CompatId, ...data });
    }
    const [[saved]] = await pool.query('SELECT * FROM catalog_performance WHERE CompatId = ?', [compat.CompatId]);
    res.json(parsePerformance(saved));
});

const deleteCompatPerformance = wrap(async (req, res) => {
    await pool.query('DELETE FROM catalog_performance WHERE CompatId = ?', [req.params.compatId]);
    res.json({ message: 'Deleted' });
});

const comparePerformance = wrap(async (req, res) => {
    // 1. Combined pumpsets
    const [pumpsets] = await pool.query(
        `SELECT p.*, v.VariantCode, v.Hp, v.Kw, v.Phase, v.Stages, v.OutletSize, v.ListPrice,
                m.ModelId, m.Make, m.Model
         FROM catalog_performance p
         JOIN catalog_variants v ON v.VariantId = p.VariantId
         JOIN catalog_models m ON m.ModelId = v.ModelId
         WHERE p.VariantId IS NOT NULL AND m.IsActive = 1 AND v.IsActive = 1
         ORDER BY m.Make, m.Model, v.VariantCode`
    );

    // 2. Pump + Motor pairings
    const [combos] = await pool.query(
        `SELECT p.*, c.PumpVariantId, c.MotorVariantId, c.Notes AS CompatNotes,
                pv.VariantCode AS PumpVariantCode, pv.Stages, pv.OutletSize, pv.ListPrice AS PumpListPrice,
                pm.ModelId AS PumpModelId, pm.Make AS PumpMake, pm.Model AS PumpModel,
                mv.VariantCode AS MotorVariantCode, mv.Hp, mv.Kw, mv.Phase, mv.ListPrice AS MotorListPrice,
                mm.ModelId AS MotorModelId, mm.Make AS MotorMake, mm.Model AS MotorModel
         FROM catalog_performance p
         JOIN catalog_compat c ON c.CompatId = p.CompatId
         JOIN catalog_variants pv ON pv.VariantId = c.PumpVariantId
         JOIN catalog_models pm ON pm.ModelId = pv.ModelId
         JOIN catalog_variants mv ON mv.VariantId = c.MotorVariantId
         JOIN catalog_models mm ON mm.ModelId = mv.ModelId
         WHERE p.CompatId IS NOT NULL AND pm.IsActive = 1 AND pv.IsActive = 1 AND mm.IsActive = 1 AND mv.IsActive = 1
         ORDER BY pm.Make, pm.Model, pv.VariantCode, mm.Make, mm.Model, mv.VariantCode`
    );

    const unified = [
        ...pumpsets.map(r => {
            const p = parsePerformance(r);
            return {
                PerformanceId: p.PerformanceId,
                Type: 'PUMPSET',
                VariantId: p.VariantId,
                CompatId: null,
                ModelId: p.ModelId,
                Title: `${p.Make} ${p.Model} / ${p.VariantCode}`,
                Subtitle: 'Combined pumpset',
                Make: p.Make,
                Hp: p.Hp !== null ? Number(p.Hp) : null,
                Kw: p.Kw !== null ? Number(p.Kw) : null,
                Phase: p.Phase,
                Stages: p.Stages,
                OutletSize: p.OutletSize,
                RatedCurrent: p.RatedCurrent !== null ? Number(p.RatedCurrent) : null,
                MaxCurrent: p.MaxCurrent !== null ? Number(p.MaxCurrent) : null,
                CableSize: p.CableSize,
                StartingMethod: p.StartingMethod,
                SellingPrice: p.SellingPrice !== null ? Number(p.SellingPrice) : null,
                MinHeadM: p.MinHeadM !== null ? Number(p.MinHeadM) : null,
                MaxHeadM: p.MaxHeadM !== null ? Number(p.MaxHeadM) : null,
                MaxDischargeLpm: p.MaxDischargeLpm !== null ? Number(p.MaxDischargeLpm) : null,
                CurvePoints: p.CurvePoints,
                Notes: p.Notes
            };
        }),
        ...combos.map(r => {
            const p = parsePerformance(r);
            return {
                PerformanceId: p.PerformanceId,
                Type: 'COMBO',
                VariantId: p.PumpVariantId,
                MotorVariantId: p.MotorVariantId,
                CompatId: p.CompatId,
                ModelId: p.PumpModelId,
                Title: `${p.PumpMake} ${p.PumpModel} (${p.PumpVariantCode}) + ${p.MotorMake} ${p.MotorModel} (${p.MotorVariantCode})`,
                Subtitle: 'Pump + Motor pair',
                Make: p.PumpMake === p.MotorMake ? p.PumpMake : `${p.PumpMake} / ${p.MotorMake}`,
                PumpMake: p.PumpMake,
                MotorMake: p.MotorMake,
                Hp: p.Hp !== null ? Number(p.Hp) : null,
                Kw: p.Kw !== null ? Number(p.Kw) : null,
                Phase: p.Phase,
                Stages: p.Stages,
                OutletSize: p.OutletSize,
                RatedCurrent: p.RatedCurrent !== null ? Number(p.RatedCurrent) : null,
                MaxCurrent: p.MaxCurrent !== null ? Number(p.MaxCurrent) : null,
                CableSize: p.CableSize,
                StartingMethod: p.StartingMethod,
                SellingPrice: p.SellingPrice !== null ? Number(p.SellingPrice) : null,
                MinHeadM: p.MinHeadM !== null ? Number(p.MinHeadM) : null,
                MaxHeadM: p.MaxHeadM !== null ? Number(p.MaxHeadM) : null,
                MaxDischargeLpm: p.MaxDischargeLpm !== null ? Number(p.MaxDischargeLpm) : null,
                CurvePoints: p.CurvePoints,
                Notes: p.Notes || p.CompatNotes
            };
        })
    ];

    res.json(unified);
});

module.exports = {
    MODEL_FIELDS, VARIANT_FIELDS, WINDING_FIELDS, KINDS, DOC_TYPES, JSON_FIELDS,
    httpError, wrap, insertRow, updateRow,
    listModels, getModel, createModel, updateModel, deleteModel,
    getVariant, createVariant, updateVariant, deleteVariant,
    createWinding, updateWinding, deleteWinding,
    createCompat, updateCompat, deleteCompat, listCompatCandidates,
    listRoles, createRole, updateRole, deleteRole,
    createPart, updatePart, deletePart, getPartFits,
    createDocument, deleteDocument, listMakes,
    getVariantPerformance, saveVariantPerformance, deleteVariantPerformance,
    getCompatPerformance, saveCompatPerformance, deleteCompatPerformance,
    comparePerformance
};

/**
 * Application-level replacements for the MySQL triggers dropped in the TiDB
 * migration (TiDB does not support triggers).
 */
const crypto = require('crypto');

// Replaces trg_before_asset_insert: PUMP-YYMM-NNNN
function generateInternalTag() {
    const d = new Date();
    const yymm = String(d.getFullYear()).slice(-2) + String(d.getMonth() + 1).padStart(2, '0');
    const rnd = String(crypto.randomInt(0, 10000)).padStart(4, '0');
    return `PUMP-${yymm}-${rnd}`;
}

// Replaces trg_after_status_update.
// Updates servicerequest and writes a servicerequest_history row if Status changed.
// `db` may be a pool or a connection (pass a transaction connection when available).
async function updateServiceRequestWithHistory(db, jobNumber, updateData) {
    const [rows] = await db.query(
        'SELECT Status FROM servicerequest WHERE JobNumber = ?' + (db.beginTransaction ? ' FOR UPDATE' : ''),
        [jobNumber]
    );
    const oldStatus = rows.length ? rows[0].Status : null;

    const fields = Object.keys(updateData).map((f) => `${f} = ?`);
    if (fields.length > 0) {
        await db.query(
            `UPDATE servicerequest SET ${fields.join(', ')} WHERE JobNumber = ?`,
            [...Object.values(updateData), jobNumber]
        );
    }

    const newStatus = updateData.Status;
    if (rows.length && newStatus !== undefined && oldStatus !== newStatus) {
        await db.query(
            `INSERT INTO servicerequest_history (JobNumber, StatusFrom, StatusTo, ChangeComments)
             VALUES (?, ?, ?, ?)`,
            [jobNumber, oldStatus, newStatus, `Status updated from ${oldStatus} to ${newStatus}`]
        );
    }
}

module.exports = { generateInternalTag, updateServiceRequestWithHistory };

/**
 * Builds a dynamic SQL WHERE clause and parameters from query filters.
 * @param {Object} query - The request query object.
 * @param {Array<string>} searchableFields - List of columns to apply text search on.
 * @returns {Object} Object containing { sql, params }.
 */
function buildSearchFilters(query, searchableFields = []) {
    let sqlParts = [];
    let params = [];

    // General Text Search (case-insensitive across both MySQL and TiDB utf8mb4_bin, supports multi-word queries)
    if (query.search && searchableFields.length > 0) {
        const words = String(query.search).trim().split(/\s+/).filter(Boolean);
        for (const word of words) {
            const searchTerm = `%${word.toLowerCase()}%`;
            const searchConditions = searchableFields.map(field => `LOWER(${field}) LIKE ?`).join(' OR ');
            sqlParts.push(`(${searchConditions})`);
            searchableFields.forEach(() => params.push(searchTerm));
        }
    }

    // Exact Match Filters (e.g. status=Open)
    // We explicitly exclude reserved keys like page, limit, search, sortBy, sortOrder
    const reservedKeys = ['page', 'limit', 'search', 'sortBy', 'sortOrder', 'hideSensitive', 'customerId', 'organizationId', 'path'];

    const columnAliasMap = {
        status: 'sr.Status',
        jobnumber: 'sr.JobNumber',
        internaltag: 'a.InternalTag',
        brand: 'a.Brand',
        assettype: 'a.AssetType',
        customername: 'c.CustomerName',
    };

    Object.keys(query).forEach(key => {
        if (!reservedKeys.includes(key)) {
            // Basic SQL injection prevention
            if (/^[a-zA-Z0-9_]+$/.test(key)) {
                // Determine table alias for common fields (case-insensitive) to avoid ambiguity
                const column = columnAliasMap[key.toLowerCase()] || key;

                sqlParts.push(`${column} = ?`);
                params.push(query[key]);
            }
        }
    });

    // Explicitly handle customerId if present (common filter)
    if (query.customerId) {
        sqlParts.push(`sr.CustomerId = ?`);
        params.push(query.customerId);
    }

    // Explicitly handle organizationId if present
    if (query.organizationId) {
        sqlParts.push(`c.OrganizationId = ?`);
        params.push(query.organizationId);
    }

    const sql = sqlParts.length > 0 ? `WHERE ${sqlParts.join(' AND ')}` : '';

    return { sql, params };
}

module.exports = {
    buildSearchFilters
};

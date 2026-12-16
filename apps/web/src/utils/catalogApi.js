const apiUrl = import.meta.env.VITE_API_URL || '';

export const isCatalogAdmin = () => {
    const role = localStorage.getItem('role');
    return role === 'Admin' || role === 'Owner';
};

export async function catalogApi(path, { method = 'GET', body } = {}) {
    const res = await fetch(`${apiUrl}/catalog${path}`, {
        method,
        headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
            ...(body !== undefined ? { 'Content-Type': 'application/json' } : {})
        },
        body: body !== undefined ? JSON.stringify(body) : undefined
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        const err = new Error((data.error && (data.error.message || data.error)) || data.message || 'Request failed');
        err.data = data;
        throw err;
    }
    return data;
}

export async function downloadTemplate() {
    const res = await fetch(`${apiUrl}/catalog/import/template`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    if (!res.ok) throw new Error('Could not download template');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'catalog_import_template.xlsx';
    a.click();
    URL.revokeObjectURL(url);
}

export const KIND_LABELS = { PUMPSET: 'Combined pumpset', PUMP: 'Pump', MOTOR: 'Motor' };

// Search inventory items (used by part pickers)
export async function searchInventory(search) {
    const res = await fetch(`${apiUrl}/inventory?search=${encodeURIComponent(search)}&limit=15&page=1`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    const data = await res.json().catch(() => ({}));
    return Array.isArray(data) ? data : (data.data || []);
}

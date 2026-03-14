import { icons } from '../../utils/icons.js';

// Contains templates that might be specific to admin dashboard parts (though currently most are in renderers.js)
// So we can stick static things here if needed.
export function getCategoryFormTemplate(category = null) {
  const isEdit = !!category;
  return `
    <form id="admin-category-form" class="space-y-4 text-left">
      <div>
        <label class="block text-xs font-black text-gray-500 uppercase tracking-widest mb-1">Name</label>
        <input type="text" name="name" value="${(category && category.name) || ''}" placeholder="e.g. Vegetables" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 font-bold text-sm" required />
      </div>
      <div>
        <label class="block text-xs font-black text-gray-500 uppercase tracking-widest mb-1">Slug</label>
        <input type="text" name="slug" value="${(category && category.slug) || ''}" placeholder="e.g. vegetables" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 font-bold text-sm" required ${isEdit ? 'readonly' : ''} />
      </div>
      <div>
        <label class="block text-xs font-black text-gray-500 uppercase tracking-widest mb-1">Description (optional)</label>
        <textarea name="description" rows="2" placeholder="Short description" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 font-bold text-sm">${(category && category.description) || ''}</textarea>
      </div>
    </form>
  `;
}

export function getNoUnassignedQueueTemplate() {
    return '<tr><td class="py-4 px-3 text-xs text-gray-400 font-bold uppercase tracking-widest" colspan="3">No unassigned deliveries</td></tr>';
}

export function getNoReturnsQueueTemplate() {
    return '<tr><td class="py-4 px-3 text-xs text-gray-400 font-bold uppercase tracking-widest" colspan="4">No open return requests</td></tr>';
}

export function getVoucherFormTemplate(voucher = null) {
  const isEdit = !!voucher;
  return `
    <form id="admin-voucher-form" class="space-y-4 text-left">
      <div>
        <label class="block text-xs font-black text-gray-500 uppercase tracking-widest mb-1">Code</label>
        <input type="text" name="code" value="${(voucher && voucher.code) || ''}" placeholder="SAVE10" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 font-bold text-sm" ${isEdit ? 'readonly' : ''} required />
      </div>
      <div>
        <label class="block text-xs font-black text-gray-500 uppercase tracking-widest mb-1">Type</label>
        <select name="type" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 font-bold text-sm" required>
          <option value="percentage" ${(voucher && voucher.type) === 'percentage' ? 'selected' : ''}>Percentage</option>
          <option value="fixed_amount" ${(voucher && voucher.type) === 'fixed_amount' ? 'selected' : ''}>Fixed amount</option>
        </select>
      </div>
      <div>
        <label class="block text-xs font-black text-gray-500 uppercase tracking-widest mb-1">Value</label>
        <input type="number" name="value" step="0.01" min="0" value="${(voucher && voucher.value) ?? ''}" placeholder="${(voucher && voucher.type) === 'percentage' ? '10' : '50'}" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 font-bold text-sm" required />
      </div>
      <div>
        <label class="block text-xs font-black text-gray-500 uppercase tracking-widest mb-1">Min order amount (₹)</label>
        <input type="number" name="minOrderAmount" step="0.01" min="0" value="${(voucher && voucher.minOrderAmount != null) ? voucher.minOrderAmount : ''}" placeholder="Optional" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 font-bold text-sm" />
      </div>
      <div>
        <label class="block text-xs font-black text-gray-500 uppercase tracking-widest mb-1">Max uses</label>
        <input type="number" name="maxUses" min="0" value="${(voucher && voucher.maxUses != null) ? voucher.maxUses : ''}" placeholder="Optional" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 font-bold text-sm" />
      </div>
      <div>
        <label class="block text-xs font-black text-gray-500 uppercase tracking-widest mb-1">Valid from</label>
        <input type="datetime-local" name="validFrom" value="${voucher && voucher.validFrom ? new Date(voucher.validFrom).toISOString().slice(0, 16) : ''}" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 font-bold text-sm" required />
      </div>
      <div>
        <label class="block text-xs font-black text-gray-500 uppercase tracking-widest mb-1">Valid to</label>
        <input type="datetime-local" name="validTo" value="${voucher && voucher.validTo ? new Date(voucher.validTo).toISOString().slice(0, 16) : ''}" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 font-bold text-sm" required />
      </div>
      ${isEdit ? `
      <div class="flex items-center gap-2">
        <input type="checkbox" name="isActive" id="voucher-isActive" ${voucher && voucher.isActive ? 'checked' : ''} />
        <label for="voucher-isActive" class="text-xs font-bold text-gray-600">Active</label>
      </div>
      ` : ''}
    </form>
  `;
}

export function getVoucherTableRows(vouchers, emptyMessage = 'No platform vouchers yet. Create one above.') {
  if (!vouchers || vouchers.length === 0) {
    return `<tr><td class="py-4 px-4 text-xs text-gray-400 font-bold uppercase tracking-widest" colspan="8">${emptyMessage}</td></tr>`;
  }
  return vouchers.map((v) => {
    const validFrom = v.validFrom ? new Date(v.validFrom).toLocaleDateString() : '—';
    const validTo = v.validTo ? new Date(v.validTo).toLocaleDateString() : '—';
    const uses = v.maxUses != null ? `${v.usedCount || 0}/${v.maxUses}` : (v.usedCount || 0);
    const status = v.isActive ? 'Active' : 'Inactive';
    return `
      <tr class="border-b border-gray-50 hover:bg-gray-50/50">
        <td class="py-4 px-4 font-bold text-gray-900">${v.code}</td>
        <td class="py-4 px-4 text-xs font-bold uppercase">${v.type === 'percentage' ? '%' : '₹'}</td>
        <td class="py-4 px-4">${v.type === 'percentage' ? v.value + '%' : '₹' + v.value}</td>
        <td class="py-4 px-4 text-gray-600">${v.minOrderAmount != null ? '₹' + v.minOrderAmount : '—'}</td>
        <td class="py-4 px-4">${uses}</td>
        <td class="py-4 px-4 text-xs text-gray-500">${validFrom} – ${validTo}</td>
        <td class="py-4 px-4"><span class="text-[10px] font-black uppercase px-2 py-0.5 rounded ${v.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}">${status}</span></td>
        <td class="py-4 px-4">
          <button type="button" class="voucher-edit btn-ghost p-2 rounded-lg hover:bg-gray-100" data-id="${v.id}" title="Edit">${icons.pencil}</button>
          <button type="button" class="voucher-deactivate btn-ghost p-2 rounded-lg hover:bg-red-50 text-gray-500" data-id="${v.id}" data-active="${v.isActive}" title="${v.isActive ? 'Deactivate' : 'Activate'}">${v.isActive ? 'Off' : 'On'}</button>
          <button type="button" class="voucher-delete btn-ghost p-2 rounded-lg hover:bg-red-50 text-red-600" data-id="${v.id}" title="Delete">${icons.trash}</button>
        </td>
      </tr>
    `;
  }).join('');
}

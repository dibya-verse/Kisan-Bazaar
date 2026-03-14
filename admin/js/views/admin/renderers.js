import { getImageSrc } from '../../api.js';
import { icons } from '../../utils/icons.js';

export function getStatusColor(status) {
  switch (status) {
    case 'delivered':
      return 'bg-green-100 text-green-700';
    case 'pending':
      return 'bg-yellow-100 text-yellow-700';
    case 'accepted':
      return 'bg-blue-100 text-blue-700';
    case 'dispatched':
      return 'bg-indigo-100 text-indigo-700';
    case 'cancelled':
      return 'bg-red-100 text-red-700';
    case 'requested':
      return 'bg-amber-100 text-amber-700';
    case 'approved':
      return 'bg-blue-100 text-blue-700';
    case 'rejected':
      return 'bg-red-100 text-red-700';
    case 'completed':
      return 'bg-green-100 text-green-700';
    default:
      return 'bg-gray-100 text-gray-700';
  }
}

export function renderOrdersRows(orders = []) {
  return orders
    .slice(0, 10)
    .map(
      (o) => `
      <tr class="border-b border-gray-50 hover:bg-gray-50 transition-colors">
        <td class="py-4 px-4 font-bold">#${o.id.slice(-6).toUpperCase()}</td>
        <td class="py-4 px-4 text-sm">${o.user?.firstName || 'Guest'}</td>
        <td class="py-4 px-4 font-black">₹${o.total}</td>
        <td class="py-4 px-4">
          <span class="px-2 py-1 rounded-full text-[10px] font-black uppercase tracking-tight ${getStatusColor(o.status)}">${o.status}</span>
        </td>
      </tr>
    `,
    )
    .join('');
}

export function renderCategoryCards(categories = []) {
  return (
    categories
      .map(
        (c) => `
      <div class="bg-gray-50 p-6 rounded-3xl border border-gray-100 flex flex-col items-center gap-4 group hover:bg-white hover:border-green-200 transition-all cursor-pointer">
        <div class="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">${icons.grid}</div>
        <div class="text-center">
          <h4 class="font-black text-gray-900 text-sm">${c.name}</h4>
          <p class="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">Category</p>
        </div>
      </div>
    `,
      )
      .join('') +
    `
    <button type="button" id="admin-add-category" class="bg-white border-2 border-dashed border-gray-100 rounded-3xl flex flex-col items-center justify-center gap-2 text-gray-400 hover:border-green-500 hover:text-green-500 transition-all cursor-pointer min-h-[140px]">
      <span class="w-8 h-8">${icons.plus}</span>
      <span class="text-[10px] font-black uppercase tracking-widest">Add Category</span>
    </button>
  `
  );
}

export function renderProductsRows(products = []) {
  return products
    .slice(0, 10)
    .map(
      (p) => `
      <tr class="border-b border-gray-50 hover:bg-gray-50 transition-colors">
        <td class="py-4 px-4">
          <div class="flex items-center gap-3">
            <img src="${getImageSrc(p.imageUrl)}" class="w-8 h-8 rounded-lg object-cover border border-gray-100"/>
            <span class="font-bold text-sm">${p.name}</span>
          </div>
        </td>
        <td class="py-4 px-4 text-sm text-gray-500">${p.category?.name || 'Produce'}</td>
        <td class="py-4 px-4 font-black">₹${p.price}</td>
        <td class="py-4 px-4 text-sm font-bold ${p.stock < 10 ? 'text-orange-500' : 'text-gray-900'}">${p.stock}</td>
      </tr>
    `,
    )
    .join('');
}

export function renderUnassignedRows(orders = []) {
  return orders
    .map(
      (o) => `
      <tr class="border-b border-gray-50 hover:bg-gray-50 transition-colors">
        <td class="py-3 px-3 font-bold text-xs">#${o.id.slice(-6).toUpperCase()}</td>
        <td class="py-3 px-3 text-xs">${o.user?.firstName || 'Customer'}</td>
        <td class="py-3 px-3 text-xs">
          <span class="px-2 py-1 rounded-full text-[10px] font-black uppercase ${getStatusColor(o.status)}">${o.status}</span>
        </td>
      </tr>
    `,
    )
    .join('');
}

export function renderReturnRows(returns = []) {
  return returns
    .map(
      (r) => `
      <tr class="border-b border-gray-50 hover:bg-gray-50 transition-colors">
        <td class="py-3 px-3 font-bold text-xs">#${r.order?.id?.slice(-6)?.toUpperCase() || 'NA'}</td>
        <td class="py-3 px-3 text-xs">${r.reason}</td>
        <td class="py-3 px-3 text-xs">
          <span class="px-2 py-1 rounded-full text-[10px] font-black uppercase ${getStatusColor(r.status)}">${r.status}</span>
        </td>
        <td class="py-3 px-3 text-right">
          ${r.status === 'requested' ? `<button type="button" class="admin-return-approve text-[10px] font-black uppercase tracking-widest text-blue-600 hover:underline border-none bg-transparent cursor-pointer" data-id="${r.id}">Approve</button>` : ''}
        </td>
      </tr>
    `,
    )
    .join('');
}

import { icons } from '../../utils/icons.js';

export function getAccessDeniedTemplate() {
  return `
    <div class="p-12 text-center">
      <h2 class="text-2xl font-black text-gray-900">Access Denied</h2>
      <p class="text-gray-400 mt-2">Delivery assistant role required.</p>
      <button type="button" id="delivery-return-home" class="mt-6 bg-green-600 text-white px-8 py-3 rounded-xl font-bold cursor-pointer">Return Home</button>
    </div>
  `;
}

export function getDeliveryCardTemplate(order, assignmentStatus, statusLabel) {
  const customer = order.client || order.user || {};
  const addressStr = order.shippingAddress ? [order.shippingAddress.addressLine, order.shippingAddress.city, order.shippingAddress.state, order.shippingAddress.pincode].filter(Boolean).join(', ') : (customer.location || 'See order manifest');
  const isUnassigned = assignmentStatus === 'unassigned';
  const primaryBtnClass = isUnassigned ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'bg-gray-900 text-white hover:bg-black';
  const primaryBtnText = isUnassigned ? 'Awaiting Assignment' : assignmentStatus === 'assigned' ? 'Accept Package' : assignmentStatus === 'accepted' ? 'Mark Out For Delivery' : 'Complete Delivery';
  const showSecondary = assignmentStatus !== 'out_for_delivery' && assignmentStatus !== 'delivered' && assignmentStatus !== 'unassigned';

  const callBtn = `<a href="tel:${customer.phone || ''}" class="w-10 h-10 flex items-center justify-center bg-gray-100 text-gray-700 rounded-xl hover:bg-green-100 hover:text-green-700 transition" title="Call Customer"><span class="inline-flex [&_svg]:w-5 [&_svg]:h-5">${icons.phone}</span></a>`;
  const mapBtn = `<a href="https://maps.google.com/?q=${encodeURIComponent(addressStr)}" target="_blank" rel="noopener" class="w-10 h-10 flex items-center justify-center bg-gray-100 text-gray-700 rounded-xl hover:bg-blue-100 hover:text-blue-700 transition" title="Navigate"><span class="inline-flex [&_svg]:w-5 [&_svg]:h-5">${icons.mapPin}</span></a>`;

  return `
      <div class="absolute top-0 right-0 p-6">
         <span class="bg-indigo-50 text-indigo-600 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border border-indigo-100/50">${statusLabel}</span>
      </div>
      <div class="mb-6 mt-4">
        <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1 fade-in">Route Identifier</p>
        <h4 class="text-xl font-black text-gray-900 leading-none">#${order.id.slice(-6).toUpperCase()}</h4>
      </div>
      
      <div class="space-y-3 flex-1 min-h-0">
        <div class="flex items-center gap-4 p-4 bg-gray-50/80 rounded-2xl border border-gray-100/50">
          <span class="w-10 h-10 flex items-center justify-center bg-white text-green-600 rounded-xl shadow-sm flex-shrink-0 [&_svg]:w-5 [&_svg]:h-5">${icons.user}</span>
          <div class="flex-1 min-w-0">
            <p class="text-xs font-black text-gray-900 truncate">${customer.firstName || 'User'} ${customer.lastName || ''}</p>
            <p class="text-[10px] text-gray-500 font-bold mt-0.5 tracking-tight">${customer.phone || 'No phone'}</p>
          </div>
          ${callBtn}
        </div>
        <div class="flex items-center gap-4 p-4 bg-gray-50/80 rounded-2xl border border-gray-100/50">
          <span class="w-10 h-10 flex items-center justify-center text-blue-600 rounded-xl bg-white shadow-sm flex-shrink-0 [&_svg]:w-5 [&_svg]:h-5">${icons.mapPin}</span>
          <div class="flex-1 min-w-0">
            <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-0.5">Destination</p>
            <p class="text-[11px] text-gray-700 font-bold leading-relaxed truncate">${addressStr}</p>
          </div>
          ${mapBtn}
        </div>
      </div>

      <div class="space-y-2 mt-auto pt-4 flex-shrink-0">
        <button type="button" class="verify-btn primary-action w-full ${primaryBtnClass} py-4 rounded-xl font-black text-xs uppercase tracking-widest shadow-lg transition-all flex items-center justify-center gap-3" data-id="${order.id}" data-status="${assignmentStatus}" ${isUnassigned ? 'disabled' : ''}>
          ${primaryBtnText}
        </button>
        ${showSecondary ? `<button type="button" class="secondary-action w-full bg-gray-50 text-gray-700 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-gray-100 transition-all border-none cursor-pointer mt-2" data-id="${order.id}">Mark Out For Delivery</button>` : ''}
      </div>
  `;
}

export function getEmptyDeliveriesTemplate() {
  return `
    <div class="col-span-full py-32 text-center bg-white border-2 border-dashed border-gray-100 rounded-[3rem]">
      <h3 class="text-xl font-black text-gray-900">No pending deliveries</h3>
      <p class="text-gray-400 mt-2 font-bold uppercase text-[10px] tracking-widest">All orders have been fulfilled.</p>
    </div>
  `;
}
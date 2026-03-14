import { icons } from '../../utils/icons.js';
import { getImageSrc } from '../../api.js';

// ── Helpers ──────────────────────────────────────────────────────────────────

const STATUS_LABEL = {
  pending:          'Pending',
  accepted:         'Accepted',
  dispatched:       'Dispatched',
  out_for_delivery: 'Out for Delivery',
  delivered:        'Delivered',
  cancelled:        'Cancelled',
};

const STATUS_COLOR = {
  pending:          'bg-yellow-50 text-yellow-700',
  accepted:         'bg-blue-50 text-blue-700',
  dispatched:       'bg-purple-50 text-purple-700',
  out_for_delivery: 'bg-orange-50 text-orange-700',
  delivered:        'bg-green-50 text-green-700',
  cancelled:        'bg-red-50 text-red-600',
};

// ── Orders Page Layout ─────────────────────────────────────────────────────

export function getOrdersLayoutTemplate(statusFilter = '') {
  const tabClass = (status) =>
    statusFilter === status
      ? 'bg-gray-900 text-white'
      : 'bg-white text-gray-400 hover:text-gray-900 hover:bg-gray-50';

  return `
    <div class="min-h-screen bg-gray-50 pt-32 pb-12 px-6">
      <div class="max-w-5xl mx-auto">
        <header class="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12">
          <div>
            <h1 class="text-5xl font-black text-gray-900 tracking-tighter">Your Orders</h1>
            <p class="text-gray-400 font-bold text-sm uppercase tracking-widest mt-3">Complete farm-to-table journey history.</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button class="order-tab px-5 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all cursor-pointer border-none ${tabClass('')}" data-status="">All</button>
            <button class="order-tab px-5 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all cursor-pointer border-none ${tabClass('pending')}" data-status="pending">Pending</button>
            <button class="order-tab px-5 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all cursor-pointer border-none ${tabClass('dispatched')}" data-status="dispatched">Dispatched</button>
            <button class="order-tab px-5 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all cursor-pointer border-none ${tabClass('delivered')}" data-status="delivered">Delivered</button>
            <button class="order-tab px-5 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all cursor-pointer border-none ${tabClass('cancelled')}" data-status="cancelled">Cancelled</button>
          </div>
        </header>

        <div id="auth-required" class="hidden text-center py-32 bg-white rounded-[3rem] border border-gray-100">
          <div class="flex flex-col items-center">
            <div class="w-20 h-20 bg-gray-50 text-gray-300 rounded-full flex items-center justify-center mb-6 [&_svg]:w-10 [&_svg]:h-10">${icons.lock}</div>
            <h3 class="text-2xl font-black text-gray-900">Private History</h3>
            <p class="text-gray-500 font-medium mb-8">Login to view your orders.</p>
            <button type="button" class="orders-nav-login bg-gray-900 text-white px-10 py-4 rounded-2xl font-black text-sm uppercase tracking-widest cursor-pointer border-none">Sign In</button>
          </div>
        </div>

        <div id="orders-loading" class="text-center py-20 hidden">
          <div class="w-10 h-10 border-4 border-gray-100 border-t-green-600 rounded-full animate-spin mx-auto"></div>
        </div>

        <div id="orders-list" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"></div>

        <div id="orders-empty" class="hidden text-center py-32 bg-white rounded-[3rem] border border-dashed border-gray-200">
          <div class="flex flex-col items-center">
            <div class="w-20 h-20 bg-gray-50 text-gray-200 rounded-full flex items-center justify-center mb-6">${icons.cart}</div>
            <h3 class="text-2xl font-black text-gray-900">No orders here</h3>
            <p class="text-gray-400 font-bold text-xs uppercase tracking-widest mt-2">Time to fill up your basket with fresh produce!</p>
            <button type="button" class="orders-nav-browse bg-green-600 text-white mt-10 px-8 py-4 rounded-[1.5rem] font-black text-sm shadow-xl shadow-green-600/10 transition-all cursor-pointer border-none">Start Shopping</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ── Order Card ─────────────────────────────────────────────────────────────

export function getOrderCardTemplate(order) {
  const statusColor = STATUS_COLOR[order.status] || 'bg-gray-50 text-gray-600';
  const statusLabel = STATUS_LABEL[order.status] || order.status;
  const itemsLabel = (order.items || []).map(i => i.product?.name || 'Item').join(', ');

  // Consumer: invoice available from accepted onwards
  const INVOICE_STATES = ['accepted', 'dispatched', 'out_for_delivery', 'delivered'];
  const hasInvoice = INVOICE_STATES.includes(order.status);
  const isCancelled = order.status === 'cancelled';

  return `
    <div class="flex justify-between items-start mb-6">
      <div>
        <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Ref: #${String(order.id).slice(-6).toUpperCase()}</p>
        <p class="text-xs font-bold text-gray-500 mt-1">${new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</p>
      </div>
      <span class="${statusColor} px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-tight">${statusLabel}</span>
    </div>
    <div class="mb-6">
      <h4 class="text-sm font-black text-gray-900 leading-tight line-clamp-1">${itemsLabel}</h4>
      <div class="flex items-center gap-3 mt-3">
        <span class="text-xs font-black text-gray-900">₹${Number(order.total).toFixed(2)}</span>
        <span class="w-1 h-1 rounded-full bg-gray-200"></span>
        <span class="text-[10px] font-bold text-gray-400 uppercase tracking-widest">${order.items.length} ${order.items.length === 1 ? 'Item' : 'Items'}</span>
        ${order.orderType && order.orderType !== 'delivery' ? `<span class="w-1 h-1 rounded-full bg-gray-200"></span><span class="text-[10px] font-bold text-blue-400 uppercase tracking-widest">${order.orderType}</span>` : ''}
      </div>
    </div>
    <div class="flex gap-2">
      <button class="flex-1 bg-gray-50 text-gray-900 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-gray-900 hover:text-white transition-all view-btn">View Detail</button>
      ${hasInvoice && !isCancelled ? `<button type="button" class="p-3 bg-gray-50 text-gray-500 rounded-xl hover:bg-green-600 hover:text-white transition-all inv-btn" title="Download Invoice">${icons.document || '📄'}</button>` : ''}
    </div>
  `;
}

// ── Order Detail Modal Shell ────────────────────────────────────────────────

export function getOrderDetailModalLayout() {
  return `
    <div class="bg-white rounded-[2.5rem] w-full max-w-2xl sm:max-w-3xl max-h-[90vh] min-h-0 flex flex-col shadow-2xl slide-up relative">
      <button class="absolute top-6 right-6 z-20 p-2 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors close-modal">${icons.x}</button>
      <div class="p-6 sm:p-8 pb-12 overflow-y-auto flex-1 min-h-0">
        <div class="flex justify-between items-center mb-10 pr-12">
          <h2 class="text-2xl font-black text-gray-900 tracking-tight">Order Detail</h2>
        </div>
        <div id="order-detail-loading" class="py-20 text-center animate-pulse">
          <div class="w-12 h-12 border-4 border-gray-100 border-t-green-600 rounded-full animate-spin mx-auto"></div>
        </div>
        <div id="order-detail-content" class="hidden space-y-8"></div>
      </div>
    </div>
  `;
}

// ── Order Detail Content ────────────────────────────────────────────────────

export function getOrderDetailContentTemplate(order, itemsHtml, timelineHtml) {
  const statusLabel = STATUS_LABEL[order.status] || order.status;
  const statusColor = STATUS_COLOR[order.status] || 'bg-gray-50 text-gray-600';
  const isCancelled = order.status === 'cancelled';

  // Invoice: consumer from accepted, farmer from delivered
  const CONSUMER_INVOICE_STATES = ['accepted', 'dispatched', 'out_for_delivery', 'delivered'];
  const canDownloadInvoice = !isCancelled && CONSUMER_INVOICE_STATES.includes(order.status);

  // Return: delivered within 48h
  const canReturn = order.status === 'delivered' && (() => {
    if (!order.deliveryDate) return true;
    return Date.now() - new Date(order.deliveryDate).getTime() < 48 * 60 * 60 * 1000;
  })();

  // Delivery partner
  const dp = order.assignment?.deliveryPartner;
  const showOtp = ['dispatched', 'out_for_delivery'].includes(order.status) && order.otp;

  return `
    <div class="flex justify-between items-end pb-6 border-b border-gray-50">
      <div>
        <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Order ID</p>
        <p class="text-xl font-black text-gray-900 mt-1">#${String(order.id).slice(-6).toUpperCase()}</p>
      </div>
      <div class="text-right">
        <span class="${statusColor} px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-tight">${statusLabel}</span>
        <p class="text-xs font-bold text-gray-400 mt-2">${new Date(order.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</p>
      </div>
    </div>

    <!-- Journey Timeline -->
    <div>
      <h3 class="text-xs font-black text-gray-300 uppercase tracking-widest mb-4">Journey Status</h3>
      <div class="px-2">${timelineHtml}</div>
    </div>

    <!-- Items -->
    <div class="space-y-2">
      <h3 class="text-xs font-black text-gray-300 uppercase tracking-widest mb-4">Items Summary</h3>
      <div class="divide-y divide-gray-50">${itemsHtml}</div>
    </div>

    <!-- Delivery Partner Info (delivery only) -->
    ${dp && order.orderType !== 'pickup' ? `
    <div class="bg-blue-50 rounded-2xl p-4 flex items-center gap-4">
      <div class="w-10 h-10 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-lg">🚴</div>
      <div class="flex-1">
        <p class="text-[10px] font-black text-blue-400 uppercase tracking-widest">Delivery Partner</p>
        <p class="font-black text-gray-900 mt-0.5">${dp.firstName} ${dp.lastName}</p>
        <p class="text-xs text-gray-500 font-bold">${dp.phone || ''}</p>
      </div>
      <span class="text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-lg ${order.assignment?.status === 'delivered' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-600'}">${order.assignment?.status?.replace(/_/g, ' ') || 'Assigned'}</span>
    </div>
    ` : ''}

    <!-- Delivery OTP card (delivery only) -->
    ${showOtp && order.orderType !== 'pickup' ? `
    <div class="bg-green-600 rounded-[1.5rem] p-6 text-white text-center shadow-lg shadow-green-600/20">
      <p class="text-[10px] font-black uppercase tracking-[0.2em] mb-2 opacity-80">Delivery Verification OTP</p>
      <p class="text-4xl font-black tracking-[0.5em] ml-4">${order.otp}</p>
      <p class="text-[10px] font-bold mt-4 opacity-70 leading-relaxed">Share this 6-digit code only when your delivery partner arrives at your doorstep.</p>
    </div>
    ` : ''}

    <!-- Proof of Delivery -->
    ${order.status === 'delivered' && order.proofOfDeliveryUrl ? `
    <div class="space-y-3">
      <h3 class="text-xs font-black text-gray-300 uppercase tracking-widest">Proof of Delivery</h3>
      <div class="rounded-3xl overflow-hidden border border-gray-100 shadow-sm aspect-video bg-gray-50 flex items-center justify-center">
        <img src="${getImageSrc(order.proofOfDeliveryUrl)}" class="w-full h-full object-cover" onerror="this.src='https://placehold.co/600x400?text=PoD+Unavailable'"/>
      </div>
      <p class="text-[10px] text-gray-400 font-bold text-center">Photo captured at time of delivery</p>
    </div>
    ` : ''}

    <!-- Delivery address (delivery only) -->
    ${order.shippingAddress && order.orderType !== 'pickup' ? `
    <div class="bg-gray-50 rounded-2xl p-4">
      <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Delivery Address</p>
      <p class="font-black text-gray-900 text-sm">${order.shippingAddress.fullName}</p>
      <p class="text-xs text-gray-500 font-bold mt-0.5">${[order.shippingAddress.houseNumber, order.shippingAddress.addressLine, order.shippingAddress.city, order.shippingAddress.pincode].filter(Boolean).join(', ')}</p>
    </div>
    ` : ''}

    <!-- Payment method -->
    <div class="bg-gray-50 rounded-2xl p-4">
      <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Payment</p>
      <p class="font-bold text-gray-900 text-sm">${order.paymentMethod ? (order.paymentMethod.type === 'upi' ? `UPI · ${order.paymentMethod.upiId || 'Saved'}` : `Card ·••• ${order.paymentMethod.last4 || '****'}`) : 'Cash on Delivery'}</p>
    </div>

    <!-- Bill -->
    <div class="bg-gray-50 rounded-[1.5rem] p-6 space-y-3">
      <h3 class="text-xs font-black text-gray-300 uppercase tracking-widest mb-2">Bill Summary</h3>
      <div class="flex justify-between text-xs font-bold">
        <span class="text-gray-400">Items Total</span>
        <span class="text-gray-900">₹${(order.items || []).reduce((s, i) => s + i.price * i.quantity, 0).toFixed(2)}</span>
      </div>
      ${(order.handlingCharge > 0) ? `<div class="flex justify-between text-xs font-bold"><span class="text-gray-400">Handling</span><span class="text-gray-900">₹${Number(order.handlingCharge).toFixed(2)}</span></div>` : ''}
      ${(order.deliveryCharge > 0) ? `<div class="flex justify-between text-xs font-bold"><span class="text-gray-400">Delivery</span><span class="text-gray-900">₹${Number(order.deliveryCharge).toFixed(2)}</span></div>` : ''}
      ${(order.discountAmount > 0) ? `<div class="flex justify-between text-xs font-bold"><span class="text-green-600">Coupon Discount</span><span class="text-green-600">-₹${Number(order.discountAmount).toFixed(2)}</span></div>` : ''}
      <div class="flex justify-between items-end pt-3 border-t border-gray-100">
        <span class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Total Paid</span>
        <span class="text-2xl font-black text-green-600">₹${Number(order.total).toFixed(2)}</span>
      </div>
    </div>

    <!-- Actions -->
    <div class="grid grid-cols-2 gap-3 pt-4">
      ${canDownloadInvoice ? `<button type="button" class="download-inv col-span-2 bg-gray-900 text-white py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all">📄 Download Invoice</button>` : ''}
      ${canReturn ? `<button type="button" class="return-btn col-span-2 bg-white border-2 border-amber-100 text-amber-700 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-amber-50 transition-all">↩ Request Return</button>` : ''}
      <button class="reorder-btn bg-white border-2 border-gray-100 text-gray-900 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:border-gray-200 transition-all">🔄 Reorder</button>
      ${order.status === 'pending' ? `<button class="cancel-btn bg-white border-2 border-red-50 text-red-500 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-red-50 transition-all inline-flex items-center justify-center gap-2"><span class="inline-flex [&_svg]:w-4 [&_svg]:h-4">${icons.x}</span> Cancel</button>` : ''}
    </div>
  `;
}

// ── Return Request Modal ────────────────────────────────────────────────────

export function getReturnRequestModalTemplate(order) {
  const items = order.items || [];
  const itemOptionsHtml = items.length > 1
    ? `<label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Which Item?</label>
       <select id="return-item-id" class="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none mb-3">
         <option value="">Entire Order</option>
         ${items.map(i => `<option value="${i.id}">${i.product?.name || 'Item'} × ${i.quantity}</option>`).join('')}
       </select>`
    : `<input type="hidden" id="return-item-id" value="${items[0]?.id || ''}"/>`;

  return `
    <div class="space-y-4">
      <p class="text-xs font-bold text-gray-600">Order #${String(order.id).slice(-6).toUpperCase()} · Delivered ${order.deliveryDate ? new Date(order.deliveryDate).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : ''}</p>
      <p class="text-[10px] text-amber-600 font-bold bg-amber-50 rounded-lg px-3 py-2">⏱ Returns must be requested within 48 hours of delivery.</p>
      ${itemOptionsHtml}
      <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest">Reason</label>
      <select id="return-reason" class="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none">
        <option value="Damaged item">Damaged item</option>
        <option value="Wrong item delivered">Wrong item delivered</option>
        <option value="Quality issue">Quality issue</option>
        <option value="Missing item">Missing item</option>
        <option value="Other">Other</option>
      </select>
      <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest">Details (optional)</label>
      <textarea id="return-details" class="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none" rows="3" placeholder="Describe the issue for faster resolution"></textarea>
    </div>
  `;
}

import { api, getImageSrc } from '../api.js';
import { showModal, showToast } from '../modal.js';
import { navigateTo } from '../router.js';
import { icons } from '../utils/icons.js';
import { requireAuth } from '../hooks/session.js';
import { runSafe } from '../hooks/asyncAction.js';

let orderStatusFilter = '';

function showOrderDetailModal(orderId, container) {
  const overlay = document.createElement('div');
  overlay.className = 'fixed inset-0 bg-gray-900/40 backdrop-blur-sm z-[300] flex items-center justify-center p-6 fade-in';
  overlay.innerHTML = `
    <div class="bg-white rounded-[2.5rem] max-w-lg w-full max-h-[90vh] overflow-hidden shadow-2xl slide-up relative">
      <button class="absolute top-6 right-6 z-20 p-2 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors close-modal">${icons.x}</button>
      <div class="p-8 pb-12 overflow-y-auto max-h-[90vh]">
        <div class="flex justify-between items-center mb-10">
          <h2 class="text-2xl font-black text-gray-900 tracking-tight">Order Insight</h2>
        </div>
        
        <div id="order-detail-loading" class="py-20 text-center animate-pulse">
           <div class="w-12 h-12 border-4 border-gray-100 border-t-green-600 rounded-full animate-spin mx-auto"></div>
        </div>
        <div id="order-detail-content" class="hidden space-y-8"></div>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  const close = () => overlay.remove();
  overlay.querySelector('.close-modal').addEventListener('click', close);

  api.orders.get(orderId).then(({ data: order }) => {
    overlay.querySelector('#order-detail-loading').classList.add('hidden');
    const content = overlay.querySelector('#order-detail-content');
    content.classList.remove('hidden');
    
    const itemsHtml = (order.items || []).map(i => `
      <div class="flex items-center gap-4 py-3">
        <div class="w-14 h-14 bg-gray-50 rounded-xl border border-gray-100 flex-shrink-0 overflow-hidden">
           <img src="${getImageSrc(i.product?.imageUrl)}" class="w-full h-full object-cover" onerror="this.src='https://placehold.co/100x100?text=Farm'"/>
        </div>
        <div class="flex-1 min-w-0">
          <p class="font-black text-gray-900 text-sm truncate">${i.product?.name || 'Item'}</p>
          <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest">${i.quantity} × ₹${i.price}</p>
        </div>
        <p class="font-black text-gray-900">₹${i.price * i.quantity}</p>
      </div>
    `).join('');

    // Tracking Timeline Logic
    const statuses = ['pending', 'accepted', 'dispatched', 'delivered'];
    const currentIndex = statuses.indexOf(order.status);
    const timelineHtml = statuses.map((s, i) => {
      const isDone = i <= currentIndex;
      const isCurrent = i === currentIndex;
      const label = s.charAt(0).toUpperCase() + s.slice(1);
      return `
        <div class="flex gap-4 group/tl last:pb-0 pb-6 relative">
          ${i < 3 ? `<div class="absolute left-3 top-6 w-0.5 h-full ${i < currentIndex ? 'bg-green-600' : 'bg-gray-100'}"></div>` : ''}
          <div class="z-10 w-6 h-6 rounded-full flex items-center justify-center text-[10px] transition-all ${isDone ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-300'}">
            ${isDone ? '✓' : i + 1}
          </div>
          <div class="flex-1 -mt-0.5">
            <p class="text-xs font-black ${isDone ? 'text-gray-900' : 'text-gray-400'} uppercase tracking-widest">${label}</p>
            ${isCurrent ? `<p class="text-[10px] text-green-600 font-bold mt-0.5 animate-pulse">In Progress</p>` : ''}
          </div>
        </div>
      `;
    }).join('');

    content.innerHTML = `
      <div class="flex justify-between items-end pb-6 border-b border-gray-50">
        <div>
          <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Order ID</p>
          <p class="text-xl font-black text-gray-900 mt-1">#${String(order.id).slice(-6).toUpperCase()}</p>
        </div>
        <div class="text-right">
          <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Placed On</p>
          <p class="text-xs font-bold text-gray-900 mt-1">${new Date(order.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</p>
        </div>
      </div>

      <div>
        <h3 class="text-xs font-black text-gray-300 uppercase tracking-widest mb-4">Journey Status</h3>
        <div class="px-2">${timelineHtml}</div>
      </div>

      <div class="space-y-2">
        <h3 class="text-xs font-black text-gray-300 uppercase tracking-widest mb-4">Items Summary</h3>
        <div class="divide-y divide-gray-50">${itemsHtml}</div>
      </div>


      ${order.status === 'dispatched' && order.otp ? `
      <div class="bg-green-600 rounded-[1.5rem] p-6 text-white text-center shadow-lg shadow-green-600/20">
        <p class="text-[10px] font-black uppercase tracking-[0.2em] mb-2 opacity-80">Delivery Verification OTP</p>
        <p class="text-4xl font-black tracking-[0.5em] ml-4">${order.otp}</p>
        <p class="text-[10px] font-bold mt-4 opacity-70 leading-relaxed">Share this code only when your order arrives at your doorstep.</p>
      </div>
      ` : ''}

      ${order.status === 'delivered' && order.proofOfDeliveryUrl ? `
      <div class="space-y-4">
        <h3 class="text-xs font-black text-gray-300 uppercase tracking-widest">Proof of Delivery</h3>
        <div class="rounded-3xl overflow-hidden border border-gray-100 shadow-sm aspect-video bg-gray-50 flex items-center justify-center">
           <img src="${getImageSrc(order.proofOfDeliveryUrl)}" class="w-full h-full object-cover" onerror="this.src='https://placehold.co/600x400?text=PoD+Photo+Unavailable'"/>
        </div>
      </div>
      ` : ''}

      <div class="bg-gray-50 rounded-[1.5rem] p-6 space-y-3">
        <div class="flex justify-between text-xs font-bold">
          <span class="text-gray-400">Items Total</span>
          <span class="text-gray-900">₹${(order.items || []).reduce((s, i) => s + i.price * i.quantity, 0)}</span>
        </div>
        <div class="flex justify-between items-end pt-3 border-t border-gray-100">
           <span class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Paid amount</span>
           <span class="text-2xl font-black text-green-600">₹${order.total}</span>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3 pt-4">
        ${['accepted', 'dispatched', 'delivered'].includes(order.status) ? `<button type="button" class="download-inv col-span-2 bg-gray-900 text-white py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all">Download Invoice</button>` : ''}
        ${['dispatched', 'delivered'].includes(order.status) ? `<button type="button" class="return-btn col-span-2 bg-white border-2 border-amber-100 text-amber-700 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-amber-50 transition-all">Request Return</button>` : ''}
        <button class="reorder-btn bg-white border-2 border-gray-100 text-gray-900 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:border-gray-200 transition-all">Reorder Basket</button>
        ${order.status === 'pending' ? `<button class="cancel-btn bg-white border-2 border-red-50 text-red-500 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-red-50 transition-all">Cancel Order</button>` : ''}
      </div>
    `;

    content.querySelector('.download-inv')?.addEventListener('click', () => api.orders.downloadInvoice(order.id));
    content.querySelector('.return-btn')?.addEventListener('click', () => {
      close();
      requestReturn(container, order);
    });
    content.querySelector('.reorder-btn').addEventListener('click', () => reorder(container, order));
    content.querySelector('.cancel-btn')?.addEventListener('click', () => { close(); cancelOrder(container, order.id); });
  }).catch(() => {
    showToast('Failed to load order details', 'error');
    close();
  });
}

function requestReturn(container, order) {
  const firstItem = order.items?.[0];
  showModal({
    title: 'Request Return',
    body: `
      <div class="space-y-4">
        <p class="text-xs font-bold text-gray-600">Order #${String(order.id).slice(-6).toUpperCase()}</p>
        <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest">Reason</label>
        <select id="return-reason" class="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none">
          <option value="Damaged item">Damaged item</option>
          <option value="Wrong item delivered">Wrong item delivered</option>
          <option value="Quality issue">Quality issue</option>
          <option value="Missing item">Missing item</option>
          <option value="Other">Other</option>
        </select>
        <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest">Details (optional)</label>
        <textarea id="return-details" class="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none" rows="4" placeholder="Add more context for faster resolution"></textarea>
      </div>
    `,
    confirmText: 'Submit Return',
    onConfirm: async () => {
      const reason = document.getElementById('return-reason')?.value || 'Other';
      const details = document.getElementById('return-details')?.value || '';
      const created = await runSafe(() => api.returns.create({
        orderId: order.id,
        orderItemId: firstItem?.id,
        reason,
        details,
      }));
      if (!created) return;
      showToast('Return request submitted');
      await loadOrders(container);
    },
  });
}

async function loadOrders(container) {
  const user = requireAuth({ fallbackPath: '#/login' });
  if (!user) {
    container.querySelector('#auth-required').classList.remove('hidden');
    container.querySelector('#orders-list').classList.add('hidden');
    return;
  }

  const list = container.querySelector('#orders-list');
  const empty = container.querySelector('#orders-empty');
  const loading = container.querySelector('#orders-loading');
  
  loading.classList.remove('hidden');
  list.innerHTML = '';
  empty.classList.add('hidden');

    try {
      const params = { limit: 50 };
      if (orderStatusFilter) params.status = orderStatusFilter;
      const { data } = await api.orders.list(params);
      loading.classList.add('hidden');
      list.classList.remove('hidden');

      if (!data || data.length === 0) {
        empty.classList.remove('hidden');
        return;
      }

    data.forEach(order => {
      const card = document.createElement('div');
      card.className = 'bg-white p-6 md:p-8 rounded-[2rem] border border-gray-100 shadow-sm hover:border-green-200 transition-all group cursor-pointer';
      
      let statusColor = 'bg-gray-100 text-gray-500';
      if (order.status === 'pending') statusColor = 'bg-yellow-100 text-yellow-700';
      if (order.status === 'accepted') statusColor = 'bg-blue-100 text-blue-700';
      if (order.status === 'dispatched') statusColor = 'bg-indigo-100 text-indigo-700';
      if (order.status === 'delivered') statusColor = 'bg-green-100 text-green-700';
      if (order.status === 'cancelled') statusColor = 'bg-red-100 text-red-700';

      const itemsLabel = order.items.map(i => i.product?.name || 'Item').join(', ');

      card.innerHTML = `
        <div class="flex justify-between items-start mb-6">
          <div>
            <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Ref: #${String(order.id).slice(-6).toUpperCase()}</p>
            <p class="text-xs font-bold text-gray-500 mt-1">${new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</p>
          </div>
          <span class="${statusColor} px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-tight">${order.status}</span>
        </div>
        <div class="mb-6">
           <h4 class="text-sm font-black text-gray-900 leading-tight line-clamp-1">${itemsLabel}</h4>
           <div class="flex items-center gap-3 mt-3">
              <span class="text-xs font-black text-gray-900">₹${order.total}</span>
              <span class="w-1 h-1 rounded-full bg-gray-200"></span>
              <span class="text-[10px] font-bold text-gray-400 uppercase tracking-widest">${order.items.length} ${order.items.length === 1 ? 'Item' : 'Items'}</span>
           </div>
        </div>
        <div class="flex gap-2">
           <button class="flex-1 bg-gray-50 text-gray-900 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-gray-900 hover:text-white transition-all view-btn">View Inside</button>
           ${['accepted', 'dispatched', 'delivered'].includes(order.status) ? `<button type="button" class="p-3 bg-gray-50 text-gray-500 rounded-xl hover:bg-green-600 hover:text-white transition-all inv-btn" title="Invoice">${icons.document || '📄'}</button>` : ''}
        </div>
      `;
      card.querySelector('.view-btn').addEventListener('click', () => showOrderDetailModal(order.id, container));
      card.querySelector('.inv-btn')?.addEventListener('click', (e) => { e.stopPropagation(); api.orders.downloadInvoice(order.id); });
      list.appendChild(card);
    });
  } catch (e) {
    loading.classList.add('hidden');
    showToast('Failed to load history', 'error');
  }
}

async function reorder(container, order) {
  const result = await runSafe(async () => {
    for (const item of order.items) {
      if (item.product?.id) await api.cart.addItem(item.product.id, item.quantity, item.variantId || null);
    }
    return true;
  }, {
    errorMessage: 'Reorder failed',
  });
  if (result) {
    showToast('Basket added to cart');
    navigateTo('#/cart');
  }
}

function cancelOrder(container, id) {
  showModal({
    title: 'Abort Order?',
    body: 'This will cancel the order request immediately.',
    confirmText: 'Confirm Cancel',
    danger: true,
    onConfirm: async () => {
      const updated = await runSafe(() => api.orders.updateStatus(id, 'cancelled'));
      if (updated) {
        showToast('Order Cancelled');
        loadOrders(container);
      }
    }
  });
}

function tabClass(status) {
  const active = orderStatusFilter === status;
  return active
    ? 'bg-gray-900 text-white'
    : 'bg-white text-gray-400 hover:text-gray-900 hover:bg-gray-50';
}

export function renderOrders(container) {
  container.innerHTML = `
    <div class="min-h-screen bg-gray-50 pt-32 pb-12 px-6">
      <div class="max-w-5xl mx-auto">
        <header class="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12">
           <div>
             <h1 class="text-5xl font-black text-gray-900 tracking-tighter">Your Orders</h1>
             <p class="text-gray-400 font-bold text-sm uppercase tracking-widest mt-3">Complete history of your farm-to-table journey.</p>
           </div>
           
           <div class="flex flex-wrap gap-2">
             <button class="order-tab px-5 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all cursor-pointer border-none ${tabClass('')}" data-status="">All</button>
             <button class="order-tab px-5 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all cursor-pointer border-none ${tabClass('pending')}" data-status="pending">Pending</button>
             <button class="order-tab px-5 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all cursor-pointer border-none ${tabClass('delivered')}" data-status="delivered">Delivered</button>
           </div>
        </header>

          <div id="auth-required" class="hidden text-center py-32 bg-white rounded-[3rem] border border-gray-100">
            <div class="flex flex-col items-center">
           <div class="w-20 h-20 bg-gray-50 text-gray-300 rounded-full flex items-center justify-center mb-6 text-3xl">🔒</div>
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

  loadOrders(container);

  container.querySelector('.orders-nav-login')?.addEventListener('click', () => navigateTo('#/login'));
  container.querySelector('.orders-nav-browse')?.addEventListener('click', () => navigateTo('#/browse'));

  container.querySelectorAll('.order-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      orderStatusFilter = btn.dataset.status;
      container.querySelectorAll('.order-tab').forEach(b => {
        b.classList.remove('bg-gray-900', 'text-white');
        b.classList.add('bg-white', 'text-gray-400');
      });
      btn.classList.add('bg-gray-900', 'text-white');
      btn.classList.remove('bg-white', 'text-gray-400');
      loadOrders(container);
    });
  });
}

import { api, getImageSrc } from '../../api.js';
import { showModal, showToast } from '../../modal.js';
import { navigateTo } from '../../router.js';
import { requireAuth } from '../../hooks/session.js';
import { runSafe } from '../../hooks/asyncAction.js';

import { getOrderDetailModalLayout, getOrderDetailContentTemplate, getReturnRequestModalTemplate } from './ordersTemplates.js';
import { renderOrdersLayout, renderOrderCard } from './ordersLayout.js';

let orderStatusFilter = '';

function showOrderDetailModal(orderId, container) {
  const overlay = document.createElement('div');
  overlay.className = 'fixed inset-0 bg-gray-900/40 backdrop-blur-sm z-[300] flex items-center justify-center p-6 fade-in';
  overlay.innerHTML = getOrderDetailModalLayout();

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

    content.innerHTML = getOrderDetailContentTemplate(order, itemsHtml, timelineHtml);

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
    body: getReturnRequestModalTemplate(order),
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
      const card = renderOrderCard(order);
      card.querySelector('.view-btn').addEventListener('click', () => showOrderDetailModal(order.id, container));
      card.querySelector('.inv-btn')?.addEventListener('click', (e) => { e.stopPropagation(); api.orders.downloadInvoice(order.id); });
      list.appendChild(card);
    });
  } catch (e) {
    loading.classList.add('hidden');
    showToast('Failed to load history', 'error');
  }
}

export function initOrdersController(container) {
  renderOrdersLayout(container, orderStatusFilter);
  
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

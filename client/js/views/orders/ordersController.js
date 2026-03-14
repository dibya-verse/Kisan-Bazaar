import { api, getImageSrc } from '../../api.js';
import { showModal, showToast } from '../../modal.js';
import { navigateTo } from '../../router.js';
import { requireAuth } from '../../hooks/session.js';
import { runSafe } from '../../hooks/asyncAction.js';

import { icons } from '../../utils/icons.js';
import { getOrderDetailModalLayout, getOrderDetailContentTemplate, getReturnRequestModalTemplate } from './ordersTemplates.js';
import { renderOrdersLayout, renderOrderCard } from './ordersLayout.js';

let orderStatusFilter = '';

// ── Timeline: delivery (5 steps) vs pickup (4 steps, no delivery leg) ─────────

const TIMELINE_STAGES = [
  { key: 'pending',          label: 'Order Placed' },
  { key: 'accepted',         label: 'Farmer Accepted' },
  { key: 'dispatched',       label: 'Dispatched' },
  { key: 'out_for_delivery', label: 'Out for Delivery' },
  { key: 'delivered',        label: 'Delivered' },
];

const PICKUP_TIMELINE_STAGES = [
  { key: 'pending',    label: 'Order Placed' },
  { key: 'accepted',   label: 'Accepted' },
  { key: 'dispatched', label: 'Ready for Pickup' },
  { key: 'delivered',  label: 'Picked up' },
];

function buildTimeline(order) {
  if (order.status === 'cancelled') {
    return `
      <div class="flex gap-4">
        <div class="w-6 h-6 rounded-full flex items-center justify-center bg-red-100 text-red-500 [&_svg]:w-3.5 [&_svg]:h-3.5">${icons.x}</div>
        <div class="flex-1 -mt-0.5">
          <p class="text-xs font-black text-red-500 uppercase tracking-widest">Cancelled</p>
          <p class="text-[10px] text-gray-400 font-bold mt-0.5">This order was cancelled</p>
        </div>
      </div>
    `;
  }

  const isPickup = order.orderType === 'pickup';
  const stages = isPickup ? PICKUP_TIMELINE_STAGES : TIMELINE_STAGES;
  const statusForIndex = isPickup && order.status === 'out_for_delivery' ? 'dispatched' : order.status;
  const currentIndex = stages.findIndex(s => s.key === statusForIndex);

  return stages.map((stage, i) => {
    const isDone = currentIndex >= 0 && i <= currentIndex;
    const isCurrent = i === currentIndex;
    const isLast = i === stages.length - 1;

    // Timestamp hints
    let hint = '';
    if (stage.key === 'pending') hint = order.createdAt ? new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '';
    if (stage.key === 'accepted') hint = order.acceptedAt ? new Date(order.acceptedAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '';
    if (stage.key === 'dispatched') hint = order.dispatchDate ? new Date(order.dispatchDate).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '';
    if (stage.key === 'delivered') hint = order.deliveryDate ? new Date(order.deliveryDate).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '';

    return `
      <div class="flex gap-4 group/tl ${isLast ? '' : 'pb-6'} relative">
        ${!isLast ? `<div class="absolute left-3 top-6 w-0.5 h-full ${i < currentIndex ? 'bg-green-400' : 'bg-gray-100'}"></div>` : ''}
        <div class="z-10 w-6 h-6 rounded-full flex items-center justify-center text-[10px] transition-all flex-shrink-0 ${isDone ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-300'}">
          ${isDone ? '✓' : i + 1}
        </div>
        <div class="flex-1 -mt-0.5">
          <p class="text-xs font-black ${isDone ? 'text-gray-900' : 'text-gray-400'} uppercase tracking-widest">${stage.label}</p>
          ${isCurrent ? `<p class="text-[10px] text-green-600 font-bold mt-0.5 animate-pulse">In Progress</p>` : ''}
          ${hint && isDone ? `<p class="text-[10px] text-gray-400 font-bold mt-0.5">${hint}</p>` : ''}
        </div>
      </div>
    `;
  }).join('');
}

// ── Order Detail Modal ────────────────────────────────────────────────────────

function showOrderDetailModal(orderId, container) {
  const overlay = document.createElement('div');
  overlay.className = 'fixed inset-0 bg-gray-900/40 backdrop-blur-sm z-[300] flex items-center justify-center p-4 sm:p-6 overflow-y-auto';
  overlay.innerHTML = getOrderDetailModalLayout();

  document.body.appendChild(overlay);
  const close = () => overlay.remove();
  overlay.querySelector('.close-modal').addEventListener('click', close);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });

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
          <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest">${i.quantity} × ₹${Number(i.price).toFixed(2)}</p>
          ${i.variant ? `<p class="text-[10px] text-gray-400 font-bold">${i.variant.unit}</p>` : ''}
        </div>
        <p class="font-black text-gray-900">₹${(i.price * i.quantity).toFixed(2)}</p>
      </div>
    `).join('');

    const timelineHtml = buildTimeline(order);
    content.innerHTML = getOrderDetailContentTemplate(order, itemsHtml, timelineHtml);

    content.querySelector('.download-inv')?.addEventListener('click', () => api.orders.downloadInvoice(order.id));
    content.querySelector('.return-btn')?.addEventListener('click', () => { close(); requestReturn(container, order); });
    content.querySelector('.reorder-btn')?.addEventListener('click', () => reorder(container, order));
    content.querySelector('.cancel-btn')?.addEventListener('click', () => { close(); cancelOrder(container, order.id); });
  }).catch(() => {
    showToast('Failed to load order details', 'error');
    close();
  });
}

// ── Return Request ────────────────────────────────────────────────────────────

function requestReturn(container, order) {
  showModal({
    title: 'Request Return',
    body: getReturnRequestModalTemplate(order),
    confirmText: 'Submit Return',
    onConfirm: async () => {
      const reason = document.getElementById('return-reason')?.value || 'Other';
      const details = document.getElementById('return-details')?.value || '';
      const orderItemId = document.getElementById('return-item-id')?.value || undefined;

      const created = await runSafe(() => api.returns.create({
        orderId: order.id,
        orderItemId: orderItemId || undefined,
        reason,
        details,
      }));
      if (!created) return;
      showToast('Return request submitted. We will review it shortly.');
      await loadOrders(container);
    },
  });
}

// ── Reorder ───────────────────────────────────────────────────────────────────

async function reorder(container, order) {
  const result = await runSafe(async () => {
    for (const item of order.items) {
      if (item.product?.id) await api.cart.addItem(item.product.id, item.quantity, item.variantId || null);
    }
    return true;
  }, { errorMessage: 'Reorder failed' });
  if (result) {
    showToast('Items added to cart');
    navigateTo('#/cart');
  }
}

// ── Cancel ────────────────────────────────────────────────────────────────────

function cancelOrder(container, id) {
  showModal({
    title: 'Cancel Order?',
    body: 'This will cancel the order and restore stock. This action cannot be undone.',
    confirmText: 'Yes, Cancel',
    danger: true,
    onConfirm: async () => {
      const updated = await runSafe(() => api.orders.updateStatus(id, 'cancelled'));
      if (updated) {
        showToast('Order cancelled');
        loadOrders(container);
      }
    }
  });
}

// ── Load Orders ───────────────────────────────────────────────────────────────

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
    showToast('Failed to load orders', 'error');
  }
}

// ── Init ──────────────────────────────────────────────────────────────────────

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

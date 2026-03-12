import { api } from '../api.js';
import { showModal, showToast } from '../modal.js';
import { navigateTo } from '../router.js';

let orderStatusFilter = '';

async function loadOrders(container) {
  if (!api.isLoggedIn()) {
    container.querySelector('#auth-required').classList.remove('hidden');
    container.querySelector('#orders-loading').classList.add('hidden');
    container.querySelector('#orders-panel').classList.add('hidden');
    return;
  }
  container.querySelector('#orders-panel').classList.remove('hidden');
  container.querySelector('#orders-empty').classList.add('hidden');
  container.querySelector('#orders-list').innerHTML = '';
  container.querySelector('#orders-loading').classList.remove('hidden');
  try {
    const params = { limit: 50 };
    if (orderStatusFilter) params.status = orderStatusFilter;
    const { data } = await api.orders.list(params);
    container.querySelector('#orders-loading').classList.add('hidden');
    if (!data || data.length === 0) {
      container.querySelector('#orders-empty').classList.remove('hidden');
      return;
    }
    const listEl = container.querySelector('#orders-list');
    data.forEach((order) => {
      const card = document.createElement('div');
      card.className = 'card border-2 border-[var(--border)] overflow-hidden';
      const statusClass = 'status-' + order.status;
      const itemsList = (order.items || []).map((i) => `${i.product ? i.product.name : 'Item'} × ${i.quantity} (₹${(i.price * i.quantity).toFixed(0)})`).join(', ');
      card.innerHTML = `
        <div class="flex justify-between items-start pb-4 border-b border-[var(--border)] px-1">
          <div>
            <div class="flex items-center gap-2 mb-1">
              <span class="font-bold text-[var(--green-mid)]">#${order.id.slice(-8).toUpperCase()}</span>
              <span class="text-sm text-[var(--text-muted)]">${new Date(order.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
          <span class="${statusClass}">${order.status}</span>
        </div>
        <div class="py-3 text-sm text-[var(--text-muted)] border-b border-[var(--border)]">${itemsList}</div>
        <div class="flex justify-between items-center pt-4 bg-[var(--cream)]/50 px-1">
          <span class="font-bold text-[var(--text-dark)]">Total: ₹${order.total}</span>
          ${order.status === 'pending' ? '<button type="button" class="btn-danger text-sm py-1.5 px-3 cancel-order">Cancel order</button>' : ''}
        </div>
      `;
      if (order.status === 'pending') {
        card.querySelector('.cancel-order').onclick = () => cancelOrder(container, order.id);
      }
      listEl.appendChild(card);
    });
  } catch (e) {
    container.querySelector('#orders-loading').classList.add('hidden');
    container.querySelector('#auth-required').classList.remove('hidden');
  }
}

function cancelOrder(container, id) {
  showModal({
    title: 'Cancel order',
    body: 'Are you sure you want to cancel this order?',
    confirmText: 'Cancel order',
    danger: true,
    onConfirm: async () => {
      try {
        await api.orders.updateStatus(id, 'cancelled');
        showToast('Order cancelled');
        loadOrders(container);
      } catch (e) {
        showToast(e.message || 'Failed', 'error');
      }
    },
  });
}

function tabClass(status) {
  const active = orderStatusFilter === status;
  return active
    ? 'rounded-xl border-2 px-4 py-2 text-sm font-semibold cursor-pointer bg-[var(--green-mid)] text-white border-[var(--green-mid)]'
    : 'rounded-xl border-2 border-[var(--border)] px-4 py-2 text-sm font-semibold cursor-pointer bg-white text-[var(--text-dark)] hover:border-[var(--green-mid)]/50';
}

export function renderOrders(container) {
  container.innerHTML = `
    <div class="max-w-3xl mx-auto py-8 px-4">
      <h1 class="font-display text-3xl text-[var(--green-dark)] mb-2">My Orders</h1>
      <p class="text-sm text-[var(--text-muted)] mb-6">Track and manage your orders</p>
      <div id="auth-required" class="hidden card text-center py-12">
        <p class="text-[var(--text-muted)] mb-4">Please log in to view orders.</p>
        <button type="button" data-nav="#/login" class="btn-primary">Login</button>
      </div>
      <div id="orders-panel" class="hidden">
        <div class="flex flex-wrap gap-2 mb-6">
          <button type="button" class="order-tab ${tabClass('')}" data-status="">All</button>
          <button type="button" class="order-tab ${tabClass('pending')}" data-status="pending">Pending</button>
          <button type="button" class="order-tab ${tabClass('accepted')}" data-status="accepted">Accepted</button>
          <button type="button" class="order-tab ${tabClass('dispatched')}" data-status="dispatched">Dispatched</button>
          <button type="button" class="order-tab ${tabClass('delivered')}" data-status="delivered">Delivered</button>
          <button type="button" class="order-tab ${tabClass('cancelled')}" data-status="cancelled">Cancelled</button>
        </div>
        <div id="orders-list" class="space-y-4"></div>
      </div>
      <div id="orders-loading" class="text-center py-12 text-[var(--text-muted)]">Loading...</div>
      <div id="orders-empty" class="hidden card text-center py-12">
        <p class="text-[var(--text-muted)]">No orders found.</p>
        <button type="button" data-nav="#/browse" class="btn-primary mt-4 inline-block">Browse products</button>
      </div>
    </div>
  `;
  container.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => navigateTo(btn.getAttribute('data-nav')));
  });
  container.querySelectorAll('.order-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      orderStatusFilter = btn.dataset.status || '';
      container.querySelectorAll('.order-tab').forEach((b) => {
        b.classList.remove('bg-[var(--green-mid)]', 'text-white', 'border-[var(--green-mid)]');
        b.classList.add('bg-white', 'text-[var(--text-dark)]');
      });
      btn.classList.add('bg-[var(--green-mid)]', 'text-white', 'border-[var(--green-mid)]');
      btn.classList.remove('bg-white');
      loadOrders(container);
    });
  });
  loadOrders(container);
}

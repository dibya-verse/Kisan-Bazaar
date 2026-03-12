import { api } from '../api.js';
import { showModal, showToast } from '../modal.js';
import { navigateTo } from '../router.js';

async function loadOrders(container) {
  if (!api.isLoggedIn()) {
    container.querySelector('#auth-required').classList.remove('hidden');
    container.querySelector('#orders-loading').classList.add('hidden');
    return;
  }
  try {
    const { data } = await api.orders.list({ limit: 50 });
    container.querySelector('#orders-loading').classList.add('hidden');
    if (!data || data.length === 0) {
      container.querySelector('#orders-empty').classList.remove('hidden');
      return;
    }
    const listEl = container.querySelector('#orders-list');
    listEl.innerHTML = '';
    data.forEach((order) => {
      const card = document.createElement('div');
      card.className = 'card';
      const statusClass = 'status-' + order.status;
      const itemsList = (order.items || []).map((i) => `${i.product ? i.product.name : 'Item'} × ${i.quantity} (₹${(i.price * i.quantity).toFixed(0)})`).join(', ');
      card.innerHTML = `
        <div class="flex justify-between items-start pb-4 border-b border-gray-100">
          <div>
            <span class="font-bold text-[var(--green-mid)]">#${order.id.slice(-6)}</span>
            <span class="text-sm text-[var(--text-muted)] ml-2">${new Date(order.createdAt).toLocaleDateString()}</span>
          </div>
          <span class="badge ${statusClass}">${order.status}</span>
        </div>
        <div class="py-3 text-sm text-[var(--text-muted)]">${itemsList}</div>
        <div class="flex justify-between items-center pt-2">
          <span class="font-bold">Total: ₹${order.total}</span>
          ${order.status === 'pending' ? '<button type="button" class="btn-danger text-sm py-1 px-3 cancel-order">Cancel</button>' : ''}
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

export function renderOrders(container) {
  container.innerHTML = `
    <div class="max-w-3xl mx-auto py-8 px-4">
      <h1 class="font-display text-3xl text-[var(--green-dark)] mb-2">My Orders</h1>
      <p class="text-sm text-[var(--text-muted)] mb-6">Track and manage your orders</p>
      <div id="auth-required" class="hidden card text-center py-12">
        <p class="text-[var(--text-muted)] mb-4">Please log in to view orders.</p>
        <button type="button" data-nav="#/login" class="btn-primary">Login</button>
      </div>
      <div id="orders-list" class="space-y-4"></div>
      <div id="orders-loading" class="text-center py-12 text-[var(--text-muted)]">Loading...</div>
      <div id="orders-empty" class="hidden card text-center py-12">
        <p class="text-[var(--text-muted)]">No orders yet.</p>
        <button type="button" data-nav="#/browse" class="btn-primary mt-4 inline-block">Browse products</button>
      </div>
    </div>
  `;
  container.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => navigateTo(btn.getAttribute('data-nav')));
  });
  loadOrders(container);
}

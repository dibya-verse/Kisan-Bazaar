import { api } from '../api.js';
import { showModal, showToast } from '../modal.js';
import { navigateTo } from '../router.js';

async function init(container) {
  if (!api.isLoggedIn()) {
    container.querySelector('#auth-required').classList.remove('hidden');
    return;
  }
  let user;
  try {
    const r = await api.auth.me();
    user = r.data;
  } catch (_) {
    container.querySelector('#auth-required').classList.remove('hidden');
    return;
  }
  if (user.role !== 'farmer' && user.role !== 'admin') {
    container.querySelector('#auth-required').classList.remove('hidden');
    const p = container.querySelector('#auth-required p');
    if (p) p.textContent = 'Farmer account required.';
    return;
  }
  container.querySelector('#user-initial').textContent = (user.firstName || 'F')[0];
  container.querySelector('#user-name').textContent = (user.firstName || '') + ' ' + (user.lastName || '');
  container.querySelector('#greeting').textContent = 'Hello, ' + (user.firstName || 'Farmer');
  container.querySelector('#dashboard-content').classList.remove('hidden');

  const ordersRes = await api.orders.list({ limit: 20 });
  const orders = ordersRes.data || [];
  container.querySelector('#stat-orders').textContent = orders.length;
  const ordersTable = container.querySelector('#orders-table');
  if (orders.length === 0) {
    container.querySelector('#orders-empty').classList.remove('hidden');
  } else {
    ordersTable.innerHTML = `
      <table class="w-full text-sm">
        <thead><tr class="text-left border-b border-[var(--border)]">
          <th class="py-2 pr-4 text-[var(--text-muted)] font-bold">Order</th>
          <th class="py-2 pr-4 text-[var(--text-muted)] font-bold">Customer</th>
          <th class="py-2 pr-4 text-[var(--text-muted)] font-bold">Total</th>
          <th class="py-2 pr-4 text-[var(--text-muted)] font-bold">Status</th>
          <th class="py-2 text-[var(--text-muted)] font-bold">Action</th>
        </tr></thead>
        <tbody id="orders-tbody"></tbody>
      </table>
    `;
    const tbody = container.querySelector('#orders-tbody');
    orders.forEach((o) => {
      const tr = document.createElement('tr');
      tr.className = 'border-b border-gray-100';
      const customerName = o.user ? (o.user.firstName + ' ' + (o.user.lastName || '')) : '—';
      const statusClass = 'status-' + o.status;
      let action = '';
      if (o.status === 'pending') action = '<button type="button" class="btn-primary text-xs py-1 px-2 accept-order">Accept</button> <button type="button" class="btn-danger text-xs py-1 px-2 cancel-order">Cancel</button>';
      else if (o.status === 'accepted') action = '<button type="button" class="btn-primary text-xs py-1 px-2 dispatch-order">Dispatch</button>';
      else if (o.status === 'dispatched') action = '<button type="button" class="btn-primary text-xs py-1 px-2 deliver-order">Mark Delivered</button>';
      else action = '—';
      tr.innerHTML = `
        <td class="py-3 pr-4 font-semibold text-[var(--green-mid)]">#${o.id.slice(-6)}</td>
        <td class="py-3 pr-4">${customerName}</td>
        <td class="py-3 pr-4 font-semibold">₹${o.total}</td>
        <td class="py-3 pr-4"><span class="badge ${statusClass}">${o.status}</span></td>
        <td class="py-3">${action}</td>
      `;
      tr.querySelector('.accept-order')?.addEventListener('click', () => updateOrderStatus(container, o.id, 'accepted'));
      tr.querySelector('.cancel-order')?.addEventListener('click', () => updateOrderStatus(container, o.id, 'cancelled'));
      tr.querySelector('.dispatch-order')?.addEventListener('click', () => updateOrderStatus(container, o.id, 'dispatched'));
      tr.querySelector('.deliver-order')?.addEventListener('click', () => updateOrderStatus(container, o.id, 'delivered'));
      tbody.appendChild(tr);
    });
  }

  const productsRes = await api.products.list({ my: 'true', limit: 50 });
  const products = productsRes.data || [];
  container.querySelector('#stat-products').textContent = products.length;
  const productsList = container.querySelector('#products-list');
  if (products.length === 0) {
    container.querySelector('#products-empty').classList.remove('hidden');
  } else {
    products.forEach((p) => {
      const div = document.createElement('div');
      div.className = 'flex items-center justify-between py-2 border-b border-gray-100 last:border-0';
      div.innerHTML = `
        <div class="flex items-center gap-3">
          <span class="text-2xl">🌾</span>
          <div>
            <div class="font-bold text-[var(--text-dark)]">${p.name}</div>
            <div class="text-xs text-[var(--text-muted)]">₹${p.price}/${p.unit} · Stock: ${p.stock}</div>
          </div>
        </div>
        <div class="flex gap-2">
          <button type="button" data-nav="#/add-product?id=${p.id}" class="btn-ghost text-sm py-1 px-2 edit-product">Edit</button>
          <button type="button" class="btn-danger text-sm py-1 px-2 delete-product">Delete</button>
        </div>
      `;
      div.querySelector('.edit-product').addEventListener('click', () => navigateTo('#/add-product?id=' + p.id));
      div.querySelector('.delete-product').addEventListener('click', () => deleteProduct(container, p.id));
      productsList.appendChild(div);
    });
  }
}

async function updateOrderStatus(container, id, status) {
  try {
    await api.orders.updateStatus(id, status);
    showToast('Order updated');
    init(container);
  } catch (e) {
    showToast(e.message || 'Failed', 'error');
  }
}

function deleteProduct(container, id) {
  showModal({
    title: 'Delete product',
    body: 'Are you sure? This cannot be undone.',
    confirmText: 'Delete',
    danger: true,
    onConfirm: async () => {
      try {
        await api.products.delete(id);
        showToast('Product deleted');
        init(container);
      } catch (e) {
        showToast(e.message || 'Failed', 'error');
      }
    },
  });
}

export function renderFarmerDashboard(container) {
  container.innerHTML = `
    <div class="bg-[#f3f7f4] min-h-screen flex">
      <aside class="hidden md:flex w-60 flex-shrink-0 bg-[#0f2313] min-h-screen flex-col p-4">
        <div class="border-b border-white/10 flex items-center gap-3 pb-4 mb-4">
          <div class="w-10 h-10 rounded-full bg-[var(--green-mid)] flex items-center justify-center text-white font-bold" id="user-initial">F</div>
          <div>
            <div class="text-white font-semibold text-sm" id="user-name">Farmer</div>
            <div class="text-[var(--gold)] text-xs font-semibold">Farmer</div>
          </div>
        </div>
        <nav class="flex-1 flex flex-col gap-1">
          <button type="button" data-nav="#/farmer" class="text-left py-2 px-4 text-white bg-[var(--green-mid)] rounded-lg border-none cursor-pointer">Dashboard</button>
          <button type="button" data-nav="#/add-product" class="text-left py-2 px-4 text-white/70 hover:text-white rounded-lg border-none cursor-pointer">Add Product</button>
          <button type="button" data-nav="#/browse" class="text-left py-2 px-4 text-white/70 hover:text-white rounded-lg border-none cursor-pointer">Browse</button>
        </nav>
      </aside>
      <main class="flex-1 p-6 md:p-8">
        <div class="flex items-center justify-between mb-8">
          <div>
            <h1 class="text-xl font-bold text-[var(--text-dark)]" id="greeting">Dashboard</h1>
            <p class="text-sm text-[var(--text-muted)]">Your farm at a glance</p>
          </div>
          <button type="button" data-nav="#/add-product" class="btn-primary">Add Product</button>
        </div>
        <div id="auth-required" class="hidden card text-center py-12">
          <p class="text-[var(--text-muted)] mb-4">Please log in as a farmer.</p>
          <button type="button" data-nav="#/login" class="btn-primary">Login</button>
        </div>
        <div id="dashboard-content" class="hidden space-y-8">
          <div class="grid grid-cols-1 md:grid-cols-4 gap-5">
            <div class="card"><div class="text-2xl mb-2">Orders</div><div class="font-display text-2xl font-bold text-[var(--text-dark)]" id="stat-orders">0</div></div>
            <div class="card"><div class="text-2xl mb-2">Products</div><div class="font-display text-2xl font-bold text-[var(--text-dark)]" id="stat-products">0</div></div>
          </div>
          <div class="card">
            <h2 class="font-bold text-lg mb-4">Recent Orders</h2>
            <div id="orders-table" class="overflow-x-auto"></div>
            <p id="orders-empty" class="hidden text-[var(--text-muted)] py-4">No orders yet.</p>
          </div>
          <div class="card">
            <div class="flex justify-between items-center mb-4">
              <h2 class="font-bold text-lg">My Products</h2>
              <button type="button" data-nav="#/add-product" class="text-sm text-[var(--green-mid)] font-semibold">+ Add</button>
            </div>
            <div id="products-list" class="space-y-3"></div>
            <p id="products-empty" class="hidden text-[var(--text-muted)] py-4">No products. Add your first listing.</p>
          </div>
        </div>
      </main>
    </div>
  `;
  container.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => navigateTo(btn.getAttribute('data-nav')));
  });
  init(container);
}

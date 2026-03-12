import { api } from '../api.js';
import { showModal, showToast } from '../modal.js';
import { navigateTo } from '../router.js';

let currentTab = 'overview';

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
  container.querySelector('#greeting-date').textContent = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  container.querySelector('#dashboard-content').classList.remove('hidden');

  const ordersRes = await api.orders.list({ limit: 50 });
  const orders = ordersRes.data || [];
  const pendingCount = orders.filter((o) => o.status === 'pending').length;
  container.querySelector('#nav-orders-badge').textContent = pendingCount;
  container.querySelector('#nav-orders-badge').classList.toggle('hidden', pendingCount === 0);
  const totalEarnings = orders.reduce((sum, o) => sum + (o.total || 0), 0);
  container.querySelector('#stat-earnings').textContent = '₹' + totalEarnings.toLocaleString('en-IN');
  container.querySelector('#stat-orders-num').textContent = orders.length;

  const productsRes = await api.products.list({ my: 'true', limit: 50 });
  const products = productsRes.data || [];
  container.querySelector('#stat-products-num').textContent = products.length;
  container.querySelector('#stat-rating').textContent = '—'; // stub: no rating API

  renderOrdersTable(container, orders.slice(0, 10), 'orders-tbody');
  renderOrdersTable(container, orders, 'orders-tbody-full');
  renderProductsList(container, products);
  renderReviewsStub(container);
  container.querySelector('#orders-empty-full').classList.toggle('hidden', orders.length > 0);
  switchTab(container, currentTab);
}

function switchTab(container, tab) {
  currentTab = tab;
  container.querySelectorAll('.dash-tab').forEach((el) => {
    el.classList.toggle('active', el.dataset.tab === tab);
  });
  container.querySelectorAll('[data-panel]').forEach((panel) => {
    panel.classList.toggle('hidden', panel.dataset.panel !== tab);
  });
}

function renderOrdersTable(container, orders, tbodyId) {
  const isOverview = tbodyId === 'orders-tbody';
  const ordersEmpty = container.querySelector(isOverview ? '#orders-empty' : '#orders-empty-full');
  const tableWrap = container.querySelector(isOverview ? '#orders-table' : '#orders-table-full');
  if (!tableWrap) return;
  if (!orders.length) {
    ordersEmpty?.classList.remove('hidden');
    tableWrap.innerHTML = '';
    return;
  }
  ordersEmpty?.classList.add('hidden');
  if (isOverview) {
    tableWrap.innerHTML = `
      <table class="w-full text-sm">
        <thead><tr class="text-left border-b border-[var(--border)] bg-[#f9fafb]">
          <th class="py-3 px-3 text-[var(--text-muted)] font-bold uppercase text-xs">Order</th>
          <th class="py-3 px-3 text-[var(--text-muted)] font-bold uppercase text-xs">Customer</th>
          <th class="py-3 px-3 text-[var(--text-muted)] font-bold uppercase text-xs">Total</th>
          <th class="py-3 px-3 text-[var(--text-muted)] font-bold uppercase text-xs">Status</th>
          <th class="py-3 px-3 text-[var(--text-muted)] font-bold uppercase text-xs">Action</th>
        </tr></thead>
        <tbody id="orders-tbody"></tbody>
      </table>
    `;
  } else {
    tableWrap.innerHTML = `
      <table class="w-full text-sm">
        <thead><tr class="text-left border-b border-[var(--border)] bg-[#f9fafb]">
          <th class="py-3 px-3 text-[var(--text-muted)] font-bold uppercase text-xs">Order</th>
          <th class="py-3 px-3 text-[var(--text-muted)] font-bold uppercase text-xs">Customer</th>
          <th class="py-3 px-3 text-[var(--text-muted)] font-bold uppercase text-xs">Total</th>
          <th class="py-3 px-3 text-[var(--text-muted)] font-bold uppercase text-xs">Status</th>
          <th class="py-3 px-3 text-[var(--text-muted)] font-bold uppercase text-xs">Action</th>
        </tr></thead>
        <tbody id="orders-tbody-full"></tbody>
      </table>
    `;
  }
  const tbody = container.querySelector('#' + tbodyId);
  if (!tbody) return;
  orders.forEach((o) => {
    const tr = document.createElement('tr');
    tr.className = 'border-b border-[var(--border)] hover:bg-[#f9fafb]';
    const customerName = o.user ? (o.user.firstName + ' ' + (o.user.lastName || '')) : '—';
    const statusClass = 'status-' + o.status;
    let action = '';
    if (o.status === 'pending') action = '<button type="button" class="btn-primary text-xs py-1 px-2 accept-order">Accept</button> <button type="button" class="btn-danger text-xs py-1 px-2 reject-order">Reject</button>';
    else if (o.status === 'accepted') action = '<button type="button" class="btn-primary text-xs py-1 px-2 dispatch-order">Mark Dispatched</button>';
    else if (o.status === 'dispatched') action = '<button type="button" class="btn-primary text-xs py-1 px-2 deliver-order">Mark Delivered</button>';
    else action = '—';
    tr.innerHTML = `
      <td class="py-3 px-3 font-semibold text-[var(--green-mid)]">#${o.id.slice(-8).toUpperCase()}</td>
      <td class="py-3 px-3">${customerName}</td>
      <td class="py-3 px-3 font-semibold">₹${o.total}</td>
      <td class="py-3 px-3"><span class="${statusClass}">${o.status}</span></td>
      <td class="py-3 px-3 flex gap-2 flex-wrap">${action}</td>
    `;
    tr.querySelector('.accept-order')?.addEventListener('click', () => confirmOrderAction(container, o.id, 'accepted', 'Accept this order?'));
    tr.querySelector('.reject-order')?.addEventListener('click', () => confirmOrderAction(container, o.id, 'cancelled', 'Reject and cancel this order?'));
    tr.querySelector('.dispatch-order')?.addEventListener('click', () => confirmOrderAction(container, o.id, 'dispatched', 'Mark order as dispatched?'));
    tr.querySelector('.deliver-order')?.addEventListener('click', () => confirmOrderAction(container, o.id, 'delivered', 'Mark order as delivered?'));
    tbody.appendChild(tr);
  });
}

function confirmOrderAction(container, id, status, message) {
  const isReject = status === 'cancelled';
  showModal({
    title: isReject ? 'Reject order' : 'Confirm',
    body: message,
    confirmText: isReject ? 'Reject' : 'Confirm',
    danger: isReject,
    onConfirm: async () => {
      try {
        await api.orders.updateStatus(id, status);
        showToast(isReject ? 'Order rejected' : 'Order updated');
        init(container);
      } catch (e) {
        showToast(e.message || 'Failed', 'error');
      }
    },
  });
}

function renderProductsList(container, products) {
  const productsList = container.querySelector('#products-list');
  const productsEmpty = container.querySelector('#products-empty');
  if (!products.length) {
    productsEmpty?.classList.remove('hidden');
    productsList.innerHTML = '';
    return;
  }
  productsEmpty?.classList.add('hidden');
  productsList.innerHTML = '';
  products.forEach((p) => {
    const div = document.createElement('div');
    div.className = 'flex items-center justify-between py-3 px-4 rounded-xl border border-[var(--border)] bg-white hover:border-[var(--green-mid)]/30 hover:shadow-sm transition-all';
    const thumb = p.imageUrl
      ? `<img src="${p.imageUrl}" alt="" class="w-12 h-12 rounded-lg object-cover flex-shrink-0" onerror="this.onerror=null;window.__imgFallback&&window.__imgFallback(this)"/>`
      : '<div class="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center text-2xl flex-shrink-0">🌾</div>';
    div.innerHTML = `
      <div class="flex items-center gap-3 min-w-0">
        ${thumb}
        <div class="min-w-0">
          <div class="font-bold text-[var(--text-dark)] truncate">${p.name}</div>
          <div class="text-xs text-[var(--text-muted)]">${p.category ? p.category.name : ''} · ₹${p.price}/${p.unit} · Stock: ${p.stock}</div>
        </div>
      </div>
      <div class="flex gap-2 flex-shrink-0">
        <button type="button" data-nav="#/add-product?id=${p.id}" class="btn-ghost text-sm py-1.5 px-3 edit-product">Edit</button>
        <button type="button" class="btn-danger text-sm py-1.5 px-3 delete-product">Delete</button>
      </div>
    `;
    div.querySelector('.edit-product').addEventListener('click', () => navigateTo('#/add-product?id=' + p.id));
    div.querySelector('.delete-product').addEventListener('click', () => deleteProduct(container, p.id));
    productsList.appendChild(div);
  });
}

function renderReviewsStub(container) {
  const el = container.querySelector('#reviews-stub');
  if (el) el.innerHTML = '<p class="text-[var(--text-muted)] text-center py-8">No reviews yet. Reviews from customers will appear here.</p>';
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
      <aside class="hidden md:flex w-56 flex-shrink-0 bg-[var(--nav-bg)] min-h-screen flex-col border-r border-[var(--nav-border)]">
        <div class="p-5 border-b border-white/10 flex items-center gap-3">
          <div class="w-11 h-11 rounded-full bg-[var(--green-mid)] flex items-center justify-center text-white font-bold text-lg" id="user-initial">F</div>
          <div class="min-w-0">
            <div class="text-white font-semibold truncate" id="user-name">Farmer</div>
            <div class="text-[var(--gold)] text-xs font-semibold">Farmer</div>
          </div>
        </div>
        <nav class="p-3 flex-1 flex flex-col gap-1">
          <button type="button" class="dash-tab nav-item-dash text-left py-3 px-4 text-white bg-[var(--green-mid)] rounded-lg border-none cursor-pointer font-medium flex items-center gap-2" data-tab="overview">
            <span>📊</span> Overview
          </button>
          <button type="button" class="dash-tab nav-item-dash text-left py-3 px-4 text-white/80 hover:text-white hover:bg-white/5 rounded-lg border-none cursor-pointer flex items-center gap-2" data-tab="products">
            <span>🌾</span> Products
          </button>
          <button type="button" class="dash-tab nav-item-dash text-left py-3 px-4 text-white/80 hover:text-white hover:bg-white/5 rounded-lg border-none cursor-pointer flex items-center gap-2 relative" data-tab="orders">
            <span>📦</span> Orders
            <span id="nav-orders-badge" class="hidden absolute right-3 top-1/2 -translate-y-1/2 bg-[var(--gold)] text-[var(--green-dark)] text-xs font-bold min-w-[1.25rem] h-5 px-1.5 rounded-full flex items-center justify-center">0</span>
          </button>
          <button type="button" class="dash-tab nav-item-dash text-left py-3 px-4 text-white/80 hover:text-white hover:bg-white/5 rounded-lg border-none cursor-pointer flex items-center gap-2" data-tab="reviews">
            <span>⭐</span> Reviews
          </button>
          <div class="border-t border-white/10 my-2"></div>
          <button type="button" data-nav="#/add-product" class="nav-item-dash text-left py-3 px-4 text-white/80 hover:text-white hover:bg-white/5 rounded-lg border-none cursor-pointer flex items-center gap-2">
            <span>➕</span> Add Product
          </button>
          <button type="button" data-nav="#/browse" class="nav-item-dash text-left py-3 px-4 text-white/80 hover:text-white hover:bg-white/5 rounded-lg border-none cursor-pointer">Browse</button>
        </nav>
      </aside>
      <main class="flex-1 flex flex-col min-h-screen">
        <header class="bg-white border-b border-[var(--border)] px-6 py-4 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-10">
          <div>
            <h1 class="text-xl font-bold text-[var(--text-dark)]" id="greeting">Dashboard</h1>
            <p class="text-sm text-[var(--text-muted)] mt-0.5" id="greeting-date">—</p>
          </div>
          <div class="flex items-center gap-3">
            <div class="weather-stub flex items-center gap-2 bg-[var(--cream)] border border-[var(--gold)]/30 rounded-xl px-3 py-2">
              <span>🌤️</span>
              <div class="text-sm">
                <div class="font-semibold text-[var(--green-dark)]">—°C</div>
                <div class="text-xs text-[var(--text-muted)]">Weather</div>
              </div>
            </div>
            <button type="button" class="notif-stub w-10 h-10 rounded-xl border border-[var(--border)] bg-[#f9fafb] flex items-center justify-center cursor-pointer text-lg" title="Notifications">🔔</button>
            <button type="button" data-nav="#/add-product" class="btn-primary flex items-center gap-2">➕ Add Product</button>
          </div>
        </header>
        <div id="auth-required" class="hidden card text-center py-12 m-6">
          <p class="text-[var(--text-muted)] mb-4">Please log in as a farmer.</p>
          <button type="button" data-nav="#/login" class="btn-primary">Login</button>
        </div>
        <div id="dashboard-content" class="hidden p-6 space-y-6">
          <!-- OVERVIEW TAB -->
          <div data-panel="overview" class="space-y-6">
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div class="stat-card-dash card border-[var(--border)] flex items-center gap-4">
                <div class="w-12 h-12 rounded-xl bg-[var(--green-mid)]/15 flex items-center justify-center text-xl">💰</div>
                <div>
                  <div class="text-sm text-[var(--text-muted)] font-medium">Total Earnings</div>
                  <div class="text-xl font-bold text-[var(--text-dark)]" id="stat-earnings">₹0</div>
                </div>
              </div>
              <div class="stat-card-dash card border-[var(--border)] flex items-center gap-4">
                <div class="w-12 h-12 rounded-xl bg-[var(--gold)]/15 flex items-center justify-center text-xl">📦</div>
                <div>
                  <div class="text-sm text-[var(--text-muted)] font-medium">Total Orders</div>
                  <div class="text-xl font-bold text-[var(--text-dark)]" id="stat-orders-num">0</div>
                </div>
              </div>
              <div class="stat-card-dash card border-[var(--border)] flex items-center gap-4">
                <div class="w-12 h-12 rounded-xl bg-[var(--blue)]/15 flex items-center justify-center text-xl">🌾</div>
                <div>
                  <div class="text-sm text-[var(--text-muted)] font-medium">Active Listings</div>
                  <div class="text-xl font-bold text-[var(--text-dark)]" id="stat-products-num">0</div>
                </div>
              </div>
              <div class="stat-card-dash card border-[var(--border)] flex items-center gap-4">
                <div class="w-12 h-12 rounded-xl bg-[var(--orange)]/15 flex items-center justify-center text-xl">⭐</div>
                <div>
                  <div class="text-sm text-[var(--text-muted)] font-medium">Avg Rating</div>
                  <div class="text-xl font-bold text-[var(--text-dark)]" id="stat-rating">—</div>
                </div>
              </div>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="card border-[var(--border)] p-4">
                <h3 class="font-bold text-[var(--text-dark)] mb-3">Quick Actions</h3>
                <div class="flex flex-wrap gap-3">
                  <button type="button" data-nav="#/add-product" class="btn-primary">➕ Add Product</button>
                  <button type="button" class="dash-tab btn-outline" data-tab="orders">View Orders</button>
                </div>
              </div>
              <div class="card border-[var(--border)] p-4">
                <h3 class="font-bold text-[var(--text-dark)] mb-2">Earnings</h3>
                <p class="text-sm text-[var(--text-muted)]">Total revenue from orders. Detailed analytics coming soon.</p>
              </div>
            </div>
            <div class="card border-[var(--border)]">
              <div class="flex justify-between items-center pb-4 border-b border-[var(--border)] mb-4">
                <h2 class="font-bold text-lg text-[var(--text-dark)]">Recent Orders</h2>
                <button type="button" class="dash-tab text-sm text-[var(--green-mid)] font-semibold hover:underline" data-tab="orders">View all →</button>
              </div>
              <div id="orders-table" class="overflow-x-auto"></div>
              <p id="orders-empty" class="hidden text-[var(--text-muted)] py-6 text-center">No orders yet.</p>
            </div>
          </div>
          <!-- PRODUCTS TAB -->
          <div data-panel="products" class="hidden space-y-4">
            <div class="flex justify-between items-center">
              <h2 class="font-bold text-xl text-[var(--text-dark)]">My Products</h2>
              <button type="button" data-nav="#/add-product" class="btn-primary">➕ Add Product</button>
            </div>
            <div id="products-list" class="space-y-2"></div>
            <p id="products-empty" class="hidden text-[var(--text-muted)] py-8 text-center">No products. Add your first listing.</p>
          </div>
          <!-- ORDERS TAB -->
          <div data-panel="orders" class="hidden space-y-4">
            <h2 class="font-bold text-xl text-[var(--text-dark)]">Orders</h2>
            <div class="card border-[var(--border)] overflow-hidden">
              <div id="orders-table-full" class="overflow-x-auto"></div>
              <p id="orders-empty-full" class="hidden text-[var(--text-muted)] py-8 text-center">No orders yet.</p>
            </div>
          </div>
          <!-- REVIEWS TAB -->
          <div data-panel="reviews" class="hidden">
            <h2 class="font-bold text-xl text-[var(--text-dark)] mb-4">Reviews</h2>
            <div class="card border-[var(--border)]" id="reviews-stub"></div>
          </div>
        </div>
      </main>
    </div>
  `;

  container.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => navigateTo(btn.getAttribute('data-nav')));
  });
  container.querySelectorAll('.dash-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      if (tab) switchTab(container, tab);
      else return;
      container.querySelectorAll('.nav-item-dash.dash-tab').forEach((b) => {
        b.classList.remove('bg-[var(--green-mid)]');
        b.classList.add('text-white/80');
        if (b.dataset.tab === tab) {
          b.classList.add('bg-[var(--green-mid)]', 'text-white');
          b.classList.remove('text-white/80');
        }
      });
    });
  });

  init(container);
}

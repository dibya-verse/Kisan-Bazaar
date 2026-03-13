import { api } from '../api.js';
import { showToast } from '../modal.js';
import { navigateTo } from '../router.js';
import { icons } from '../utils/icons.js';
import { requireAuth } from '../hooks/session.js';
import { runSafe } from '../hooks/asyncAction.js';
import {
  renderOrdersRows,
  renderCategoryCards,
  renderProductsRows,
  renderUnassignedRows,
  renderReturnRows,
} from './admin/renderers.js';

let currentTab = 'overview';

export async function init(container) {
  const user = requireAuth({ roles: ['admin'] });
  if (!user) return;

  renderAdminDashboard(container);
  await loadData(container);
}

async function loadData(container) {
  const loaded = await runSafe(async () => {
    const [stats, categories, products, orders, returnsRes] = await Promise.all([
      api.dashboard.adminStats(),
      api.categories.list(),
      api.products.list({ limit: 100 }),
      api.orders.list({ limit: 50 }),
      api.returns.list({ status: 'requested' }),
    ]);

    const recentOrders = orders.data || [];
    const unassigned = recentOrders.filter((o) => ['accepted', 'dispatched'].includes(o.status) && !o.assignment).slice(0, 8);

    renderStats(container, stats.data);
    renderOrdersTable(container, stats.data.recentOrders || recentOrders);
    renderCategoriesGrid(container, categories.data);
    renderProductsTable(container, products.data);
    renderUnassignedQueue(container, unassigned);
    renderReturnsQueue(container, returnsRes.data || []);

    return true;
  }, { errorMessage: 'Failed to load admin data' });

  if (!loaded) return;

  container.querySelectorAll('.admin-return-approve').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-id');
      const approved = await runSafe(async () => {
        await api.returns.updateStatus(id, 'approved');
        return true;
      }, { errorMessage: 'Action failed' });

      if (!approved) return;

      showToast('Return approved');
      await loadData(container);
    });
  });
}

function renderStats(container, stats = {}) {
  container.querySelector('#stat-revenue').textContent = `₹${(stats.totalSales || 0).toLocaleString()}`;
  container.querySelector('#stat-orders').textContent = stats.orders || 0;
  container.querySelector('#stat-products').textContent = stats.products || 0;
}

function renderOrdersTable(container, orders = []) {
    const tbody = container.querySelector('#orders-tbody');
    if (!tbody) return;
  tbody.innerHTML = renderOrdersRows(orders);
}

function renderCategoriesGrid(container, categories = []) {
    const grid = container.querySelector('#categories-grid');
    if (!grid) return;
  grid.innerHTML = renderCategoryCards(categories);
}

function renderProductsTable(container, products = []) {
    const tbody = container.querySelector('#products-tbody');
    if (!tbody) return;
  tbody.innerHTML = renderProductsRows(products);
}

function renderUnassignedQueue(container, orders = []) {
  const tbody = container.querySelector('#unassigned-tbody');
  if (!tbody) return;
  tbody.innerHTML = orders.length
  ? renderUnassignedRows(orders)
  : '<tr><td class="py-4 px-3 text-xs text-gray-400 font-bold uppercase tracking-widest" colspan="3">No unassigned deliveries</td></tr>';
}

function renderReturnsQueue(container, returns = []) {
  const tbody = container.querySelector('#returns-tbody');
  if (!tbody) return;
  tbody.innerHTML = returns.length
  ? renderReturnRows(returns)
  : '<tr><td class="py-4 px-3 text-xs text-gray-400 font-bold uppercase tracking-widest" colspan="4">No open return requests</td></tr>';
}

export function renderAdminDashboard(container) {
  container.innerHTML = `
    <div class="min-h-screen bg-gray-50 flex">
      <!-- Sidebar -->
      <aside class="w-72 bg-white border-r border-gray-100 flex flex-col pt-8 px-6 pb-20 sticky top-20 h-[calc(100vh-80px)] z-40">
        <div class="flex items-center gap-4 mb-10 px-2">
           <div class="w-12 h-12 bg-gray-900 text-white font-black text-xl flex items-center justify-center rounded-2xl shadow-lg border-2 border-white">A</div>
           <div>
             <h3 class="font-black text-gray-900 text-sm tracking-tight leading-none">Admin Portal</h3>
             <span class="text-[10px] font-black text-red-600 uppercase tracking-widest mt-1.5 inline-block bg-red-50 px-2 py-0.5 rounded-md">Super User</span>
           </div>
        </div>

        <div class="nav-label px-2 text-[10px] font-black text-gray-300 uppercase tracking-widest mb-4">Management</div>
        <nav class="flex flex-col gap-1.5">
          <button class="dash-tab-btn active group w-full flex items-center gap-4 px-4 py-4 rounded-2xl bg-gray-900 text-white font-black text-xs uppercase tracking-tight transition-all">
            <span class="w-5 h-5">${icons.grid}</span>
            Overview
          </button>
          <button class="dash-tab-btn group w-full flex items-center gap-4 px-4 py-4 rounded-2xl text-gray-400 font-black text-xs uppercase tracking-tight transition-all hover:bg-gray-50">
            <span class="w-5 h-5">${icons.cart}</span>
            Global Orders
          </button>
          <button class="dash-tab-btn group w-full flex items-center gap-4 px-4 py-4 rounded-2xl text-gray-400 font-black text-xs uppercase tracking-tight transition-all hover:bg-gray-50">
            <span class="w-5 h-5">${icons.user}</span>
            User Base
          </button>
          <button class="dash-tab-btn group w-full flex items-center gap-4 px-4 py-4 rounded-2xl text-gray-400 font-black text-xs uppercase tracking-tight transition-all hover:bg-gray-50">
            <span class="w-5 h-5">${icons.box}</span>
            Catalog
          </button>
        </nav>

        <div class="mt-auto px-2 pt-8 border-t border-gray-100">
           <button id="dash-logout" class="w-full flex items-center gap-4 px-4 py-3 text-gray-400 font-black text-[10px] uppercase tracking-widest hover:text-red-500 transition-all bg-transparent border-none cursor-pointer group">
             <span class="w-5 h-5 group-hover:scale-110 transition-transform">${icons.logout}</span>
             Exit Terminal
           </button>
        </div>
      </aside>

      <!-- Main Content -->
      <main class="flex-1 p-12">
        <header class="flex items-center justify-between mb-12">
          <div>
            <h2 class="text-3xl font-black text-gray-900 tracking-tighter">System Overview</h2>
            <p class="text-gray-400 font-bold text-xs uppercase tracking-widest mt-1">Real-time marketplace analytics</p>
          </div>
          <div class="flex gap-4">
             <button class="bg-white border border-gray-100 p-4 rounded-2xl flex items-center gap-2 hover:bg-gray-50 transition-all shadow-sm">
                <span class="w-4 h-4 text-gray-400">${icons.bell}</span>
             </button>
          </div>
        </header>

        <div class="grid grid-cols-3 gap-8 mb-12">
            <div class="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
                <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Total Gross Volume</p>
                <h3 class="text-4xl font-black text-gray-900" id="stat-revenue">₹0</h3>
                <div class="mt-4 flex items-center gap-2 text-green-600 font-black text-[10px] uppercase">
                    <span>${icons.checkCircle}</span> +12% from last month
                </div>
            </div>
            <div class="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
                <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">System Orders</p>
                <h3 class="text-4xl font-black text-gray-900" id="stat-orders">0</h3>
                <div class="mt-4 flex items-center gap-2 text-blue-600 font-black text-[10px] uppercase">
                    <span>${icons.cart}</span> 8 Pending Dispatch
                </div>
            </div>
            <div class="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
                <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Listed Products</p>
                <h3 class="text-4xl font-black text-gray-900" id="stat-products">0</h3>
                <div class="mt-4 flex items-center gap-2 text-indigo-600 font-black text-[10px] uppercase">
                    <span>${icons.box}</span> 24 Active Farmers
                </div>
            </div>
        </div>

        <div class="grid grid-cols-2 gap-8">
            <!-- Recent Transactions -->
            <div class="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden">
                <div class="p-8 border-b border-gray-50 flex justify-between items-center">
                    <h3 class="text-xl font-black text-gray-900 tracking-tight">Recent Transactions</h3>
                    <button class="text-[10px] font-black text-blue-600 uppercase tracking-widest hover:underline bg-transparent border-none cursor-pointer">View All</button>
                </div>
                <div class="overflow-x-auto">
                    <table class="w-full text-left">
                        <thead>
                            <tr class="text-[10px] font-black uppercase text-gray-400 tracking-widest border-b border-gray-50 bg-gray-50/50">
                                <th class="py-4 px-4">Order</th>
                                <th class="py-4 px-4">Customer</th>
                                <th class="py-4 px-4">Total</th>
                                <th class="py-4 px-4">Status</th>
                                <th class="py-4 px-4"></th>
                            </tr>
                        </thead>
                        <tbody id="orders-tbody"></tbody>
                    </table>
                </div>
            </div>

            <!-- Categories -->
            <div class="space-y-8">
                <div class="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
                    <div class="flex justify-between items-center mb-8">
                        <h3 class="text-xl font-black text-gray-900 tracking-tight">Catalog Categories</h3>
                        <button class="bg-gray-900 text-white px-6 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-black transition-all">Manage</button>
                    </div>
                    <div class="grid grid-cols-2 gap-4" id="categories-grid"></div>
                </div>

                <div class="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden">
                    <h3 class="text-xl font-black text-gray-900 tracking-tight mb-8">Inventory Snap-shot</h3>
                    <table class="w-full text-left">
                        <tbody id="products-tbody"></tbody>
                    </table>
                </div>
            </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
          <section class="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden">
            <div class="p-6 border-b border-gray-50">
              <h3 class="text-lg font-black text-gray-900">Unassigned Delivery Queue</h3>
              <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-1">Orders needing dispatcher assignment</p>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-left">
                <thead>
                  <tr class="text-[10px] font-black uppercase text-gray-400 tracking-widest border-b border-gray-50 bg-gray-50/50">
                    <th class="py-3 px-3">Order</th>
                    <th class="py-3 px-3">Customer</th>
                    <th class="py-3 px-3">Status</th>
                  </tr>
                </thead>
                <tbody id="unassigned-tbody"></tbody>
              </table>
            </div>
          </section>

          <section class="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden">
            <div class="p-6 border-b border-gray-50">
              <h3 class="text-lg font-black text-gray-900">Returns Queue</h3>
              <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-1">Pending customer return requests</p>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-left">
                <thead>
                  <tr class="text-[10px] font-black uppercase text-gray-400 tracking-widest border-b border-gray-50 bg-gray-50/50">
                    <th class="py-3 px-3">Order</th>
                    <th class="py-3 px-3">Reason</th>
                    <th class="py-3 px-3">Status</th>
                    <th class="py-3 px-3"></th>
                  </tr>
                </thead>
                <tbody id="returns-tbody"></tbody>
              </table>
            </div>
          </section>
        </div>
      </main>
    </div>
  `;

  container.querySelector('#dash-logout').addEventListener('click', () => {
    api.logout();
    navigateTo('#/login');
  });
}

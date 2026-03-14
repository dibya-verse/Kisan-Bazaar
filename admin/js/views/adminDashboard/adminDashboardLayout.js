import { icons } from '../../utils/icons.js';

export function getAdminDashboardLayout() {
  return `
    <div class="min-h-screen bg-slate-50 flex">
      <!-- Sidebar -->
      <aside class="w-72 bg-white border-r border-slate-100 flex flex-col pt-8 px-6 pb-20 sticky top-20 h-[calc(100vh-80px)] z-40">
        <div class="flex items-center gap-4 mb-10 px-2">
           <div class="w-14 h-14 min-w-[3.5rem] min-h-[3.5rem] bg-gray-900 text-white font-black text-2xl flex items-center justify-center rounded-2xl shadow-lg border-2 border-white shrink-0 select-none" id="admin-user-initial" aria-hidden="true">A</div>
           <div class="min-w-0 flex-1">
             <h3 class="font-black text-gray-900 text-sm tracking-tight leading-none truncate" id="admin-user-name">Admin</h3>
             <span class="text-[10px] font-black text-red-600 uppercase tracking-widest mt-1.5 inline-block bg-red-50 px-2 py-0.5 rounded-md">Super User</span>
           </div>
        </div>

        <div class="nav-label px-2 text-[10px] font-black text-gray-300 uppercase tracking-widest mb-4">Management</div>
        <nav class="flex flex-col gap-1.5">
          <button class="dash-tab-btn active group w-full flex items-center gap-4 px-4 py-4 rounded-2xl bg-gray-900 text-white font-black text-xs uppercase tracking-tight transition-all" data-tab="overview">
            <span class="w-5 h-5">${icons.grid}</span>
            Overview
          </button>
          <button class="dash-tab-btn group w-full flex items-center gap-4 px-4 py-4 rounded-2xl text-gray-400 font-black text-xs uppercase tracking-tight transition-all hover:bg-gray-50" data-tab="vouchers">
            <span class="w-5 h-5">${icons.tag}</span>
            Platform vouchers
          </button>
          <button class="dash-tab-btn group w-full flex items-center gap-4 px-4 py-4 rounded-2xl text-gray-400 font-black text-xs uppercase tracking-tight transition-all hover:bg-gray-50" data-tab="fees">
            <span class="w-5 h-5">${icons.settings || '⚙'}</span>
            Platform fees
          </button>
          <button class="dash-tab-btn group w-full flex items-center gap-4 px-4 py-4 rounded-2xl text-gray-400 font-black text-xs uppercase tracking-tight transition-all hover:bg-gray-50" data-tab="orders">
            <span class="w-5 h-5">${icons.cart}</span>
            Global Orders
          </button>
          <button class="dash-tab-btn group w-full flex items-center gap-4 px-4 py-4 rounded-2xl text-gray-400 font-black text-xs uppercase tracking-tight transition-all hover:bg-gray-50" data-tab="catalog">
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
      <main class="flex-1 p-8 lg:p-12">
        <!-- Overview: KPIs + Recent Transactions only -->
        <div id="admin-panel-overview" class="dash-panel" data-panel="overview">
        <header class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-10">
          <div>
            <h2 class="text-3xl font-black text-gray-900 tracking-tighter">System Overview</h2>
            <p class="text-gray-400 font-bold text-xs uppercase tracking-widest mt-1">Real-time marketplace analytics</p>
          </div>
          <div class="flex items-center gap-3">
             <p id="admin-last-sync" class="text-[10px] font-black uppercase tracking-widest text-gray-400">Last sync: --</p>
             <button id="admin-refresh-dashboard" class="bg-white border border-gray-200 px-4 py-3 rounded-xl flex items-center gap-2 hover:bg-gray-50 transition-all shadow-sm font-black text-[10px] uppercase tracking-widest text-gray-700" type="button">
                <span class="w-4 h-4 text-gray-500">${icons.rotateCcw || '↻'}</span>
                Refresh
             </button>
             <a href="http://localhost:3000/api-docs" target="_blank" rel="noreferrer" class="bg-gray-900 text-white px-4 py-3 rounded-xl flex items-center gap-2 hover:bg-black transition-all shadow-sm font-black text-[10px] uppercase tracking-widest">
                <span class="w-4 h-4">${icons.link || '↗'}</span>
                API Docs
             </a>
          </div>
        </header>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            <div class="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm">
                <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Total Gross Volume</p>
                <h3 class="text-4xl font-black text-gray-900" id="stat-revenue">₹0</h3>
                <div class="mt-4 flex items-center gap-2 text-green-600 font-black text-[10px] uppercase">
                    <span>${icons.checkCircle}</span> Sales to date
                </div>
            </div>
            <div class="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm">
                <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">System Orders</p>
                <h3 class="text-4xl font-black text-gray-900" id="stat-orders">0</h3>
                <div class="mt-4 flex items-center gap-2 text-blue-600 font-black text-[10px] uppercase">
                    <span>${icons.cart}</span> Total orders
                </div>
            </div>
            <div class="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm">
                <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Listed Products</p>
                <h3 class="text-4xl font-black text-gray-900" id="stat-products">0</h3>
                <div class="mt-4 flex items-center gap-2 text-indigo-600 font-black text-[10px] uppercase">
                    <span>${icons.box}</span> In catalog
                </div>
            </div>
        </div>

        <div class="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden">
            <div class="p-8 border-b border-gray-50 flex justify-between items-center">
                <h3 class="text-xl font-black text-gray-900 tracking-tight">Recent Transactions</h3>
                <button type="button" class="dash-tab-btn text-[10px] font-black text-blue-600 uppercase tracking-widest hover:underline bg-transparent border-none cursor-pointer" data-tab="orders">View All</button>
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
        </div>

        <!-- Global Orders: full orders list + unassigned + returns -->
        <div id="admin-panel-orders" class="dash-panel hidden" data-panel="orders">
        <header class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-10">
          <div>
            <h2 class="text-3xl font-black text-gray-900 tracking-tighter">Global Orders</h2>
            <p class="text-gray-400 font-bold text-xs uppercase tracking-widest mt-1">All orders, unassigned queue, and returns</p>
          </div>
          <button id="admin-refresh-orders" type="button" class="bg-white border border-gray-200 px-4 py-3 rounded-xl flex items-center gap-2 hover:bg-gray-50 transition-all shadow-sm font-black text-[10px] uppercase tracking-widest text-gray-700">
            <span class="w-4 h-4 text-gray-500">${icons.rotateCcw || '↻'}</span>
            Refresh
          </button>
        </header>
        <div class="space-y-8">
          <div class="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden">
            <div class="p-6 border-b border-gray-50">
              <h3 class="text-lg font-black text-gray-900">All Orders</h3>
              <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-1">Sorted by date (newest first)</p>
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
                <tbody id="orders-tbody-full"></tbody>
              </table>
            </div>
          </div>
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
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
        </div>
        </div>

        <!-- Catalog: categories + inventory -->
        <div id="admin-panel-catalog" class="dash-panel hidden" data-panel="catalog">
        <header class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-10">
          <div>
            <h2 class="text-3xl font-black text-gray-900 tracking-tighter">Catalog</h2>
            <p class="text-gray-400 font-bold text-xs uppercase tracking-widest mt-1">Categories and product inventory</p>
          </div>
          <button type="button" id="admin-categories-manage" class="bg-gray-900 text-white px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-black transition-all">Manage Categories</button>
        </header>
        <div class="space-y-8">
          <div class="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
            <h3 class="text-xl font-black text-gray-900 tracking-tight mb-6">Categories</h3>
            <div class="grid grid-cols-2 md:grid-cols-3 gap-4" id="categories-grid"></div>
          </div>
          <div class="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden">
            <h3 class="text-xl font-black text-gray-900 tracking-tight mb-6">Inventory</h3>
            <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">Sorted by category, then name</p>
            <table class="w-full text-left">
              <tbody id="products-tbody"></tbody>
            </table>
          </div>
        </div>
        </div>

        <div id="admin-panel-fees" class="dash-panel hidden" data-panel="fees">
          <header class="mb-10">
            <h2 class="text-3xl font-black text-gray-900 tracking-tighter">Platform fees</h2>
            <p class="text-gray-400 font-bold text-xs uppercase tracking-widest mt-1">Configure handling and delivery charges applied to cart and orders</p>
          </header>
          <div class="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm p-8 max-w-xl">
            <form id="admin-fees-form" class="space-y-6">
              <div>
                <label for="fee-handling" class="block text-xs font-black text-gray-500 uppercase tracking-widest mb-2">Handling charge (₹)</label>
                <input type="number" id="fee-handling" name="handlingCharge" min="0" step="0.01" class="w-full border border-gray-200 rounded-xl px-4 py-3 font-bold text-gray-900" />
              </div>
              <div>
                <label for="fee-delivery" class="block text-xs font-black text-gray-500 uppercase tracking-widest mb-2">Delivery charge (₹)</label>
                <input type="number" id="fee-delivery" name="deliveryCharge" min="0" step="0.01" class="w-full border border-gray-200 rounded-xl px-4 py-3 font-bold text-gray-900" />
              </div>
              <div>
                <label for="fee-free-above" class="block text-xs font-black text-gray-500 uppercase tracking-widest mb-2">Free delivery above order amount (₹)</label>
                <input type="number" id="fee-free-above" name="deliveryFreeAboveAmount" min="0" step="1" class="w-full border border-gray-200 rounded-xl px-4 py-3 font-bold text-gray-900" />
                <p class="text-[10px] text-gray-400 mt-1">Delivery charge is waived when cart/order total is at or above this amount.</p>
              </div>
              <button type="submit" id="admin-fees-save" class="bg-gray-900 text-white px-8 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-black transition-all">Save</button>
            </form>
          </div>
        </div>

        <div id="admin-panel-vouchers" class="dash-panel hidden" data-panel="vouchers">
          <header class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-10">
            <div>
              <h2 class="text-3xl font-black text-gray-900 tracking-tighter">Platform vouchers</h2>
              <p class="text-gray-400 font-bold text-xs uppercase tracking-widest mt-1">Create and manage platform-wide discount codes</p>
            </div>
            <button id="admin-voucher-create" class="bg-gray-900 text-white px-6 py-3 rounded-xl flex items-center gap-2 hover:bg-black transition-all shadow-sm font-black text-[10px] uppercase tracking-widest" type="button">
              <span class="w-4 h-4">${icons.plus}</span>
              Create voucher
            </button>
          </header>
          <div class="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden">
            <div class="overflow-x-auto">
              <table class="w-full text-left">
                <thead>
                  <tr class="text-[10px] font-black uppercase text-gray-400 tracking-widest border-b border-gray-50 bg-gray-50/50">
                    <th class="py-4 px-4">Code</th>
                    <th class="py-4 px-4">Type</th>
                    <th class="py-4 px-4">Value</th>
                    <th class="py-4 px-4">Min order</th>
                    <th class="py-4 px-4">Uses</th>
                    <th class="py-4 px-4">Valid</th>
                    <th class="py-4 px-4">Status</th>
                    <th class="py-4 px-4"></th>
                  </tr>
                </thead>
                <tbody id="admin-vouchers-tbody"></tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  `;
}

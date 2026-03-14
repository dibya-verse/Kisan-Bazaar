import { icons } from '../../utils/icons.js';

export function getFarmerDashboardLayout() {
  return `
    <div class="min-h-screen bg-gray-50/50 flex flex-col md:flex-row font-sans">
      <!-- Sidebar -->
      <aside class="w-full md:w-72 bg-white border-r border-gray-100 flex flex-col pt-8 px-6 pb-8 sticky top-0 h-screen z-40 overflow-y-auto shadow-[4px_0_24px_rgba(0,0,0,0.01)] transition-all">
        <div class="flex items-center gap-4 mb-10 px-2 group cursor-pointer dash-profile-link" data-nav="#/profile">
           <div class="w-14 h-14 min-w-[3.5rem] min-h-[3.5rem] bg-green-600 text-white font-black text-2xl flex items-center justify-center rounded-2xl shadow-lg shadow-green-600/20 border-2 border-white group-hover:scale-105 transition-transform select-none shrink-0" id="user-initial" aria-hidden="true">F</div>
           <div class="min-w-0 flex-1">
             <h3 class="font-black text-gray-900 text-sm tracking-tight leading-none truncate" id="user-name">Farmer</h3>
             <span class="text-[10px] font-black text-green-600 uppercase tracking-widest mt-1.5 inline-block bg-green-50 px-2 py-0.5 rounded-md">Verified Farmer</span>
           </div>
        </div>

        <div class="nav-label px-2 text-[10px] font-black text-gray-300 uppercase tracking-widest mb-4">Market Operations</div>
        <nav class="flex flex-col gap-1.5">
          <button class="dash-tab-btn group w-full flex items-center gap-4 px-4 py-4 rounded-2xl border-none cursor-pointer font-black text-xs uppercase tracking-tight transition-all hover:bg-gray-50" data-tab="overview">
            <span class="w-5 h-5 opacity-50 group-hover:opacity-100 transition-opacity">${icons.grid}</span>
            Summary
          </button>
          <button class="dash-tab-btn group w-full flex items-center gap-4 px-4 py-4 rounded-2xl border-none cursor-pointer font-black text-xs uppercase tracking-tight transition-all relative hover:bg-gray-50" data-tab="orders">
            <span class="w-5 h-5 opacity-50 group-hover:opacity-100 transition-opacity">${icons.cart}</span>
            Orders
            <span id="nav-orders-badge" class="absolute right-4 top-1/2 -translate-y-1/2 bg-yellow-400 text-gray-900 text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center shadow-sm invisible">0</span>
          </button>
          <button class="dash-tab-btn group w-full flex items-center gap-4 px-4 py-4 rounded-2xl border-none cursor-pointer font-black text-xs uppercase tracking-tight transition-all hover:bg-gray-50" data-tab="inventory">
            <span class="w-5 h-5 opacity-50 group-hover:opacity-100 transition-opacity">${icons.box}</span>
            Inventory
          </button>
          <button class="dash-tab-btn group w-full flex items-center gap-4 px-4 py-4 rounded-2xl border-none cursor-pointer font-black text-xs uppercase tracking-tight transition-all hover:bg-gray-50" data-tab="vouchers">
            <span class="w-5 h-5 opacity-50 group-hover:opacity-100 transition-opacity">${icons.tag}</span>
            My vouchers
          </button>
        </nav>

        <div class="nav-label px-2 text-[10px] font-black text-gray-300 uppercase tracking-widest mt-10 mb-4">Quick Actions</div>
        <div class="px-2">
           <button class="w-full bg-green-600 text-white py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-green-600/20 hover:bg-green-700 hover:-translate-y-1 transition-all add-product-trigger">
             ${icons.plus} Create Listing
           </button>
        </div>

        <div class="mt-auto px-2 pt-8 border-t border-gray-100">
           <button id="dash-logout" class="w-full flex items-center gap-4 px-4 py-3 text-gray-400 font-black text-[10px] uppercase tracking-widest hover:text-red-500 transition-all bg-transparent border-none cursor-pointer group">
             <span class="w-5 h-5 group-hover:scale-110 transition-transform">${icons.logout || icons.trash}</span>
             Sign Out
           </button>
        </div>
      </aside>

      <!-- Main Content -->
      <main class="flex-1 p-6 md:p-12">
        <header class="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div>
            <h2 class="text-3xl font-black text-gray-900 tracking-tighter" id="greeting">Hello, Farmer</h2>
            <p class="text-gray-400 font-bold text-xs uppercase tracking-widest mt-1" id="greeting-date">Today's Market Status</p>
          </div>
          <div class="flex items-center gap-3">
             <div class="bg-white border border-gray-100 rounded-2xl p-3 flex items-center gap-4 shadow-sm">
                <span class="w-8 h-8 flex items-center justify-center bg-blue-50 text-blue-500 rounded-xl">${icons.bell}</span>
                <div>
                   <p class="text-[10px] font-black text-gray-400 uppercase leading-none">Market Activity</p>
                   <p class="text-xs font-black text-gray-900 mt-1">High Demand</p>
                </div>
             </div>
          </div>
        </header>

        <div id="dashboard-content" class="hidden">
            <!-- OVERVIEW -->
            <div data-panel="overview" class="space-y-8 animate-in">
               <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <div class="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm hover:shadow-md hover:-translate-y-1 relative overflow-hidden group transition-all duration-300">
                     <div class="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-green-500/10 to-transparent rounded-bl-full group-hover:scale-105 transition-transform duration-500"></div>
                     <div class="w-12 h-12 bg-green-50 text-green-600 rounded-2xl flex items-center justify-center mb-4 shadow-sm border border-green-100">${icons.box}</div>
                     <p class="text-[10px] font-black text-gray-500 uppercase tracking-widest">Active Listings</p>
                     <h3 class="text-3xl font-black text-gray-900 mt-1" id="stat-products-num">0</h3>
                  </div>
                  <div class="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm hover:shadow-md hover:-translate-y-1 relative overflow-hidden group transition-all duration-300">
                     <div class="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-blue-500/10 to-transparent rounded-bl-full group-hover:scale-105 transition-transform duration-500"></div>
                     <div class="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-4 shadow-sm border border-blue-100">${icons.cart}</div>
                     <p class="text-[10px] font-black text-gray-500 uppercase tracking-widest">Orders Handled</p>
                     <h3 class="text-3xl font-black text-gray-900 mt-1" id="stat-orders-num">0</h3>
                  </div>
                  <div class="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm hover:shadow-md hover:-translate-y-1 relative overflow-hidden group transition-all duration-300">
                     <div class="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-yellow-500/10 to-transparent rounded-bl-full group-hover:scale-105 transition-transform duration-500"></div>
                     <div class="w-12 h-12 bg-yellow-50 text-yellow-600 rounded-2xl flex items-center justify-center mb-4 shadow-sm border border-yellow-100">${icons.plus}</div>
                     <p class="text-[10px] font-black text-gray-500 uppercase tracking-widest">Total Revenue</p>
                     <h3 class="text-3xl font-black text-gray-900 mt-1" id="stat-earnings">₹0</h3>
                  </div>
                  <div class="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm hover:shadow-md hover:-translate-y-1 relative overflow-hidden group transition-all duration-300">
                     <div class="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-red-500/10 to-transparent rounded-bl-full group-hover:scale-105 transition-transform duration-500"></div>
                     <div class="w-12 h-12 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mb-4 shadow-sm border border-red-100">${icons.user}</div>
                     <p class="text-[10px] font-black text-gray-500 uppercase tracking-widest">Farmer Rating</p>
                     <h3 class="text-3xl font-black text-gray-900 mt-1">4.8</h3>
                  </div>
               </div>

               <!-- MANDI RATES TICKER -->
               <div class="bg-[#002f34] p-4 rounded-3xl overflow-hidden relative">
                  <div class="flex items-center gap-4">
                     <div class="bg-green-600 text-white px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest whitespace-nowrap shadow-lg shadow-green-600/20">LIVE MANDI RATES</div>
                     <div class="flex-1 overflow-hidden">
                        <div class="flex gap-12 animate-scroll-text whitespace-nowrap font-bold text-xs text-white/80">
                           <span>Onion (Nashik): ₹22/kg <span class="text-red-400">↓ 2%</span></span>
                           <span>Tomato (Pimpalgaon): ₹18/kg <span class="text-green-400">↑ 5%</span></span>
                           <span>Spinach (Local): ₹15/bunch <span class="text-green-400">↑ 1%</span></span>
                           <span>Sweet Corn: ₹12/pc <span class="text-gray-400">─ 0%</span></span>
                           <span>Potato (Indore): ₹14/kg <span class="text-red-400">↓ 1%</span></span>
                           <span>Onion (Nashik): ₹22/kg <span class="text-red-400">↓ 2%</span></span>
                        </div>
                     </div>
                  </div>
               </div>

               <!-- INSIGHTS ROW -->
               <div class="grid grid-cols-1 xl:grid-cols-3 gap-6">
                  <!-- Price Trend Chart -->
                  <div class="xl:col-span-2 bg-white rounded-[2.5rem] border border-gray-100 shadow-sm p-8 flex flex-col">
                     <div class="flex justify-between items-center mb-8">
                        <div>
                           <h3 class="text-xl font-black text-gray-900 tracking-tight">Market Price Trends</h3>
                           <p class="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">Estimated demand for coming weeks</p>
                        </div>
                        <div class="flex bg-gray-50 p-1 rounded-xl">
                           <button class="px-4 py-2 bg-white rounded-lg shadow-sm font-black text-[8px] uppercase tracking-widest text-gray-900 border-none cursor-pointer scale-100 active:scale-95 transition-transform">Monthly</button>
                           <button class="px-4 py-2 bg-transparent rounded-lg font-black text-[8px] uppercase tracking-widest text-gray-400 border-none cursor-pointer scale-100 active:scale-95 transition-transform">Weekly</button>
                        </div>
                     </div>
                     <div class="flex-1 min-h-[250px] relative">
                        <canvas id="priceTrendChart"></canvas>
                     </div>
                  </div>

                  <!-- Weather & Harvest Info -->
                  <div class="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm p-8 flex flex-col justify-between">
                     <div>
                        <div class="flex justify-between items-center mb-6">
                           <h3 class="text-xl font-black text-gray-900 tracking-tight">Farm Condition</h3>
                           <span class="p-2 bg-blue-50 text-blue-500 rounded-xl">${icons.mapPin}</span>
                        </div>
                        
                        <div class="space-y-6">
                          <div class="flex items-center gap-6">
                             <div class="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center border border-blue-100 [&_svg]:w-8 [&_svg]:h-8">${icons.cloudSun || icons.mapPin}</div>
                             <div>
                                <p class="text-4xl font-black text-gray-900">28°C</p>
                                <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Partly Cloudy · Nashik</p>
                             </div>
                          </div>
                          
                          <div class="grid grid-cols-2 gap-3">
                             <div class="bg-gray-50 p-4 rounded-2xl">
                                <p class="text-[8px] font-black text-gray-400 uppercase tracking-widest mb-1">Humidity</p>
                                <p class="text-sm font-black text-gray-900">62%</p>
                             </div>
                             <div class="bg-gray-50 p-4 rounded-2xl">
                                <p class="text-[8px] font-black text-gray-400 uppercase tracking-widest mb-1">UV Index</p>
                                <p class="text-sm font-black text-gray-900">Low</p>
                             </div>
                          </div>
                        </div>
                     </div>

                     <div class="mt-8 pt-8 border-t border-gray-50">
                        <div class="flex items-start gap-4 p-4 bg-green-50 rounded-2xl">
                           <span class="text-green-600 mt-1">${icons.shieldCheck || '✓'}</span>
                           <p class="text-xs font-black text-green-800 leading-relaxed uppercase tracking-tight">Best time for harvest is between 7 AM - 10 AM tomorrow for maximum freshness.</p>
                        </div>
                     </div>
                  </div>
               </div>

               <div class="bg-white rounded-[2rem] border border-gray-100 shadow-sm overflow-hidden">
                 <div class="p-8 border-b border-gray-50 flex justify-between items-center">
                    <h3 class="text-xl font-black text-gray-900 tracking-tight">Recent Deliveries</h3>
                    <button class="text-xs font-black text-green-600 uppercase tracking-widest hover:underline bg-transparent border-none cursor-pointer view-all-orders">View History</button>
                 </div>
                 <div class="p-4 overflow-x-auto" id="orders-table"></div>
                  <div id="orders-empty" class="hidden p-20 text-center">
                    <div class="text-gray-200">${icons.box}</div>
                    <p class="mt-4 font-bold text-gray-300 uppercase text-xs tracking-widest">No recent transactions</p>
                 </div>
               </div>
            </div>

           <!-- INVENTORY -->
           <div data-panel="inventory" class="hidden animate-in">
              <div class="flex justify-between items-end mb-8">
                 <div>
                    <h3 class="text-2xl font-black text-gray-900 tracking-tight">Product Inventory</h3>
                    <p class="text-gray-400 font-bold text-xs uppercase tracking-widest mt-1">Manage your active marketplace listings</p>
                 </div>
                 <button class="bg-gray-900 text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg hover:bg-black transition-all add-product-trigger">
                    ${icons.plus} Register Produce
                 </button>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4" id="products-list"></div>
                <div id="products-empty" class="hidden p-32 text-center rounded-[3rem] border-2 border-dashed border-gray-200">
                  <div class="w-20 h-20 bg-gray-50 text-gray-200 rounded-full flex items-center justify-center mb-6">${icons.box}</div>
                  <h4 class="font-black text-gray-900 text-xl tracking-tight">Inventory is Empty</h4>
                  <p class="text-gray-400 font-medium mt-2 max-w-xs mx-auto">Start listing your fresh farm products to reach thousands of customers.</p>
                  <button class="bg-green-600 text-white mt-8 px-10 py-4 rounded-2xl font-black text-sm shadow-xl hover:bg-green-700 transition-all add-product-trigger">Create My First Listing</button>
              </div>
           </div>

           <!-- FULL ORDERS -->
           <div data-panel="orders" class="hidden animate-in">
              <div class="bg-white rounded-[2rem] border border-gray-100 shadow-sm overflow-hidden">
                <div class="p-8 border-b border-gray-50">
                   <h3 class="text-xl font-black text-gray-900 tracking-tight">Order Management</h3>
                   <p class="text-gray-400 font-bold text-xs uppercase tracking-widest mt-1">Accept & Fulfill incoming orders</p>
                </div>
                <div class="p-4 overflow-x-auto" id="orders-table-full"></div>
                <div id="orders-empty-full" class="hidden p-32 text-center">
                   <p class="font-bold text-gray-300 uppercase text-xs tracking-widest">No order history found</p>
                </div>
              </div>
           </div>

           <!-- MY VOUCHERS -->
           <div data-panel="vouchers" class="hidden animate-in">
              <div class="flex justify-between items-end mb-8">
                 <div>
                    <h3 class="text-2xl font-black text-gray-900 tracking-tight">Discount vouchers for your products</h3>
                    <p class="text-gray-400 font-bold text-xs uppercase tracking-widest mt-1">Create and manage discount codes that apply only to your products</p>
                 </div>
                 <button id="farmer-voucher-create" class="bg-green-600 text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg hover:bg-green-700 transition-all flex items-center gap-2" type="button">
                    <span class="w-4 h-4">${icons.plus}</span>
                    Create voucher
                 </button>
              </div>
              <div class="bg-white rounded-[2rem] border border-gray-100 shadow-sm overflow-hidden">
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
                    <tbody id="farmer-vouchers-tbody"></tbody>
                  </table>
                </div>
              </div>
           </div>
        </div>
      </main>
    </div>
    
    <style>
      @keyframes slideUp { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }
      @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
      @keyframes scrollText {
        0% { transform: translateX(0); }
        100% { transform: translateX(-50%); }
      }
      .animate-scroll-text {
        animation: scrollText 30s linear infinite;
        width: max-content;
      }
      .slide-up { animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
      .fade-in { animation: fadeIn 0.4s ease-out; }
      .animate-in { animation: slideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) both; }
      
      /* Smooth scroll for side panels */
      .dash-panel { scroll-behavior: smooth; }
      
      /* Custom Table Hover Effects */
      tbody tr:hover { background-color: rgba(249, 250, 251, 0.8) !important; }
      .group:hover .group-hover\\:opacity-100 { opacity: 1 !important; transform: translateX(0); }
      .group .group-hover\\:opacity-100 { transform: translateX(10px); transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
    </style>
  `;
}
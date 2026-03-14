import { icons } from '../../utils/icons.js';

export function getProfileLayout(user) {
  const isFarmer = user.role === 'farmer';
  const isDelivery = user.role === 'delivery';
  const isAdmin = user.role === 'admin';
  const showAddressesPayments = user.role === 'consumer';
  const showMyOrdersLink = user.role === 'consumer' || isAdmin;
  const showDashboardLink = isFarmer || isAdmin;
  const showDeliveriesLink = isDelivery || isAdmin;

  const roleLabel = user.role === 'delivery' ? 'Delivery Partner' : isFarmer ? 'Verified Farmer' : 'Prime Consumer';
  const initial = (user.firstName || '?')[0].toUpperCase();
  const name = user.firstName + (user.lastName ? ' ' + user.lastName : '');

  let navItems = `
      <button class="profile-nav-btn w-full flex items-center gap-4 px-5 py-4 rounded-2xl border-none cursor-pointer font-black text-xs uppercase tracking-widest transition-all" data-section="overview">
        <span class="w-5 h-5">${icons.user}</span> Overview
      </button>
  `;

  if (showAddressesPayments) {
    navItems += `
      <button class="profile-nav-btn w-full flex items-center gap-4 px-5 py-4 rounded-2xl border-none cursor-pointer font-black text-xs uppercase tracking-widest transition-all" data-section="addresses">
        <span class="w-5 h-5">${icons.mapPin}</span> Addresses
      </button>
      <button class="profile-nav-btn w-full flex items-center gap-4 px-5 py-4 rounded-2xl border-none cursor-pointer font-black text-xs uppercase tracking-widest transition-all" data-section="payments">
        <span class="w-5 h-5">${icons.creditCard}</span> Payments
      </button>
    `;
  }

  let activityItems = '';
  if (showMyOrdersLink) {
    activityItems += `
      <a href="#/orders" class="w-full flex items-center gap-4 px-5 py-4 rounded-2xl border-none no-underline text-gray-500 hover:text-gray-900 hover:bg-gray-50 font-black text-xs uppercase tracking-widest transition-all">
        <span class="w-5 h-5">${icons.cart}</span> My Orders
      </a>
    `;
  }
  if (showDashboardLink) {
    activityItems += `
      <a href="#/farmer" class="w-full flex items-center gap-4 px-5 py-4 rounded-2xl border-none no-underline text-gray-500 hover:text-gray-900 hover:bg-gray-50 font-black text-xs uppercase tracking-widest transition-all mt-1">
        <span class="w-5 h-5">${icons.cart}</span> Dashboard
      </a>
    `;
  }
  if (showDeliveriesLink) {
    activityItems += `
      <a href="#/delivery" class="w-full flex items-center gap-4 px-5 py-4 rounded-2xl border-none no-underline text-gray-500 hover:text-gray-900 hover:bg-gray-50 font-black text-xs uppercase tracking-widest transition-all mt-1">
        <span class="w-5 h-5">${icons.mapPin}</span> Deliveries
      </a>
    `;
  }

  return `
    <div class="min-h-screen bg-gray-50 flex flex-col md:flex-row pt-20">
      <!-- Account Sidebar -->
      <aside class="w-full md:w-80 bg-white border-r border-gray-100 flex flex-col p-8 md:h-[calc(100vh-80px)] sticky top-20 overflow-y-auto z-40">
        <div class="flex items-center gap-5 mb-10">
          <div class="w-16 h-16 bg-green-600 text-white font-black text-2xl flex items-center justify-center rounded-[1.5rem] shadow-lg shadow-green-600/20" id="profile-initial">
            ${initial}
          </div>
          <div>
            <h2 class="text-xl font-black text-gray-900 tracking-tight leading-none" id="profile-name">
              ${name}
            </h2>
            <p class="text-[10px] font-black text-green-600 uppercase tracking-widest mt-1.5 inline-block bg-green-50 px-2 py-0.5 rounded-md">
              ${roleLabel}
            </p>
          </div>
        </div>

        <nav class="flex flex-col gap-1">
          <div class="px-5 py-2 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">Account</div>
          ${navItems}
          
          <div class="px-5 py-2 mt-4 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">Security</div>
          <button class="profile-nav-btn w-full flex items-center gap-4 px-5 py-4 rounded-2xl border-none cursor-pointer font-black text-xs uppercase tracking-widest transition-all" data-section="security">
            <span class="w-5 h-5">${icons.shieldCheck}</span> Password
          </button>
          
          ${activityItems ? `
          <div class="px-5 py-2 mt-4 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">Activity</div>
          ${activityItems}
          ` : ''}
        </nav>

        <div class="mt-auto pt-8 border-t border-gray-100">
          <button id="logout-btn" class="w-full flex items-center justify-center gap-3 py-4 rounded-2xl border-2 border-red-50 text-red-500 font-black text-xs uppercase tracking-widest hover:bg-red-50 transition-all cursor-pointer">
            <span class="inline-flex [&_svg]:w-5 [&_svg]:h-5">${icons.logout}</span>
            Sign Out
          </button>
        </div>
      </aside>

      <!-- Main Content Area -->
      <main class="flex-1 p-6 md:p-12">
        <div id="profile-dynamic-content" class="max-w-4xl mx-auto">
          <!-- Content injected here -->
        </div>
      </main>
    </div>
  `;
}
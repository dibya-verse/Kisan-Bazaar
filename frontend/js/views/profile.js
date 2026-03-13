import { api } from '../api.js';
import { navigateTo } from '../router.js';
import { icons } from '../utils/icons.js';
import { showToast, showModal } from '../modal.js';
import { requireAuth } from '../hooks/session.js';
import { runSafe } from '../hooks/asyncAction.js';

let currentSection = 'overview';

export function renderProfile(container, ctx) {
  const user = requireAuth({ fallbackPath: '#/login' });
  if (!user) {
    return;
  }

  const isFarmer = user.role === 'farmer';
  const isDelivery = user.role === 'delivery';
  const isAdmin = user.role === 'admin';
  const showAddressesPayments = user.role === 'consumer' || isAdmin;
  const showMyOrdersLink = user.role === 'consumer' || isAdmin;
  const showDashboardLink = isFarmer || isAdmin;
  const showDeliveriesLink = isDelivery || isAdmin;

  container.innerHTML = `
    <div class="min-h-screen bg-gray-50 flex flex-col md:flex-row pt-20">
      <!-- Account Sidebar -->
      <aside class="w-full md:w-80 bg-white border-r border-gray-100 flex flex-col p-8 md:h-[calc(100vh-80px)] sticky top-20 overflow-y-auto z-40">
        <div class="flex items-center gap-5 mb-10">
          <div class="w-16 h-16 bg-green-600 text-white font-black text-2xl flex items-center justify-center rounded-[1.5rem] shadow-lg shadow-green-600/20" id="profile-initial">
            ${(user.firstName || '?')[0].toUpperCase()}
          </div>
          <div>
            <h2 class="text-xl font-black text-gray-900 tracking-tight leading-none" id="profile-name">
              ${user.firstName} ${user.lastName || ''}
            </h2>
            <p class="text-[10px] font-black text-green-600 uppercase tracking-widest mt-1.5 inline-block bg-green-50 px-2 py-0.5 rounded-md">
              ${user.role === 'delivery' ? 'Delivery Partner' : isFarmer ? 'Verified Farmer' : 'Prime Consumer'}
            </p>
          </div>
        </div>

        <nav class="flex flex-col gap-1">
          <div class="px-5 py-2 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">Account</div>
          <button class="profile-nav-btn w-full flex items-center gap-4 px-5 py-4 rounded-2xl border-none cursor-pointer font-black text-xs uppercase tracking-widest transition-all" data-section="overview">
            <span class="w-5 h-5">${icons.user}</span> Overview
          </button>
          ${showAddressesPayments ? `
          <button class="profile-nav-btn w-full flex items-center gap-4 px-5 py-4 rounded-2xl border-none cursor-pointer font-black text-xs uppercase tracking-widest transition-all" data-section="addresses">
            <span class="w-5 h-5">${icons.mapPin}</span> Addresses
          </button>
          <button class="profile-nav-btn w-full flex items-center gap-4 px-5 py-4 rounded-2xl border-none cursor-pointer font-black text-xs uppercase tracking-widest transition-all" data-section="payments">
            <span class="w-5 h-5">${icons.creditCard}</span> Payments
          </button>
          ` : ''}
          <div class="px-5 py-2 mt-4 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">Security</div>
          <button class="profile-nav-btn w-full flex items-center gap-4 px-5 py-4 rounded-2xl border-none cursor-pointer font-black text-xs uppercase tracking-widest transition-all" data-section="security">
            <span class="w-5 h-5">${icons.shieldCheck}</span> Password
          </button>
          ${showMyOrdersLink ? `
          <div class="px-5 py-2 mt-4 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">Activity</div>
          <a href="#/orders" class="w-full flex items-center gap-4 px-5 py-4 rounded-2xl border-none no-underline text-gray-500 hover:text-gray-900 hover:bg-gray-50 font-black text-xs uppercase tracking-widest transition-all">
            <span class="w-5 h-5">${icons.cart}</span> My Orders
          </a>
          ` : ''}
          ${showDashboardLink ? `
          <a href="#/farmer" class="w-full flex items-center gap-4 px-5 py-4 rounded-2xl border-none no-underline text-gray-500 hover:text-gray-900 hover:bg-gray-50 font-black text-xs uppercase tracking-widest transition-all mt-1">
            <span class="w-5 h-5">${icons.cart}</span> Dashboard
          </a>
          ` : ''}
          ${showDeliveriesLink ? `
          <a href="#/delivery" class="w-full flex items-center gap-4 px-5 py-4 rounded-2xl border-none no-underline text-gray-500 hover:text-gray-900 hover:bg-gray-50 font-black text-xs uppercase tracking-widest transition-all mt-1">
            <span class="w-5 h-5">${icons.mapPin}</span> Deliveries
          </a>
          ` : ''}
        </nav>


        <div class="mt-auto pt-8 border-t border-gray-100">
          <button id="logout-btn" class="w-full flex items-center justify-center gap-3 py-4 rounded-2xl border-2 border-red-50 text-red-500 font-black text-xs uppercase tracking-widest hover:bg-red-50 transition-all cursor-pointer">
            ${icons.logout} Sign Out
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

  // Bind side navigation
  container.querySelectorAll('.profile-nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      currentSection = btn.dataset.section;
      updateView(container);
    });
  });

  container.querySelector('#logout-btn').addEventListener('click', () => {
    api.logout();
    navigateTo('#/login');
  });

  updateView(container);
}

function updateView(container) {
  const content = container.querySelector('#profile-dynamic-content');
  const user = api.getStoredUser();
  const canSeeAddressesPayments = user && (user.role === 'consumer' || user.role === 'admin');

  // Update Nav Active State
  container.querySelectorAll('.profile-nav-btn').forEach(btn => {
    const isActive = btn.dataset.section === currentSection;
    btn.classList.toggle('bg-gray-900', isActive);
    btn.classList.toggle('text-white', isActive);
    btn.classList.toggle('text-gray-400', !isActive);
    btn.classList.toggle('hover:bg-gray-50', !isActive);
    btn.classList.toggle('hover:text-gray-900', !isActive);
  });

  if (currentSection === 'overview') renderOverview(content, user);
  else if (currentSection === 'addresses' && canSeeAddressesPayments) renderAddresses(content);
  else if (currentSection === 'payments' && canSeeAddressesPayments) renderPayments(content);
  else if (currentSection === 'security') renderSecurity(content);
  else if (currentSection === 'addresses' || currentSection === 'payments') renderOverview(content, user);
}

function renderSecurity(container) {
  container.innerHTML = `
    <div class="space-y-10 animate-fade-in">
      <header>
        <h1 class="text-4xl font-black text-gray-900 tracking-tighter">Security</h1>
        <p class="text-gray-400 font-bold text-sm uppercase tracking-widest mt-2">Update your password and protect your account.</p>
      </header>

      <div class="bg-white p-10 rounded-[2.5rem] border border-gray-100 shadow-sm max-w-xl">
        <form id="change-pw-form" class="space-y-6">
          <div>
            <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Current Password</label>
            <input type="password" name="oldPassword" class="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 px-6 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all" placeholder="••••••••" required/>
          </div>
          <div>
            <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">New Password</label>
            <input type="password" name="newPassword" class="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 px-6 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all" placeholder="Min 6 characters" required minlength="6"/>
          </div>
          <div>
            <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Confirm New Password</label>
            <input type="password" id="confirm-pw" class="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 px-6 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all" placeholder="••••••••" required/>
          </div>
          <button type="submit" class="w-full bg-gray-900 text-white rounded-2xl py-4 font-black text-sm uppercase tracking-widest shadow-xl hover:bg-black transition-all">Update Credentials</button>
        </form>
      </div>
    </div>
  `;

  container.querySelector('#change-pw-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = Object.fromEntries(fd);
    if (body.newPassword !== container.querySelector('#confirm-pw').value) {
      return showToast('Passwords do not match', 'error');
    }
    try {
      await api.auth.changePassword(body);
      showToast('Password changed successfully');
      e.target.reset();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}


function renderOverview(container, user) {
  const isFarmer = user.role === 'farmer';
  const isDelivery = user.role === 'delivery';
  const isAdmin = user.role === 'admin';
  const membershipLabel = isDelivery ? 'DELIVERY PARTNER' : isFarmer ? 'PLATINUM SELLER' : 'VERIFIED BUYER';
  const overviewSubtitle = isDelivery ? 'Manage your delivery partner account.' : isFarmer ? 'Manage your personal information and farm details.' : 'Manage your personal information and delivery preferences.';

  container.innerHTML = `
    <div class="space-y-10 animate-fade-in">
      <header>
        <h2 class="text-3xl font-black text-gray-900 tracking-tight">Account Overview</h2>
        <p class="text-gray-400 font-bold text-sm uppercase tracking-widest mt-2">${overviewSubtitle}</p>
      </header>

      ${isAdmin ? `
      <div class="bg-yellow-50 border-2 border-yellow-100 rounded-[2rem] p-8 flex items-center justify-between">
        <div>
          <h3 class="text-xl font-black text-yellow-900 tracking-tight">Administrator Control</h3>
          <p class="text-yellow-700 text-xs font-bold uppercase tracking-widest mt-1">Full System Visualization Active</p>
        </div>
        <div class="flex gap-3">
          <a href="#/farmer" class="bg-white text-yellow-900 px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-yellow-100 transition-all border-none no-underline shadow-sm">Dashboard</a>
          <a href="#/delivery" class="bg-white text-yellow-900 px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-yellow-100 transition-all border-none no-underline shadow-sm">Deliveries</a>
        </div>
      </div>
      ` : ''}

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm relative overflow-hidden group">
           <div class="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">${icons.user}</div>
           <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Full Name</p>
           <h4 class="text-xl font-black text-gray-900">${user.firstName} ${user.lastName || ''}</h4>
        </div>
        <div class="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm relative overflow-hidden group">
           <div class="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">${icons.bell}</div>
           <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Email Address</p>
           <h4 class="text-xl font-black text-gray-900">${user.email}</h4>
        </div>
        <div class="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm relative overflow-hidden group">
           <div class="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">${icons.mapPin}</div>
           <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Mobile</p>
           <h4 class="text-xl font-black text-gray-900">${user.phone || 'Not set'}</h4>
        </div>
        <div class="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm relative overflow-hidden group">
           <div class="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">${icons.shieldCheck}</div>
           <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Membership</p>
           <h4 class="text-xl font-black text-green-600">${membershipLabel}</h4>
        </div>
      </div>

      ${isDelivery ? `
      <div class="bg-white rounded-[2.5rem] p-10 border-2 border-gray-100 shadow-sm overflow-hidden relative">
        <h3 class="text-2xl font-black text-gray-900 tracking-tight mb-4">Deliveries</h3>
        <p class="text-gray-500 font-medium mb-6">Manage your assigned deliveries and verify drop-offs.</p>
        <a href="#/delivery" class="inline-flex items-center gap-2 bg-gray-900 text-white px-8 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-black transition-all no-underline">View Deliveries</a>
      </div>
      ` : ''}
      ${isFarmer ? `
      <div class="bg-white rounded-[2.5rem] p-10 border-2 border-green-100 shadow-xl overflow-hidden relative">
        <div class="absolute -right-10 -top-10 w-40 h-40 bg-green-50 rounded-full blur-3xl opacity-50"></div>
        <h3 class="text-2xl font-black text-gray-900 tracking-tight mb-8">Business Information</h3>
        <div class="grid md:grid-cols-2 gap-10">
           <div>
              <label class="block text-[10px] font-black text-gray-300 uppercase tracking-widest mb-2">Business Name</label>
              <p class="text-sm font-black text-gray-900">${user.firstName}'s Fresh Harvest</p>
           </div>
           <div>
              <label class="block text-[10px] font-black text-gray-300 uppercase tracking-widest mb-2">Primary Market</label>
              <p class="text-sm font-black text-gray-900">${user.location || 'Maharashtra Regional'}</p>
           </div>
           <div>
              <label class="block text-[10px] font-black text-gray-300 uppercase tracking-widest mb-2">Verification Status</label>
              <div class="flex items-center gap-2 mt-1">
                 <span class="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                 <p class="text-xs font-black text-green-600 uppercase tracking-widest">Active & Authenticated</p>
              </div>
           </div>
           <div>
              <button class="bg-gray-900 text-white px-8 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-black transition-all">Edit Business Data</button>
           </div>
        </div>
      </div>
      ` : (user.role === 'consumer' || user.role === 'admin') ? `
      <div class="bg-gray-900 rounded-[2.5rem] p-10 text-white flex flex-col md:flex-row items-center justify-between gap-8">
        <div>
           <h3 class="text-2xl font-black tracking-tight">KisanBazaar Rewards</h3>
           <p class="text-gray-400 font-medium mt-2">Earn points for every purchase from local farms.</p>
        </div>
        <button type="button" class="bg-white text-gray-900 px-8 py-4 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-green-500 hover:text-white transition-all">View Points</button>
      </div>
      ` : ''}
    </div>
  `;
}

async function renderAddresses(container) {
  container.innerHTML = `
    <div class="space-y-10 animate-fade-in">
      <div class="flex items-end justify-between">
        <header>
          <h1 class="text-4xl font-black text-gray-900 tracking-tighter">Delivery Addresses</h1>
          <p class="text-gray-400 font-bold text-sm uppercase tracking-widest mt-2">Where should we deliver your fresh harvest?</p>
        </header>
        <button id="add-address-btn" class="bg-green-600 text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-green-700 shadow-xl shadow-green-600/20 transition-all flex items-center gap-2">
          ${icons.plus} Add New Address
        </button>
      </div>

      <div class="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
        <div class="flex items-center gap-4 mb-8">
           <button class="flex-1 bg-green-50 text-green-700 py-4 rounded-xl font-black text-xs uppercase tracking-widest border-2 border-green-100 hover:bg-green-100 transition-all flex items-center justify-center gap-2">
             <span class="w-4 h-4">${icons.mapPin}</span> Detect my location
           </button>
           <div class="relative flex-[2]">
             <span class="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">${icons.search}</span>
             <input type="text" class="w-full bg-gray-50 border border-gray-100 rounded-xl py-4 pl-12 pr-4 text-xs font-bold outline-none focus:bg-white focus:border-green-600 transition-all" placeholder="Search delivery location..."/>
           </div>
        </div>

        <h3 class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-6 ml-1">Your saved addresses</h3>
        <div id="address-list" class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="col-span-full py-10 text-center flex flex-col items-center">
             <div class="w-8 h-8 border-4 border-gray-100 border-t-green-600 rounded-full animate-spin"></div>
          </div>
        </div>
      </div>
    </div>
  `;

  const list = container.querySelector('#address-list');
  const response = await runSafe(() => api.profile.addresses.list(), {
    errorMessage: 'Failed to load addresses',
  });
  if (!response?.data) return;
  const addresses = response.data;
  if (addresses.length === 0) {
      list.innerHTML = `
        <div class="col-span-full py-16 text-center bg-gray-50 border-2 border-dashed border-gray-100 rounded-3xl flex flex-col items-center">
           <div class="w-16 h-16 bg-white text-gray-200 rounded-full flex items-center justify-center mb-4">${icons.mapPin}</div>
           <h4 class="text-lg font-black text-gray-900">No saved locations</h4>
           <button id="add-first-address" class="text-green-600 font-bold text-[10px] uppercase tracking-widest mt-2 hover:underline">Add your first address</button>
        </div>
      `;
      container.querySelector('#add-first-address')?.addEventListener('click', () => showAddressModal(container));
  } else {
      list.innerHTML = '';
      addresses.forEach(addr => {
        const div = document.createElement('div');
        div.className = `bg-white p-6 rounded-2xl border ${addr.isDefault ? 'border-green-600 bg-green-50/10' : 'border-gray-100'} hover:border-green-600 transition-all cursor-pointer group relative`;
        div.innerHTML = `
          <div class="flex gap-4">
            <div class="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center text-gray-400 group-hover:bg-green-100 group-hover:text-green-600 transition-colors">
              ${icons.mapPin}
            </div>
            <div class="flex-1">
              <div class="flex justify-between items-start">
                <h4 class="font-black text-gray-900 text-sm">${addr.label || 'Home'} ${addr.isDefault ? '<span class="ml-2 text-[8px] bg-green-600 text-white px-1.5 py-0.5 rounded-md">DEFAULT</span>' : ''}</h4>
                <div class="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button class="p-1.5 hover:bg-green-50 text-green-600 rounded-lg edit-addr" data-id="${addr.id}">${icons.pencil}</button>
                  <button class="p-1.5 hover:bg-red-50 text-red-500 rounded-lg delete-addr" data-id="${addr.id}">${icons.trash}</button>
                </div>
              </div>
              <p class="text-[11px] text-gray-500 font-bold mt-0.5 leading-relaxed">
                ${addr.houseNumber ? `${addr.houseNumber}, ` : ''}${addr.floor ? `Floor ${addr.floor}, ` : ''}${addr.addressLine}, ${addr.city}, ${addr.pincode}
              </p>
            </div>
          </div>
        `;
        div.querySelector('.delete-addr').addEventListener('click', (e) => { e.stopPropagation(); deleteAddress(container, addr.id); });
        div.querySelector('.edit-addr').addEventListener('click', (e) => { e.stopPropagation(); showAddressModal(container, addr); });
        list.appendChild(div);
      });
  }

  container.querySelector('#add-address-btn').addEventListener('click', () => showAddressModal(container));
}

function showAddressModal(container, existing = null) {
  const overlay = document.createElement('div');
  overlay.className = 'fixed inset-0 z-[200] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-md fade-in';
  
  let selectedLabel = existing?.label || 'Home';

  overlay.innerHTML = `
    <div class="bg-white rounded-[3rem] w-full max-w-2xl max-h-[90vh] shadow-2xl slide-up relative overflow-hidden flex flex-col md:flex-row">
      <!-- Left: Mock Map Placeholder -->
      <div class="hidden md:flex w-72 bg-gray-100 relative overflow-hidden flex-col items-center justify-center text-center p-8 bg-[url('https://maps.googleapis.com/maps/api/staticmap?center=20.2961,85.8245&zoom=15&size=400x800&key=MOCK_KEY')] bg-cover">
          <div class="absolute inset-0 bg-gray-900/10"></div>
          <div class="relative z-10 w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-2xl animate-bounce">
              <span class="text-red-600 w-8 h-8">${icons.mapPin}</span>
          </div>
          <div class="absolute bottom-6 left-6 right-6 bg-white/90 backdrop-blur p-4 rounded-2xl shadow-xl text-left border border-white">
              <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Delivering to</p>
              <p class="text-xs font-black text-gray-900 truncate" id="map-address-preview">${existing?.addressLine || 'Point on Map'}</p>
          </div>
      </div>

      <!-- Right: Form -->
      <div class="flex-1 p-10 overflow-y-auto">
        <button class="absolute top-8 right-8 z-20 p-2 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors close-modal">${icons.x}</button>
        
        <div class="mb-10">
          <h2 class="text-2xl font-black text-gray-900 tracking-tight">Enter complete address</h2>
          <p class="text-gray-400 font-bold text-[10px] uppercase tracking-widest mt-1">Provide details for a seamless delivery experience.</p>
        </div>

        <form class="space-y-6" id="addr-form">
          <!-- Label Chips -->
          <div class="flex flex-wrap gap-3 mb-2">
            ${['Home', 'Work', 'Hotel', 'Other'].map(l => `
              <button type="button" class="label-chip px-5 py-2.5 rounded-xl border-2 font-black text-[10px] uppercase tracking-widest transition-all ${selectedLabel === l ? 'bg-green-600 border-green-600 text-white shadow-lg shadow-green-600/20' : 'bg-white border-gray-100 text-gray-400 hover:border-gray-200'}" data-label="${l}">
                ${l}
              </button>
            `).join('')}
          </div>

          <div class="grid grid-cols-2 gap-5">
            <div>
              <div class="relative group">
                <input type="text" name="houseNumber" class="peer w-full bg-gray-50 border border-gray-100 rounded-2xl py-4.5 px-6 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all placeholder-transparent" placeholder="House No." value="${existing?.houseNumber || ''}" id="input-house"/>
                <label for="input-house" class="absolute left-6 top-4.5 text-[10px] font-black text-gray-400 uppercase tracking-widest transition-all peer-placeholder-shown:text-sm peer-placeholder-shown:top-4.5 peer-focus:top-1.5 peer-focus:text-[8px] peer-focus:text-green-600 ${existing?.houseNumber ? 'top-1.5 text-[8px] text-green-600' : ''}">House No.</label>
              </div>
            </div>

            <div>
              <div class="relative group">
                <input type="text" name="floor" class="peer w-full bg-gray-50 border border-gray-100 rounded-2xl py-4.5 px-6 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all placeholder-transparent" placeholder="Floor (Optional)" value="${existing?.floor || ''}" id="input-floor"/>
                <label for="input-floor" class="absolute left-6 top-4.5 text-[10px] font-black text-gray-400 uppercase tracking-widest transition-all peer-placeholder-shown:text-sm peer-placeholder-shown:top-4.5 peer-focus:top-1.5 peer-focus:text-[8px] peer-focus:text-green-600 ${existing?.floor ? 'top-1.5 text-[8px] text-green-600' : ''}">Floor (Optional)</label>
              </div>
            </div>

            <div class="col-span-2">
              <div class="relative group">
                <input type="text" name="addressLine" class="peer w-full bg-gray-50 border border-gray-100 rounded-2xl py-4.5 px-6 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all placeholder-transparent" placeholder="Building / Landmark / Area" value="${existing?.addressLine || ''}" required id="input-addressline"/>
                <label for="input-addressline" class="absolute left-6 top-4.5 text-[10px] font-black text-gray-400 uppercase tracking-widest transition-all peer-placeholder-shown:text-sm peer-placeholder-shown:top-4.5 peer-focus:top-1.5 peer-focus:text-[8px] peer-focus:text-green-600 ${existing?.addressLine ? 'top-1.5 text-[8px] text-green-600' : ''}">Building / Area / Landmark *</label>
              </div>
            </div>

            <div>
              <div class="relative group">
                <input type="text" name="city" class="peer w-full bg-gray-50 border border-gray-100 rounded-2xl py-4.5 px-6 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all placeholder-transparent" placeholder="City" value="${existing?.city || ''}" required id="input-city"/>
                <label for="input-city" class="absolute left-6 top-4.5 text-[10px] font-black text-gray-400 uppercase tracking-widest transition-all peer-placeholder-shown:text-sm peer-placeholder-shown:top-4.5 peer-focus:top-1.5 peer-focus:text-[8px] peer-focus:text-green-600 ${existing?.city ? 'top-1.5 text-[8px] text-green-600' : ''}">City *</label>
              </div>
            </div>

            <div>
              <div class="relative group">
                <input type="text" name="pincode" class="peer w-full bg-gray-50 border border-gray-100 rounded-2xl py-4.5 px-6 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all placeholder-transparent" placeholder="Pincode" value="${existing?.pincode || ''}" required id="input-pincode"/>
                <label for="input-pincode" class="absolute left-6 top-4.5 text-[10px] font-black text-gray-400 uppercase tracking-widest transition-all peer-placeholder-shown:text-sm peer-placeholder-shown:top-4.5 peer-focus:top-1.5 peer-focus:text-[8px] peer-focus:text-green-600 ${existing?.pincode ? 'top-1.5 text-[8px] text-green-600' : ''}">Pincode *</label>
              </div>
            </div>

            <div class="col-span-2">
              <div class="relative group">
                <input type="text" name="fullName" class="peer w-full bg-gray-50 border border-gray-100 rounded-2xl py-4.5 px-6 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all placeholder-transparent" placeholder="Your name" value="${existing?.fullName || ''}" required id="input-fullname"/>
                <label for="input-fullname" class="absolute left-6 top-4.5 text-[10px] font-black text-gray-400 uppercase tracking-widest transition-all peer-placeholder-shown:text-sm peer-placeholder-shown:top-4.5 peer-focus:top-1.5 peer-focus:text-[8px] peer-focus:text-green-600 ${existing?.fullName ? 'top-1.5 text-[8px] text-green-600' : ''}">Your name *</label>
              </div>
            </div>

            <div class="col-span-2">
              <div class="relative group">
                <input type="tel" name="phoneNumber" class="peer w-full bg-gray-50 border border-gray-100 rounded-2xl py-4.5 px-6 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all placeholder-transparent" placeholder="Your phone number" value="${existing?.phoneNumber || ''}" required id="input-phone"/>
                <label for="input-phone" class="absolute left-6 top-4.5 text-[10px] font-black text-gray-400 uppercase tracking-widest transition-all peer-placeholder-shown:text-sm peer-placeholder-shown:top-4.5 peer-focus:top-1.5 peer-focus:text-[8px] peer-focus:text-green-600 ${existing?.phoneNumber ? 'top-1.5 text-[8px] text-green-600' : ''}">Phone number for delivery *</label>
              </div>
            </div>
          </div>

          <!-- Hidden coordinates (Mocking GPS) -->
          <input type="hidden" name="latitude" value="${existing?.latitude || '20.2961'}"/>
          <input type="hidden" name="longitude" value="${existing?.longitude || '85.8245'}"/>

          <div class="flex items-center gap-4 py-2">
             <input type="checkbox" name="isDefault" class="w-6 h-6 accent-green-600 rounded-lg" ${existing?.isDefault ? 'checked' : ''} id="check-default"/>
             <label for="check-default" class="text-[11px] font-bold text-gray-400 uppercase tracking-widest cursor-pointer select-none">Set as default delivery location</label>
          </div>

          <button type="submit" class="w-full bg-green-600 text-white rounded-[1.5rem] py-5 font-black text-sm uppercase tracking-widest shadow-2xl shadow-green-600/30 hover:bg-green-700 hover:-translate-y-1 active:scale-95 transition-all mt-4">
            Save Address
          </button>
        </form>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  
  const chips = overlay.querySelectorAll('.label-chip');
  chips.forEach(c => {
    c.addEventListener('click', () => {
      selectedLabel = c.dataset.label;
      chips.forEach(chip => {
          const active = chip.dataset.label === selectedLabel;
          chip.className = `label-chip px-5 py-2.5 rounded-xl border-2 font-black text-[10px] uppercase tracking-widest transition-all ${active ? 'bg-green-600 border-green-600 text-white shadow-lg shadow-green-600/20' : 'bg-white border-gray-100 text-gray-400 hover:border-gray-200'}`;
      });
    });
  });

  const close = () => overlay.remove();
  overlay.querySelector('.close-modal').addEventListener('click', close);
  overlay.querySelector('#addr-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = Object.fromEntries(fd);
    body.label = selectedLabel;
    body.isDefault = fd.get('isDefault') === 'on';
    body.state = 'Maharashtra'; // Default for MVP
    
    const saved = await runSafe(async () => {
      if (existing) return api.profile.addresses.update(existing.id, body);
      return api.profile.addresses.add(body);
    });
    if (saved) {
      showToast('Address saved successfully');
      close();
      renderAddresses(container.querySelector('#profile-dynamic-content'));
    }
  });
}

function showPaymentModal(container) {
  const overlay = document.createElement('div');
  overlay.className = 'fixed inset-0 z-[200] flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm fade-in';
  overlay.innerHTML = `
    <div class="bg-white rounded-[2.5rem] w-full max-w-md max-h-[90vh] shadow-2xl slide-up relative overflow-hidden flex flex-col">
      <button class="absolute top-6 right-6 z-20 p-2 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors close-modal">${icons.x}</button>
      <div class="p-8 overflow-y-auto">
        <div class="flex justify-between items-center mb-10">
          <h2 class="text-2xl font-black text-gray-900 tracking-tight">Vault Method</h2>
        </div>
        <form class="space-y-4" id="pay-form">
          <div>
            <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Card Suffix</label>
            <input type="text" name="last4" class="w-full bg-gray-50 border border-gray-100 rounded-xl py-3.5 px-4 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all" placeholder="Enter last 4 digits" required maxlength="4"/>
          </div>
          <div>
            <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Issuer</label>
            <select name="provider" class="w-full bg-gray-50 border border-gray-100 rounded-xl py-3.5 px-4 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all">
               <option value="Visa">Visa</option>
               <option value="Mastercard">Mastercard</option>
            </select>
          </div>
          <button type="submit" class="w-full bg-green-600 text-white rounded-2xl py-4 font-black text-sm uppercase tracking-widest shadow-xl hover:bg-green-700 transition-all mt-4">
            Authorize Card
          </button>
        </form>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  const close = () => overlay.remove();
  overlay.querySelector('.close-modal').addEventListener('click', close);
  overlay.querySelector('#pay-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = {
      type: 'card',
      provider: fd.get('provider'),
      last4: fd.get('last4'),
      isDefault: true
    };
    const added = await runSafe(() => api.profile.payments.add(body));
    if (added) {
      showToast('Vaulted successfully');
      close();
      renderPayments(container.querySelector('#profile-dynamic-content'));
    }
  });
}

function deleteAddress(container, id) {
  showModal({
    title: 'Purge Address?',
    body: 'Permanent removal from your delivery preferences.',
    confirmText: 'Delete',
    danger: true,
    onConfirm: async () => {
      const deleted = await runSafe(() => api.profile.addresses.remove(id));
      if (deleted) {
        showToast('Purged');
        renderAddresses(container.querySelector('#profile-dynamic-content'));
      }
    }
  });
}

function deletePayment(container, id) {
  showModal({
    title: 'Unvault Payment?',
    body: 'This card will be securely removed from our records.',
    confirmText: 'Unlink',
    danger: true,
    onConfirm: async () => {
      const deleted = await runSafe(() => api.profile.payments.remove(id));
      if (deleted) {
        showToast('Unlinked');
        renderPayments(container.querySelector('#profile-dynamic-content'));
      }
    }
  });
}

function renderAuthRequired(container) {
  container.innerHTML = `
    <div class="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div class="bg-white p-12 rounded-[3.5rem] shadow-2xl border border-gray-100 text-center max-w-md w-full relative overflow-hidden">
        <div class="absolute -top-10 -right-10 w-40 h-40 bg-red-50 rounded-full blur-3xl"></div>
        <div class="w-20 h-20 bg-gray-900 text-white rounded-[2rem] flex items-center justify-center mx-auto mb-8 text-2xl shadow-xl shadow-gray-900/10">${icons.user}</div>
        <h2 class="text-3xl font-black text-gray-900 tracking-tight mb-3">Login Required</h2>
        <p class="text-gray-400 font-bold text-[10px] uppercase tracking-widest mb-10 leading-relaxed">Identity verification needed to access account data.</p>
        <button type="button" id="profile-auth-signin" class="w-full bg-green-600 text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-green-600/20 hover:bg-green-700 transition-all cursor-pointer border-none">Sign In</button>
      </div>
    </div>
  `;
  container.querySelector('#profile-auth-signin')?.addEventListener('click', () => navigateTo('#/login'));
}

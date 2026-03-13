import { api } from '../api.js';
import { navigateTo } from '../router.js';
import { icons } from '../utils/icons.js';
import { showToast, showModal } from '../modal.js';

let currentSection = 'overview';

export function renderProfile(container, ctx) {
  const user = api.getStoredUser();
  if (!user) {
    renderAuthRequired(container);
    return;
  }

  const isFarmer = user.role === 'farmer';

  container.innerHTML = `
    <div class="min-h-screen bg-gray-50 flex flex-col md:flex-row pt-20">
      <!-- Account Sidebar -->
      <aside class="w-full md:w-80 bg-white border-r border-gray-100 flex flex-col p-8 md:h-[calc(100vh-80px)] sticky top-20 overflow-y-auto z-40">
        <div class="flex items-center gap-5 mb-10">
          <div class="w-16 h-16 bg-green-600 text-white font-black text-2xl flex items-center justify-center rounded-[1.5rem] shadow-lg shadow-green-600/20 shadow-inner" id="profile-initial">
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
          <button class="profile-nav-btn w-full flex items-center gap-4 px-5 py-4 rounded-2xl border-none cursor-pointer font-black text-xs uppercase tracking-widest transition-all" data-section="addresses">
            <span class="w-5 h-5">${icons.mapPin}</span> Addresses
          </button>
          <button class="profile-nav-btn w-full flex items-center gap-4 px-5 py-4 rounded-2xl border-none cursor-pointer font-black text-xs uppercase tracking-widest transition-all" data-section="payments">
            <span class="w-5 h-5">${icons.creditCard}</span> Payments
          </button>
          
          <div class="px-5 py-2 mt-4 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">Security</div>
          <button class="profile-nav-btn w-full flex items-center gap-4 px-5 py-4 rounded-2xl border-none cursor-pointer font-black text-xs uppercase tracking-widest transition-all" data-section="security">
            <span class="w-5 h-5">${icons.shieldCheck}</span> Password
          </button>
          ${!isFarmer ? `
          <div class="px-5 py-2 mt-4 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">Activity</div>
          <a href="#/orders" class="w-full flex items-center gap-4 px-5 py-4 rounded-2xl border-none no-underline text-gray-500 hover:text-gray-900 hover:bg-gray-50 font-black text-xs uppercase tracking-widest transition-all">
            <span class="w-5 h-5">${icons.cart}</span> My Orders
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
  else if (currentSection === 'addresses') renderAddresses(content);
  else if (currentSection === 'payments') renderPayments(content);
  else if (currentSection === 'security') renderSecurity(content);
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
  container.innerHTML = `
    <div class="space-y-10 animate-fade-in">
      <header>
        <h1 class="text-4xl font-black text-gray-900 tracking-tighter">Account Overview</h1>
        <p class="text-gray-400 font-bold text-sm uppercase tracking-widest mt-2">Manage your personal information and farm details.</p>
      </header>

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
           <h4 class="text-xl font-black text-green-600">${isFarmer ? 'PLATINUM SELLER' : 'VERIFIED BUYER'}</h4>
        </div>
      </div>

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
      ` : `
      <div class="bg-gray-900 rounded-[2.5rem] p-10 text-white flex flex-col md:flex-row items-center justify-between gap-8">
        <div>
           <h3 class="text-2xl font-black tracking-tight">KisanBazaar Rewards</h3>
           <p class="text-gray-400 font-medium mt-2">Earn points for every purchase from local farms.</p>
        </div>
        <button class="bg-white text-gray-900 px-8 py-4 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-green-500 hover:text-white transition-all">View Points</button>
      </div>
      `}
    </div>
  `;
}

async function renderAddresses(container) {
  container.innerHTML = `
    <div class="space-y-10 animate-fade-in">
      <div class="flex items-end justify-between">
        <header>
          <h1 class="text-4xl font-black text-gray-900 tracking-tighter">Address Book</h1>
          <p class="text-gray-400 font-bold text-sm uppercase tracking-widest mt-2">Manage your delivery locations.</p>
        </header>
        <button id="add-address-btn" class="bg-green-600 text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-green-700 shadow-xl shadow-green-600/20 transition-all">
          ${icons.plus} New Address
        </button>
      </div>

      <div id="address-list" class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="col-span-full py-20 text-center flex flex-col items-center animate-pulse">
           <div class="w-12 h-12 border-4 border-gray-100 border-t-green-600 rounded-full animate-spin"></div>
        </div>
      </div>
    </div>
  `;

  const list = container.querySelector('#address-list');
  try {
    const { data: addresses } = await api.profile.addresses.list();
    if (addresses.length === 0) {
      list.innerHTML = `
        <div class="col-span-full py-32 text-center bg-white border-2 border-dashed border-gray-100 rounded-[3rem] flex flex-col items-center">
           <div class="w-20 h-20 bg-gray-50 text-gray-200 rounded-full flex items-center justify-center mb-6">${icons.mapPin}</div>
           <h4 class="text-xl font-black text-gray-900">No addresses yet</h4>
           <p class="text-gray-400 font-bold text-[10px] uppercase tracking-widest mt-2">Add a location to begin ordering.</p>
        </div>
      `;
    } else {
      list.innerHTML = '';
      addresses.forEach(addr => {
        const div = document.createElement('div');
        div.className = `bg-white p-8 rounded-[2rem] border ${addr.isDefault ? 'border-green-200 ring-4 ring-green-600/5' : 'border-gray-100'} shadow-sm relative group transition-all`;
        div.innerHTML = `
          <div class="flex justify-between items-start mb-4">
            <span class="text-[10px] font-black text-gray-400 uppercase tracking-widest bg-gray-50 px-3 py-1 rounded-lg">${addr.label || 'Other'}</span>
            ${addr.isDefault ? `<span class="text-[10px] font-black text-green-600 uppercase tracking-widest bg-green-50 px-3 py-1 rounded-lg">Default</span>` : ''}
          </div>
          <h4 class="text-xl font-black text-gray-900 leading-tight">${addr.fullName}</h4>
          <p class="text-sm text-gray-500 font-medium mt-1">${addr.phoneNumber || addr.phone || ''}</p>
          <p class="text-sm text-gray-600 font-bold mt-4 leading-relaxed">${addr.addressLine}, ${addr.city}, ${addr.state} - ${addr.pincode}</p>
          
          <div class="mt-8 flex gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
            <button class="p-2.5 bg-gray-50 text-gray-600 rounded-xl hover:bg-green-600 hover:text-white transition-all edit-addr" data-id="${addr.id}">${icons.pencil}</button>
            <button class="p-2.5 bg-gray-50 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all delete-addr" data-id="${addr.id}">${icons.trash}</button>
          </div>
        `;
        div.querySelector('.delete-addr').addEventListener('click', () => deleteAddress(container, addr.id));
        div.querySelector('.edit-addr').addEventListener('click', () => showAddressModal(container, addr));
        list.appendChild(div);
      });
    }
  } catch (e) {
    showToast('Failed to load addresses', 'error');
  }

  container.querySelector('#add-address-btn').addEventListener('click', () => showAddressModal(container));
}

async function renderPayments(container) {
  container.innerHTML = `
    <div class="space-y-10 animate-fade-in">
      <div class="flex items-end justify-between">
        <header>
          <h1 class="text-4xl font-black text-gray-900 tracking-tighter">Payments</h1>
          <p class="text-gray-400 font-bold text-sm uppercase tracking-widest mt-2">Manage your vaulted payment methods.</p>
        </header>
        <button id="add-payment-btn" class="bg-gray-900 text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all">
          ${icons.plus} New Card
        </button>
      </div>

      <div id="payment-list" class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="col-span-full py-20 text-center flex flex-col items-center animate-pulse">
           <div class="w-12 h-12 border-4 border-gray-100 border-t-green-600 rounded-full animate-spin"></div>
        </div>
      </div>
    </div>
  `;

  const list = container.querySelector('#payment-list');
  try {
    const { data: payments } = await api.profile.payments.list();
    if (payments.length === 0) {
      list.innerHTML = `
        <div class="col-span-full py-32 text-center bg-white border-2 border-dashed border-gray-100 rounded-[3rem] flex flex-col items-center">
           <div class="w-20 h-20 bg-gray-50 text-gray-200 rounded-full flex items-center justify-center mb-6">${icons.creditCard}</div>
           <h4 class="text-xl font-black text-gray-900">No cards linked</h4>
           <p class="text-gray-400 font-bold text-[10px] uppercase tracking-widest mt-2">Securely store cards for 1-click checkout.</p>
        </div>
      `;
    } else {
      list.innerHTML = '';
      payments.forEach(pay => {
        const div = document.createElement('div');
        div.className = `bg-white p-8 rounded-[2rem] border ${pay.isDefault ? 'border-green-200 ring-4 ring-green-600/5' : 'border-gray-100'} shadow-sm relative group overflow-hidden transition-all`;
        
        const cardNum = pay.type === 'card' ? `•••• •••• •••• ${pay.last4}` : pay.upiId;
        const brand = pay.provider === 'Visa' ? 'VISA' : pay.provider === 'Mastercard' ? 'MASTERCARD' : pay.type.toUpperCase();

        div.innerHTML = `
          <div class="absolute top-0 right-0 p-8 opacity-10 grayscale">${icons.creditCard}</div>
          <div class="flex justify-between items-start mb-6">
            <span class="text-[10px] font-black text-gray-400 uppercase tracking-widest">${pay.provider || pay.type}</span>
            ${pay.isDefault ? `<span class="text-[10px] font-black text-green-600 uppercase tracking-widest bg-green-50 px-3 py-1 rounded-lg">Default</span>` : ''}
          </div>
          <p class="text-xl font-black text-gray-900 tracking-wider">${cardNum}</p>
          <div class="mt-10 flex justify-between items-end">
            <div>
               <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Method</p>
               <p class="text-sm font-black text-gray-900">${brand}</p>
            </div>
            <button class="p-2.5 bg-gray-50 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all delete-pay" data-id="${pay.id}">${icons.trash}</button>
          </div>
        `;
        div.querySelector('.delete-pay').addEventListener('click', () => deletePayment(container, pay.id));
        list.appendChild(div);
      });
    }
  } catch (e) {
    showToast('Failed to load payments', 'error');
  }

  container.querySelector('#add-payment-btn').addEventListener('click', () => showPaymentModal(container));
}

function showAddressModal(container, existing = null) {
  const overlay = document.createElement('div');
  overlay.className = 'fixed inset-0 z-[200] flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm fade-in';
  overlay.innerHTML = `
    <div class="bg-white rounded-[2.5rem] w-full max-w-lg max-h-[90vh] shadow-2xl slide-up relative overflow-hidden flex flex-col">
      <button class="absolute top-6 right-6 z-20 p-2 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors close-modal">${icons.x}</button>
      <div class="p-8 overflow-y-auto">
        <div class="flex justify-between items-center mb-10">
          <h2 class="text-2xl font-black text-gray-900 tracking-tight">${existing ? 'Edit Address' : 'New Address'}</h2>
        </div>
        <form class="space-y-4" id="addr-form">
          <div>
            <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Label (e.g. Home, Farm)</label>
            <input type="text" name="label" class="w-full bg-gray-50 border border-gray-100 rounded-xl py-3.5 px-4 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all" value="${existing?.label || 'Home'}" required/>
          </div>
          <div>
            <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Contact Name</label>
            <input type="text" name="fullName" class="w-full bg-gray-50 border border-gray-100 rounded-xl py-3.5 px-4 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all" value="${existing?.fullName || ''}" required/>
          </div>
          <div>
            <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Phone Number</label>
            <input type="tel" name="phoneNumber" class="w-full bg-gray-50 border border-gray-100 rounded-xl py-3.5 px-4 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all" value="${existing?.phoneNumber || ''}" required/>
          </div>
          <div class="grid grid-cols-2 gap-4">
             <div class="col-span-2">
               <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Address Flat/House/Area</label>
               <input type="text" name="addressLine" class="w-full bg-gray-50 border border-gray-100 rounded-xl py-3.5 px-4 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all" value="${existing?.addressLine || ''}" required/>
             </div>
             <div>
               <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">City</label>
               <input type="text" name="city" class="w-full bg-gray-50 border border-gray-100 rounded-xl py-3.5 px-4 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all" value="${existing?.city || ''}" required/>
             </div>
             <div>
               <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Pincode</label>
               <input type="text" name="pincode" class="w-full bg-gray-50 border border-gray-100 rounded-xl py-3.5 px-4 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all" value="${existing?.pincode || ''}" required/>
             </div>
          </div>
          <div class="flex items-center gap-3 py-2">
             <input type="checkbox" name="isDefault" class="w-5 h-5 accent-green-600" ${existing?.isDefault ? 'checked' : ''}/>
             <span class="text-xs font-bold text-gray-500 uppercase tracking-wider">Default delivery location</span>
          </div>
          <button type="submit" class="w-full bg-gray-900 text-white rounded-2xl py-4 font-black text-sm uppercase tracking-widest shadow-xl hover:bg-black transition-all mt-4">
            ${existing ? 'Update' : 'Confirm Address'}
          </button>
        </form>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  const close = () => overlay.remove();
  overlay.querySelector('.close-modal').addEventListener('click', close);
  overlay.querySelector('#addr-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = Object.fromEntries(fd);
    body.isDefault = fd.get('isDefault') === 'on';
    body.state = 'State'; // API required
    
    try {
      if (existing) await api.profile.addresses.update(existing.id, body);
      else await api.profile.addresses.add(body);
      showToast('Profile updated');
      close();
      renderAddresses(container.querySelector('#profile-dynamic-content'));
    } catch (err) {
      showToast(err.message, 'error');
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
    try {
      await api.profile.payments.add(body);
      showToast('Vaulted successfully');
      close();
      renderPayments(container.querySelector('#profile-dynamic-content'));
    } catch (err) {
      showToast(err.message, 'error');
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
      try {
        await api.profile.addresses.remove(id);
        showToast('Purged');
        renderAddresses(container.querySelector('#profile-dynamic-content'));
      } catch (e) {
        showToast(e?.message || 'Failed to delete address', 'error');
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
      try {
        await api.profile.payments.remove(id);
        showToast('Unlinked');
        renderPayments(container.querySelector('#profile-dynamic-content'));
      } catch (e) {
        showToast(e?.message || 'Failed to remove payment method', 'error');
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
        <button onclick="window.location.hash='#/login'" class="w-full bg-green-600 text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-green-600/20 hover:bg-green-700 transition-all">Sign In</button>
      </div>
    </div>
  `;
}

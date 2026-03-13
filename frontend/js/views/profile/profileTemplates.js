import { icons } from '../../utils/icons.js';

export function getSecurityTemplate() {
  return `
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
}

export function getOverviewTemplate(user) {
  const isFarmer = user.role === 'farmer';
  const isDelivery = user.role === 'delivery';
  const isAdmin = user.role === 'admin';
  const overviewSubtitle = isDelivery ? 'Manage your delivery partner account.' : isFarmer ? 'Manage your personal information and farm details.' : 'Manage your personal information and delivery preferences.';

  let adminBlock = '';
  if (isAdmin) {
    adminBlock = `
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
    `;
  }

  return `
    <div class="space-y-10 animate-fade-in">
      <header>
        <h2 class="text-3xl font-black text-gray-900 tracking-tight">Account Overview</h2>
        <p class="text-gray-400 font-bold text-sm uppercase tracking-widest mt-2">${overviewSubtitle}</p>
      </header>
      ${adminBlock}
    </div>
  `;
}

export function getAddressesTemplate() {
  return '<div class="animate-fade-in"><p>Addresses implementation</p></div>';
}

export function getPaymentsTemplate() {
  return '<div class="animate-fade-in"><p>Payments implementation</p></div>';
}

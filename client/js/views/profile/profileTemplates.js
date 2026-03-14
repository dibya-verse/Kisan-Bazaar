import { icons } from '../../utils/icons.js';
import { AppConfig } from '../../config.js';

const adminBase = AppConfig.ADMIN_APP_URL || 'http://localhost:8081';

export function getSecurityTemplate(user) {
  const isConsumer = user?.role === 'consumer';
  if (isConsumer) {
    return `
      <div class="space-y-10 animate-fade-in">
        <header>
          <h1 class="text-4xl font-black text-gray-900 tracking-tighter">Security</h1>
          <p class="text-gray-400 font-bold text-sm uppercase tracking-widest mt-2">Your account is secured with OTP-based sign-in.</p>
        </header>
        <div class="bg-white p-10 rounded-[2.5rem] border border-gray-100 shadow-sm max-w-xl flex items-center gap-4">
          <div class="w-14 h-14 rounded-2xl bg-green-50 text-green-600 flex items-center justify-center flex-shrink-0 [&_svg]:w-8 [&_svg]:h-8">${icons.shieldCheck}</div>
          <div>
            <h3 class="text-lg font-black text-gray-900">Phone sign-in</h3>
            <p class="text-gray-500 text-sm mt-0.5">You sign in with a one-time code sent to your mobile number. There is no password to change.</p>
          </div>
        </div>
      </div>
    `;
  }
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
          <button type="submit" class="w-full bg-gray-900 text-white rounded-2xl py-4 font-black text-sm uppercase tracking-widest shadow-xl hover:bg-black transition-all">Update Password</button>
        </form>
      </div>
    </div>
  `;
}

export function getOverviewTemplate(user) {
  const isConsumer = user?.role === 'consumer';
  const isFarmer = user?.role === 'farmer';
  const isDelivery = user?.role === 'delivery';
  const isAdmin = user?.role === 'admin';
  const contact = isConsumer ? (user.phone || '—') : (user.email || '—');
  const contactLabel = isConsumer ? 'Mobile' : 'Email';

  let quickLinks = '';
  if (isConsumer) {
    quickLinks = `
      <a href="#/orders" class="flex items-center gap-4 p-5 rounded-2xl border border-gray-100 bg-white hover:border-green-200 hover:shadow-md transition-all no-underline text-gray-900">
        <span class="w-12 h-12 rounded-xl bg-green-50 text-green-600 flex items-center justify-center [&_svg]:w-6 [&_svg]:h-6">${icons.cart}</span>
        <div>
          <span class="font-black text-sm block">My Orders</span>
          <span class="text-xs text-gray-500 font-bold">View and track orders</span>
        </div>
        <span class="ml-auto [&_svg]:w-5 [&_svg]:h-5 text-gray-400">${icons.chevronRight}</span>
      </a>
    `;
  }
  if (isFarmer) {
    quickLinks += `
      <a href="${adminBase}/#/farmer" class="flex items-center gap-4 p-5 rounded-2xl border border-gray-100 bg-white hover:border-green-200 hover:shadow-md transition-all no-underline text-gray-900">
        <span class="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center [&_svg]:w-6 [&_svg]:h-6">${icons.grid}</span>
        <div>
          <span class="font-black text-sm block">Farmer Dashboard</span>
          <span class="text-xs text-gray-500 font-bold">Manage your products</span>
        </div>
        <span class="ml-auto [&_svg]:w-5 [&_svg]:h-5 text-gray-400">${icons.chevronRight}</span>
      </a>
    `;
  }
  if (isAdmin) {
    quickLinks += `
      <a href="${adminBase}/#/admin" class="flex items-center gap-4 p-5 rounded-2xl border border-gray-100 bg-white hover:border-green-200 hover:shadow-md transition-all no-underline text-gray-900">
        <span class="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center [&_svg]:w-6 [&_svg]:h-6">${icons.grid}</span>
        <div>
          <span class="font-black text-sm block">Admin Dashboard</span>
          <span class="text-xs text-gray-500 font-bold">Manage platform</span>
        </div>
        <span class="ml-auto [&_svg]:w-5 [&_svg]:h-5 text-gray-400">${icons.chevronRight}</span>
      </a>
    `;
  }
  if (isDelivery || isAdmin) {
    quickLinks += `
      <a href="${adminBase}/#/delivery" class="flex items-center gap-4 p-5 rounded-2xl border border-gray-100 bg-white hover:border-green-200 hover:shadow-md transition-all no-underline text-gray-900">
        <span class="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center [&_svg]:w-6 [&_svg]:h-6">${icons.mapPin}</span>
        <div>
          <span class="font-black text-sm block">Delivery Portal</span>
          <span class="text-xs text-gray-500 font-bold">Manage deliveries</span>
        </div>
        <span class="ml-auto [&_svg]:w-5 [&_svg]:h-5 text-gray-400">${icons.chevronRight}</span>
      </a>
    `;
  }

  return `
    <div class="space-y-10 animate-fade-in">
      <header>
        <h2 class="text-3xl font-black text-gray-900 tracking-tight">Account Overview</h2>
        <p class="text-gray-400 font-bold text-sm uppercase tracking-widest mt-2">Your profile and quick links</p>
      </header>
      <div class="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden">
        <div class="p-8 border-b border-gray-50">
          <h3 class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">Contact</h3>
          <dl class="grid gap-4 sm:grid-cols-2">
            <div>
              <dt class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Name</dt>
              <dd class="text-gray-900 font-bold mt-0.5">${(user?.firstName || '') + (user?.lastName ? ' ' + user.lastName : '') || '—'}</dd>
            </div>
            <div>
              <dt class="text-[10px] font-black text-gray-400 uppercase tracking-widest">${contactLabel}</dt>
              <dd class="text-gray-900 font-bold mt-0.5">${contact}</dd>
            </div>
          </dl>
        </div>
        ${quickLinks ? `<div class="p-6 space-y-3">${quickLinks}</div>` : ''}
      </div>
    </div>
  `;
}

export function getAddressesTemplate() {
  return `
    <div class="space-y-8 animate-fade-in">
      <header class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 class="text-4xl font-black text-gray-900 tracking-tighter">Addresses</h1>
          <p class="text-gray-400 font-bold text-sm uppercase tracking-widest mt-2">Delivery and billing addresses</p>
        </div>
        <button type="button" id="profile-add-address" class="inline-flex items-center gap-2 bg-gray-900 text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all">
          <span class="[&_svg]:w-5 [&_svg]:h-5">${icons.plus}</span>
          Add Address
        </button>
      </header>
      <div id="profile-addresses-list" class="space-y-4">
        <div class="flex justify-center py-12 text-gray-400"><span class="inline-block w-8 h-8 border-2 border-current border-t-transparent rounded-full animate-spin"></span></div>
      </div>
      <div id="profile-address-form-wrap" class="hidden"></div>
    </div>
  `;
}

export function getAddressCardTemplate(addr) {
  const defaultBadge = addr.isDefault ? '<span class="text-[9px] font-black uppercase tracking-widest bg-green-100 text-green-700 px-2 py-0.5 rounded">Default</span>' : '';
  const line = [addr.houseNumber, addr.addressLine].filter(Boolean).join(', ');
  return `
    <div class="profile-address-card bg-white rounded-2xl border border-gray-100 p-6 shadow-sm" data-id="${addr.id}">
      <div class="flex items-start justify-between gap-4">
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-black text-gray-900">${addr.label || 'Address'}</span>
            ${defaultBadge}
          </div>
          <p class="text-gray-600 text-sm mt-1 font-medium">${addr.fullName} · ${addr.phoneNumber}</p>
          <p class="text-gray-500 text-sm mt-1">${line}</p>
          <p class="text-gray-500 text-sm">${addr.city}, ${addr.state} ${addr.pincode}</p>
        </div>
        <div class="flex items-center gap-2 flex-shrink-0">
          ${!addr.isDefault ? `<button type="button" class="profile-addr-default px-3 py-1.5 rounded-xl text-[10px] font-black uppercase bg-gray-100 text-gray-600 hover:bg-green-100 hover:text-green-700 transition-all">Set default</button>` : ''}
          <button type="button" class="profile-addr-edit p-2 rounded-xl text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-all [&_svg]:w-4 [&_svg]:h-4" aria-label="Edit">${icons.pencil}</button>
          <button type="button" class="profile-addr-delete p-2 rounded-xl text-gray-400 hover:bg-red-50 hover:text-red-500 transition-all [&_svg]:w-4 [&_svg]:h-4" aria-label="Delete">${icons.trash}</button>
        </div>
      </div>
    </div>
  `;
}

export function getAddressFormTemplate(addr = null) {
  const isEdit = !!addr;
  return `
    <div class="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm p-8 max-w-xl">
      <h3 class="text-xl font-black text-gray-900 mb-6">${isEdit ? 'Edit address' : 'New address'}</h3>
      <form id="profile-address-form" class="space-y-4">
        <input type="hidden" name="id" value="${addr?.id || ''}" />
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Label</label>
            <input type="text" name="label" value="${addr?.label || 'Home'}" placeholder="Home, Work…" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium" maxlength="20" />
          </div>
        </div>
        <div>
          <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Full name</label>
          <input type="text" name="fullName" value="${addr?.fullName || ''}" required class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium" />
        </div>
        <div>
          <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Phone</label>
          <input type="tel" name="phoneNumber" value="${addr?.phoneNumber || ''}" required maxlength="10" pattern="[0-9]*" inputmode="numeric" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium" placeholder="10-digit number" />
        </div>
        <div>
          <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Address line</label>
          <input type="text" name="addressLine" value="${addr?.addressLine || ''}" required class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium" />
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">House / Flat no.</label>
            <input type="text" name="houseNumber" value="${addr?.houseNumber || ''}" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium" />
          </div>
          <div>
            <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Floor (optional)</label>
            <input type="text" name="floor" value="${addr?.floor || ''}" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium" />
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">City</label>
            <input type="text" name="city" value="${addr?.city || ''}" required class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium" />
          </div>
          <div>
            <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">State</label>
            <input type="text" name="state" value="${addr?.state || ''}" required class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium" />
          </div>
          <div>
            <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Pincode</label>
            <input type="text" name="pincode" value="${addr?.pincode || ''}" required maxlength="6" pattern="[0-9]*" inputmode="numeric" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium" />
          </div>
        </div>
        <div class="flex items-center gap-2 pt-2">
          <input type="checkbox" name="isDefault" id="addr-is-default" ${addr?.isDefault ? 'checked' : ''} class="rounded border-gray-300" />
          <label for="addr-is-default" class="text-sm font-bold text-gray-700">Set as default address</label>
        </div>
        <div class="flex gap-3 pt-4">
          <button type="submit" class="bg-gray-900 text-white px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all">${isEdit ? 'Save' : 'Add address'}</button>
          <button type="button" id="profile-address-form-cancel" class="bg-gray-100 text-gray-600 px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-gray-200 transition-all">Cancel</button>
        </div>
      </form>
    </div>
  `;
}

export function getPaymentsTemplate() {
  return `
    <div class="space-y-8 animate-fade-in">
      <header class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 class="text-4xl font-black text-gray-900 tracking-tighter">Payment methods</h1>
          <p class="text-gray-400 font-bold text-sm uppercase tracking-widest mt-2">Cards and UPI saved for checkout</p>
        </div>
        <button type="button" id="profile-add-payment" class="inline-flex items-center gap-2 bg-gray-900 text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all">
          <span class="[&_svg]:w-5 [&_svg]:h-5">${icons.plus}</span>
          Add payment
        </button>
      </header>
      <div id="profile-payments-list" class="space-y-4">
        <div class="flex justify-center py-12 text-gray-400"><span class="inline-block w-8 h-8 border-2 border-current border-t-transparent rounded-full animate-spin"></span></div>
      </div>
      <div id="profile-payment-form-wrap" class="hidden"></div>
    </div>
  `;
}

export function getPaymentCardTemplate(pm) {
  const defaultBadge = pm.isDefault ? '<span class="text-[9px] font-black uppercase tracking-widest bg-green-100 text-green-700 px-2 py-0.5 rounded">Default</span>' : '';
  const display = pm.type === 'upi' ? (pm.upiId || 'UPI') : `•••• ${pm.last4 || '****'}`;
  const typeLabel = pm.type === 'upi' ? 'UPI' : 'Card';
  return `
    <div class="profile-payment-card bg-white rounded-2xl border border-gray-100 p-6 shadow-sm flex items-center justify-between gap-4" data-id="${pm.id}">
      <div class="flex items-center gap-4">
        <span class="w-12 h-12 rounded-xl bg-gray-100 text-gray-600 flex items-center justify-center [&_svg]:w-6 [&_svg]:h-6">${icons.creditCard}</span>
        <div>
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-black text-gray-900">${typeLabel}</span>
            ${defaultBadge}
          </div>
          <p class="text-gray-600 text-sm mt-0.5 font-medium">${display}</p>
        </div>
      </div>
      <div class="flex items-center gap-2">
        ${!pm.isDefault ? `<button type="button" class="profile-pm-default px-3 py-1.5 rounded-xl text-[10px] font-black uppercase bg-gray-100 text-gray-600 hover:bg-green-100 hover:text-green-700 transition-all">Set default</button>` : ''}
        <button type="button" class="profile-pm-delete p-2 rounded-xl text-gray-400 hover:bg-red-50 hover:text-red-500 transition-all [&_svg]:w-4 [&_svg]:h-4" aria-label="Remove">${icons.trash}</button>
      </div>
    </div>
  `;
}

export function getPaymentFormTemplate() {
  return `
    <div class="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm p-8 max-w-xl">
      <h3 class="text-xl font-black text-gray-900 mb-6">Add payment method</h3>
      <form id="profile-payment-form" class="space-y-4">
        <div>
          <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Type</label>
          <select name="type" id="payment-type" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium">
            <option value="upi">UPI</option>
            <option value="card">Card</option>
          </select>
        </div>
        <div id="payment-upi-fields">
          <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">UPI ID</label>
          <input type="text" name="upiId" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium" placeholder="name@upi" />
        </div>
        <div id="payment-card-fields" class="hidden space-y-4">
          <div>
            <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Last 4 digits</label>
            <input type="text" name="last4" maxlength="4" pattern="[0-9]*" inputmode="numeric" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium" placeholder="1234" />
          </div>
          <div>
            <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Provider (optional)</label>
            <input type="text" name="provider" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium" placeholder="Visa, RuPay…" />
          </div>
        </div>
        <div class="flex items-center gap-2 pt-2">
          <input type="checkbox" name="isDefault" id="pm-is-default" class="rounded border-gray-300" />
          <label for="pm-is-default" class="text-sm font-bold text-gray-700">Set as default</label>
        </div>
        <div class="flex gap-3 pt-4">
          <button type="submit" class="bg-gray-900 text-white px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all">Add</button>
          <button type="button" id="profile-payment-form-cancel" class="bg-gray-100 text-gray-600 px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-gray-200 transition-all">Cancel</button>
        </div>
      </form>
    </div>
  `;
}

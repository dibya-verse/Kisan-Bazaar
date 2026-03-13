import { icons } from '../utils/icons.js';
import { api } from '../api.js';
import { navigateTo } from '../router.js';
import { toggleCartDrawer } from '../views/cart.js';
import { getGuestCartSummary } from '../utils/guestCart.js';
import { openLoginOtpModal } from '../views/cart/loginOtpModal.js';

export function renderNav(container, options = {}) {
  const currentPath = options.path || '';
  const isPartnerAuthPage = currentPath === '/login-partner' || currentPath === '/register-partner';
  const isLoggedIn = api.isLoggedIn();
  const user = api.getStoredUser();
  const showCart = !isLoggedIn || user?.role === 'consumer';
  const role = user?.role;

  if (isPartnerAuthPage) {
    container.innerHTML = `
      <nav class="kb-topbar">
        <div class="kb-topbar-inner" style="grid-template-columns:auto auto;justify-content:space-between;">
          <a href="#/" class="kb-brand">Kisan<span class="kb-brand-accent">Bazaar</span></a>
          <button id="partner-login-back" class="kb-account-btn" type="button">Back To Store</button>
        </div>
      </nav>
    `;
    container.querySelector('#partner-login-back')?.addEventListener('click', () => {
      navigateTo('#/browse');
    });
    return;
  }

  const accountLinks = !isLoggedIn ? '' : (
    role === 'consumer'
      ? `
          <a href="#/orders" class="kb-dropdown-item">
            <span>${icons.cart}</span><span>My Orders</span>
          </a>
        `
      : role === 'farmer'
        ? `
            <a href="#/farmer" class="kb-dropdown-item">
              <span>${icons.box}</span><span>Farmer Dashboard</span>
            </a>
          `
        : role === 'delivery'
          ? `
              <a href="#/delivery" class="kb-dropdown-item">
                <span>${icons.mapPin}</span><span>Delivery Portal</span>
              </a>
            `
          : `
              <a href="#/admin" class="kb-dropdown-item">
                <span>${icons.grid || '▦'}</span><span>Admin Dashboard</span>
              </a>
              <a href="#/delivery" class="kb-dropdown-item">
                <span>${icons.mapPin}</span><span>Delivery Portal</span>
              </a>
            `
  );

  container.innerHTML = `
    <nav class="kb-topbar">
      <div class="kb-topbar-inner">
        <div style="display:flex;align-items:center;gap:12px;">
          <a href="#/" class="kb-brand">Kisan<span class="kb-brand-accent">Bazaar</span></a>
          <button id="nav-location-trigger" class="kb-location" type="button">
            <span class="kb-location-fast">Delivery in 16 mins</span>
            <span class="kb-location-line">
              <span id="nav-location-text" class="kb-location-text">Detecting location...</span>
              <span>${icons.chevronDown || '▼'}</span>
            </span>
          </button>
        </div>

        <label class="kb-search" aria-label="Search products">
          <span>${icons.search || '🔍'}</span>
          <input type="text" id="global-search-input" class="kb-search-input" placeholder="Search for Fresh Onions" />
        </label>

        <div class="kb-actions">
          ${isLoggedIn ? `
            <div class="kb-account">
              <button class="kb-account-btn" type="button">Account ${icons.chevronDown || '▼'}</button>
              <div class="kb-dropdown-menu">
                <div class="kb-dropdown-header">
                  <span class="kb-dropdown-role">${user.role}</span>
                  <span class="kb-dropdown-name">${user.firstName}</span>
                </div>
                <a href="#/profile" class="kb-dropdown-item">
                  <span>${icons.user}</span><span>My Account</span>
                </a>
                ${accountLinks}
                <button id="nav-logout-dropdown" class="kb-dropdown-item kb-dropdown-item-danger" type="button">
                  <span>${icons.logout}</span><span>Log Out</span>
                </button>
              </div>
            </div>
          ` : `
            <button id="nav-login-btn" class="kb-login-link" type="button">Login</button>
          `}

          ${showCart ? `
            <button id="nav-cart-btn" class="kb-cart-btn" type="button">
              <span class="kb-cart-copy">
                <span id="nav-cart-count" class="kb-cart-count">0 Items</span>
                <span id="nav-cart-price" class="kb-cart-price">₹0</span>
              </span>
              <span>${icons.cart}</span>
            </button>
          ` : ''}
        </div>
      </div>
    </nav>
  `;

  const logout = () => {
    api.logout();
    navigateTo('#/login-consumer');
  };

  container.querySelector('#nav-logout-dropdown')?.addEventListener('click', logout);
  container.querySelector('#nav-cart-btn')?.addEventListener('click', () => toggleCartDrawer(true));
  container.querySelector('#nav-login-btn')?.addEventListener('click', async () => {
    try {
      await openLoginOtpModal({
        title: 'Login',
        subtitle: 'Use mobile OTP for quick customer login.',
        showPartnerPathLink: true,
      });
    } catch (_) {
      // User cancelled modal.
    }
  });
  container.querySelector('#nav-location-trigger')?.addEventListener('click', () => {
    import('../modal.js').then(({ showModal }) => {
      showModal({
        title: 'Change Location',
        body: `
          <div class="flex flex-col gap-4">
            <p class="text-sm text-gray-500">Select a delivery location to see product availability and delivery options.</p>
            <button class="flex items-center gap-3 p-4 border border-green-100 rounded-xl hover:bg-green-50 text-left transition-colors">
              <span class="text-green-600 bg-green-100 p-2 rounded-full">${icons.mapPin}</span>
              <div>
                <div class="font-bold text-gray-900">Current Location</div>
                <div class="text-xs text-gray-500 mt-1">Using GPS</div>
              </div>
            </button>
            <div class="relative">
              <input type="text" placeholder="Search for area, street name..." class="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500" />
              <span class="absolute left-3 top-3.5 text-gray-400">${icons.search}</span>
            </div>
          </div>
        `,
        confirmText: 'Save Location',
        cancelText: 'Close',
        onConfirm: () => {
          const locEl = container.querySelector('#nav-location-text');
          if (locEl) locEl.textContent = 'Selected Location';
        }
      });
    });
  });

  const countEl = container.querySelector('#nav-cart-count');
  const priceEl = container.querySelector('#nav-cart-price');
  if (showCart && (countEl || priceEl)) {
    if (!isLoggedIn) {
      const summary = getGuestCartSummary();
      if (countEl) countEl.textContent = `${summary.count} Item${summary.count !== 1 ? 's' : ''}`;
      if (priceEl) priceEl.textContent = `₹${summary.total}`;
    } else {
      api.cart.get().then(({ data }) => {
        const n = data?.items?.reduce((s, i) => s + i.quantity, 0) || 0;
        const p = data?.billDetails?.itemTotal || data?.totalAmount || 0;
        if (countEl) countEl.textContent = `${n} Item${n !== 1 ? 's' : ''}`;
        if (priceEl) priceEl.textContent = `₹${p}`;
      }).catch(() => {});
    }
  }

  const locEl = container.querySelector('#nav-location-text');
  if (locEl) {
    if (!isLoggedIn) {
      locEl.textContent = 'Set location';
    } else {
      api.profile.addresses.list().then(({ data }) => {
        const def = data.find(a => a.isDefault) || data[0];
        if (def) locEl.textContent = `${def.label}: ${def.addressLine.slice(0, 15)}...`;
        else locEl.textContent = 'Add address';
      }).catch(() => {
        locEl.textContent = 'Set location';
      });
    }
  }
}

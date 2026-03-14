import { icons } from '../utils/icons.js';
import { api } from '../api.js';
import { AppConfig } from '../config.js';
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
  const isOpsDashboard = currentPath.startsWith('/farmer') || currentPath.startsWith('/delivery');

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

  // Client app: consumer only; partners use admin app
  const accountLinks = !isLoggedIn ? '' : (
    role === 'consumer'
      ? `
          <a href="#/orders" class="kb-dropdown-item">
            <span>${icons.cart}</span><span>My Orders</span>
          </a>
        `
      : ''
  );

  if (isOpsDashboard) {
    container.innerHTML = `
      <nav class="kb-topbar">
        <div class="kb-topbar-inner" style="grid-template-columns:1fr auto;">
          <a href="#/" class="kb-brand">Kisan<span class="kb-brand-accent">Bazaar</span></a>
          <div class="kb-actions">
            ${isLoggedIn ? `
              <div class="kb-account">
                <button class="kb-account-btn" type="button">Account ${icons.chevronDown || '▼'}</button>
                <div class="kb-dropdown-menu">
                  <div class="kb-dropdown-header">
                    <span class="kb-dropdown-role">${user.role}</span>
                    <span class="kb-dropdown-name">${user.firstName}</span>
                  </div>
                  ${accountLinks}
                  <button id="nav-logout-dropdown" class="kb-dropdown-item kb-dropdown-item-danger" type="button">
                    <span>${icons.logout}</span><span>Log Out</span>
                  </button>
                </div>
              </div>
            ` : `
              <button id="nav-login-btn" class="kb-login-link" type="button">Login</button>
              <a class="kb-login-link" href="#/register-consumer">Signup</a>
            `}
          </div>
        </div>
      </nav>
    `;

    container.querySelector('#nav-logout-dropdown')?.addEventListener('click', () => {
      api.logout();
      navigateTo('#/login');
    });
    container.querySelector('#nav-login-btn')?.addEventListener('click', () => navigateTo('#/login'));
    return;
  }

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

  const globalSearchInput = container.querySelector('#global-search-input');
  if (globalSearchInput) {
    const path = options.path || '';
    const params = options.params || new URLSearchParams();
    if (path === '/browse' && params.get('q')) {
      globalSearchInput.value = params.get('q');
    }
    globalSearchInput.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const value = globalSearchInput.value.trim();
      const q = value ? '?q=' + encodeURIComponent(value) : '';
      navigateTo('#/browse' + q);
    });
  }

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
    import('../utils/locationModal.js').then(({ openLocationModal }) => {
      openLocationModal({
        onSave: (saved) => {
          const locEl = container.querySelector('#nav-location-text');
          if (locEl) locEl.textContent = saved?.label && saved?.addressLine ? `${saved.label}: ${saved.addressLine.slice(0, 30)}${saved.addressLine.length > 30 ? '…' : ''}` : 'Selected Location';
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
      import('../utils/locationModal.js').then(({ getStoredLocation }) => {
        const stored = getStoredLocation();
        locEl.textContent = stored?.addressLine ? `${stored.label || 'Location'}: ${stored.addressLine.slice(0, 25)}${stored.addressLine.length > 25 ? '…' : ''}` : 'Set location';
      }).catch(() => { locEl.textContent = 'Set location'; });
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

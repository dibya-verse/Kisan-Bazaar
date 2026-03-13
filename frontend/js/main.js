import './utils/imgFallback.js';
import { api } from './api.js';
import { showToast } from './modal.js';
import { getRoute, navigateTo } from './router.js';
import { renderNav } from './ui/shell.js';
import { renderLanding } from './views/landing.js';
import { renderLogin } from './views/login.js';
import { renderBrowse } from './views/browse.js';
// import { renderCart } from './views/cart.js';
import { renderOrders } from './views/orders.js';
import { renderFarmerDashboard } from './views/farmer-dashboard.js';
import { renderAdminDashboard } from './views/admin-dashboard.js';
import { renderDeliveryPortal } from './views/delivery-portal.js';
import { renderProfile } from './views/profile.js';
import { renderNotFound } from './views/not-found.js';
import { initCartDrawer, toggleCartDrawer, refreshCartDrawer } from './views/cart.js';
import { hasGuestItems, syncGuestCartToServer } from './utils/guestCart.js';

const ROUTES = {
  '': renderLanding,
  '/': renderLanding,
  '/login': renderLogin,
  '/browse': renderBrowse,
  '/orders': renderOrders,
  '/profile': renderProfile,
  '/farmer': renderFarmerDashboard,
  '/admin': renderAdminDashboard,
  '/delivery': renderDeliveryPortal,
  '/cart': () => { toggleCartDrawer(true); return () => toggleCartDrawer(false); }
};

const TITLES = {
  '': 'KisanBazaar — Farm Fresh, Direct to You',
  '/': 'KisanBazaar — Farm Fresh, Direct to You',
  '/login': 'KisanBazaar — Login / Register',
  '/browse': 'KisanBazaar — Browse',
  '/cart': 'KisanBazaar — Your Cart',
  '/orders': 'KisanBazaar — My Orders',
  '/farmer': 'KisanBazaar — Farmer Dashboard',
  '/admin': 'KisanBazaar — Admin Dashboard',
  '/profile': 'KisanBazaar — My Account',
  '/delivery': 'KisanBazaar — Delivery Portal',
};

let currentUnmount = null;

const FARMER_ONLY_PATHS = ['/farmer'];

async function run() {
  const { path, params } = getRoute();
  const pathKey = path || '';

  // Global Spinner Logic removed

  // Artificial delay for premium feel
  await new Promise(res => setTimeout(res, 250));
  if (api.isLoggedIn() && !api.getStoredUser()) {
    try {
      const { data } = await api.auth.me();
      api.setStoredUser(data);
    } catch (_) {
      showToast('Session expired. Please sign in again.', 'info');
      api.logout();
    }
  }

  const isLoggedIn = api.isLoggedIn();
  const user = api.getStoredUser();

  const hideSpinnerAndReturn = () => {
    return;
  };

  // Dynamic Root Redirect
  if (pathKey === '' || pathKey === '/') {
    if (isLoggedIn && user) {
      if (user.role === 'farmer') { navigateTo('#/farmer'); return hideSpinnerAndReturn(); }
      else if (user.role === 'admin') { navigateTo('#/admin'); return hideSpinnerAndReturn(); }
      if (user.role === 'delivery') { navigateTo('#/delivery'); return hideSpinnerAndReturn(); }
      navigateTo('#/browse');
      return hideSpinnerAndReturn();
    } else {
      navigateTo('#/browse');
      return hideSpinnerAndReturn();
    }
  }

  // Auth Guards
  if (pathKey === '/login' && isLoggedIn) {
    navigateTo('#/'); return hideSpinnerAndReturn();
  }

  const requiresAuth = ['/orders', '/profile', '/farmer', '/delivery', '/admin'];
  if (requiresAuth.includes(pathKey) && !isLoggedIn) {
    showToast('Please sign in to continue', 'info');
    navigateTo('#/login'); return hideSpinnerAndReturn();
  }

  if (isLoggedIn && user?.role === 'consumer' && hasGuestItems()) {
    try {
      await syncGuestCartToServer(api);
    } catch (_) {
      // Keep navigation resilient if cart sync has transient issues.
    }
  }

  // Cross-Role Blocking
  if (isLoggedIn && user) {
    if (user.role === 'farmer') {
      const forbidden = ['/cart', '/orders', '/delivery'];
      if (forbidden.includes(pathKey)) {
        showToast('Area restricted for farmers.', 'error');
        navigateTo('#/farmer'); return hideSpinnerAndReturn();
      }
    } else if (user.role === 'delivery') {
      const forbidden = ['/browse', '/cart', '/orders', '/farmer'];
      if (forbidden.includes(pathKey)) {
        showToast('Area restricted for delivery partners.', 'error');
        navigateTo('#/delivery'); return hideSpinnerAndReturn();
      }
    } else if (user.role === 'consumer') {
      const forbidden = ['/farmer', '/delivery', '/admin'];
      if (forbidden.includes(pathKey)) {
        showToast('Access denied.', 'error');
        navigateTo('#/browse'); return hideSpinnerAndReturn();
      }
    } else if (user.role === 'admin') {
      const forbidden = ['/cart'];
      if (forbidden.includes(pathKey)) {
        showToast('Access denied.', 'error');
        navigateTo('#/admin'); return hideSpinnerAndReturn();
      }
    }
  }

  const nav = document.getElementById('app-nav');
  if (nav) renderNav(nav);
  
  const render = ROUTES[pathKey] || (pathKey ? renderNotFound : ROUTES['/']);
  document.title = TITLES[pathKey] || 'KisanBazaar — Marketplace';

  const app = document.getElementById('app');
  if (!app) return;

  let navEl = app.querySelector('#app-nav');
  let contentEl = app.querySelector('#app-content');
  if (!navEl) {
    navEl = document.createElement('div');
    navEl.id = 'app-nav';
    app.appendChild(navEl);
  }
  if (!contentEl) {
    contentEl = document.createElement('main');
    contentEl.id = 'app-content';
    contentEl.className = 'kb-page-root';
    app.appendChild(contentEl);
  }
  
  if (currentUnmount) { currentUnmount(); currentUnmount = null; }

  const ctx = { navigateTo, params };
  const unmount = await render(contentEl, ctx);
  if (typeof unmount === 'function') currentUnmount = unmount;
  
  renderNav(navEl);
}

window.addEventListener('hashchange', () => {
  window.scrollTo({ top: 0, behavior: 'instant' });
  run().catch((err) => { console.error(err); showToast('Something went wrong', 'error'); });
});

run().then(() => {
  initCartDrawer();
  refreshCartDrawer();
}).catch((err) => { console.error(err); showToast('Something went wrong', 'error'); });

window.addEventListener('kb-auth-changed', () => {
  run().catch((err) => {
    console.error(err);
    showToast('Something went wrong', 'error');
  });
});

import './utils/imgFallback.js';
import { api } from './api.js';
import { AppConfig } from './config.js';
import { showToast } from './modal.js';
import { getRoute, navigateTo } from './router.js';
import { renderNav } from './ui/shell.js';
import { renderLanding } from './views/landing.js';
import { renderLogin } from './views/login.js';
import { renderBrowse } from './views/browse.js';
import { renderProductDetail } from './views/product-detail.js';
// import { renderCart } from './views/cart.js';
import { renderOrders } from './views/orders.js';
import { renderProfile } from './views/profile.js';
import { renderNotFound } from './views/not-found.js';
import { initCartDrawer, toggleCartDrawer, refreshCartDrawer } from './views/cart.js';
import { hasGuestItems, syncGuestCartToServer } from './utils/guestCart.js';

const ROUTES = {
  '': renderLanding,
  '/': renderLanding,
  '/login': renderLogin,
  '/login-consumer': renderLogin,
  '/login-partner': renderLogin,
  '/register-consumer': renderLogin,
  '/register-partner': renderLogin,
  '/browse': renderBrowse,
  '/orders': renderOrders,
  '/profile': renderProfile,
  '/cart': () => { toggleCartDrawer(true); return () => toggleCartDrawer(false); }
};

const TITLES = {
  '': 'KisanBazaar — Farm Fresh, Direct to You',
  '/': 'KisanBazaar — Farm Fresh, Direct to You',
  '/login': 'KisanBazaar — Login / Register',
  '/login-consumer': 'KisanBazaar — Consumer Login',
  '/login-partner': 'KisanBazaar — Partner Login',
  '/register-consumer': 'KisanBazaar — Consumer Registration',
  '/register-partner': 'KisanBazaar — Partner Onboarding',
  '/browse': 'KisanBazaar — Browse',
  '/cart': 'KisanBazaar — Your Cart',
  '/orders': 'KisanBazaar — My Orders',
  '/profile': 'KisanBazaar — My Account',
};

let currentUnmount = null;

const PUBLIC_PATHS = new Set([
  '', '/', '/browse', '/cart', '/login', '/login-consumer', '/login-partner', '/register-consumer', '/register-partner'
]);
// Client app: consumer-only. Admin/Farmer/Delivery use admin app.
const ROLE_ALLOWED_PATHS = {
  consumer: new Set(['', '/', '/browse', '/cart', '/orders', '/profile', '/login', '/login-consumer', '/register-consumer']),
  farmer: new Set(['', '/', '/login', '/login-partner', '/register-partner']),
  delivery: new Set(['', '/', '/login', '/login-partner', '/register-partner']),
  admin: new Set(['', '/', '/login', '/login-partner', '/register-partner']),
};

function getDefaultPathByRole(user) {
  if (!user) return '#/browse';
  if (user.role === 'consumer') return '#/browse';
  redirectToAdminPortal(user.role === 'admin' ? '/admin' : user.role === 'farmer' ? '/farmer' : '/delivery');
  return '#/';
}

function getLoginPathForTarget(pathKey) {
  return '#/login-consumer';
}

function redirectToAdminPortal(targetPath = '/admin') {
  const adminBase = AppConfig.ADMIN_APP_URL || 'http://localhost:8081';
  window.location.href = `${adminBase}#${targetPath}`;
}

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

  if (isLoggedIn && (user?.role === 'admin' || user?.role === 'farmer' || user?.role === 'delivery')) {
    redirectToAdminPortal(user.role === 'admin' ? '/admin' : user.role === 'farmer' ? '/farmer' : '/delivery');
    return;
  }

  const hideSpinnerAndReturn = () => {
    return;
  };

  // Dynamic Root Redirect
  if (pathKey === '' || pathKey === '/') {
    navigateTo(getDefaultPathByRole(user));
    return hideSpinnerAndReturn();
  }

  // Explicit split login entry points.
  if (pathKey === '/login') {
    navigateTo(isLoggedIn ? getDefaultPathByRole(user) : '#/login-consumer');
    return hideSpinnerAndReturn();
  }

  if (
    (pathKey === '/login-consumer' || pathKey === '/login-partner' || pathKey === '/register-consumer' || pathKey === '/register-partner')
    && isLoggedIn
  ) {
    navigateTo(getDefaultPathByRole(user));
    return hideSpinnerAndReturn();
  }

  const isProductDetail = pathKey.startsWith('/product/');
  if (!isLoggedIn && !PUBLIC_PATHS.has(pathKey) && !isProductDetail) {
    showToast('Please sign in to continue', 'info');
    navigateTo(getLoginPathForTarget(pathKey));
    return hideSpinnerAndReturn();
  }

  if (isLoggedIn && user?.role === 'consumer' && hasGuestItems()) {
    try {
      await syncGuestCartToServer(api);
    } catch (_) {
      // Keep navigation resilient if cart sync has transient issues.
    }
  }

  // Strict role-isolated route access.
  if (isLoggedIn && user) {
    const allowed = ROLE_ALLOWED_PATHS[user.role] || new Set(['/browse', '/profile']);
    const allowedProductDetail = pathKey.startsWith('/product/');
    if (!allowed.has(pathKey) && !allowedProductDetail) {
      showToast('Access denied for your account type.', 'error');
      navigateTo(getDefaultPathByRole(user));
      return hideSpinnerAndReturn();
    }
  }

  const nav = document.getElementById('app-nav');
  if (nav) renderNav(nav, { path: pathKey, user, params });

  const render = isProductDetail
    ? renderProductDetail
    : (ROUTES[pathKey] || (pathKey ? renderNotFound : ROUTES['/']));
  document.title = isProductDetail ? `KisanBazaar — ${pathKey.split('/').pop()}` : (TITLES[pathKey] || 'KisanBazaar — Marketplace');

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

  const ctx = { navigateTo, params, path: pathKey, user };
  const unmount = await render(contentEl, ctx);
  if (typeof unmount === 'function') currentUnmount = unmount;
  
  renderNav(navEl, { path: pathKey, user, params });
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

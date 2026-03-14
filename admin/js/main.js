import './utils/imgFallback.js';
import { api } from './api.js';
import { showToast } from './modal.js';
import { getRoute, navigateTo } from './router.js';
import { renderNav } from './ui/shell.js';
import { renderLogin } from './views/login.js';
import { renderAdminDashboard } from './views/admin-dashboard.js';
import { renderFarmerDashboard } from './views/farmer-dashboard.js';
import { renderDeliveryPortal } from './views/delivery-portal.js';
import { renderNotFound } from './views/not-found.js';

const ROUTES = {
  '': renderLogin,
  '/': renderLogin,
  '/login': renderLogin,
  '/login-partner': renderLogin,
  '/register-partner': renderLogin,
  '/admin': renderAdminDashboard,
  '/farmer': renderFarmerDashboard,
  '/delivery': renderDeliveryPortal,
};

const TITLES = {
  '': 'KisanBazaar Admin - Login',
  '/': 'KisanBazaar Admin - Login',
  '/login': 'KisanBazaar Admin - Login',
  '/login-partner': 'KisanBazaar Admin - Login',
  '/register-partner': 'KisanBazaar Admin - Partner Sign Up',
  '/admin': 'KisanBazaar Admin - Dashboard',
  '/farmer': 'KisanBazaar - Farmer Dashboard',
  '/delivery': 'KisanBazaar - Delivery Portal',
};

const PUBLIC_PATHS = new Set(['', '/', '/login', '/login-partner', '/register-partner']);
const ROLE_ALLOWED_PATHS = {
  admin: new Set(['/admin', '/farmer', '/delivery']),
  farmer: new Set(['/farmer']),
  delivery: new Set(['/delivery']),
};
let currentUnmount = null;

function getDefaultPathByRole(user) {
  if (!user) return '#/login-partner';
  if (user.role === 'admin') return '#/admin';
  if (user.role === 'farmer') return '#/farmer';
  if (user.role === 'delivery') return '#/delivery';
  return '#/login-partner';
}

async function run() {
  const { path, params } = getRoute();
  const pathKey = path || '';

  await new Promise((res) => setTimeout(res, 150));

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

  if (pathKey === '' || pathKey === '/') {
    navigateTo(getDefaultPathByRole(user));
    return;
  }

  if (pathKey === '/login') {
    navigateTo(isLoggedIn ? getDefaultPathByRole(user) : '#/login-partner');
    return;
  }

  if ((pathKey === '/login-partner' || pathKey === '/register-partner') && isLoggedIn) {
    navigateTo(getDefaultPathByRole(user));
    return;
  }

  if (!isLoggedIn && !PUBLIC_PATHS.has(pathKey)) {
    showToast('Please sign in to continue', 'info');
    navigateTo('#/login-partner');
    return;
  }

  if (isLoggedIn && user) {
    const allowed = ROLE_ALLOWED_PATHS[user.role];
    if (!allowed || !allowed.has(pathKey)) {
      showToast('Access denied for your role.', 'error');
      navigateTo(getDefaultPathByRole(user));
      return;
    }
  }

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

  const render = ROUTES[pathKey] || renderNotFound;
  document.title = TITLES[pathKey] || 'KisanBazaar Admin';

  if (currentUnmount) {
    currentUnmount();
    currentUnmount = null;
  }

  const ctx = { navigateTo, params, path: pathKey, user };
  const unmount = await render(contentEl, ctx);
  if (typeof unmount === 'function') currentUnmount = unmount;

  renderNav(navEl, { path: pathKey, user });
}

window.addEventListener('hashchange', () => {
  window.scrollTo({ top: 0, behavior: 'instant' });
  run().catch((err) => {
    console.error(err);
    showToast('Something went wrong', 'error');
  });
});

run().catch((err) => {
  console.error(err);
  showToast('Something went wrong', 'error');
});

window.addEventListener('kb-auth-changed', () => {
  run().catch((err) => {
    console.error(err);
    showToast('Something went wrong', 'error');
  });
});

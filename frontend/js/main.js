import './utils/imgFallback.js';
import { api } from './api.js';
import { getRoute, navigateTo } from './router.js';
import { renderLanding } from './views/landing.js';
import { renderLogin } from './views/login.js';
import { renderBrowse } from './views/browse.js';
import { renderCart } from './views/cart.js';
import { renderOrders } from './views/orders.js';
import { renderFarmerDashboard } from './views/farmer-dashboard.js';
import { renderAddProduct } from './views/add-product.js';

const ROUTES = {
  '': renderLanding,
  '/': renderLanding,
  '/login': renderLogin,
  '/browse': renderBrowse,
  '/cart': renderCart,
  '/orders': renderOrders,
  '/farmer': renderFarmerDashboard,
  '/add-product': renderAddProduct,
};

const TITLES = {
  '': 'KisanBazaar — Farm Fresh, Direct to You',
  '/': 'KisanBazaar — Farm Fresh, Direct to You',
  '/login': 'KisanBazaar — Login / Register',
  '/browse': 'KisanBazaar — Browse',
  '/cart': 'KisanBazaar — Your Cart',
  '/orders': 'KisanBazaar — My Orders',
  '/farmer': 'KisanBazaar — Farmer Dashboard',
  '/add-product': 'KisanBazaar — Add Product',
};

let currentUnmount = null;

function renderNav(container) {
  const isLoggedIn = api.isLoggedIn();
  let userLabel = 'Login';
  if (isLoggedIn) {
    api.auth.me().then(({ data }) => { userLabel = data.firstName || 'Account'; }).catch(() => {});
  }
  container.innerHTML = `
    <nav class="fixed top-0 left-0 right-0 z-[100] flex items-center justify-between px-4 md:px-6 py-3 bg-[var(--nav-bg)] border-b border-[var(--nav-border)] shadow-md">
      <a href="#/" data-link class="font-display text-xl md:text-2xl font-bold text-[var(--gold)] no-underline">Kisan<span class="text-[var(--text-on-dark)]">Bazaar</span></a>
      <div class="flex items-center gap-2 md:gap-4">
        <a href="#/browse" data-link class="text-[var(--text-on-nav-muted)] hover:text-[var(--gold)] text-sm font-medium no-underline">Browse</a>
        <a href="#/cart" data-link class="text-[var(--text-on-nav-muted)] hover:text-[var(--gold)] text-sm font-medium no-underline flex items-center gap-1">Cart <span id="nav-cart-count" class="bg-[var(--gold)] text-[var(--green-dark)] rounded-full min-w-[1.25rem] h-5 px-1.5 flex items-center justify-center text-xs font-bold">0</span></a>
        <a href="#/orders" data-link class="text-[var(--text-on-nav-muted)] hover:text-[var(--gold)] text-sm font-medium no-underline hidden sm:inline">Orders</a>
        ${isLoggedIn ? `<a href="#/farmer" data-link class="text-[var(--text-on-nav-muted)] hover:text-[var(--gold)] text-sm font-medium no-underline hidden sm:inline">Dashboard</a><a href="#/" data-link data-logout class="text-[var(--text-on-nav-muted)] hover:text-red-300 text-sm no-underline">Logout</a>` : `<a href="#/login" data-link class="btn-outline no-underline py-2 px-3 text-sm">Login</a><a href="#/login?tab=register" data-link class="btn-primary no-underline py-2 px-3 text-sm">Get Started</a>`}
        <a href="http://localhost:3000/api-docs" target="_blank" rel="noopener noreferrer" class="text-[var(--text-on-nav-muted)] hover:text-[var(--gold)] text-xs font-medium no-underline hidden md:inline" title="API documentation">API</a>
      </div>
    </nav>
  `;
  container.querySelectorAll('[data-link]').forEach((a) => {
    a.addEventListener('click', (e) => {
      if (a.hasAttribute('data-logout')) {
        api.setToken(null);
        e.preventDefault();
        navigateTo('/');
        run();
        return;
      }
      const href = a.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault();
        navigateTo(href);
      }
    });
  });
  const countEl = container.querySelector('#nav-cart-count');
  if (countEl && isLoggedIn) {
    api.cart.get().then(({ data }) => {
      const n = data?.items?.reduce((s, i) => s + i.quantity, 0) || 0;
      countEl.textContent = n;
    }).catch(() => { countEl.textContent = '0'; });
  } else if (countEl) countEl.textContent = '0';
}

function run() {
  const { path, params } = getRoute();
  const nav = document.getElementById('app-nav');
  if (nav) renderNav(nav);
  const pathKey = path === '' ? '' : path;
  const render = ROUTES[pathKey] || ROUTES['/'];
  document.title = TITLES[pathKey] ?? 'KisanBazaar';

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
    contentEl.className = 'pt-14 min-h-screen';
    app.appendChild(contentEl);
  }
  contentEl.innerHTML = '';
  renderNav(navEl);

  if (currentUnmount) {
    currentUnmount();
    currentUnmount = null;
  }

  const ctx = { navigateTo, params };
  const unmount = render(contentEl, ctx);
  if (typeof unmount === 'function') currentUnmount = unmount;
}

window.addEventListener('hashchange', run);
run();

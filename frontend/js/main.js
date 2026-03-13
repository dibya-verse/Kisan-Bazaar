import './utils/imgFallback.js';
import { icons } from './utils/icons.js';
import { api } from './api.js';
import { showToast } from './modal.js';
import { getRoute, navigateTo } from './router.js';
import { renderLanding } from './views/landing.js';
import { renderLogin } from './views/login.js';
import { renderBrowse } from './views/browse.js';
import { renderCart } from './views/cart.js';
import { renderOrders } from './views/orders.js';
import { renderFarmerDashboard } from './views/farmer-dashboard.js';
import { renderDeliveryPortal } from './views/delivery-portal.js';
import { renderProfile } from './views/profile.js';
import { renderNotFound } from './views/not-found.js';

const ROUTES = {
  '': renderLanding,
  '/': renderLanding,
  '/login': renderLogin,
  '/browse': renderBrowse,
  '/cart': renderCart,
  '/orders': renderOrders,
  '/farmer': renderFarmerDashboard,
  '/profile': renderProfile,
  '/delivery': renderDeliveryPortal,
};

const TITLES = {
  '': 'KisanBazaar — Farm Fresh, Direct to You',
  '/': 'KisanBazaar — Farm Fresh, Direct to You',
  '/login': 'KisanBazaar — Login / Register',
  '/browse': 'KisanBazaar — Browse',
  '/cart': 'KisanBazaar — Your Cart',
  '/orders': 'KisanBazaar — My Orders',
  '/farmer': 'KisanBazaar — Farmer Dashboard',
  '/profile': 'KisanBazaar — My Account',
  '/delivery': 'KisanBazaar — Delivery Portal',
};

let currentUnmount = null;

function renderNav(container) {
  const isLoggedIn = api.isLoggedIn();
  const user = api.getStoredUser();
  const isFarmer = user && (user.role === 'farmer' || user.role === 'admin');

  container.innerHTML = `
    <nav class="fixed top-0 left-0 right-0 z-[100] bg-white/80 backdrop-blur-md border-b border-gray-100 w-full animate-fade-in">
      <div class="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        <div class="flex items-center gap-10">
          <a href="#/" class="text-2xl font-black tracking-tighter no-underline text-gray-900">Kisan<span class="text-green-600">Bazaar</span></a>
          <div class="hidden md:flex items-center gap-8">
            <a href="#/browse" class="text-xs font-black text-gray-400 uppercase tracking-widest hover:text-green-600 transition-all">Market</a>
            ${!isFarmer ? `<a href="#/orders" class="text-xs font-black text-gray-400 uppercase tracking-widest hover:text-green-600 transition-all">My Orders</a>` : ''}
            ${isFarmer ? `<a href="#/farmer" class="text-xs font-black uppercase tracking-widest text-gray-400 hover:text-green-600 transition-colors no-underline">Dashboard</a>` : ''}
            ${user?.role === 'delivery' || user?.role === 'admin' ? `<a href="#/delivery" class="text-xs font-black uppercase tracking-widest text-gray-400 hover:text-green-600 transition-colors no-underline">Deliveries</a>` : ''}
          </div>
        </div>

        <div class="flex items-center gap-6">
          <div class="hidden md:flex items-center gap-6 border-r border-gray-100 pr-6 mr-1">
            ${!isFarmer && isLoggedIn ? `
              <a href="#/cart" class="relative group p-2 text-gray-400 hover:text-green-600 transition-all hover:scale-110 active:scale-95">
                ${icons.cart}
                <span id="nav-cart-count" class="absolute -top-1 -right-1 bg-green-600 text-white text-[9px] font-black w-4.5 h-4.5 rounded-full flex items-center justify-center border-2 border-white hidden shadow-sm animate-bounce-short">0</span>
              </a>
            ` : ''}
            ${isLoggedIn ? `
              <a href="#/profile" class="p-2 text-gray-400 hover:text-green-600 transition-all hover:scale-110 active:scale-95">${icons.user}</a>
            ` : `
              <a href="#/login" class="text-xs font-black text-gray-900 uppercase tracking-widest hover:text-green-600 transition-all underline-offset-4 hover:underline">Sign In</a>
            `}
          </div>
          
          ${isLoggedIn ? `
            <button id="nav-logout" class="hidden md:flex items-center gap-3 bg-gray-50 text-gray-400 px-5 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-gray-900 hover:text-white transition-all border-none cursor-pointer">
              ${icons.logout} Logout
            </button>
          ` : `
            <a href="#/login?tab=register" class="hidden md:flex bg-green-600 text-white px-7 py-3.5 rounded-xl font-black text-xs uppercase tracking-widest shadow-xl shadow-green-600/20 hover:bg-green-700 hover:-translate-y-0.5 transition-all">Join Network</a>
          `}

          <button id="mobile-menu-btn" class="md:hidden p-2 text-gray-900 bg-gray-50 rounded-xl hover:bg-gray-100 transition-all border-none cursor-pointer">
            ${icons.menu || '☰'}
          </button>
        </div>
      </div>

      <!-- Mobile Menu Overlay -->
      <div id="mobile-nav" class="hidden md:hidden absolute top-20 left-0 right-0 bg-white border-b border-gray-100 p-6 flex flex-col gap-4 shadow-xl slide-down">
          <a href="#/browse" class="mobile-nav-link text-sm font-black text-gray-900 uppercase tracking-widest py-3 border-b border-gray-50">Market</a>
          ${!isFarmer ? `<a href="#/orders" class="mobile-nav-link text-sm font-black text-gray-900 uppercase tracking-widest py-3 border-b border-gray-50">My Orders</a>` : ''}
          ${isFarmer ? `<a href="#/farmer" class="mobile-nav-link text-sm font-black text-gray-900 uppercase tracking-widest py-3 border-b border-gray-50">Dashboard</a>` : ''}
          ${user?.role === 'delivery' || user?.role === 'admin' ? `<a href="#/delivery" class="mobile-nav-link text-sm font-black text-gray-900 uppercase tracking-widest py-3 border-b border-gray-50">Deliveries</a>` : ''}
          ${!isFarmer && isLoggedIn ? `<a href="#/cart" class="mobile-nav-link text-sm font-black text-gray-900 uppercase tracking-widest py-3 border-b border-gray-50">My Basket</a>` : ''}
          ${isLoggedIn ? `<a href="#/profile" class="mobile-nav-link text-sm font-black text-gray-900 uppercase tracking-widest py-3 border-b border-gray-50">Profile Settings</a>` : ''}
          ${isLoggedIn ? `
              <button id="nav-logout-mobile" class="w-full flex items-center gap-3 bg-red-50 text-red-500 py-4 rounded-2xl font-black text-xs uppercase tracking-widest justify-center mt-2">
                ${icons.logout} Sign Out
              </button>
          ` : `
            <a href="#/login" class="mobile-nav-link text-sm font-black text-green-600 uppercase tracking-widest py-3 border-b border-gray-50">Sign In</a>
            <a href="#/login?tab=register" class="mobile-nav-link text-sm font-black text-green-600 uppercase tracking-widest py-3">Join</a>
          `}
      </div>
    </nav>
  `;

  const logout = () => {
    api.logout();
    navigateTo('#/login');
  };

  container.querySelector('#nav-logout')?.addEventListener('click', logout);
  container.querySelector('#nav-logout-mobile')?.addEventListener('click', logout);

  const menuBtn = container.querySelector('#mobile-menu-btn');
  const mobileNav = container.querySelector('#mobile-nav');
  menuBtn?.addEventListener('click', () => {
    mobileNav.classList.toggle('hidden');
    menuBtn.innerHTML = mobileNav.classList.contains('hidden') ? (icons.menu || '☰') : (icons.x || '✕');
  });

  container.querySelectorAll('.mobile-nav-link').forEach(link => {
    link.addEventListener('click', () => mobileNav.classList.add('hidden'));
  });

  const countEl = container.querySelector('#nav-cart-count');
  if (countEl && isLoggedIn && !isFarmer) {
    api.cart.get().then(({ data }) => {
      const n = data?.items?.reduce((s, i) => s + i.quantity, 0) || 0;
      countEl.textContent = n;
      countEl.classList.toggle('hidden', n === 0);
    }).catch(() => { countEl.textContent = '0'; });
  }
}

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
      if (user.role === 'delivery') { navigateTo('#/delivery'); return hideSpinnerAndReturn(); }
      navigateTo('#/browse');
      return hideSpinnerAndReturn();
    }
  }

  // Auth Guards
  if (pathKey === '/login' && isLoggedIn) {
    navigateTo('#/'); return hideSpinnerAndReturn();
  }

  const requiresAuth = ['/cart', '/orders', '/profile', '/farmer', '/delivery'];
  if (requiresAuth.includes(pathKey) && !isLoggedIn) {
    showToast('Please sign in to continue', 'info');
    navigateTo('#/login'); return hideSpinnerAndReturn();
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
      const forbidden = ['/farmer', '/delivery'];
      if (forbidden.includes(pathKey)) {
        showToast('Access denied.', 'error');
        navigateTo('#/browse'); return hideSpinnerAndReturn();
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
    contentEl.className = 'pt-20 min-h-screen';
    app.appendChild(contentEl);
  }
  
  if (currentUnmount) { currentUnmount(); currentUnmount = null; }

  const ctx = { navigateTo, params };
  const unmount = await render(contentEl, ctx);
  if (typeof unmount === 'function') currentUnmount = unmount;
  
  renderNav(navEl);
}

window.addEventListener('hashchange', () => run().catch((err) => { console.error(err); showToast('Something went wrong', 'error'); }));
run().catch((err) => { console.error(err); showToast('Something went wrong', 'error'); });

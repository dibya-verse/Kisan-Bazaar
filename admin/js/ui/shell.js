import { icons } from '../utils/icons.js';
import { api } from '../api.js';
import { navigateTo } from '../router.js';

export function renderNav(container, options = {}) {
  const isLoggedIn = api.isLoggedIn();
  const user = options.user || api.getStoredUser();

  container.innerHTML = `
    <nav class="kb-topbar" style="border-bottom:1px solid #e5e7eb;background:linear-gradient(90deg,#ffffff 0%,#f8fafc 100%);">
      <div class="kb-topbar-inner" style="grid-template-columns:1fr auto;gap:16px;">
        <div style="display:flex;align-items:center;gap:12px;">
          <a href="${isLoggedIn && user?.role === 'farmer' ? '#/farmer' : isLoggedIn && user?.role === 'delivery' ? '#/delivery' : '#/admin'}" class="kb-brand">Kisan<span class="kb-brand-accent">Bazaar</span></a>
          <span class="text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-red-50 text-red-700">Admin Portal</span>
        </div>
        <div class="kb-actions" style="display:flex;align-items:center;gap:10px;">
          ${isLoggedIn ? `
            <div class="kb-account">
              <button class="kb-account-btn" type="button">${user?.firstName || user?.role || 'User'} ${icons.chevronDown || '▼'}</button>
              <div class="kb-dropdown-menu">
                <div class="kb-dropdown-header">
                  <span class="kb-dropdown-role">${user?.role || 'admin'}</span>
                  <span class="kb-dropdown-name">${user?.email || ''}</span>
                </div>
                ${user?.role === 'admin' ? `<a href="#/admin" class="kb-dropdown-item"><span>${icons.grid || '▦'}</span><span>Dashboard</span></a>` : ''}
                ${user?.role === 'farmer' ? `<a href="#/farmer" class="kb-dropdown-item"><span>${icons.box || '▦'}</span><span>Farmer Dashboard</span></a>` : ''}
                ${user?.role === 'delivery' ? `<a href="#/delivery" class="kb-dropdown-item"><span>${icons.mapPin || '▦'}</span><span>Delivery Portal</span></a>` : ''}
                <button id="nav-logout-dropdown" class="kb-dropdown-item kb-dropdown-item-danger" type="button">
                  <span>${icons.logout}</span><span>Log Out</span>
                </button>
              </div>
            </div>
          ` : `
            <button id="nav-login-btn" class="kb-login-link" type="button">Login</button>
            <a href="#/login-partner" class="kb-login-link" style="text-decoration:none;">Signup</a>
          `}
        </div>
      </div>
    </nav>
  `;

  container.querySelector('#nav-logout-dropdown')?.addEventListener('click', () => {
    api.logout();
    navigateTo('#/login-partner');
  });
  container.querySelector('#nav-login-btn')?.addEventListener('click', () => navigateTo('#/login-partner'));
}

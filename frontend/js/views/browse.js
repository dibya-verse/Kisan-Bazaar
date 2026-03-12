import { api } from '../api.js';
import { showToast } from '../modal.js';
import { navigateTo } from '../router.js';

let page = 1;
let category = '';
let locationFilter = '';
let sort = 'createdAt_desc';

function renderPagination(container, meta) {
  const div = container.querySelector('#pagination');
  if (!meta || meta.total <= 12) { div.classList.add('hidden'); return; }
  div.classList.remove('hidden');
  div.innerHTML = '';
  const totalPages = Math.ceil(meta.total / 12);
  for (let i = 1; i <= Math.min(totalPages, 5); i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'w-10 h-10 rounded-lg border-2 border-[var(--border)] bg-white font-semibold hover:border-[var(--green-mid)] ' + (i === page ? 'bg-[var(--green-mid)] border-[var(--green-mid)] text-white' : '');
    btn.textContent = i;
    const p = i;
    btn.onclick = () => { page = p; loadProducts(container); };
    div.appendChild(btn);
  }
}

async function loadProducts(container) {
  container.querySelector('#loading').classList.remove('hidden');
  container.querySelector('#empty').classList.add('hidden');
  container.querySelector('#products-grid').innerHTML = '';
  try {
    const params = { page, limit: 12, sort };
    if (category) params.category = category;
    if (locationFilter) params.location = locationFilter;
    const { data, meta } = await api.products.list(params);
    container.querySelector('#loading').classList.add('hidden');
    container.querySelector('#result-count').textContent = meta ? meta.total : data.length;
    if (data.length === 0) {
      container.querySelector('#empty').classList.remove('hidden');
      return;
    }
    const grid = container.querySelector('#products-grid');
    data.forEach((p) => {
      const card = document.createElement('div');
      card.className = 'card overflow-hidden cursor-pointer hover:shadow-lg transition-all';
      const farmerName = p.farmer ? `${p.farmer.firstName} ${p.farmer.lastName}` : '';
      const loc = p.location || (p.farmer && p.farmer.location) || '';
      const categoryName = p.category ? p.category.name : '';
      card.innerHTML = `
        <div class="relative h-40 bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center text-5xl overflow-hidden">
          ${p.imageUrl ? `<img src="${p.imageUrl}" alt="${(p.name || '').replace(/"/g, '&quot;')}" class="w-full h-full object-cover" onerror="this.onerror=null;window.__imgFallback&&window.__imgFallback(this)"/>` : '<span>🌾</span>'}
          ${categoryName ? `<span class="absolute top-2 left-2 px-2 py-0.5 rounded-md text-xs font-semibold bg-white/90 text-[var(--green-dark)] shadow-sm">${categoryName}</span>` : ''}
          <button type="button" class="wishlist-btn absolute top-2 right-2 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center text-lg cursor-pointer border-none shadow-sm hover:bg-white" title="Add to wishlist" aria-label="Wishlist">🤍</button>
        </div>
        <div class="p-4">
          <p class="text-xs text-[var(--text-muted)] mb-1">${farmerName}${loc ? ' · ' + loc : ''}</p>
          <h3 class="font-bold text-[var(--text-dark)] mb-1 line-clamp-2">${p.name}</h3>
          <div class="flex items-center justify-between mt-3">
            <span class="font-display text-lg font-bold text-[var(--green-mid)]">₹${p.price}<span class="text-xs font-normal text-[var(--text-muted)]">/${p.unit}</span></span>
            <button type="button" class="btn-primary py-1.5 px-3 text-sm add-cart" data-id="${p.id}" ${p.stock < 1 ? 'disabled' : ''}>${p.stock < 1 ? 'Out of stock' : 'Add to cart'}</button>
          </div>
        </div>
      `;
      if (p.stock >= 1) {
        card.querySelector('.add-cart').addEventListener('click', (e) => { e.stopPropagation(); addToCart(container, p.id); });
      }
      card.querySelector('.wishlist-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        const btn = e.currentTarget;
        const on = btn.textContent === '❤️';
        btn.textContent = on ? '🤍' : '❤️';
        if (!on) showToast('Added to wishlist (demo)');
      });
      grid.appendChild(card);
    });
    renderPagination(container, meta);
  } catch (e) {
    container.querySelector('#loading').classList.add('hidden');
    container.querySelector('#empty').classList.remove('hidden');
    container.querySelector('#empty').textContent = 'Failed to load products. Try again.';
  }
}

async function addToCart(container, productId) {
  if (!api.isLoggedIn()) {
    showToast('Please login to add to cart', 'error');
    setTimeout(() => navigateTo('#/login?redirect=cart'), 500);
    return;
  }
  try {
    await api.cart.addItem(productId, 1);
    showToast('Added to cart');
    const countEl = document.getElementById('nav-cart-count');
    if (countEl) api.cart.get().then(({ data }) => { countEl.textContent = (data?.items?.reduce((s, i) => s + i.quantity, 0) || 0); }).catch(() => {});
  } catch (e) {
    showToast(e.message || 'Failed to add to cart', 'error');
  }
}

async function loadCategories(container) {
  const { data } = await api.categories.list();
  const list = container.querySelector('#category-list');
  list.innerHTML = '<button type="button" class="cat-btn text-left py-2 px-3 rounded-lg font-medium hover:bg-[#f3f7f4] cursor-pointer bg-[var(--green-mid)]/10 text-[var(--green-mid)] font-bold" data-cat="">All</button>';
  data.forEach((c) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cat-btn text-left py-2 px-3 rounded-lg font-medium text-[var(--text-dark)] hover:bg-[#f3f7f4] cursor-pointer';
    btn.dataset.cat = c.slug;
    btn.textContent = c.name;
    btn.addEventListener('click', () => {
      category = c.slug;
      container.querySelectorAll('.cat-btn').forEach((b) => b.classList.remove('bg-[var(--green-mid)]/10', 'text-[var(--green-mid)]', 'font-bold'));
      btn.classList.add('bg-[var(--green-mid)]/10', 'text-[var(--green-mid)]', 'font-bold');
      loadProducts(container);
    });
    list.appendChild(btn);
  });
}

export function renderBrowse(container) {
  container.innerHTML = `
    <div class="flex">
      <aside class="hidden md:block w-60 flex-shrink-0 bg-white border-r border-[var(--border)] p-5 min-h-[calc(100vh-57px)] sticky top-[57px]">
        <h3 class="text-xs font-bold uppercase text-[var(--text-muted)] mb-4">Category</h3>
        <div id="category-list" class="flex flex-col gap-1"></div>
        <h3 class="text-xs font-bold uppercase text-[var(--text-muted)] mt-6 mb-2">Location</h3>
        <input type="text" id="filter-location" class="input py-2 text-sm" placeholder="e.g. Nashik"/>
        <button type="button" id="btn-clear-filters" class="btn-ghost w-full mt-4 text-sm">Clear filters</button>
      </aside>
      <main class="flex-1 p-6">
        <div class="flex items-center justify-between mb-6">
          <p class="text-sm text-[var(--text-muted)]"><strong id="result-count" class="text-[var(--text-dark)]">0</strong> products</p>
          <select id="sort-select" class="rounded-lg border-2 border-[var(--border)] px-3 py-2 text-sm bg-white cursor-pointer">
            <option value="createdAt_desc">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
        <div id="products-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"></div>
        <div id="loading" class="text-center py-12 text-[var(--text-muted)]">Loading products...</div>
        <div id="empty" class="hidden text-center py-12 text-[var(--text-muted)]">No products found.</div>
        <div id="pagination" class="hidden flex justify-center gap-2 mt-8"></div>
      </main>
    </div>
  `;
  container.querySelector('#sort-select').addEventListener('change', (e) => { sort = e.target.value; loadProducts(container); });
  container.querySelector('#filter-location').addEventListener('input', (e) => { locationFilter = e.target.value.trim(); loadProducts(container); });
  container.querySelector('#btn-clear-filters').addEventListener('click', () => {
    category = '';
    locationFilter = '';
    container.querySelector('#filter-location').value = '';
    container.querySelectorAll('.cat-btn').forEach((b) => b.classList.remove('bg-[var(--green-mid)]/10', 'text-[var(--green-mid)]', 'font-bold'));
    const allBtn = container.querySelector('.cat-btn[data-cat=""]');
    if (allBtn) allBtn.classList.add('bg-[var(--green-mid)]/10', 'text-[var(--green-mid)]', 'font-bold');
    loadProducts(container);
  });
  loadCategories(container);
  loadProducts(container);
}

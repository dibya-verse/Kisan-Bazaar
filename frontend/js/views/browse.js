// ---------------------------------------------------------------------------
// browse.js - Renders the Product Browsing and Wishlist views.
// ---------------------------------------------------------------------------

import { icons } from '../utils/icons.js';
import { api, getImageSrc } from '../api.js';
import { showToast } from '../modal.js';
import { navigateTo } from '../router.js';
import { getWishlist, toggleWishlist, isInWishlist } from '../utils/wishlist.js';
import { createProductCard } from '../components/ProductCard.js';
import { debounce } from '../utils/debounce.js';

// ---- Module Level State ----
let page = 1;
let category = '';
let locationFilter = '';
let sort = 'createdAt_desc';
let searchQuery = '';
let wishlistMode = false;

function renderPagination(container, meta) {
  const div = container.querySelector('#pagination');
  if (!meta || meta.total <= 12) { div.classList.add('hidden'); return; }
  div.classList.remove('hidden');
  div.innerHTML = '';
  const totalPages = Math.ceil(meta.total / 12);
  for (let i = 1; i <= Math.min(totalPages, 5); i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'w-10 h-10 rounded-lg border-2 border-gray-100 bg-white font-black text-xs hover:border-green-600 transition-all ' + (i === page ? 'bg-green-600 border-green-600 text-white' : 'text-gray-400');
    btn.textContent = i;
    const p = i;
    btn.onclick = () => { page = p; loadProducts(container); };
    div.appendChild(btn);
  }
}

async function loadProducts(container) {
  const loadingEl = container.querySelector('#loading');
  const emptyEl = container.querySelector('#empty');
  const gridEl = container.querySelector('#products-grid');
  
  loadingEl.classList.remove('hidden');
  emptyEl.classList.add('hidden');
  gridEl.innerHTML = '';

  try {
    let data;
    let meta;
    if (wishlistMode) {
      const ids = getWishlist();
      if (ids.length === 0) {
        loadingEl.classList.add('hidden');
        emptyEl.classList.remove('hidden');
        emptyEl.innerHTML = `
          <div class="py-20 flex flex-col items-center">
            <div class="w-20 h-20 bg-gray-50 text-gray-200 rounded-full flex items-center justify-center mb-6">${icons.heart}</div>
            <h3 class="text-xl font-black text-gray-900">Wishlist empty</h3>
            <p class="text-gray-400 font-bold text-[10px] uppercase tracking-widest mt-2">Save items you love for later.</p>
          </div>
        `;
        return;
      }
      const res = await api.products.list({ limit: 100, sort });
      data = (res.data || []).filter((p) => ids.includes(p.id));
      meta = { total: data.length };
    } else {
      const params = { page, limit: 12, sort };
      if (category) params.category = category;
      if (locationFilter) params.location = locationFilter;
      if (searchQuery) params.q = searchQuery;
      const res = await api.products.list(params);
      data = res.data || [];
      meta = res.meta || {};
      
      // Sort: Sold-out items to the bottom
      data.sort((a, b) => {
        const aAvail = (a.stock >= 1 || (a.variants && a.variants.some(v => v.stock > 0))) ? 1 : 0;
        const bAvail = (b.stock >= 1 || (b.variants && b.variants.some(v => v.stock > 0))) ? 1 : 0;
        return bAvail - aAvail; // 1 (available) before 0 (sold out)
      });
    }
    
    loadingEl.classList.add('hidden');
    container.querySelector('#result-count').textContent = meta ? meta.total : data.length;
    
    if (!data || data.length === 0) {
      emptyEl.classList.remove('hidden');
      emptyEl.innerHTML = `
        <div class="py-20 flex flex-col items-center">
          <div class="w-20 h-20 bg-gray-50 text-gray-200 rounded-full flex items-center justify-center mb-6">${icons.search}</div>
          <h3 class="text-xl font-black text-gray-900">No produce found</h3>
          <p class="text-gray-400 font-bold text-[10px] uppercase tracking-widest mt-2">Try adjusting your filters or search.</p>
          <button id="clear-filters-btn" class="mt-8 bg-gray-900 text-white px-8 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest">Clear All</button>
        </div>
      `;
      emptyEl.querySelector('#clear-filters-btn')?.addEventListener('click', () => {
        category = ''; locationFilter = ''; searchQuery = '';
        container.querySelector('#local-search').value = '';
        loadProducts(container);
        renderFiltersPanel(container, container.querySelector('#browse-filters-sidebar'));
      });
      return;
    }

    data.forEach((p) => {
      const card = createProductCard(
        p,
        (productId, variantId, qty) => addToCart(container, productId, variantId, qty),
        (productId) => {
          const added = toggleWishlist(productId);
          loadProducts(container);
          showToast(added ? 'Added to wishlist' : 'Removed');
        }
      );
      gridEl.appendChild(card);
    });
    
    if (!wishlistMode) renderPagination(container, meta);
  } catch (e) {
    loadingEl.classList.add('hidden');
    showToast('Failed to load products', 'error');
  }
}

async function addToCart(container, productId, variantId = null, qty = 1) {
  if (!api.isLoggedIn()) {
    showToast('Login to shop', 'error');
    navigateTo('#/login');
    return;
  }
  try {
    await api.cart.addItem(productId, qty || 1, variantId);
    showToast('Cart updated');
    const countEl = document.getElementById('nav-cart-count');
    
    // Fetch updated cart to show sticky strip
    api.cart.get().then(({ data }) => { 
      const n = data?.items?.reduce((s, i) => s + i.quantity, 0) || 0;
      const total = data?.totalAmount || 0;
      
      if (countEl) {
        countEl.textContent = n;
        countEl.classList.toggle('hidden', n === 0);
      }
      
      updateStickyCart(n, total);
    }).catch(() => {});
  } catch (e) {
    showToast('Cart error', 'error');
  }
}

function updateStickyCart(count, total) {
  let strip = document.getElementById('mobile-sticky-cart');
  if (!strip) {
    strip = document.createElement('div');
    strip.id = 'mobile-sticky-cart';
    strip.className = 'sticky-cart-strip md:hidden';
    strip.onclick = () => navigateTo('#/cart');
    document.body.appendChild(strip);
  }
  
  if (count > 0) {
    strip.innerHTML = `
      <div class="cart-info">
        <span class="cart-qty">${count} ITEM${count > 1 ? 'S' : ''}</span>
        <span class="cart-total">₹${total}</span>
      </div>
      <div class="cart-action">
        View Cart ${icons.chevronRight || '>'}
      </div>
    `;
    // Add small delay for DOM update
    setTimeout(() => strip.classList.add('show'), 50);
  } else {
    strip.classList.remove('show');
  }
}


function renderFiltersPanel(container, intoEl) {
  intoEl.innerHTML = `
    <div class="space-y-10">
      <div class="flex justify-between items-center">
        <h3 class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Filter By</h3>
        <button id="reset-filters" class="text-[10px] font-black text-green-600 uppercase tracking-widest bg-transparent border-none cursor-pointer hover:underline">Reset</button>
      </div>
      
      <div class="space-y-4">
        <label class="block text-xs font-black text-gray-900 uppercase tracking-tight">Market Segment</label>
        <div id="category-list" class="flex flex-col gap-1">
           <div class="h-8 bg-gray-50 rounded-lg animate-pulse"></div>
           <div class="h-8 bg-gray-50 rounded-lg animate-pulse"></div>
        </div>
      </div>

      <div class="space-y-4">
        <label class="block text-xs font-black text-gray-900 uppercase tracking-tight">Farm Location</label>
        <div class="relative">
          <span class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">${icons.mapPin}</span>
          <input type="text" id="loc-filter-input" class="w-full bg-gray-50 border border-gray-100 rounded-xl py-3 pl-10 pr-4 text-xs font-bold text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all" placeholder="Enter city..." value="${locationFilter}"/>
        </div>
      </div>

      <button id="wishlist-toggle" class="w-full py-4 rounded-2xl flex items-center justify-center gap-3 font-black text-[10px] uppercase tracking-widest border-2 transition-all cursor-pointer ${wishlistMode ? 'bg-red-50 border-red-100 text-red-500' : 'bg-gray-50 border-transparent text-gray-400 hover:bg-white hover:border-gray-100'}">
        <span class="w-4 h-4">${wishlistMode ? icons.heartSolid : icons.heart}</span>
        ${wishlistMode ? 'Back to Market' : 'My Wishlist'}
      </button>
    </div>
  `;

  intoEl.querySelector('#loc-filter-input').addEventListener('input', (e) => {
    locationFilter = e.target.value;
    loadProducts(container);
  });

  intoEl.querySelector('#reset-filters').addEventListener('click', () => {
    category = ''; locationFilter = ''; searchQuery = '';
    loadProducts(container);
    renderFiltersPanel(container, intoEl);
  });

  intoEl.querySelector('#wishlist-toggle').addEventListener('click', () => {
    wishlistMode = !wishlistMode;
    loadProducts(container);
    renderFiltersPanel(container, intoEl);
  });

  api.categories.list().then(({ data }) => {
    const list = intoEl.querySelector('#category-list');
    list.innerHTML = '';
    const items = [{ slug: '', name: 'All Produce' }, ...(data || [])];
    items.forEach(c => {
      const btn = document.createElement('button');
      btn.className = `w-full text-left px-4 py-3 rounded-xl text-xs font-black uppercase tracking-tight border-none cursor-pointer transition-all ${category === c.slug ? 'bg-green-600 text-white shadow-lg' : 'bg-transparent text-gray-400 hover:bg-gray-50 hover:text-gray-900'}`;
      btn.textContent = c.name;
      btn.addEventListener('click', () => {
        category = c.slug;
        loadProducts(container);
        renderFiltersPanel(container, intoEl);
      });
      list.appendChild(btn);
    });
  });
}

export function renderBrowse(container, ctx) {
  const params = (ctx && ctx.params) || new URLSearchParams();
  searchQuery = params.get('q') || '';
  
  container.innerHTML = `
    <div class="flex bg-gray-50 min-h-screen pt-20">
      <!-- Sidebar Filters -->
      <aside class="hidden lg:block w-72 flex-shrink-0 p-8 sticky top-20 self-start max-h-[calc(100vh-80px)] overflow-y-auto z-40">
        <div class="bg-white rounded-[2.5rem] p-8 border border-gray-100 shadow-sm" id="browse-filters-sidebar"></div>
      </aside>

      <!-- Main Content -->
      <main class="flex-1 p-6 lg:p-12 lg:pl-4">
        <header class="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12">
           <div>
             <h1 class="text-4xl font-black text-gray-900 tracking-tighter">${wishlistMode ? 'Wishlist' : 'Marketplace'}</h1>
             <p class="text-gray-400 font-bold text-xs uppercase tracking-widest mt-2"><span id="result-count">0</span> products available for delivery.</p>
           </div>
           
           <div class="flex flex-col sm:flex-row items-center gap-4 bg-white p-3 rounded-[2rem] border border-gray-100 shadow-sm flex-1 max-w-2xl">
              <div class="flex items-center gap-3 flex-1 px-3">
                 <span class="text-gray-400">${icons.search}</span>
                 <input type="text" id="local-search" class="w-full bg-transparent border-none outline-none font-black text-sm text-gray-900 placeholder-gray-400" placeholder="Search the farm..." value="${searchQuery}"/>
              </div>
              <div class="h-8 w-[2px] bg-gray-50 hidden sm:block"></div>
              <select id="sort-select" class="bg-transparent border-none outline-none font-black text-[10px] uppercase tracking-widest text-gray-600 cursor-pointer px-4">
                 <option value="createdAt_desc">Recommended</option>
                 <option value="price_asc">Cheapest</option>
                 <option value="price_desc">Highest Quality</option>
              </select>
           </div>
        </header>

        <div id="products-grid" class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6"></div>
        
        <div id="loading" class="text-center py-32 flex flex-col items-center animate-pulse">
           <div class="w-12 h-12 border-4 border-gray-100 border-t-green-600 rounded-full animate-spin"></div>
           <p class="mt-6 font-black text-[10px] uppercase tracking-widest text-gray-300">Curating the harvest...</p>
        </div>

        <div id="empty" class="hidden"></div>
        <div id="pagination" class="flex justify-center gap-3 mt-16 pt-8 border-t border-gray-100"></div>
      </main>
    </div>
  `;

  renderFiltersPanel(container, container.querySelector('#browse-filters-sidebar'));

  const searchInput = container.querySelector('#local-search');
  searchInput.addEventListener('input', debounce((e) => {
    searchQuery = e.target.value;
    loadProducts(container);
  }, 300));

  const sortSelect = container.querySelector('#sort-select');
  sortSelect.addEventListener('change', (e) => {
    sort = e.target.value;
    loadProducts(container);
  });
  sortSelect.value = sort;

  // Initialize sticky cart if there's already items
  if (api.isLoggedIn() && !api.isFarmer()) {
    api.cart.get().then(({ data }) => {
      const n = data?.items?.reduce((s, i) => s + i.quantity, 0) || 0;
      const total = data?.totalAmount || 0;
      updateStickyCart(n, total);
    }).catch(() => { showToast('Could not load cart', 'error'); });
  }

  loadProducts(container);
}

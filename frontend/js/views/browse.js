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
import { addGuestItem, getGuestCartSummary } from '../utils/guestCart.js';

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
    btn.className = 'browse-page-btn ' + (i === page ? 'active' : '');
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
        <div class="py-32 flex flex-col items-center">
          <div class="w-24 h-24 bg-[var(--green-soft)] text-[var(--green-light)] rounded-[2.5rem] flex items-center justify-center mb-10 shadow-xl shadow-[var(--green-light)]/5">
            <span class="w-10 h-10">${icons.search}</span>
          </div>
          <h3 class="text-2xl font-black text-gray-900 tracking-tight">Nothing Found</h3>
          <p class="text-gray-400 font-bold text-[10px] uppercase tracking-widest mt-3 leading-relaxed text-center max-w-xs">We couldn't find any produce matching your criteria. Try adjusting your harvest filters.</p>
          <button id="clear-filters-btn" class="mt-12 bg-gray-900 text-white px-10 py-5 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-2xl hover:bg-black hover:-translate-y-1 transition-all active:scale-95">Clear All Filters</button>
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
        (product, variantId, qty) => addToCart(container, product, variantId, qty),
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

async function addToCart(container, product, variantId = null, qty = 1) {
  const productId = product?.id;
  if (!productId) return;

  if (!api.isLoggedIn()) {
    const guestCart = addGuestItem(product, variantId, qty || 1);
    const summary = getGuestCartSummary();
    showToast('Added to cart');
    updateStickyCart(summary.count, summary.total);

    const countEl = document.getElementById('nav-cart-count');
    const priceEl = document.getElementById('nav-cart-price');
    if (countEl) countEl.textContent = `${summary.count} Item${summary.count !== 1 ? 's' : ''}`;
    if (priceEl) priceEl.textContent = `₹${guestCart?.billDetails?.itemTotal || 0}`;
    return;
  }

  try {
    const { data: currentCart } = await api.cart.get();
    const existing = (currentCart?.items || []).find((item) => item.productId === productId && (item.variantId || null) === (variantId || null));
    const nextQty = Math.max(0, (existing?.quantity || 0) + (qty || 1));

    if (!existing && nextQty > 0) {
      await api.cart.addItem(productId, nextQty, variantId);
    } else if (existing && nextQty <= 0) {
      await api.cart.removeItem(existing.id);
    } else if (existing) {
      await api.cart.updateItem(existing.id, nextQty);
    }

    showToast('Cart updated');
    const countEl = document.getElementById('nav-cart-count');
    
    // Fetch updated cart to show sticky strip
    api.cart.get().then(({ data }) => { 
      const n = data?.items?.reduce((s, i) => s + i.quantity, 0) || 0;
      const total = data?.billDetails?.itemTotal || data?.totalAmount || 0;
      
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


function renderCategoryNav(container) {
  const navContainer = container.querySelector('#category-nav');
  if (!navContainer) return;

  api.categories.list().then(({ data }) => {
    const items = [{ slug: '', name: 'All', icon: '🏠' }, ...(data || [])];
    navContainer.innerHTML = items.map(c => `
      <div class="browse-cat-item ${category === c.slug ? 'active' : ''}" data-slug="${c.slug}">
        <div class="browse-cat-bubble">
          <span class="text-2xl">${c.icon || '🥦'}</span>
        </div>
        <span class="browse-cat-label">${c.name}</span>
      </div>
    `).join('');

    navContainer.querySelectorAll('.browse-cat-item').forEach(item => {
      item.onclick = () => {
        category = item.dataset.slug;
        loadProducts(container);
        renderCategoryNav(container);
      };
    });
  });
}

export function renderBrowse(container, ctx) {
  const params = (ctx && ctx.params) || new URLSearchParams();
  searchQuery = params.get('q') || '';
  
  container.innerHTML = `
    <div>
      <div class="browse-cats">
        <div class="browse-cats-inner" id="category-nav">
        </div>
      </div>

      <main class="browse-page">
        <div class="browse-page-head">
          <h2 class="browse-title" id="browse-title">Buy Fresh Produce</h2>
          <div class="browse-meta">
            <span class="browse-count"><span id="result-count">0</span> Items</span>
            <select id="sort-select" class="browse-sort">
              <option value="createdAt_desc">Recommended</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        <div style="min-height:60vh;">
          <div id="products-grid" class="browse-grid"></div>
          
          <div id="loading" class="browse-loading">
             <div class="browse-spinner"></div>
          </div>

          <div id="empty" class="hidden"></div>
        </div>

        <div id="pagination" class="browse-pagination"></div>
      </main>
    </div>
  `;

  renderCategoryNav(container);

  const globalSearchInput = document.getElementById('global-search-input');
  if (globalSearchInput) {
    globalSearchInput.value = searchQuery;
    globalSearchInput.oninput = debounce((e) => {
      searchQuery = e.target.value;
      page = 1;
      loadProducts(container);
    }, 300);
  }

  const sortSelect = container.querySelector('#sort-select');
  sortSelect.onchange = (e) => {
    sort = e.target.value;
    loadProducts(container);
  };

  loadProducts(container);
}

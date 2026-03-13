import { api } from '../../api.js';
import { icons } from '../../utils/icons.js';
import { showToast } from '../../modal.js';
import { debounce } from '../../utils/debounce.js';
import { getWishlist, toggleWishlist } from '../../utils/wishlist.js';
import { createProductCard } from '../../components/ProductCard.js';
import { addGuestItem, getGuestCartSummary } from '../../utils/guestCart.js';
import { navigateTo } from '../../router.js';

import { getEmptyWishlistTemplate, getEmptyProductsTemplate } from './browseTemplates.js';
import { renderLayout, renderCategoryNavElements, renderPaginationElements } from './browseLayout.js';

let state = {
  page: 1,
  category: '',
  locationFilter: '',
  sort: 'createdAt_desc',
  searchQuery: '',
  wishlistMode: false
};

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
    setTimeout(() => strip.classList.add('show'), 50);
  } else {
    strip.classList.remove('show');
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
    if (state.wishlistMode) {
      const ids = getWishlist();
      if (ids.length === 0) {
        loadingEl.classList.add('hidden');
        emptyEl.classList.remove('hidden');
        emptyEl.innerHTML = getEmptyWishlistTemplate();
        return;
      }
      const res = await api.products.list({ limit: 100, sort: state.sort });
      data = (res.data || []).filter((p) => ids.includes(p.id));
      meta = { total: data.length };
    } else {
      const params = { page: state.page, limit: 12, sort: state.sort };
      if (state.category) params.category = state.category;
      if (state.locationFilter) params.location = state.locationFilter;
      if (state.searchQuery) params.q = state.searchQuery;
      
      const res = await api.products.list(params);
      data = res.data || [];
      meta = res.meta || {};
      
      data.sort((a, b) => {
        const aAvail = (a.stock >= 1 || (a.variants && a.variants.some(v => v.stock > 0))) ? 1 : 0;
        const bAvail = (b.stock >= 1 || (b.variants && b.variants.some(v => v.stock > 0))) ? 1 : 0;
        return bAvail - aAvail;
      });
    }
    
    loadingEl.classList.add('hidden');
    container.querySelector('#result-count').textContent = meta ? meta.total : data.length;

    const titleEl = container.querySelector('#browse-title');
    if (titleEl) {
      if (state.searchQuery) {
        titleEl.textContent = `Showing results for "${state.searchQuery}"`;
      } else if (state.category) {
        const catName = state.category.replace(/-/g, ' ').replace(/\\b\\w/g, l => l.toUpperCase());
        titleEl.textContent = 'Buy ' + catName;
      } else {
        titleEl.textContent = 'Buy Fresh Produce';
      }
    }
    
    if (!data || data.length === 0) {
      emptyEl.classList.remove('hidden');
      emptyEl.innerHTML = getEmptyProductsTemplate();
      emptyEl.querySelector('#clear-filters-btn')?.addEventListener('click', () => {
        state.category = ''; 
        state.locationFilter = ''; 
        state.searchQuery = '';
        container.querySelector('#local-search').value = '';
        loadProducts(container);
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
    
    if (!state.wishlistMode) {
      renderPaginationElements(container, meta, state.page, (newPage) => {
        state.page = newPage;
        loadProducts(container);
      });
    }
  } catch (e) {
    loadingEl.classList.add('hidden');
    showToast('Failed to load products', 'error');
  }
}

function renderCategoryNav(container) {
  const navContainer = container.querySelector('#category-nav');
  if (!navContainer) return;

  api.categories.list().then(({ data }) => {
    // Override with properly structured Blinkit-like categories if user requested
    const defaultCategories = [
      { slug: 'vegetables', name: 'Vegetables', image: 'https://cdn-icons-png.flaticon.com/512/2324/2324700.png' },
      { slug: 'fruits', name: 'Fruits', image: 'https://cdn-icons-png.flaticon.com/512/3194/3194561.png' },
      { slug: 'seasonal', name: 'Seasonal', image: 'https://cdn-icons-png.flaticon.com/512/3063/3063822.png' },
      { slug: 'exotics', name: 'Exotics', image: 'https://cdn-icons-png.flaticon.com/512/4156/4156942.png' },
      { slug: 'fresh-cut-sprouts', name: 'Fresh Cut\\n& Sprouts', image: 'https://cdn-icons-png.flaticon.com/512/1147/1147822.png' },
      { slug: 'leaf-herbs', name: 'Leafies\\n& Herbs', image: 'https://cdn-icons-png.flaticon.com/512/2756/2756624.png' },
      { slug: 'flowers-leaves', name: 'Flowers\\n& Leaves', image: 'https://cdn-icons-png.flaticon.com/512/2928/2928883.png' },
      { slug: 'combo', name: 'Combo\\n& recipes', image: 'https://cdn-icons-png.flaticon.com/512/2515/2515132.png' },
      { slug: 'all-fruits-vegetables', name: 'All Fruits\\n& Vegetables', image: 'https://cdn-icons-png.flaticon.com/512/1046/1046755.png' },
      { slug: 'apples-pears', name: 'Apples\\n& Pears', image: 'https://cdn-icons-png.flaticon.com/512/1202/1202125.png' },
    ];
    
    // If backend returns data, you can merge, but for this fresh UI we use the explicit list.
    const displayCategories = defaultCategories;

    renderCategoryNavElements(navContainer, displayCategories, state.category);

    navContainer.querySelectorAll('.browse-cat-item').forEach(item => {
      item.onclick = () => {
        state.category = item.dataset.slug;
        loadProducts(container);
        renderCategoryNav(container);
      };
    });
  });
}

export function initBrowseController(container, ctx) {
  const params = (ctx && ctx.params) || new URLSearchParams();
  state.searchQuery = params.get('q') || '';
  
  renderLayout(container);
  renderCategoryNav(container);

  const globalSearchInput = document.getElementById('global-search-input');
  if (globalSearchInput) {
    globalSearchInput.value = state.searchQuery;
    globalSearchInput.oninput = debounce((e) => {
      state.searchQuery = e.target.value;
      state.page = 1;
      loadProducts(container);
    }, 300);
  }

  const sortSelect = container.querySelector('#sort-select');
  if (sortSelect) {
    sortSelect.onchange = (e) => {
      state.sort = e.target.value;
      loadProducts(container);
    };
  }

  loadProducts(container);
}

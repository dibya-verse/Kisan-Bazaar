import { icons } from '../../utils/icons.js';

export function getBrowseLayoutTemplate() {
  return `
    <div class="max-w-[1400px] mx-auto px-0 md:px-4 py-4 md:py-8 flex flex-col md:flex-row gap-0 md:gap-8 items-start">
      <!-- Left Sidebar (Categories) -->
      <aside class="w-full md:w-[110px] flex-shrink-0 bg-white sticky top-20 z-10 border-b md:border-b-0 md:border-r border-gray-100">
        <div id="category-nav" class="flex flex-row md:flex-col overflow-x-auto md:overflow-y-auto max-h-[85vh] scrollbar-hide py-2 md:py-4 gap-1 md:pr-2">
          <!-- Categories injected here -->
        </div>
      </aside>

      <!-- Main Content (Products) -->
      <main class="flex-1 min-w-0 w-full px-4 md:px-0">
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
          <div>
            <h2 class="text-2xl font-black text-gray-900 tracking-tight" id="browse-title">Buy Fresh Produce</h2>
            <p class="text-xs font-bold text-gray-500 uppercase tracking-widest mt-1"><span id="result-count">0</span> Items found</p>
          </div>
          <div class="flex items-center gap-3 w-full sm:w-auto">
            <span class="text-xs font-bold text-gray-400 uppercase tracking-widest hidden sm:inline">Sort by:</span>
            <select id="sort-select" class="w-full sm:w-auto bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-xl focus:ring-green-500 focus:border-green-500 block p-2.5 font-bold cursor-pointer outline-none">
              <option value="createdAt_desc">Recommended</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        <div class="min-h-[60vh] relative">
          <div id="products-grid" class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4"></div>
          
          <div id="loading" class="absolute inset-0 bg-white/80 backdrop-blur-sm z-10 flex items-center justify-center rounded-2xl hidden">
             <div class="w-12 h-12 border-4 border-green-100 border-t-green-600 rounded-full animate-spin shadow-lg"></div>
          </div>

          <div id="empty" class="hidden"></div>
        </div>

        <div id="pagination" class="mt-10 flex justify-center gap-2"></div>
      </main>
    </div>
  `;
}

export function getCategoryItemTemplate(c, isActive) {
  // Use user-defined images mapping or fallback to emoji box if true image doesn't exist
  // We'll simulate Blinkit-like UI where it has a tiny image.
  let imgContent = '';
  // Mappings based on common requests for this UI
  const imageMap = {
    'vegetables': '🥬',
    'fruits': '🍎',
    'seasonal': '🥭',
    'exotics': '🥑',
    'fresh-cut-sprouts': '🥗',
    'leaf-herbs': '🌿',
    'flowers-leaves': '🌺',
    'combo': '🧺',
    'all-fruits-vegetables': '🛒',
    'apples-pears': '🍏'
  };
  
  const iconOrEmoji = imageMap[c.slug] || c.icon || '🥦';
  
  if (c.image) {
    imgContent = `<img src="${c.image}" alt="${c.name}" class="w-10 h-10 object-contain drop-shadow-sm" />`;
  } else {
    imgContent = `<div class="text-3xl">${iconOrEmoji}</div>`;
  }

  return `
    <button type="button" class="browse-cat-item flex flex-col items-center justify-start gap-2 w-[80px] md:w-full p-2 py-3 rounded-xl cursor-pointer transition-all ${isActive ? 'bg-green-50/60 md:border-r-4 md:border-green-600 md:rounded-r-none' : 'hover:bg-gray-50'}" data-slug="${c.slug}">
      <div class="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 bg-gray-50/50 ${isActive ? 'bg-white shadow-sm ring-1 ring-green-100' : ''}">
        ${imgContent}
      </div>
      <span class="text-[10px] leading-tight font-bold text-center w-full px-1 ${isActive ? 'text-green-700' : 'text-gray-600'}">${c.name}</span>
    </button>
  `;
}

export function getEmptyWishlistTemplate() {
  return `
    <div class="py-20 flex flex-col items-center">
      <div class="w-20 h-20 bg-gray-50 text-gray-200 rounded-full flex items-center justify-center mb-6">${icons.heart}</div>
      <h3 class="text-xl font-black text-gray-900">Wishlist empty</h3>
      <p class="text-gray-400 font-bold text-[10px] uppercase tracking-widest mt-2">Save items you love for later.</p>
    </div>
  `;
}

export function getEmptyProductsTemplate() {
  return `
    <div class="py-32 flex flex-col items-center">
      <div class="w-24 h-24 bg-[var(--green-soft)] text-[var(--green-light)] rounded-[2.5rem] flex items-center justify-center mb-10 shadow-xl shadow-[var(--green-light)]/5">
        <span class="w-10 h-10">${icons.search}</span>
      </div>
      <h3 class="text-2xl font-black text-gray-900 tracking-tight">Nothing Found</h3>
      <p class="text-gray-400 font-bold text-[10px] uppercase tracking-widest mt-3 leading-relaxed text-center max-w-xs">We couldn't find any produce matching your criteria. Try adjusting your harvest filters.</p>
      <button id="clear-filters-btn" class="mt-12 bg-gray-900 text-white px-10 py-5 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-2xl hover:bg-black hover:-translate-y-1 transition-all active:scale-95">Clear All Filters</button>
    </div>
  `;
}

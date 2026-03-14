import { api } from '../api.js';
import { showToast } from '../modal.js';
import { navigateTo } from '../router.js';
import { getImageSrc } from '../api.js';
import { addGuestItem, getGuestCartSummary } from '../utils/guestCart.js';
import { toggleCartDrawer, refreshCartDrawer } from './cart.js';

function discountPercent(price, mrp) {
  if (!mrp || mrp <= 0 || price >= mrp) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

export async function renderProductDetail(container, ctx) {
  const path = ctx?.path || '';
  const productId = path.startsWith('/product/') ? path.replace(/^\/product\/?/, '').split('/')[0] : null;
  if (!productId) {
    container.innerHTML = '<div class="p-8 text-center"><p class="text-gray-500">Product not found.</p><a href="#/browse" class="text-green-600 font-bold">Back to Browse</a></div>';
    return () => {};
  }

  container.innerHTML = '<div class="flex justify-center items-center min-h-[40vh]"><div class="w-12 h-12 border-4 border-green-200 border-t-green-600 rounded-full animate-spin"></div></div>';

  let product;
  try {
    const res = await api.products.get(productId);
    product = res?.data ?? res;
  } catch (e) {
    container.innerHTML = `
      <div class="max-w-4xl mx-auto p-8 text-center">
        <p class="text-gray-500 mb-4">Could not load product.</p>
        <a href="#/browse" class="text-green-600 font-bold hover:underline">Back to Browse</a>
      </div>
    `;
    return () => {};
  }

  if (!product) {
    container.innerHTML = '<div class="p-8 text-center"><p class="text-gray-500">Product not found.</p><a href="#/browse" class="text-green-600 font-bold">Back to Browse</a></div>';
    return () => {};
  }

  const variants = (product.variants || []).filter((v) => v.isActive !== false && v.stock > 0);
  const hasVariants = variants.length > 0;
  const basePrice = product.price;
  const baseMrp = product.mrp || product.price;
  const baseDiscount = discountPercent(basePrice, baseMrp);

  let selectedVariantId = null;
  let selectedPrice = basePrice;
  let selectedMrp = baseMrp;
  let selectedUnit = product.unit;
  let selectedDiscount = baseDiscount;
  let quantity = 1;

  const lowestPrice = hasVariants
    ? Math.min(...variants.map((v) => v.price))
    : basePrice;
  const highestDiscount = hasVariants
    ? Math.max(...variants.map((v) => discountPercent(v.price, v.mrp || v.price)))
    : baseDiscount;

  const breadcrumbs = product.category
    ? `Home / ${product.category.name} / ${product.name}`
    : `Home / ${product.name}`;

  container.innerHTML = `
    <div class="max-w-6xl mx-auto px-4 py-6 md:py-10">
      <nav class="text-xs font-bold text-gray-400 uppercase tracking-widest mb-6">${breadcrumbs}</nav>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
        <div class="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <img src="${getImageSrc(product.imageUrl)}" alt="${product.name}" class="w-full aspect-square object-cover" onerror="this.src='https://placehold.co/400x400?text=Farm+Fresh'" />
        </div>

        <div>
          <h1 class="text-2xl md:text-3xl font-black text-gray-900 tracking-tight">${product.name}</h1>
          ${product.description ? `<p class="text-gray-500 mt-2">${product.description}</p>` : ''}

          ${hasVariants ? `
            <div class="mt-6">
              <p class="text-xs font-black text-gray-500 uppercase tracking-widest mb-3">Select Unit</p>
              <div id="product-variants" class="flex flex-wrap gap-3">
                ${variants.map((v) => {
                  const d = discountPercent(v.price, v.mrp || v.price);
                  return `
                    <button type="button" class="variant-option border-2 rounded-xl px-4 py-3 text-left transition-all min-w-[120px]" data-variant-id="${v.id}" data-price="${v.price}" data-mrp="${v.mrp || v.price}" data-unit="${v.unit}">
                      <span class="block font-bold text-gray-900">${v.unit}</span>
                      <span class="text-green-600 font-black">₹${Number(v.price).toFixed(2)}</span>
                      ${(v.mrp || v.price) > v.price ? `<span class="text-gray-400 text-sm line-through ml-1">₹${Number(v.mrp || v.price).toFixed(2)}</span>` : ''}
                      ${d > 0 ? `<span class="block text-xs font-bold text-green-600 mt-0.5">${d}% OFF</span>` : ''}
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          ` : ''}

          <div class="mt-6 p-4 bg-gray-50 rounded-xl">
            <p class="text-xs font-black text-gray-500 uppercase tracking-widest">Price</p>
            <p class="mt-1">
              <span id="detail-price" class="text-xl font-black text-gray-900">₹${Number(selectedPrice).toFixed(2)}</span>
              ${selectedMrp > selectedPrice ? `<span id="detail-mrp" class="text-gray-400 line-through ml-2">₹${Number(selectedMrp).toFixed(2)}</span>` : ''}
              ${selectedDiscount > 0 ? `<span id="detail-discount" class="ml-2 text-green-600 font-bold text-sm">${selectedDiscount}% OFF</span>` : ''}
            </p>
            <p id="detail-unit" class="text-xs text-gray-500 mt-0.5">${selectedUnit} (Inclusive of all taxes)</p>
          </div>

          <div class="mt-6 flex items-center gap-4">
            <div class="flex items-center border border-gray-200 rounded-xl overflow-hidden">
              <button type="button" id="detail-qty-minus" class="w-12 h-12 flex items-center justify-center bg-gray-50 hover:bg-gray-100 font-black text-gray-700">−</button>
              <span id="detail-qty-val" class="w-12 text-center font-black text-gray-900">1</span>
              <button type="button" id="detail-qty-plus" class="w-12 h-12 flex items-center justify-center bg-gray-50 hover:bg-gray-100 font-black text-gray-700">+</button>
            </div>
            <button type="button" id="detail-add-cart" class="flex-1 bg-green-600 hover:bg-green-700 text-white font-black py-3 px-6 rounded-xl transition-colors">
              Add to Cart
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  const variantOptions = container.querySelectorAll('.variant-option');
  const detailPrice = container.querySelector('#detail-price');
  const detailMrp = container.querySelector('#detail-mrp');
  const detailDiscount = container.querySelector('#detail-discount');
  const detailUnit = container.querySelector('#detail-unit');
  const detailQtyVal = container.querySelector('#detail-qty-val');
  const detailQtyMinus = container.querySelector('#detail-qty-minus');
  const detailQtyPlus = container.querySelector('#detail-qty-plus');
  const detailAddCart = container.querySelector('#detail-add-cart');

  function updateSelection() {
    variantOptions.forEach((btn) => {
      const id = btn.getAttribute('data-variant-id');
      const isSelected = id === selectedVariantId;
      btn.classList.toggle('border-green-500', isSelected);
      btn.classList.toggle('bg-green-50', isSelected);
      btn.classList.toggle('border-gray-200', !isSelected);
    });
    if (detailPrice) detailPrice.textContent = `₹${Number(selectedPrice).toFixed(2)}`;
    if (detailMrp) detailMrp.textContent = selectedMrp > selectedPrice ? `₹${Number(selectedMrp).toFixed(2)}` : '';
    if (detailDiscount) detailDiscount.textContent = selectedDiscount > 0 ? `${selectedDiscount}% OFF` : '';
    if (detailUnit) detailUnit.textContent = `${selectedUnit} (Inclusive of all taxes)`;
  }

  variantOptions.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedVariantId = btn.getAttribute('data-variant-id');
      selectedPrice = Number(btn.getAttribute('data-price'));
      selectedMrp = Number(btn.getAttribute('data-mrp'));
      selectedUnit = btn.getAttribute('data-unit');
      selectedDiscount = discountPercent(selectedPrice, selectedMrp);
      updateSelection();
    });
  });

  if (!hasVariants) {
    selectedVariantId = null;
    selectedPrice = basePrice;
    selectedMrp = baseMrp;
    selectedUnit = product.unit;
    selectedDiscount = baseDiscount;
  } else if (variants.length > 0 && !selectedVariantId) {
    const first = variants[0];
    selectedVariantId = first.id;
    selectedPrice = first.price;
    selectedMrp = first.mrp || first.price;
    selectedUnit = first.unit;
    selectedDiscount = discountPercent(first.price, first.mrp || first.price);
    updateSelection();
  }

  detailQtyMinus?.addEventListener('click', () => {
    if (quantity > 1) {
      quantity--;
      if (detailQtyVal) detailQtyVal.textContent = quantity;
    }
  });
  detailQtyPlus?.addEventListener('click', () => {
    quantity++;
    if (detailQtyVal) detailQtyVal.textContent = quantity;
  });

  detailAddCart?.addEventListener('click', async () => {
    if (!api.isLoggedIn()) {
      for (let i = 0; i < quantity; i++) addGuestItem(product, selectedVariantId, 1);
      const summary = getGuestCartSummary();
      showToast('Added to cart');
      refreshCartDrawer();
      return;
    }
    try {
      await api.cart.addItem(product.id, quantity, selectedVariantId);
      showToast('Added to cart');
      refreshCartDrawer();
      toggleCartDrawer(true);
    } catch (e) {
      showToast(e?.message || 'Could not add to cart', 'error');
    }
  });

  updateSelection();
  return () => {};
}

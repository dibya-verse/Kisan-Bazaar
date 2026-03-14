import { icons } from '../utils/icons.js';
import { getImageSrc } from '../api.js';
import { isInWishlist } from '../utils/wishlist.js';
import { navigateTo } from '../router.js';

function discountPercent(price, mrp) {
  if (!mrp || mrp <= 0 || price >= mrp) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

export function createProductCard(product, onAddToCart, onToggleWishlist) {
  const card = document.createElement('div');
  card.className = 'kb-product-card cursor-pointer';
  card.setAttribute('data-product-id', product.id);

  const variants = (product.variants || []).filter((v) => v.isActive !== false && v.stock > 0);
  const hasVariants = variants.length > 0;
  const isAvailable = product.stock >= 1 || hasVariants;
  const inWishlist = isInWishlist(product.id);
  let selectedVariantId = variants[0]?.id || null;

  const displayPrice = hasVariants ? Math.min(...variants.map((v) => v.price)) : product.price;
  const displayMrp = hasVariants ? Math.min(...variants.map((v) => v.mrp || v.price)) : (product.mrp || product.price);
  const discount = discountPercent(displayPrice, displayMrp);
  const priceLabel = hasVariants ? `From ₹${Number(displayPrice).toFixed(2)}` : `₹${Number(product.price).toFixed(2)}`;

  card.innerHTML = `
    <div class="kb-product-image-wrap">
      <img src="${getImageSrc(product.imageUrl)}" alt="${product.name}" class="kb-product-image" onerror="this.src='https://placehold.co/400x400?text=Farm+Fresh'"/>
      
      <div class="kb-product-badge">
        <span>15 mins</span>
      </div>
      ${discount > 0 ? `<div class="kb-product-discount-badge text-[10px] font-black bg-green-500 text-white px-1.5 py-0.5 rounded">${discount}% OFF</div>` : ''}

      <button class="wish-btn kb-product-wish" type="button">
        <span class="${inWishlist ? 'text-red-500' : 'text-gray-400'}">
          ${inWishlist ? icons.heartSolid : icons.heart}
        </span>
      </button>

      ${!isAvailable ? `<div class="kb-product-sold">Sold Out</div>` : ''}
    </div>

    <div class="kb-product-info">
      <h4 class="kb-product-name">${product.name}</h4>
      <p class="kb-product-unit card-unit-text">${hasVariants ? variants.map((v) => v.unit).join(', ') : product.unit}</p>
      
      <div class="kb-product-footer">
        <div>
          <span class="kb-product-price card-price-text">${priceLabel}</span>
          ${displayMrp > displayPrice ? `<span class="text-gray-400 text-xs line-through ml-0.5">₹${Number(displayMrp).toFixed(2)}</span>` : ''}
        </div>

        ${isAvailable ? `
          <div>
            <button class="add-to-cart kb-add-btn" type="button">
              ADD
            </button>
            <div class="stepper kb-stepper">
               <button class="step-minus kb-stepper-btn" type="button">-</button>
               <span class="step-val kb-stepper-val">1</span>
               <button class="step-plus kb-stepper-btn" type="button">+</button>
            </div>
          </div>
        ` : ''}
      </div>
    </div>
  `;

  // --- Handlers ---
  const addBtn = card.querySelector('.add-to-cart');
  const stepper = card.querySelector('.stepper');
  
  if (addBtn && stepper) {
    let qty = 0;
    const stepVal = stepper.querySelector('.step-val');
    
    addBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      qty = 1;
      addBtn.classList.add('kb-hidden');
      stepper.classList.add('show');
      stepVal.textContent = qty;
      onAddToCart(product, selectedVariantId, 1);
    });

    stepper.querySelector('.step-minus').addEventListener('click', (e) => {
      e.stopPropagation();
      qty--;
      if (qty <= 0) {
         qty = 0;
        addBtn.classList.remove('kb-hidden');
        stepper.classList.remove('show');
        onAddToCart(product, selectedVariantId, -1);
      } else {
         stepVal.textContent = qty;
        onAddToCart(product, selectedVariantId, -1);
      }
    });

    stepper.querySelector('.step-plus').addEventListener('click', (e) => {
      e.stopPropagation();
      qty++;
      stepVal.textContent = qty;
      onAddToCart(product, selectedVariantId, 1);
    });
  }

  card.querySelector('.wish-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    onToggleWishlist(product.id);
  });

  card.addEventListener('click', (e) => {
    if (e.target.closest('.add-to-cart') || e.target.closest('.stepper') || e.target.closest('.wish-btn')) return;
    navigateTo(`#/product/${product.id}`);
  });

  return card;
}

import { icons } from '../utils/icons.js';
import { getImageSrc } from '../api.js';
import { isInWishlist } from '../utils/wishlist.js';

export function createProductCard(product, onAddToCart, onToggleWishlist) {
  const card = document.createElement('div');
  card.className = 'kb-product-card';
  
  const isAvailable = product.stock >= 1 || (product.variants && product.variants.some(v => v.stock > 0));
  const inWishlist = isInWishlist(product.id);
  
  let selectedVariantId = product.variants?.[0]?.id || null;

  card.innerHTML = `
    <div class="kb-product-image-wrap">
      <img src="${getImageSrc(product.imageUrl)}" alt="${product.name}" class="kb-product-image" onerror="this.src='https://placehold.co/400x400?text=Farm+Fresh'"/>
      
      <div class="kb-product-badge">
        <span>15 mins</span>
      </div>

      <button class="wish-btn kb-product-wish" type="button">
        <span class="${inWishlist ? 'text-red-500' : 'text-gray-400'}">
          ${inWishlist ? icons.heartSolid : icons.heart}
        </span>
      </button>

      ${!isAvailable ? `<div class="kb-product-sold">Sold Out</div>` : ''}
    </div>

    <div class="kb-product-info">
      <h4 class="kb-product-name">${product.name}</h4>
      <p class="kb-product-unit card-unit-text">${product.unit}</p>
      
      <div class="kb-product-footer">
        <div>
          <span class="kb-product-price card-price-text">₹${product.price}</span>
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

  return card;
}

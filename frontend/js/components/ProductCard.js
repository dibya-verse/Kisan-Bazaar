import { icons } from '../utils/icons.js';
import { getImageSrc } from '../api.js';
import { isInWishlist } from '../utils/wishlist.js';

export function createProductCard(product, onAddToCart, onToggleWishlist) {
  const card = document.createElement('div');
  card.className = 'bg-white rounded-[2rem] border border-gray-100 overflow-hidden shadow-sm hover:border-green-200 hover:-translate-y-2 hover:shadow-xl transition-all duration-300 group relative';
  
  const isAvailable = product.stock >= 1 || (product.variants && product.variants.some(v => v.stock > 0));
  const inWishlist = isInWishlist(product.id);
  
  let variantSelector = '';
  if (product.variants && product.variants.length > 0) {
    variantSelector = `
      <div class="flex gap-2 mb-3 overflow-x-auto pb-1 no-scrollbar">
        ${product.variants.map((v, i) => `
          <button class="variant-btn flex-shrink-0 px-3 py-1.5 rounded-xl border-2 text-[10px] font-black uppercase tracking-tighter transition-all ${v.stock <= 0 ? 'opacity-30 cursor-not-allowed border-gray-100 text-gray-300' : (i === 0 ? 'border-green-600 bg-green-50 text-green-600' : 'border-gray-100 text-gray-400 hover:border-gray-200')}" data-vid="${v.id}" data-price="${v.price}" data-unit="${v.unit}" ${v.stock <= 0 ? 'disabled' : ''}>${v.unit}</button>
        `).join('')}
      </div>
    `;
  }

  card.innerHTML = `
    <div class="aspect-square bg-gray-50 flex items-center justify-center relative overflow-hidden">
      <img src="${getImageSrc(product.imageUrl)}" alt="${product.name}" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" onerror="this.src='https://placehold.co/400x400?text=Farm+Fresh'"/>
      <button class="wish-btn absolute top-4 right-4 w-10 h-10 bg-white/90 backdrop-blur-md rounded-xl flex items-center justify-center shadow-lg transition-all text-gray-400 hover:text-red-500 hover:scale-110 active:scale-95 cursor-pointer border-none z-10 ${inWishlist ? 'text-red-500' : ''}">
        ${inWishlist ? icons.heartSolid : icons.heart}
      </button>
      ${product.category ? `<span class="absolute top-4 left-4 bg-white/90 backdrop-blur-md px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest text-green-600 shadow-sm">${product.category.name}</span>` : ''}
      ${!isAvailable ? `<div class="absolute inset-0 bg-white/60 backdrop-blur-[2px] flex items-center justify-center font-black text-xs uppercase tracking-widest text-gray-400">Sold Out</div>` : ''}
    </div>
    <div class="p-5 flex flex-col h-[220px]">
      <div class="flex-1">
        <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1 truncate">${product.location || 'Local Farm'}</p>
        <h4 class="text-sm font-black text-gray-900 leading-tight line-clamp-2">${product.name}</h4>
        <p class="text-xs font-black text-green-600 mt-2 card-unit-text">${product.unit}</p>
      </div>
      ${variantSelector}
      <div class="flex items-center justify-between mt-4 pt-4 border-t border-gray-50">
        <div>
          <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none">Price</p>
          <p class="text-xl font-black text-gray-900 mt-1 card-price-text">₹${product.price}</p>
        </div>
        ${isAvailable ? `
          <div class="cart-controls relative h-10 w-24 flex items-center justify-end">
            <button class="add-to-cart absolute inset-0 w-full h-full bg-green-50 text-green-700 border border-green-200 rounded-xl flex items-center justify-center font-black text-xs uppercase tracking-widest hover:bg-green-100 hover:border-green-300 transition-all cursor-pointer z-10 shadow-sm" data-id="${product.id}">
              Add
            </button>
            <div class="stepper hidden absolute inset-0 w-full h-full bg-green-600 text-white rounded-xl flex items-center justify-between font-black text-xs shadow-md z-20 overflow-hidden scale-in">
               <button class="step-minus w-1/3 h-full flex items-center justify-center hover:bg-green-700 transition-colors border-r border-green-700/50 cursor-pointer active:scale-90">-</button>
               <span class="step-val flex-1 text-center font-black">1</span>
               <button class="step-plus w-1/3 h-full flex items-center justify-center hover:bg-green-700 transition-colors border-l border-green-700/50 cursor-pointer active:scale-90">+</button>
            </div>
          </div>
        ` : ''}
      </div>
    </div>
  `;
  
  let selectedVariantId = product.variants?.[0]?.id || null;
  
  card.querySelectorAll('.variant-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      card.querySelectorAll('.variant-btn').forEach(b => {
         b.classList.remove('border-green-600', 'bg-green-50', 'text-green-600');
         b.classList.add('border-gray-100', 'text-gray-400');
      });
      btn.classList.remove('border-gray-100', 'text-gray-400');
      btn.classList.add('border-green-600', 'bg-green-50', 'text-green-600');
      
      selectedVariantId = btn.dataset.vid;
      card.querySelector('.card-price-text').textContent = '₹' + btn.dataset.price;
      card.querySelector('.card-unit-text').textContent = btn.dataset.unit;
    });
  });

  const addBtn = card.querySelector('.add-to-cart');
  const stepper = card.querySelector('.stepper');
  
  if (addBtn && stepper) {
    let qty = 0;
    const stepVal = stepper.querySelector('.step-val');
    
    addBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      qty = 1;
      addBtn.classList.add('hidden');
      stepper.classList.remove('hidden');
      stepVal.textContent = qty;
      onAddToCart(product.id, selectedVariantId);
    });

    stepper.querySelector('.step-minus').addEventListener('click', (e) => {
      e.stopPropagation();
      qty--;
      if (qty <= 0) {
         qty = 0;
         addBtn.classList.remove('hidden');
         stepper.classList.add('hidden');
         showToast('Item removed from cart context (view cart to finalize)', 'info');
      } else {
         stepVal.textContent = qty;
      }
    });

    stepper.querySelector('.step-plus').addEventListener('click', (e) => {
      e.stopPropagation();
      qty++;
      stepVal.textContent = qty;
      onAddToCart(product.id, selectedVariantId);
    });
  }

  card.querySelector('.wish-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    onToggleWishlist(product.id);
  });

  return card;
}

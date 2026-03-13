import { api, getImageSrc } from '../api.js';
import { showModal, showToast } from '../modal.js';
import { navigateTo } from '../router.js';
import { icons } from '../utils/icons.js';

let cart = null;
let couponResult = null;
let selectedAddressId = null;
let selectedPaymentId = null;

function updateCartView(container) {
  const user = api.getStoredUser();
  if (!user) {
    container.querySelector('#auth-required').classList.remove('hidden');
    container.querySelector('#cart-content').classList.add('hidden');
    return;
  }

  if (!cart || !cart.items || cart.items.length === 0) {
    container.querySelector('#cart-empty').classList.remove('hidden');
    container.querySelector('#cart-content').classList.add('hidden');
    return;
  }
  
  container.querySelector('#cart-empty').classList.add('hidden');
  container.querySelector('#cart-content').classList.remove('hidden');
  
  const listEl = container.querySelector('#cart-items');
  listEl.innerHTML = '';
  let subtotal = 0;
  cart.items.forEach((item) => {
    const price = item.variant ? item.variant.price : (item.product?.price || 0);
    const unit = item.variant ? item.variant.unit : (item.product?.unit || 'unit');
    const row = price * item.quantity;
    subtotal += row;

    const thumb = item.product?.imageUrl
      ? `<img src="${getImageSrc(item.product.imageUrl)}" alt="" class="w-16 h-16 rounded-2xl object-cover flex-shrink-0 shadow-sm border border-gray-100" />`
      : `<div class="w-16 h-16 rounded-2xl bg-green-50 text-green-600 flex items-center justify-center shadow-sm border border-green-100">${icons.box}</div>`;
    
    const variantName = item.variant ? `<span class="bg-gray-100 text-gray-900 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest">${item.variant.name}</span>` : '';
    
    const div = document.createElement('div');
    div.className = 'flex flex-col sm:flex-row sm:items-center py-6 gap-6 group transition-all border-b border-gray-50 last:border-0';
    div.innerHTML = `
      <div class="flex items-center gap-5 flex-1 min-w-0">
        ${thumb}
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2 mb-1">
            <h4 class="font-black text-gray-900 text-sm truncate">${item.product?.name || 'Produce'}</h4>
            ${variantName}
          </div>
          <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none">${unit} · ${item.product?.farmer?.firstName || 'Local Farm'}</p>
        </div>
      </div>
      <div class="flex items-center justify-between sm:justify-end gap-8">
        <div class="text-right">
           <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-0.5">Price</p>
           <span class="font-black text-base text-gray-900">₹${row}</span>
        </div>
        <div class="flex items-center bg-gray-50 border border-gray-100 rounded-xl overflow-hidden shadow-inner h-10">
          <button type="button" class="qty-minus w-10 h-full flex items-center justify-center font-black text-gray-400 hover:text-green-600 hover:bg-white cursor-pointer transition-all border-none bg-transparent">−</button>
          <span class="qty-num w-8 text-center font-black text-green-600 text-xs">${item.quantity}</span>
          <button type="button" class="qty-plus w-10 h-full flex items-center justify-center font-black text-gray-400 hover:text-green-600 hover:bg-white cursor-pointer transition-all border-none bg-transparent">+</button>
        </div>
        <button type="button" class="remove-item w-10 h-10 rounded-xl bg-gray-50 text-gray-400 hover:bg-red-500 hover:text-white flex items-center justify-center cursor-pointer transition-all border-none">${icons.trash}</button>
      </div>
    `;

    div.querySelector('.qty-minus').onclick = () => updateQty(container, item.id, item.quantity - 1);
    div.querySelector('.qty-plus').onclick = () => updateQty(container, item.id, item.quantity + 1);
    div.querySelector('.remove-item').onclick = () => removeItem(container, item.id);
    listEl.appendChild(div);
  });

  container.querySelector('#subtotal').textContent = '₹' + subtotal;
  let discount = couponResult && couponResult.valid ? couponResult.discount : 0;
  const deliveryExpress = container.querySelector('#delivery-express')?.checked;
  const deliveryFee = deliveryExpress ? 60 : 0;
  const total = Math.max(0, subtotal - discount + deliveryFee);
  
  container.querySelector('#delivery-fee').textContent = deliveryFee === 0 ? 'FREE' : '₹' + deliveryFee;
  container.querySelector('#total').textContent = '₹' + total;
  container.querySelector('#checkout-btn-price').textContent = '₹' + total;
  
  if (discount > 0) {
    container.querySelector('#discount-row').classList.remove('hidden');
    container.querySelector('#discount-amount').textContent = '-₹' + discount;
  } else {
    container.querySelector('#discount-row').classList.add('hidden');
  }
}

async function loadCart(container) {
  if (!api.isLoggedIn()) return;
  try {
    const { data } = await api.cart.get();
    cart = data;
    updateCartView(container);
    loadAddresses(container);
    loadPayments(container);
  } catch (e) {
    showToast('Failed to load cart', 'error');
  }
}

async function loadAddresses(container) {
  try {
    const { data } = await api.profile.addresses.list();
    const wrap = container.querySelector('#address-selector');
    if (!wrap) return;
    wrap.innerHTML = '';
    
    if (data.length === 0) {
      wrap.innerHTML = `<button type="button" class="w-full p-4 rounded-2xl border-2 border-dashed border-gray-200 text-gray-400 text-xs font-black uppercase tracking-widest hover:border-green-300 hover:text-green-600 transition-all cursor-pointer bg-white" onclick="window.location.hash='#/profile'">+ Add Address In Profile</button>`;
      return;
    }

    data.forEach(addr => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSel = selectedAddressId === addr.id || (!selectedAddressId && addr.isDefault);
      if (isSel) selectedAddressId = addr.id;
      
      btn.className = `w-full text-left p-4 rounded-2xl border-2 transition-all cursor-pointer relative ${isSel ? 'border-green-600 bg-green-50 shadow-lg shadow-green-600/5' : 'border-gray-100 bg-white hover:border-gray-200'}`;
      btn.innerHTML = `
        <div class="flex justify-between items-center mb-1">
          <span class="text-[10px] font-black uppercase tracking-tighter ${isSel ? 'text-green-600' : 'text-gray-400'}">${addr.label}</span>
          ${isSel ? `<span class="w-4 h-4 text-green-600">${icons.checkCircle}</span>` : ''}
        </div>
        <p class="text-xs font-black text-gray-900">${addr.fullName}</p>
        <p class="text-[10px] text-gray-500 font-bold mt-1 truncate">${addr.addressLine}, ${addr.city}</p>
      `;
      btn.addEventListener('click', () => {
        selectedAddressId = addr.id;
        loadAddresses(container);
      });
      wrap.appendChild(btn);
    });
  } catch (e) {
    showToast('Failed to load addresses', 'error');
  }
}

async function loadPayments(container) {
  try {
    const { data } = await api.profile.payments.list();
    const wrap = container.querySelector('#payment-selector');
    if (!wrap) return;
    wrap.innerHTML = '';
    
    // Add COD by default
    const codBtn = document.createElement('button');
    codBtn.className = `w-full text-left p-4 rounded-2xl border-2 transition-all cursor-pointer relative ${!selectedPaymentId || selectedPaymentId === 'cod' ? 'border-green-600 bg-green-50 shadow-lg shadow-green-600/5' : 'border-gray-100 bg-white hover:border-gray-200'}`;
    codBtn.innerHTML = `
      <div class="flex justify-between items-center mb-1">
        <span class="text-[10px] font-black uppercase tracking-tighter ${!selectedPaymentId || selectedPaymentId === 'cod' ? 'text-green-600' : 'text-gray-400'}">Default</span>
        ${!selectedPaymentId || selectedPaymentId === 'cod' ? `<span class="w-4 h-4 text-green-600">${icons.checkCircle}</span>` : ''}
      </div>
      <p class="text-xs font-black text-gray-900">Cash on Delivery</p>
      <p class="text-[10px] text-gray-500 font-bold mt-1">Pay at your doorstep</p>
    `;
    codBtn.addEventListener('click', () => { selectedPaymentId = 'cod'; loadPayments(container); });
    wrap.appendChild(codBtn);

    data.forEach(pay => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSel = selectedPaymentId === pay.id;
      
      btn.className = `w-full text-left p-4 rounded-2xl border-2 transition-all cursor-pointer relative ${isSel ? 'border-green-600 bg-green-50 shadow-lg shadow-green-600/5' : 'border-gray-100 bg-white hover:border-gray-200'}`;
      btn.innerHTML = `
        <div class="flex justify-between items-center mb-1">
          <span class="text-[10px] font-black uppercase tracking-tighter ${isSel ? 'text-green-600' : 'text-gray-400'}">${pay.provider}</span>
          ${isSel ? `<span class="w-4 h-4 text-green-600">${icons.checkCircle}</span>` : ''}
        </div>
        <p class="text-xs font-black text-gray-900">${pay.type === 'card' ? '•••• ' + (pay.last4 || '') : pay.upiId}</p>
        <p class="text-[10px] text-gray-500 font-bold mt-1">Saved ${pay.type}</p>
      `;
      btn.addEventListener('click', () => {
        selectedPaymentId = pay.id;
        loadPayments(container);
      });
      wrap.appendChild(btn);
    });
  } catch (e) {
    showToast('Failed to load payment methods', 'error');
  }
}

async function updateQty(container, id, qty) {
  if (qty < 1) return removeItem(container, id);
  try {
    await api.cart.updateItem(id, qty);
    await loadCart(container);
  } catch (e) {
    showToast(e.message, 'error');
  }
}

function removeItem(container, id) {
  showModal({
    title: 'Remove Product?',
    body: 'Discard this item from your cart basket.',
    confirmText: 'Remove',
    danger: true,
    onConfirm: async () => {
      try {
        await api.cart.removeItem(id);
        await loadCart(container);
        showToast('Removed');
      } catch (e) {
        showToast(e.message, 'error');
      }
    },
  });
}

export function renderCart(container) {
  container.innerHTML = `
    <div class="max-w-6xl mx-auto pt-32 pb-12 px-6">
      <header class="mb-12">
        <h1 class="text-4xl font-black text-gray-900 tracking-tighter">Your Shopping Basket</h1>
        <p class="text-gray-400 font-bold text-sm uppercase tracking-widest mt-2">Finish your purchase and support local farms.</p>
      </header>

      <div id="auth-required" class="hidden text-center py-20 bg-white rounded-[3rem] border border-gray-100 shadow-sm flex flex-col items-center">
         <div class="w-20 h-20 bg-gray-50 text-gray-300 rounded-full flex items-center justify-center mb-6 text-3xl">🔒</div>
         <h3 class="text-2xl font-black text-gray-900 mb-2">Secure Checkout</h3>
         <p class="text-gray-500 font-medium mb-8">Please login to access your saved cart.</p>
         <button class="bg-gray-900 text-white px-10 py-4 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-black" onclick="window.location.hash='#/login'">Sign In</button>
      </div>

      <div id="cart-content" class="hidden grid grid-cols-1 lg:grid-cols-3 gap-12">
        <div class="lg:col-span-2 space-y-8">
           <section class="bg-white rounded-[2.5rem] p-8 border border-gray-100 shadow-sm">
              <div class="flex justify-between items-center mb-8 border-b border-gray-50 pb-6">
                <h3 class="text-xl font-black text-gray-900 tracking-tight flex items-center gap-3">
                  <span class="text-green-600">${icons.cart}</span> Items In Basket
                </h3>
              </div>
              <div id="cart-items"></div>
           </section>

           <section class="bg-white rounded-[2.5rem] p-8 border border-gray-100 shadow-sm">
              <h3 class="text-xl font-black text-gray-900 tracking-tight flex items-center gap-3 mb-8">
                <span class="text-green-600">${icons.mapPin}</span> Delivery Address
              </h3>
              <div id="address-selector" class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                 <!-- Address buttons injected here -->
              </div>
           </section>

           <section class="bg-white rounded-[2.5rem] p-8 border border-gray-100 shadow-sm">
              <h3 class="text-xl font-black text-gray-900 tracking-tight flex items-center gap-3 mb-8">
                <span class="text-green-600">${icons.creditCard}</span> Payment Method
              </h3>
              <div id="payment-selector" class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                 <!-- Payment buttons injected here -->
              </div>
           </section>
        </div>

        <aside class="space-y-6">
           <div class="bg-white rounded-[2.5rem] p-8 border border-gray-100 shadow-xl sticky top-24">
              <h3 class="text-xl font-black text-gray-900 tracking-tight mb-8">Order Summary</h3>
              
              <div class="bg-gray-50 rounded-2xl p-4 mb-8">
                 <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 ml-1">Have a coupon?</p>
                 <div class="flex gap-2">
                   <input type="text" id="coupon-input" class="flex-1 bg-white border border-gray-100 rounded-xl py-3 px-4 text-xs font-black text-gray-900 outline-none focus:border-green-600 transition-all uppercase" placeholder="TRY: KISAN10"/>
                   <button type="button" id="apply-coupon" class="bg-gray-900 text-white px-5 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-black transition-all">Apply</button>
                 </div>
                 <p id="coupon-msg" class="text-[10px] font-black mt-2 hidden ml-1"></p>
              </div>

              <div class="space-y-4 mb-8">
                <div class="flex justify-between items-center text-sm font-bold">
                   <span class="text-gray-400">Basket Subtotal</span>
                   <span class="text-gray-900" id="subtotal">₹0</span>
                </div>
                <div class="flex justify-between items-center text-sm font-bold">
                   <span class="text-gray-400">Delivery Fee</span>
                   <span class="text-green-600" id="delivery-fee">FREE</span>
                </div>
                <div id="discount-row" class="hidden flex justify-between items-center text-sm font-bold bg-green-50 p-3 rounded-xl border border-green-100">
                   <span class="text-green-700">Voucher Discount</span>
                   <span class="text-green-700" id="discount-amount">-₹0</span>
                </div>
              </div>

              <div class="pt-8 border-t-2 border-dashed border-gray-100 mb-8 flex justify-between items-end">
                 <div>
                    <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Total Payable</p>
                    <p class="text-4xl font-black text-gray-900 tracking-tighter" id="total">₹0</p>
                 </div>
              </div>

              <button type="button" id="checkout-btn" class="w-full bg-green-600 text-white rounded-[1.5rem] py-5 font-black text-lg tracking-tight shadow-lg shadow-green-600/20 hover:bg-green-700 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-4">
                 Place Order <span class="bg-white/20 px-3 py-1 rounded-lg text-sm" id="checkout-btn-price">₹0</span>
              </button>

              <div class="mt-6 flex items-center justify-center gap-2">
                 <span class="w-4 h-4 text-green-600">${icons.shieldCheck}</span>
                 <span class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Enterprise Grade Security</span>
              </div>
           </div>
        </aside>
      </div>

      <div id="cart-empty" class="hidden text-center py-32 bg-white rounded-[3rem] border border-gray-100 shadow-sm flex flex-col items-center max-w-2xl mx-auto">
         <div class="w-24 h-24 bg-gray-50 text-gray-200 rounded-full flex items-center justify-center mb-8">${icons.cart}</div>
         <h2 class="text-3xl font-black text-gray-900 tracking-tight">Your basket is empty</h2>
         <p class="text-gray-400 font-bold max-w-xs mx-auto mt-2 leading-relaxed uppercase text-xs tracking-widest">Support local farmers by adding fresh produce to your cart today.</p>
         <button onclick="window.location.hash='#/browse'" class="bg-green-600 text-white mt-10 px-12 py-5 rounded-2xl font-black text-lg shadow-xl shadow-green-600/10 hover:bg-green-700 transition-all">Start Shopping</button>
      </div>

      <!-- Realworld Order Confirmation -->
      <div id="success-overlay" class="hidden fixed inset-0 z-[300] bg-gray-900/60 backdrop-blur-2xl flex items-center justify-center p-6">
        <div class="bg-white rounded-[4rem] max-w-md w-full p-12 text-center shadow-2xl relative overflow-hidden scale-in">
           <!-- Sparkle Blast Layers -->
           <div class="sparkles absolute inset-0 pointer-events-none opacity-0"></div>

           <div class="confirmation-animation mb-10 relative">
             <svg class="w-32 h-32 mx-auto" viewBox="0 0 100 100">
               <circle class="circle-path" cx="50" cy="50" r="45" fill="none" stroke="#16a34a" stroke-width="6" stroke-linecap="round"/>
               <path class="check-path" d="M30 52l12 12 28-28" fill="none" stroke="#16a34a" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
               <circle class="fill-circle" cx="50" cy="50" r="0" fill="#16a34a" opacity="0.1"/>
             </svg>
           </div>

           <h2 class="text-4xl font-black text-gray-900 tracking-tighter mb-4">You're All Set!</h2>
           <p class="text-gray-400 font-bold text-[10px] uppercase tracking-widest mb-10 leading-relaxed max-w-[240px] mx-auto">Your farm-to-table journey has officially begun.</p>

           
           <div class="bg-gray-50 rounded-2xl p-6 border border-gray-100 text-left mb-10">
              <div class="flex justify-between items-center mb-4">
                 <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Order Reference</p>
                 <span class="font-black text-gray-900" id="success-order-id">#—</span>
              </div>
              <div class="flex justify-between items-center">
                 <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Next Step</p>
                 <span class="text-[10px] font-black text-green-600 bg-green-100 px-2 py-0.5 rounded uppercase">Accepting Soon</span>
              </div>
           </div>

           <div class="flex flex-col gap-3">
             <button onclick="window.location.hash='#/orders'" class="bg-gray-900 text-white w-full py-4 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-black transition-all shadow-xl">Track Order Status</button>
             <button onclick="window.location.hash='#/browse'" class="text-green-600 font-black text-xs uppercase tracking-widest py-2 hover:underline bg-transparent border-none cursor-pointer">Continue Shopping</button>
           </div>
           
           <p class="text-[10px] text-gray-400 font-bold mt-10 uppercase tracking-widest">Invoice will be available once dispatched.</p>
        </div>
      </div>
    </div>

    <style>
      @keyframes scaleIn { from { opacity: 0; transform: scale(0.9); } to { opacity: 1; transform: scale(1); } }
      .scale-in { animation: scaleIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275) both; }
      
      .circle-path {
        stroke-dasharray: 283;
        stroke-dashoffset: 283;
        animation: drawCircle 1s ease-out forwards;
      }
      .check-path {
        stroke-dasharray: 60;
        stroke-dashoffset: 60;
        animation: drawCheck 0.6s 0.8s ease-out forwards;
      }
      .fill-circle {
        animation: fillFade 0.5s 1.2s ease-out forwards;
      }
      
      @keyframes drawCircle { to { stroke-dashoffset: 0; } }
      @keyframes drawCheck { to { stroke-dashoffset: 0; } }
      @keyframes fillFade { to { r: 45; opacity: 1; fill: #16a34a; } }

      .confirmation-animation {
        filter: drop-shadow(0 10px 15px rgba(22, 163, 74, 0.2));
      }

      .sparkles {
        background-image: radial-gradient(circle, #fbbf24 10%, transparent 10%),
          radial-gradient(circle, #fbbf24 10%, transparent 10%),
          radial-gradient(circle, #16a34a 10%, transparent 10%),
          radial-gradient(circle, #16a34a 10%, transparent 10%),
          radial-gradient(circle, #fbbf24 10%, transparent 10%);
        background-size: 15% 15%, 20% 20%, 15% 15%, 20% 20%, 25% 25%;
        background-position: 10% 20%, 80% 30%, 30% 80%, 70% 90%, 50% 50%;
        background-repeat: no-repeat;
        animation: sparkle-burst 1.5s 1.4s ease-out forwards;
      }

      @keyframes sparkle-burst {
        0% { transform: scale(0.5); opacity: 0; }
        50% { opacity: 1; }
        100% { transform: scale(1.5); opacity: 0; }
      }
      
      /* Checkmark color flip */
      .fill-circle:after {
         content: "";
      }
      .success-complete .check-path {
         stroke: white !important;
         transition: stroke 0.3s 1.2s;
      }
    </style>

  `;

  loadCart(container);

  container.querySelector('#apply-coupon')?.addEventListener('click', async () => {
    const code = container.querySelector('#coupon-input').value.trim();
    if (!code) return;
    try {
      const subtotal = cart.items.reduce((s, i) => s + (i.product?.price || 0) * i.quantity, 0);
      const { data } = await api.coupons.validate(code, subtotal);
      couponResult = data;
      const msg = container.querySelector('#coupon-msg');
      msg.classList.remove('hidden');
      msg.textContent = data.message || (data.valid ? 'Applied Successfully!' : 'Voucher Invalid');
      msg.className = `text-[10px] font-black mt-2 ml-1 ${data.valid ? 'text-green-600' : 'text-red-500'}`;
      updateCartView(container);
    } catch (e) {
      showToast('Validation failed', 'error');
    }
  });

  container.querySelector('#checkout-btn')?.addEventListener('click', async () => {
    if (!selectedAddressId) {
      showToast('Please select a delivery address', 'error');
      return;
    }
    const btn = container.querySelector('#checkout-btn');
    btn.disabled = true;
    btn.classList.add('opacity-50', 'pointer-events-none');
    
    try {
      const code = container.querySelector('#coupon-input').value.trim();
      const { data } = await api.orders.create({
        addressId: selectedAddressId,
        paymentMethodId: selectedPaymentId === 'cod' ? null : selectedPaymentId,
        couponCode: (couponResult?.valid) ? code : undefined
      });
      
      container.querySelector('#success-order-id').textContent = '#' + String(data.id).slice(-6).toUpperCase();
      const overlay = container.querySelector('#success-overlay');
      overlay.classList.remove('hidden');
      setTimeout(() => {
        overlay.querySelector('.confirmation-animation').classList.add('success-complete');
        // Trigger sparkle blast if needed (implemented via CSS animation delay)
      }, 100);

    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      btn.disabled = false;
      btn.classList.remove('opacity-50', 'pointer-events-none');
    }
  });
}

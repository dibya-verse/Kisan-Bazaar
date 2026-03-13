import { api, getImageSrc } from '../api.js';
import { showToast } from '../modal.js';
import { icons } from '../utils/icons.js';
import { navigateTo } from '../router.js';
import { openCheckoutModal } from './cart/checkoutModal.js';
import { getGuestCart, updateGuestItemQuantity, removeGuestItem, syncGuestCartToServer } from '../utils/guestCart.js';
import { openLoginOtpModal } from './cart/loginOtpModal.js';

let cart = null;
let isOpen = false;

/**
 * Initializes the cart drawer in the dedicated container.
 */
export function initCartDrawer() {
  const container = document.getElementById('cart-drawer-container');
  if (!container) return;

  container.innerHTML = `
    <!-- Overlay -->
    <div id="cart-drawer-overlay" class="fixed inset-0 bg-black/50 opacity-0 invisible transition-all z-[2000] backdrop-blur-[2px]"></div>
    
    <!-- Drawer -->
    <div id="cart-drawer" class="fixed top-0 right-0 w-full max-w-[420px] h-screen bg-white shadow-2xl translate-x-full transition-transform duration-300 z-[2001] flex flex-col">
      <!-- Header -->
      <div class="px-5 h-16 flex items-center justify-between border-b border-gray-100 flex-shrink-0">
        <h2 class="text-lg font-extrabold text-gray-900">My Cart</h2>
        <button id="close-cart-drawer" class="p-2 hover:bg-gray-50 rounded-full border-none bg-transparent cursor-pointer text-gray-400">
          ${icons.x || '✕'}
        </button>
      </div>

      <!-- Content -->
      <div id="cart-drawer-content" class="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
        <!-- Delivery info -->
        <div id="cart-delivery-info" class="bg-green-50 p-4 rounded-2xl border border-green-100 flex items-center gap-4">
          <div class="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-xl shadow-sm">
            ${icons.mapPin}
          </div>
          <div class="flex-1">
            <p class="text-[11px] font-black text-gray-900 uppercase tracking-widest">Delivery in 16 mins</p>
            <p class="text-[10px] font-bold text-gray-400 mt-0.5" id="cart-delivery-address">Detecting address...</p>
          </div>
        </div>

        <div id="cart-drawer-items" class="space-y-4">
          <!-- Items injected here -->
        </div>

        <div id="cart-drawer-bill" class="bg-white rounded-[2rem] border border-gray-100 p-6 space-y-4">
          <h3 class="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Bill Details</h3>
          
          <div class="space-y-3">
            <div class="flex justify-between items-center text-[11px] font-bold text-gray-500 uppercase tracking-tight">
              <span>MRP Total</span>
              <span id="bill-mrp" class="line-through">₹0</span>
            </div>
            <div class="flex justify-between items-center text-[11px] font-bold text-green-600 uppercase tracking-tight">
              <span>Product Discount</span>
              <span id="bill-discount">−₹0</span>
            </div>
            <div class="flex justify-between items-center text-[11px] font-black text-gray-900 uppercase tracking-tight pt-1 border-t border-gray-50">
              <span>Item Total</span>
              <span id="bill-subtotal">₹0</span>
            </div>
            <div class="flex justify-between items-center text-[11px] font-bold text-gray-500 uppercase tracking-tight">
              <span class="flex items-center gap-1.5">Handling charge <span class="bg-gray-100 text-[8px] px-1.5 py-0.5 rounded uppercase font-black">Fixed</span></span>
              <span id="bill-handling">₹8</span>
            </div>
            <div class="flex justify-between items-center text-[11px] font-bold text-gray-500 uppercase tracking-tight">
              <span>Delivery charges</span>
              <span id="bill-delivery" class="text-green-600 font-black">FREE</span>
            </div>
          </div>

          <div class="flex justify-between items-center pt-5 border-t border-green-100 font-black text-gray-900 text-base">
            <span class="tracking-tight">Bill total</span>
            <span id="bill-total">₹0</span>
          </div>
        </div>
      </div>

      <!-- Footer Checkout -->
      <div id="cart-drawer-footer" class="p-5 border-t border-gray-50 flex-shrink-0 bg-white">
        <button id="cart-checkout-btn" class="w-full bg-green-600 text-white py-5 rounded-[1.5rem] flex items-center justify-between px-8 hover:bg-green-700 hover:-translate-y-1 active:scale-95 transition-all border-none font-black shadow-2xl shadow-green-600/20">
          <div class="flex flex-col items-start leading-none">
            <span id="footer-total" class="text-lg">₹0</span>
            <span class="text-[9px] opacity-70 uppercase tracking-[0.2em] mt-1">Total Payable</span>
          </div>
          <div class="flex items-center gap-3">
             <span class="text-xs uppercase tracking-widest font-black">Proceed to Checkout</span>
             <span class="w-4 h-4">${icons.chevronRight || '>'}</span>
          </div>
        </button>
      </div>

      <!-- Empty State -->
      <div id="cart-drawer-empty" class="hidden absolute inset-0 bg-white p-12 text-center z-50">
        <div class="flex flex-col items-center justify-center h-full">
        <div class="w-32 h-32 bg-gray-50 rounded-[3rem] flex items-center justify-center mb-10 text-5xl shadow-inner animate-pulse">🛒</div>
        <h3 class="text-2xl font-black text-gray-900 mb-2 tracking-tight">Your cart is empty</h3>
        <p class="text-sm text-gray-400 font-bold uppercase tracking-widest mb-10 leading-relaxed max-w-[200px]">Support local farmers by adding fresh produce.</p>
        <button id="cart-drawer-browse" class="bg-gray-900 text-white px-10 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-black hover:-translate-y-1 transition-all border-none shadow-xl">Start Shopping</button>
        </div>
      </div>
    </div>
  `;

  // --- Listeners ---
  const overlay = container.querySelector('#cart-drawer-overlay');
  const drawer = container.querySelector('#cart-drawer');
  const closeBtn = container.querySelector('#close-cart-drawer');
  const browseBtn = container.querySelector('#cart-drawer-browse');

  const close = () => toggleCartDrawer(false);
  overlay.addEventListener('click', close);
  closeBtn.addEventListener('click', close);
  browseBtn.addEventListener('click', close);

  container.querySelector('#cart-checkout-btn').addEventListener('click', async () => {
    if (!cart?.items?.length) {
      showToast('Add items to continue', 'error');
      return;
    }

    if (!api.isLoggedIn()) {
      try {
        await openLoginOtpModal();
        await syncGuestCartToServer(api);
        await refreshCartDrawer();
        window.dispatchEvent(new CustomEvent('kb-auth-changed'));
      } catch (e) {
        if (e.message !== 'LOGIN_CANCELLED') {
          showToast('Login required to continue', 'error');
        }
        return;
      }
    }

    await openCheckoutModal({
      cart,
      onPlaced: async () => {
        await refreshCartDrawer();
        toggleCartDrawer(false);
        navigateTo('#/orders');
      },
    });
  });
}

/**
 * Toggles the drawer open/close.
 */
export function toggleCartDrawer(open) {
  const overlay = document.getElementById('cart-drawer-overlay');
  const drawer = document.getElementById('cart-drawer');
  if (!overlay || !drawer) return;

  isOpen = open;
  if (open) {
    overlay.classList.remove('invisible', 'opacity-0');
    overlay.classList.add('opacity-100');
    drawer.classList.remove('translate-x-full');
    refreshCartDrawer();
    updateDeliveryAddress();
  } else {
    overlay.classList.remove('opacity-100');
    overlay.classList.add('opacity-0', 'invisible');
    drawer.classList.add('translate-x-full');
  }
}

async function updateDeliveryAddress() {
    const el = document.getElementById('cart-delivery-address');
    if (!el) return;
    if (!api.isLoggedIn()) {
      el.textContent = 'Login at checkout to select address';
        return;
    }
    try {
        const { data: addresses } = await api.profile.addresses.list();
        const def = addresses.find(a => a.isDefault) || addresses[0];
        if (def) {
            const display = `${def.houseNumber ? def.houseNumber + ', ' : ''}${def.addressLine}`;
            el.textContent = `${def.label || 'Home'} - ${display}`;
        } else {
            el.textContent = 'Add an address to continue';
        }
    } catch (e) {
        el.textContent = 'Select delivery location';
    }
}

/**
 * Refreshes the cart items from the API.
 */
export async function refreshCartDrawer() {
  if (!api.isLoggedIn()) {
    cart = getGuestCart();
    renderItems();
    updateTally();
    return;
  }

  try {
    const { data } = await api.cart.get();
    cart = data;
    renderItems();
    updateTally();
  } catch (e) {
    // Silent fail if unauthorized or no cart
  }
}

function renderItems() {
  const list = document.getElementById('cart-drawer-items');
  const empty = document.getElementById('cart-drawer-empty');
  if (!list || !empty) return;

  if (!cart || !cart.items || cart.items.length === 0) {
    empty.classList.remove('hidden');
    return;
  }
  empty.classList.add('hidden');

  list.innerHTML = cart.items.map(item => {
    const p = item.product || {};
    const price = item.variant ? item.variant.price : (p.price || 0);
    const mrp = item.variant ? (item.variant.mrp || item.variant.price) : (p.mrp || p.price || price);
    const unit = item.variant ? item.variant.unit : (p.unit || 'unit');
    return `
      <div class="flex gap-4 items-center py-4 bg-white rounded-2xl border border-gray-50 px-4 group hover:border-green-100 transition-all">
        <div class="w-16 h-16 bg-gray-50 rounded-xl overflow-hidden border border-gray-100 flex-shrink-0 group-hover:scale-105 transition-transform duration-500">
          <img src="${getImageSrc(p.imageUrl)}" class="w-full h-full object-cover"/>
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex justify-between items-start">
            <div>
                <h4 class="text-[11px] font-black text-gray-900 uppercase tracking-tight truncate max-w-[140px]">${p.name}</h4>
                <p class="text-[9px] text-gray-400 font-bold uppercase tracking-widest mt-0.5">${unit}</p>
            </div>
            <div class="flex flex-col items-end">
                <span class="text-[12px] font-black text-gray-900">₹${price * item.quantity}</span>
                <span class="text-[9px] text-gray-300 font-bold line-through">₹${Math.round(mrp * item.quantity)}</span>
            </div>
          </div>
          <div class="mt-3 flex items-center justify-start">
            <div class="flex items-center bg-green-600 rounded-lg h-8 px-1 text-white gap-4 shadow-lg shadow-green-600/10">
              <button class="cart-step text-base font-black hover:bg-white/10 w-6 h-full flex items-center justify-center border-none bg-transparent cursor-pointer" onclick="window.updateCartQty('${item.id}', ${item.quantity - 1})">−</button>
              <span class="text-[10px] font-black min-w-[10px] text-center">${item.quantity}</span>
              <button class="cart-step text-base font-black hover:bg-white/10 w-6 h-full flex items-center justify-center border-none bg-transparent cursor-pointer" onclick="window.updateCartQty('${item.id}', ${item.quantity + 1})">+</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function updateTally() {
  const bill = cart?.billDetails || {};
  
  const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setVal('bill-mrp', `₹${bill.mrpTotal || 0}`);
  setVal('bill-discount', `−₹${bill.productDiscount || 0}`);
  setVal('bill-subtotal', `₹${bill.itemTotal || 0}`);
  setVal('bill-handling', `₹${bill.handlingCharge || 0}`);
  
  const delEl = document.getElementById('bill-delivery');
  if (delEl) {
    if (bill.deliveryCharge > 0) {
      delEl.textContent = `₹${bill.deliveryCharge}`;
      delEl.classList.remove('text-green-600', 'font-black');
      delEl.classList.add('text-gray-900');
    } else {
      delEl.textContent = 'FREE';
      delEl.classList.add('text-green-600', 'font-black');
      delEl.classList.remove('text-gray-900');
    }
  }

  setVal('bill-total', `₹${bill.billTotal || 0}`);
  setVal('footer-total', `₹${bill.billTotal || 0}`);

  // Global header sync
  const navCount = document.getElementById('nav-cart-count');
  const navPrice = document.getElementById('nav-cart-price');
  if (navCount) {
    const n = cart?.items?.reduce((s, i) => s + i.quantity, 0) || 0;
    navCount.textContent = `${n} Item${n !== 1 ? 's' : ''}`;
  }
  if (navPrice) navPrice.textContent = `₹${bill.itemTotal || 0}`;
}

// Global hook for inline handlers
window.updateCartQty = async (itemId, newQty) => {
  try {
    if (!api.isLoggedIn()) {
      if (newQty <= 0) {
        removeGuestItem(itemId);
      } else {
        updateGuestItemQuantity(itemId, newQty);
      }
    } else if (newQty <= 0) {
      await api.cart.removeItem(itemId);
    } else {
      await api.cart.updateItem(itemId, newQty);
    }
    await refreshCartDrawer();
  } catch (e) {
    showToast('Failed to update cart', 'error');
  }
};

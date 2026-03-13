import { api } from '../../api.js';
import { showToast } from '../../modal.js';
import { navigateTo } from '../../router.js';
import { openCheckoutModal } from './checkoutModal.js';
import { openLoginOtpModal } from './loginOtpModal.js';
import { getGuestCart, updateGuestItemQuantity, removeGuestItem, syncGuestCartToServer } from '../../utils/guestCart.js';

import { renderCartDrawerLayout, renderCartItems } from './cartLayout.js';

let cart = null;
let isOpen = false;

export function initCartDrawerController() {
  const container = document.getElementById('cart-drawer-container');
  if (!container) return;

  renderCartDrawerLayout(container);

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

  renderCartItems(list, cart.items);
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

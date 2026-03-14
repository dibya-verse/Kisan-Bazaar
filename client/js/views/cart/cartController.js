import { api } from '../../api.js';
import { showToast } from '../../modal.js';
import { navigateTo } from '../../router.js';
import { openCheckoutModal } from './checkoutModal.js';
import { openLoginOtpModal } from './loginOtpModal.js';
import { getGuestCart, updateGuestItemQuantity, removeGuestItem, syncGuestCartToServer } from '../../utils/guestCart.js';

import { renderCartDrawerLayout, renderCartItems } from './cartLayout.js';
import { getCartCouponApplyTemplate, getCartCouponAppliedTemplate } from './cartTemplates.js';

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

  // Guest checkout: OTP modal → on success sync guest cart, refresh, then open checkout.
  // We do not return early on success; we always run refreshCartDrawer + openCheckoutModal below.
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

    // After login (or already logged in), refresh cart and open checkout modal.
    await refreshCartDrawer();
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
    let fees = null;
    try {
      const res = await api.config.getFees();
      fees = res?.data ?? null;
    } catch (_) {
      // Use default fees if config endpoint fails
    }
    cart = getGuestCart(fees);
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
    updateCouponSection();
    return;
  }
  empty.classList.add('hidden');

  renderCartItems(list, cart.items);
  updateCouponSection();
}

function updateCouponSection() {
  const section = document.getElementById('cart-coupon-section');
  if (!section) return;

  const hasItems = cart?.items?.length > 0;
  if (!api.isLoggedIn() || !hasItems) {
    section.classList.add('hidden');
    section.innerHTML = '';
    return;
  }

  section.classList.remove('hidden');
  const hasCoupon = cart?.couponCode && String(cart.couponCode).trim().length > 0;

  if (hasCoupon) {
    section.innerHTML = `<div class="mb-2"><span class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Have a coupon?</span></div>` + getCartCouponAppliedTemplate(cart.couponCode);
    section.querySelector('#cart-coupon-remove')?.addEventListener('click', async () => {
      try {
        await api.cart.update({ couponCode: null });
        await refreshCartDrawer();
        showToast('Coupon removed');
      } catch (e) {
        showToast(e.message || 'Failed to remove coupon', 'error');
      }
    });
  } else {
    section.innerHTML = `<div class="mb-2"><span class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Have a coupon?</span></div>` + getCartCouponApplyTemplate();
    const input = section.querySelector('#cart-coupon-input');
    const msgEl = section.querySelector('#cart-coupon-message');
    section.querySelector('#cart-coupon-apply')?.addEventListener('click', async () => {
      const code = input?.value?.trim();
      if (!code) {
        if (msgEl) { msgEl.textContent = 'Enter a coupon code'; msgEl.classList.remove('hidden'); }
        return;
      }
      const itemTotal = cart?.billDetails?.itemTotal ?? cart?.totalAmount ?? 0;
      try {
        const res = await api.coupons.validate(code, itemTotal);
        const data = res?.data ?? res;
        if (!data.valid) {
          if (msgEl) { msgEl.textContent = data.message || 'Invalid coupon'; msgEl.classList.remove('hidden'); }
          return;
        }
        if (msgEl) msgEl.classList.add('hidden');
        await api.cart.update({ couponCode: code.toUpperCase() });
        await refreshCartDrawer();
        showToast(data.message || 'Coupon applied');
      } catch (e) {
        if (msgEl) { msgEl.textContent = e.message || 'Could not apply coupon'; msgEl.classList.remove('hidden'); }
      }
    });
  }
}

function updateTally() {
  const bill = cart?.billDetails || {};
  const mrp = Number(bill.mrpTotal) || 0;
  const productDiscount = Number(bill.productDiscount) || 0;
  const couponDiscount = Number(bill.couponDiscount) || 0;
  const itemTotal = Number(bill.itemTotal) || 0;
  const handling = Number(bill.handlingCharge) ?? 5;
  const delivery = Number(bill.deliveryCharge) ?? 0;
  const total = Number(bill.billTotal) || 0;
  const totalSaved = productDiscount + couponDiscount;

  const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setVal('bill-mrp', `₹${mrp.toFixed(2)}`);
  setVal('bill-subtotal', `₹${itemTotal.toFixed(2)}`);
  setVal('bill-handling', `₹${handling.toFixed(2)}`);
  setVal('bill-total', `₹${total.toFixed(2)}`);
  setVal('footer-total', `₹${total.toFixed(2)}`);

  const savedRow = document.getElementById('bill-saved-row');
  const savedEl = document.getElementById('bill-saved');
  if (savedRow && savedEl) {
    if (totalSaved > 0) {
      savedRow.classList.remove('hidden');
      savedEl.textContent = `₹${totalSaved.toFixed(2)}`;
    } else {
      savedRow.classList.add('hidden');
    }
  }

  const couponRow = document.getElementById('bill-coupon-row');
  const couponEl = document.getElementById('bill-coupon');
  if (couponRow && couponEl) {
    if (couponDiscount > 0) {
      couponRow.classList.remove('hidden');
      couponEl.textContent = `−₹${couponDiscount.toFixed(2)}`;
    } else {
      couponRow.classList.add('hidden');
    }
  }

  const delEl = document.getElementById('bill-delivery');
  if (delEl) {
    if (delivery > 0) {
      delEl.textContent = `₹${delivery.toFixed(2)}`;
      delEl.classList.remove('text-green-600', 'font-black');
      delEl.classList.add('text-gray-900');
    } else {
      delEl.textContent = 'FREE';
      delEl.classList.add('text-green-600', 'font-black');
      delEl.classList.remove('text-gray-900');
    }
  }

  // Global header sync
  const navCount = document.getElementById('nav-cart-count');
  const navPrice = document.getElementById('nav-cart-price');
  if (navCount) {
    const n = cart?.items?.reduce((s, i) => s + (i.quantity || 0), 0) || 0;
    navCount.textContent = `${n} Item${n !== 1 ? 's' : ''}`;
  }
  if (navPrice) navPrice.textContent = `₹${itemTotal.toFixed(2)}`;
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

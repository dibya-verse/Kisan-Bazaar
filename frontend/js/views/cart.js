import { api } from '../api.js';
import { showModal, showToast } from '../modal.js';
import { navigateTo } from '../router.js';

let cart = null;
let couponResult = null;

function updateCartView(container) {
  container.querySelector('#auth-required').classList.add('hidden');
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
    const row = item.product ? item.product.price * item.quantity : 0;
    subtotal += row;
    const div = document.createElement('div');
    div.className = 'flex items-center gap-4 py-4 border-b border-gray-100 last:border-0';
    div.innerHTML = `
      <div class="w-14 h-14 rounded-xl bg-green-50 flex items-center justify-center text-2xl flex-shrink-0">🌾</div>
      <div class="flex-1 min-w-0">
        <div class="font-bold text-[var(--text-dark)]">${item.product ? item.product.name : 'Product'}</div>
        <div class="text-xs text-[var(--text-muted)]">${item.product ? (item.product.farmer ? item.product.farmer.firstName + ' ' + item.product.farmer.lastName : '') + ' · ₹' + item.product.price + '/' + item.product.unit : ''}</div>
      </div>
      <div class="flex items-center gap-3">
        <button type="button" class="qty-minus w-8 h-8 rounded-lg border-2 border-[var(--border)] bg-white font-bold cursor-pointer hover:bg-gray-50">−</button>
        <span class="qty-num w-8 text-center font-bold">${item.quantity}</span>
        <button type="button" class="qty-plus w-8 h-8 rounded-lg border-2 border-[var(--border)] bg-white font-bold cursor-pointer hover:bg-gray-50">+</button>
      </div>
      <div class="font-bold text-[var(--green-mid)] w-20 text-right">₹${row}</div>
      <button type="button" class="remove-item text-red-500 hover:text-red-700 text-sm font-semibold">Remove</button>
    `;
    div.querySelector('.qty-minus').onclick = () => updateQty(container, item.id, item.quantity - 1);
    div.querySelector('.qty-plus').onclick = () => updateQty(container, item.id, item.quantity + 1);
    div.querySelector('.remove-item').onclick = () => removeItem(container, item.id);
    listEl.appendChild(div);
  });
  container.querySelector('#subtotal').textContent = '₹' + subtotal;
  let discount = couponResult && couponResult.valid ? couponResult.discount : 0;
  container.querySelector('#total').textContent = '₹' + Math.max(0, subtotal - discount);
  if (discount > 0) {
    container.querySelector('#discount-row').classList.remove('hidden');
    container.querySelector('#discount-amount').textContent = '-₹' + discount;
  } else container.querySelector('#discount-row').classList.add('hidden');
}

async function loadCart(container) {
  if (!api.isLoggedIn()) {
    container.querySelector('#auth-required').classList.remove('hidden');
    return;
  }
  try {
    const { data } = await api.cart.get();
    cart = data;
    updateCartView(container);
  } catch (e) {
    container.querySelector('#auth-required').classList.remove('hidden');
  }
}

async function updateQty(container, id, qty) {
  if (qty < 1) return removeItem(container, id);
  try {
    const { data } = await api.cart.get();
    cart = data;
    await api.cart.updateItem(id, qty);
    await loadCart(container);
  } catch (e) {
    showToast(e.message || 'Failed to update', 'error');
  }
}

function removeItem(container, id) {
  showModal({
    title: 'Remove item',
    body: 'Remove this item from your cart?',
    confirmText: 'Remove',
    danger: true,
    onConfirm: async () => {
      try {
        await api.cart.removeItem(id);
        await loadCart(container);
        showToast('Removed from cart');
      } catch (e) {
        showToast(e.message || 'Failed', 'error');
      }
    },
  });
}

export function renderCart(container) {
  container.innerHTML = `
    <div class="max-w-5xl mx-auto py-8 px-4">
      <h1 class="font-display text-3xl text-[var(--green-dark)] mb-2">Your Cart</h1>
      <p class="text-sm text-[var(--text-muted)] mb-8">Review and checkout</p>
      <div id="auth-required" class="hidden card text-center py-12">
        <p class="text-[var(--text-muted)] mb-4">Please log in to view your cart.</p>
        <button type="button" data-nav="#/login" class="btn-primary">Login</button>
      </div>
      <div id="cart-content" class="hidden flex flex-col lg:flex-row gap-6">
        <div class="flex-1">
          <div class="card">
            <div class="flex justify-between items-center pb-4 border-b border-[var(--border)] mb-4">
              <h2 class="font-bold text-lg">Cart items</h2>
            </div>
            <div id="cart-items"></div>
          </div>
        </div>
        <div class="w-full lg:w-96">
          <div class="card sticky top-24">
            <h2 class="font-bold text-lg mb-4">Summary</h2>
            <div class="mb-4">
              <label class="label">Coupon code</label>
              <div class="flex gap-2">
                <input type="text" id="coupon-input" class="input flex-1" placeholder="e.g. SAVE10"/>
                <button type="button" class="btn-outline py-2" id="apply-coupon">Apply</button>
              </div>
              <p id="coupon-msg" class="text-sm mt-1 hidden"></p>
            </div>
            <div class="border-t border-[var(--border)] pt-4 space-y-2">
              <div class="flex justify-between text-sm"><span class="text-[var(--text-muted)]">Subtotal</span><span id="subtotal">₹0</span></div>
              <div id="discount-row" class="flex justify-between text-sm text-green-600 hidden"><span>Discount</span><span id="discount-amount">-₹0</span></div>
              <div class="flex justify-between font-bold text-lg pt-2"><span>Total</span><span id="total">₹0</span></div>
            </div>
            <button type="button" class="btn-primary w-full mt-6 py-3" id="checkout-btn">Place Order</button>
          </div>
        </div>
      </div>
      <div id="cart-empty" class="hidden card text-center py-12">
        <p class="text-[var(--text-muted)] mb-4">Your cart is empty.</p>
        <button type="button" data-nav="#/browse" class="btn-primary">Browse products</button>
      </div>
    </div>
  `;
  container.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => navigateTo(btn.getAttribute('data-nav')));
  });
  container.querySelector('#apply-coupon').addEventListener('click', async () => {
    const code = container.querySelector('#coupon-input').value.trim();
    if (!code) return;
    let subtotal = 0;
    if (cart && cart.items) cart.items.forEach((i) => { if (i.product) subtotal += i.product.price * i.quantity; });
    try {
      const { data } = await api.coupons.validate(code, subtotal);
      couponResult = data;
      const msg = container.querySelector('#coupon-msg');
      msg.classList.remove('hidden');
      msg.textContent = data.message || (data.valid ? 'Coupon applied!' : 'Invalid coupon');
      msg.className = 'text-sm mt-1 ' + (data.valid ? 'text-green-600' : 'text-red-600');
      updateCartView(container);
    } catch (e) {
      showToast(e.message || 'Failed to validate coupon', 'error');
    }
  });
  container.querySelector('#checkout-btn').addEventListener('click', async () => {
    if (!cart || !cart.items || cart.items.length === 0) return;
    const code = container.querySelector('#coupon-input').value.trim();
    try {
      await api.orders.create(code ? { couponCode: code } : {});
      showToast('Order placed successfully!');
      setTimeout(() => navigateTo('#/orders'), 1000);
    } catch (e) {
      showToast(e.message || 'Failed to place order', 'error');
    }
  });
  loadCart(container);
}

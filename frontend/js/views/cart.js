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
    const thumb = item.product?.imageUrl
      ? `<img src="${item.product.imageUrl}" alt="" class="w-14 h-14 rounded-xl object-cover flex-shrink-0" onerror="this.onerror=null;window.__imgFallback&&window.__imgFallback(this)"/>`
      : '<div class="w-14 h-14 rounded-xl bg-green-100 flex items-center justify-center text-2xl flex-shrink-0">🌾</div>';
    const div = document.createElement('div');
    div.className = 'flex items-center gap-4 py-4 border-b border-[var(--border)] last:border-0';
    div.innerHTML = `
      ${thumb}
      <div class="flex-1 min-w-0">
        <div class="font-bold text-[var(--text-dark)]">${item.product ? item.product.name : 'Product'}</div>
        <div class="text-xs text-[var(--text-muted)]">${item.product ? (item.product.farmer ? item.product.farmer.firstName + ' ' + item.product.farmer.lastName : '') + ' · ₹' + item.product.price + '/' + item.product.unit : ''}</div>
      </div>
      <div class="flex items-center gap-3">
        <button type="button" class="qty-minus w-8 h-8 rounded-lg border-2 border-[var(--border)] bg-white font-bold cursor-pointer hover:bg-gray-100 transition-colors">−</button>
        <span class="qty-num w-8 text-center font-bold text-[var(--text-dark)]">${item.quantity}</span>
        <button type="button" class="qty-plus w-8 h-8 rounded-lg border-2 border-[var(--border)] bg-white font-bold cursor-pointer hover:bg-gray-100 transition-colors">+</button>
      </div>
      <div class="font-bold text-[var(--green-mid)] w-20 text-right">₹${row}</div>
      <button type="button" class="remove-item text-[var(--red)] hover:text-red-800 text-sm font-semibold bg-transparent border-none cursor-pointer">Remove</button>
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
  container.querySelector('#delivery-fee').textContent = deliveryFee === 0 ? 'Free' : '₹' + deliveryFee;
  container.querySelector('#total').textContent = '₹' + total;
  const checkoutBtn = container.querySelector('#checkout-btn');
  if (checkoutBtn) checkoutBtn.textContent = 'Place order — ₹' + total;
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
    <div class="max-w-6xl mx-auto py-8 px-4">
      <h1 class="font-display text-3xl text-[var(--green-dark)] mb-2">Your Cart</h1>
      <p class="text-sm text-[var(--text-muted)] mb-6">Review items, delivery and payment, then place order.</p>
      <div id="auth-required" class="hidden card text-center py-12">
        <p class="text-[var(--text-muted)] mb-4">Please log in to view your cart.</p>
        <button type="button" data-nav="#/login" class="btn-primary">Login</button>
      </div>
      <div id="cart-content" class="hidden flex flex-col lg:flex-row gap-6">
        <div class="flex-1 space-y-6">
          <div class="card">
            <div class="flex justify-between items-center pb-4 border-b border-[var(--border)] mb-4">
              <h2 class="font-bold text-lg text-[var(--text-dark)]">Cart items</h2>
              <button type="button" id="clear-cart-btn" class="text-sm text-[var(--red)] font-semibold hover:underline cursor-pointer bg-transparent border-none">Clear cart</button>
            </div>
            <div id="cart-items"></div>
          </div>
          <div class="card">
            <h2 class="font-bold text-lg text-[var(--text-dark)] pb-4 border-b border-[var(--border)] mb-4">Delivery details</h2>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label class="label">Full name</label>
                <input type="text" id="del-name" class="input" placeholder="Your name" value=""/>
              </div>
              <div>
                <label class="label">Phone</label>
                <input type="tel" id="del-phone" class="input" placeholder="+91 98765 43210" value=""/>
              </div>
            </div>
            <div class="mb-4">
              <label class="label">Address</label>
              <input type="text" id="del-address" class="input" placeholder="House no., street, area" value=""/>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label class="label">City</label>
                <input type="text" id="del-city" class="input" placeholder="City" value=""/>
              </div>
              <div>
                <label class="label">PIN code</label>
                <input type="text" id="del-pincode" class="input" placeholder="PIN" maxlength="6" value=""/>
              </div>
            </div>
            <div class="flex gap-3 flex-wrap">
              <button type="button" class="del-opt rounded-xl border-2 border-[var(--border)] px-4 py-3 text-left cursor-pointer transition-all bg-white font-medium text-[var(--text-dark)] selected" data-delivery="home">Home delivery</button>
              <button type="button" class="del-opt rounded-xl border-2 border-[var(--border)] px-4 py-3 text-left cursor-pointer transition-all bg-white font-medium text-[var(--text-dark)]" data-delivery="pickup">Farm pickup</button>
            </div>
          </div>
          <div class="card">
            <h2 class="font-bold text-lg text-[var(--text-dark)] pb-4 border-b border-[var(--border)] mb-4">Payment method</h2>
            <div class="space-y-2">
              <label class="pay-opt flex items-center gap-3 p-3 rounded-xl border-2 border-[var(--green-mid)] bg-[var(--green-mid)]/5 cursor-pointer selected">
                <input type="radio" name="payment" value="cod" checked class="accent-[var(--green-mid)]"/>
                <div><span class="block font-semibold text-[var(--text-dark)]">Cash on delivery</span><span class="text-sm text-[var(--text-muted)]">Pay when you receive</span></div>
              </label>
              <label class="pay-opt flex items-center gap-3 p-3 rounded-xl border-2 border-[var(--border)] bg-white cursor-pointer hover:border-[var(--green-mid)]/50">
                <input type="radio" name="payment" value="online" class="accent-[var(--green-mid)]"/>
                <div><span class="block font-semibold text-[var(--text-dark)]">UPI / Card (demo)</span><span class="text-sm text-[var(--text-muted)]">Simulated for project</span></div>
              </label>
            </div>
          </div>
        </div>
        <div class="w-full lg:w-96 flex-shrink-0">
          <div class="card sticky top-24 border-2 border-[var(--border)]">
            <h2 class="font-bold text-lg text-[var(--text-dark)] mb-4">Order summary</h2>
            <div class="mb-4">
              <label class="label">Coupon code</label>
              <div class="flex gap-2">
                <input type="text" id="coupon-input" class="input flex-1" placeholder="e.g. SAVE10"/>
                <button type="button" class="btn-outline py-2" id="apply-coupon">Apply</button>
              </div>
              <p id="coupon-msg" class="text-sm mt-1 hidden"></p>
            </div>
            <div class="border-t border-[var(--border)] pt-4 space-y-2">
              <div class="flex justify-between text-sm"><span class="text-[var(--text-muted)]">Subtotal</span><span id="subtotal" class="text-[var(--text-dark)] font-medium">₹0</span></div>
              <div class="flex justify-between text-sm"><span class="text-[var(--text-muted)]">Delivery</span><span id="delivery-fee" class="text-[var(--text-dark)]">Free</span></div>
              <div id="discount-row" class="flex justify-between text-sm text-[var(--green-mid)] hidden"><span>Discount</span><span id="discount-amount">-₹0</span></div>
              <div class="flex justify-between font-bold text-lg pt-2 border-t border-[var(--border)] mt-2"><span class="text-[var(--text-dark)]">Total</span><span id="total" class="text-[var(--green-mid)]">₹0</span></div>
            </div>
            <div class="mt-4">
              <label class="block text-sm font-semibold text-[var(--text-dark)] mb-2">Delivery type</label>
              <div class="flex gap-2">
                <label class="flex-1 flex items-center justify-center gap-2 p-3 rounded-xl border-2 border-[var(--border)] cursor-pointer hover:border-[var(--green-mid)]/50 delivery-opt">
                  <input type="radio" name="delivery-type" id="delivery-standard" checked class="accent-[var(--green-mid)]"/>
                  <span class="text-sm font-medium text-[var(--text-dark)]">Standard (Free)</span>
                </label>
                <label class="flex-1 flex items-center justify-center gap-2 p-3 rounded-xl border-2 border-[var(--border)] cursor-pointer hover:border-[var(--green-mid)]/50 delivery-opt">
                  <input type="radio" name="delivery-type" id="delivery-express" class="accent-[var(--green-mid)]"/>
                  <span class="text-sm font-medium text-[var(--text-dark)]">Express (+₹60)</span>
                </label>
              </div>
            </div>
            <button type="button" class="btn-primary w-full mt-6 py-3 text-base" id="checkout-btn">Place order</button>
            <p class="text-center text-xs text-[var(--text-muted)] mt-3">Secure checkout</p>
          </div>
        </div>
      </div>
      <div id="cart-empty" class="hidden card text-center py-12">
        <p class="text-[var(--text-muted)] mb-4">Your cart is empty.</p>
        <button type="button" data-nav="#/browse" class="btn-primary">Browse products</button>
      </div>
    </div>
    <div id="success-overlay" class="hidden fixed inset-0 bg-black/50 z-[200] flex items-center justify-center p-4">
      <div class="card max-w-md w-full text-center py-8 px-6">
        <div class="text-5xl mb-4">✓</div>
        <h2 class="font-display text-2xl text-[var(--green-dark)] mb-2">Order placed!</h2>
        <p class="text-[var(--text-muted)] mb-2">Your fresh produce is on its way.</p>
        <p id="success-order-id" class="text-sm text-[var(--text-muted)] mb-6">Order #—</p>
        <button type="button" id="success-track" class="btn-primary">Track my orders</button>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => navigateTo(btn.getAttribute('data-nav')));
  });

  container.querySelector('#clear-cart-btn')?.addEventListener('click', () => {
    if (!cart?.items?.length) return;
    showModal({
      title: 'Clear cart',
      body: 'Remove all items from your cart?',
      confirmText: 'Clear cart',
      danger: true,
      onConfirm: async () => {
        try {
          for (const item of cart.items) {
            await api.cart.removeItem(item.id);
          }
          cart = { items: [] };
          updateCartView(container);
          showToast('Cart cleared');
        } catch (e) {
          showToast(e.message || 'Failed', 'error');
        }
      },
    });
  });

  container.querySelectorAll('input[name="delivery-type"]').forEach((radio) => {
    radio.addEventListener('change', () => updateCartView(container));
  });

  container.querySelectorAll('.del-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.del-opt').forEach((b) => { b.classList.remove('selected', 'border-[var(--green-mid)]', 'bg-[var(--green-mid)]/5'); b.classList.add('border-[var(--border)]'); });
      btn.classList.add('selected', 'border-[var(--green-mid)]', 'bg-[var(--green-mid)]/5'); btn.classList.remove('border-[var(--border)]');
    });
  });
  container.querySelectorAll('input[name="payment"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      container.querySelectorAll('.pay-opt').forEach((l) => { l.classList.remove('selected', 'border-[var(--green-mid)]', 'bg-[var(--green-mid)]/5'); l.classList.add('border-[var(--border)]'); });
      const label = radio.closest('.pay-opt');
      if (label) { label.classList.add('selected', 'border-[var(--green-mid)]', 'bg-[var(--green-mid)]/5'); label.classList.remove('border-[var(--border)]'); }
    });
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
      msg.className = 'text-sm mt-1 ' + (data.valid ? 'text-[var(--green-mid)]' : 'text-[var(--red)]');
      updateCartView(container);
    } catch (e) {
      showToast(e.message || 'Failed to validate coupon', 'error');
    }
  });

  container.querySelector('#checkout-btn').addEventListener('click', async () => {
    if (!cart || !cart.items || cart.items.length === 0) return;
    const name = container.querySelector('#del-name').value.trim();
    const phone = container.querySelector('#del-phone').value.trim();
    const address = container.querySelector('#del-address').value.trim();
    const city = container.querySelector('#del-city').value.trim();
    const pincode = container.querySelector('#del-pincode').value.trim();
    if (!name || !phone || !address || !city || !pincode) {
      showToast('Please fill delivery details', 'error');
      return;
    }
    const code = container.querySelector('#coupon-input').value.trim();
    const payment = container.querySelector('input[name="payment"]:checked').value;
    try {
      const res = await api.orders.create(code ? { couponCode: code } : {});
      const orderId = res.data?.id ? '#' + String(res.data.id).slice(-8).toUpperCase() : '';
      container.querySelector('#success-order-id').textContent = orderId ? 'Order ' + orderId : 'Order placed';
      container.querySelector('#success-overlay').classList.remove('hidden');
    } catch (e) {
      showToast(e.message || 'Failed to place order', 'error');
    }
  });

  container.addEventListener('click', (e) => {
    if (e.target.id === 'success-track' || e.target.closest('#success-track')) {
      container.querySelector('#success-overlay')?.classList.add('hidden');
      navigateTo('#/orders');
    }
  });

  loadCart(container);
}

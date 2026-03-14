import { api } from '../../api.js';
import { showToast } from '../../modal.js';

function slotLabel(slot) {
  const date = new Date(slot.slotDate);
  const day = Number.isNaN(date.getTime())
    ? 'Today'
    : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return `${day} • ${slot.startTime}-${slot.endTime}`;
}

export async function openCheckoutModal({ cart, onPlaced }) {
  const overlay = document.createElement('div');
  overlay.className = 'fixed inset-0 bg-gray-900/40 backdrop-blur-sm z-[300] flex items-center justify-center p-6';
  overlay.innerHTML = `
    <div class="bg-white rounded-[2rem] max-w-lg w-full shadow-2xl border border-gray-100 overflow-hidden">
      <div class="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
        <h3 class="text-xl font-black text-gray-900">Checkout Details</h3>
        <button type="button" class="close-modal p-2 rounded-lg bg-gray-50 hover:bg-gray-100 border-none cursor-pointer">✕</button>
      </div>
      <div class="p-6 space-y-5">
        <div>
          <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Order Type</label>
          <div class="flex gap-2 p-1 bg-gray-100 rounded-xl">
            <button type="button" id="order-type-delivery" class="order-type-btn flex-1 py-2.5 rounded-lg text-sm font-bold transition-all bg-green-600 text-white">Delivery</button>
            <button type="button" id="order-type-pickup" class="order-type-btn flex-1 py-2.5 rounded-lg text-sm font-bold text-gray-600 hover:bg-white transition-all">Store Pickup</button>
            <button type="button" id="order-type-pos" class="order-type-btn flex-1 py-2.5 rounded-lg text-sm font-bold text-gray-600 hover:bg-white transition-all">POS (In-Store)</button>
          </div>
        </div>
        <div id="checkout-delivery-section">
          <div class="flex items-center justify-between mb-2">
            <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest">Delivery Address</label>
            <button type="button" id="checkout-add-address-toggle" class="text-[10px] font-black text-green-600 uppercase tracking-widest border-none bg-transparent cursor-pointer">+ Add New</button>
          </div>
          <select id="checkout-address" class="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm outline-none"></select>
          <form id="checkout-inline-address" class="hidden mt-3 space-y-2 p-3 bg-gray-50 rounded-xl border border-gray-100">
            <div class="grid grid-cols-2 gap-2">
              <input name="label" class="border border-gray-200 rounded-lg px-3 py-2 text-xs" placeholder="Label (Home)" value="Home" />
              <input name="fullName" class="border border-gray-200 rounded-lg px-3 py-2 text-xs" placeholder="Full name" required />
            </div>
            <div class="grid grid-cols-2 gap-2">
              <input name="phoneNumber" class="border border-gray-200 rounded-lg px-3 py-2 text-xs" placeholder="Phone" required />
              <input name="houseNumber" class="border border-gray-200 rounded-lg px-3 py-2 text-xs" placeholder="House no." />
            </div>
            <input name="addressLine" class="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs" placeholder="Area / Street" required />
            <div class="grid grid-cols-3 gap-2">
              <input name="city" class="border border-gray-200 rounded-lg px-3 py-2 text-xs" placeholder="City" required />
              <input name="state" class="border border-gray-200 rounded-lg px-3 py-2 text-xs" placeholder="State" value="Odisha" required />
              <input name="pincode" class="border border-gray-200 rounded-lg px-3 py-2 text-xs" placeholder="Pincode" required />
            </div>
            <label class="flex items-center gap-2 text-[11px] text-gray-600">
              <input type="checkbox" name="isDefault" class="accent-green-600" checked />
              Set as default address
            </label>
            <button type="submit" class="w-full bg-gray-900 text-white py-2.5 rounded-lg font-black text-[10px] uppercase tracking-widest border-none cursor-pointer">Save Address</button>
          </form>
        </div>
        <div>
          <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Payment Method</label>
          <select id="checkout-payment" class="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm outline-none"></select>
        </div>
        <div id="checkout-slot-section">
          <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Delivery Slot</label>
          <select id="checkout-slot" class="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm outline-none"></select>
        </div>
        <div class="flex justify-between items-center pt-4 border-t border-gray-100">
          <span class="text-xs font-black text-gray-500 uppercase tracking-widest">Payable</span>
          <span class="text-2xl font-black text-green-600">₹${cart?.billDetails?.billTotal || 0}</span>
        </div>
        <button type="button" id="checkout-place" class="w-full bg-green-600 text-white py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-green-700 transition-all border-none cursor-pointer">Place Order</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const close = () => overlay.remove();
  overlay.querySelector('.close-modal')?.addEventListener('click', close);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });

  let orderType = 'delivery';
  const addressEl = overlay.querySelector('#checkout-address');
  const paymentEl = overlay.querySelector('#checkout-payment');
  const slotEl = overlay.querySelector('#checkout-slot');
  const addAddressBtn = overlay.querySelector('#checkout-add-address-toggle');
  const inlineAddressForm = overlay.querySelector('#checkout-inline-address');
  const deliverySection = overlay.querySelector('#checkout-delivery-section');
  const slotSection = overlay.querySelector('#checkout-slot-section');

  function setOrderType(type) {
    orderType = type;
    overlay.querySelectorAll('.order-type-btn').forEach((btn) => {
      btn.classList.toggle('bg-green-600', false);
      btn.classList.toggle('text-white', false);
      btn.classList.add('text-gray-600');
    });
    const active = overlay.querySelector(`#order-type-${type}`);
    if (active) {
      active.classList.add('bg-green-600', 'text-white');
      active.classList.remove('text-gray-600');
    }
    const show = type === 'delivery';
    if (deliverySection) deliverySection.style.display = show ? '' : 'none';
    if (slotSection) slotSection.style.display = show ? '' : 'none';
  }
  overlay.querySelector('#order-type-delivery')?.addEventListener('click', () => setOrderType('delivery'));
  overlay.querySelector('#order-type-pickup')?.addEventListener('click', () => setOrderType('pickup'));
  overlay.querySelector('#order-type-pos')?.addEventListener('click', () => setOrderType('pos'));

  const fillAddressOptions = (addresses = []) => {
    addressEl.innerHTML = addresses.length > 0
      ? addresses.map((a) => `<option value="${a.id}">${a.label || 'Address'} • ${a.addressLine}, ${a.city}</option>`).join('')
      : '<option value="">No address yet</option>';
  };

  async function createInlineAddress(formData) {
    const raw = Object.fromEntries(formData.entries());
    const payload = {
      label: raw.label || 'Home',
      fullName: raw.fullName,
      phoneNumber: raw.phoneNumber,
      addressLine: raw.addressLine,
      houseNumber: raw.houseNumber || null,
      city: raw.city,
      state: raw.state || 'Odisha',
      pincode: raw.pincode,
      isDefault: formData.get('isDefault') === 'on',
    };
    const { data } = await api.profile.addresses.add(payload);
    return data;
  }

  try {
    const [addressesRes, paymentsRes, slotsRes] = await Promise.all([
      api.profile.addresses.list(),
      api.profile.payments.list(),
      api.orders.slots({}),
    ]);

    const addresses = addressesRes?.data || [];
    const payments = paymentsRes?.data || [];
    const slots = (slotsRes?.data || []).filter((s) => s.isAvailable);

    fillAddressOptions(addresses);
    if (addresses.length === 0) {
      inlineAddressForm.classList.remove('hidden');
      showToast('Add address to continue');
    }

    paymentEl.innerHTML = [
      '<option value="">Cash on Delivery</option>',
      ...payments.map((p) => {
        const label = p.type === 'upi'
          ? `UPI • ${p.upiId || p.provider || 'Saved UPI'}`
          : `Card • ${p.last4 ? `•••• ${p.last4}` : (p.provider || 'Saved Card')}`;
        return `<option value="${p.id}">${label}</option>`;
      }),
    ].join('');

    slotEl.innerHTML = slots.length > 0
      ? slots.map((s) => `<option value="${s.id}">${slotLabel(s)} (${s.availableOrders} left)</option>`).join('')
      : '<option value="">No slot available (fallback immediate delivery)</option>';
  } catch (e) {
    showToast('Unable to load checkout options', 'error');
    close();
    return;
  }

  addAddressBtn?.addEventListener('click', () => {
    inlineAddressForm?.classList.toggle('hidden');
  });

  inlineAddressForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = inlineAddressForm.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      await createInlineAddress(new FormData(inlineAddressForm));
      const { data: addresses } = await api.profile.addresses.list();
      fillAddressOptions(addresses || []);
      if ((addresses || []).length > 0) {
        addressEl.value = addresses[0].id;
      }
      inlineAddressForm.reset();
      inlineAddressForm.classList.add('hidden');
      showToast('Address saved');
    } catch (err) {
      showToast(err.message || 'Failed to save address', 'error');
    } finally {
      btn.disabled = false;
    }
  });

  overlay.querySelector('#checkout-place')?.addEventListener('click', async () => {
    const addressId = orderType === 'delivery' ? addressEl.value : undefined;
    const paymentMethodId = paymentEl.value || undefined;
    const deliverySlotId = orderType === 'delivery' ? slotEl.value || undefined : undefined;

    if (orderType === 'delivery' && !addressId) {
      showToast('Select or add address first', 'error');
      return;
    }

    try {
      const result = await api.orders.create({
        orderType,
        addressId,
        paymentMethodId,
        deliverySlotId,
        couponCode: cart?.couponCode || undefined,
      });
      showToast('Order placed successfully');
      close();
      if (onPlaced) onPlaced(result?.data);
    } catch (e) {
      showToast(e.message || 'Failed to place order', 'error');
    }
  });
}

import { api } from '../../api.js';
import { showToast } from '../../modal.js';
import { navigateTo } from '../../router.js';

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
          <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Delivery Address</label>
          <select id="checkout-address" class="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm outline-none"></select>
        </div>
        <div>
          <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Payment Method</label>
          <select id="checkout-payment" class="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm outline-none"></select>
        </div>
        <div>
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

  const addressEl = overlay.querySelector('#checkout-address');
  const paymentEl = overlay.querySelector('#checkout-payment');
  const slotEl = overlay.querySelector('#checkout-slot');

  try {
    const [addressesRes, paymentsRes, slotsRes] = await Promise.all([
      api.profile.addresses.list(),
      api.profile.payments.list(),
      api.orders.slots({}),
    ]);

    const addresses = addressesRes?.data || [];
    const payments = paymentsRes?.data || [];
    const slots = (slotsRes?.data || []).filter((s) => s.isAvailable);

    if (addresses.length === 0) {
      showToast('Please add an address first', 'error');
      close();
      navigateTo('#/profile');
      return;
    }

    addressEl.innerHTML = addresses
      .map((a) => `<option value="${a.id}">${a.label || 'Address'} • ${a.addressLine}, ${a.city}</option>`)
      .join('');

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

  overlay.querySelector('#checkout-place')?.addEventListener('click', async () => {
    const addressId = addressEl.value;
    const paymentMethodId = paymentEl.value || undefined;
    const deliverySlotId = slotEl.value || undefined;

    try {
      const result = await api.orders.create({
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

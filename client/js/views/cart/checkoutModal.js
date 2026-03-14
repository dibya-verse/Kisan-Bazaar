import { api } from '../../api.js';
import { showToast } from '../../modal.js';
import { icons } from '../../utils/icons.js';

function slotLabel(slot) {
  const date = new Date(slot.slotDate);
  const day = Number.isNaN(date.getTime())
    ? 'Today'
    : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return `${day} • ${slot.startTime}–${slot.endTime}`;
}

export async function openCheckoutModal({ cart, onPlaced }) {
  // Lock page scroll
  document.body.style.overflow = 'hidden';

  const overlay = document.createElement('div');
  overlay.className = 'kb-co-overlay';
  overlay.innerHTML = `
    <div class="kb-co-sheet" role="dialog" aria-modal="true" aria-label="Checkout">

      <!-- Header -->
      <div class="kb-co-header">
        <div>
          <h3 class="kb-co-title">Checkout</h3>
          <p class="kb-co-subtitle">${(cart?.items?.length || 0)} item(s) · ₹${cart?.billDetails?.billTotal || 0} payable</p>
        </div>
        <button type="button" class="kb-co-close" aria-label="Close">${icons.x}</button>
      </div>

      <!-- Scrollable body -->
      <div class="kb-co-body">

        <!-- Order type tabs -->
        <section class="kb-co-section">
          <p class="kb-co-label">Fulfilment</p>
          <div class="kb-co-tabs" id="co-type-tabs">
            <button type="button" class="kb-co-tab active" data-type="delivery"><span class="kb-co-tab-icon">${icons.mapPin}</span> Delivery</button>
            <button type="button" class="kb-co-tab" data-type="pickup"><span class="kb-co-tab-icon">${icons.box}</span> Store Pickup</button>
          </div>
        </section>

        <!-- Delivery details (hidden for pickup) -->
        <div id="co-delivery-panel">

          <!-- Delivery address -->
          <section class="kb-co-section">
            <div class="kb-co-label-row">
              <p class="kb-co-label">Delivery Address</p>
              <button type="button" id="co-addr-toggle" class="kb-co-link">Use saved ▾</button>
            </div>

            <!-- Saved address quick-pick (initially hidden) -->
            <div id="co-saved-addr-wrap" class="hidden">
              <select id="co-saved-addr" class="kb-co-select"></select>
              <button type="button" id="co-use-saved" class="kb-co-btn-sm mt-2">Use this address</button>
            </div>

            <!-- Inline address form -->
            <form id="co-addr-form" class="kb-co-addr-grid" autocomplete="on" novalidate>
              <div class="kb-co-field-full">
                <label class="kb-co-field-label">Full Name *</label>
                <input name="fullName" id="co-fname" type="text" class="kb-co-input" placeholder="e.g. Ravi Kumar" required autocomplete="name" />
              </div>
              <div>
                <label class="kb-co-field-label">Mobile Number *</label>
                <input name="phoneNumber" id="co-phone" type="tel" class="kb-co-input" placeholder="10-digit number" maxlength="15" inputmode="numeric" required autocomplete="tel" />
              </div>
              <div>
                <label class="kb-co-field-label">Pincode *</label>
                <input name="pincode" id="co-pincode" type="text" class="kb-co-input" placeholder="e.g. 751001" maxlength="6" inputmode="numeric" required />
              </div>
              <div class="kb-co-field-full">
                <label class="kb-co-field-label">House / Flat / Floor *</label>
                <input name="houseNumber" id="co-house" type="text" class="kb-co-input" placeholder="Flat 4B, 2nd Floor" required />
              </div>
              <div class="kb-co-field-full">
                <label class="kb-co-field-label">Area / Street / Sector *</label>
                <input name="addressLine" id="co-area" type="text" class="kb-co-input" placeholder="MG Road, Bhubaneswar" required />
              </div>
              <div>
                <label class="kb-co-field-label">Landmark</label>
                <input name="landmark" id="co-landmark" type="text" class="kb-co-input" placeholder="Near Apollo Hospital" />
              </div>
              <div>
                <label class="kb-co-field-label">City *</label>
                <input name="city" id="co-city" type="text" class="kb-co-input" placeholder="Bhubaneswar" required />
              </div>
              <input type="hidden" name="state" value="Odisha" />
              <input type="hidden" name="label" value="Home" />
              <div class="kb-co-field-full">
                <label class="kb-co-field-check">
                  <input type="checkbox" name="saveAddress" id="co-save-addr" class="accent-green-600" />
                  Save this address for future orders
                </label>
              </div>
            </form>
          </section>

          <!-- Delivery slot -->
          <section class="kb-co-section" id="co-slot-section">
            <p class="kb-co-label">Delivery Slot</p>
            <div id="co-slot-chips" class="kb-co-chips"></div>
          </section>

        </div><!-- /co-delivery-panel -->

        <!-- Payment method -->
        <section class="kb-co-section">
          <p class="kb-co-label">Payment</p>
          <div id="co-payment-chips" class="kb-co-chips">
            <button type="button" class="kb-co-chip active" data-pay=""><span class="kb-co-chip-icon">${icons.creditCard}</span> Cash on Delivery</button>
          </div>
        </section>

        <!-- Bill summary -->
        <section class="kb-co-section kb-co-bill">
          <div class="kb-co-bill-row">
            <span>Items total</span>
            <span>₹${cart?.billDetails?.itemTotal ?? cart?.totalAmount ?? 0}</span>
          </div>
          <div class="kb-co-bill-row" id="co-delivery-row">
            <span>Delivery fee</span>
            <span id="co-delivery-fee" class="text-green-600 font-bold">FREE</span>
          </div>
          ${
            (cart?.billDetails?.couponDiscount ?? 0) > 0
              ? `<div class="kb-co-bill-row text-green-600"><span>Coupon (${cart?.couponCode || ''})</span><span>−₹${cart?.billDetails?.couponDiscount ?? 0}</span></div>`
              : ''
          }
          <div class="kb-co-bill-row kb-co-bill-total">
            <span>Total payable</span>
            <span id="co-bill-total">₹${cart?.billDetails?.billTotal ?? 0}</span>
          </div>
        </section>

      </div><!-- /kb-co-body -->

      <!-- Sticky footer CTA -->
      <div class="kb-co-footer">
        <div class="kb-co-footer-meta">
          <span class="kb-co-footer-total" id="co-footer-total">₹${cart?.billDetails?.billTotal ?? 0}</span>
          <span class="kb-co-footer-items">${cart?.items?.length || 0} item(s)</span>
        </div>
        <button type="button" id="co-place-btn" class="kb-co-place-btn">Place Order →</button>
      </div>

    </div>
  `;

  document.body.appendChild(overlay);

  // ── helpers ──────────────────────────────────────────────────────────────
  const close = () => {
    overlay.remove();
    document.body.style.overflow = '';
  };

  overlay.querySelector('.kb-co-close')?.addEventListener('click', close);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });

  // ── order type toggle ─────────────────────────────────────────────────────
  let orderType = 'delivery';
  const deliveryPanel = overlay.querySelector('#co-delivery-panel');
  const itemTotal = Number(cart?.billDetails?.itemTotal ?? 0);
  const handling = Number(cart?.billDetails?.handlingCharge ?? 0);
  const deliveryFee = Number(cart?.billDetails?.deliveryCharge ?? 0);
  const couponDiscount = Number(cart?.billDetails?.couponDiscount ?? 0);

  function updateCheckoutBill() {
    const delivery = orderType === 'pickup' ? 0 : deliveryFee;
    const total = Math.max(0, itemTotal + handling + delivery - couponDiscount);
    const feeEl = overlay.querySelector('#co-delivery-fee');
    const totalEl = overlay.querySelector('#co-bill-total');
    const footerTotalEl = overlay.querySelector('#co-footer-total');
    if (feeEl) feeEl.textContent = orderType === 'pickup' ? '₹0' : (deliveryFee > 0 ? `₹${deliveryFee.toFixed(2)}` : 'FREE');
    if (totalEl) totalEl.textContent = `₹${total.toFixed(2)}`;
    if (footerTotalEl) footerTotalEl.textContent = `₹${total.toFixed(2)}`;
  }

  overlay.querySelectorAll('.kb-co-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      overlay.querySelectorAll('.kb-co-tab').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      orderType = btn.dataset.type;
      if (deliveryPanel) deliveryPanel.style.display = orderType === 'delivery' ? '' : 'none';
      updateCheckoutBill();
    });
  });

  // ── saved address toggle ──────────────────────────────────────────────────
  const savedWrap = overlay.querySelector('#co-saved-addr-wrap');
  const savedSelect = overlay.querySelector('#co-saved-addr');
  const addrToggle = overlay.querySelector('#co-addr-toggle');
  const addrForm = overlay.querySelector('#co-addr-form');
  let savedAddresses = [];
  let selectedSlotId = null;
  let selectedPaymentId = '';

  addrToggle?.addEventListener('click', () => {
    const showing = !savedWrap.classList.contains('hidden');
    savedWrap.classList.toggle('hidden', showing);
    addrToggle.textContent = showing ? 'Use saved ▾' : 'Hide saved ▴';
  });

  overlay.querySelector('#co-use-saved')?.addEventListener('click', () => {
    const addr = savedAddresses.find((a) => a.id === savedSelect?.value) || savedAddresses[0];
    if (!addr) return;
    const set = (id, val) => { const el = overlay.querySelector(id); if (el) el.value = val || ''; };
    set('#co-fname', addr.fullName);
    set('#co-phone', addr.phoneNumber);
    set('#co-house', addr.houseNumber);
    set('#co-area', addr.addressLine);
    set('#co-landmark', addr.landmark);
    set('#co-city', addr.city);
    set('#co-pincode', addr.pincode);
    savedWrap.classList.add('hidden');
    addrToggle.textContent = 'Use saved ▾';
    showToast('Address filled from saved addresses');
  });

  // ── payment chips ─────────────────────────────────────────────────────────
  function buildPaymentChips(payments = []) {
    const chipWrap = overlay.querySelector('#co-payment-chips');
    const codLabel = `<span class="kb-co-chip-icon inline-flex [&_svg]:w-4 [&_svg]:h-4">${icons.creditCard}</span> Cash on Delivery`;
    const extras = payments.map((p) => {
      const label = p.type === 'upi'
        ? `<span class="kb-co-chip-icon inline-flex [&_svg]:w-4 [&_svg]:h-4">${icons.creditCard}</span> UPI · ${p.upiId || p.provider || 'Saved'}`
        : `<span class="kb-co-chip-icon inline-flex [&_svg]:w-4 [&_svg]:h-4">${icons.creditCard}</span> Card ·••• ${p.last4 || (p.provider || '')}`;
      return `<button type="button" class="kb-co-chip" data-pay="${p.id}">${label}</button>`;
    }).join('');
    chipWrap.innerHTML = `<button type="button" class="kb-co-chip active" data-pay="">${codLabel}</button>${extras}`;
    chipWrap.querySelectorAll('.kb-co-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        chipWrap.querySelectorAll('.kb-co-chip').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        selectedPaymentId = btn.dataset.pay;
      });
    });
  }

  // ── slot chips ────────────────────────────────────────────────────────────
  function buildSlotChips(slots = []) {
    const chipWrap = overlay.querySelector('#co-slot-chips');
    if (!slots.length) {
      chipWrap.innerHTML = '<span class="kb-co-chip-empty">Immediate delivery (no slots)</span>';
      return;
    }
    chipWrap.innerHTML = slots.map((s, i) =>
      `<button type="button" class="kb-co-chip${i === 0 ? ' active' : ''}" data-slot="${s.id}">${slotLabel(s)}</button>`
    ).join('');
    if (slots[0]) selectedSlotId = slots[0].id;
    chipWrap.querySelectorAll('.kb-co-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        chipWrap.querySelectorAll('.kb-co-chip').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        selectedSlotId = btn.dataset.slot;
      });
    });
  }

  // ── load data async ───────────────────────────────────────────────────────
  try {
    const [addressesRes, paymentsRes, slotsRes] = await Promise.all([
      api.profile.addresses.list(),
      api.profile.payments.list(),
      api.orders.slots({}),
    ]);

    savedAddresses = addressesRes?.data || [];
    const payments  = paymentsRes?.data  || [];
    const slots     = (slotsRes?.data   || []).filter((s) => s.isAvailable);

    // Pre-fill saved address if one exists
    if (savedAddresses.length > 0) {
      const def = savedAddresses.find((a) => a.isDefault) || savedAddresses[0];
      [
        ['#co-fname', def.fullName],
        ['#co-phone', def.phoneNumber],
        ['#co-house', def.houseNumber],
        ['#co-area', def.addressLine],
        ['#co-landmark', def.landmark],
        ['#co-city', def.city],
        ['#co-pincode', def.pincode],
      ].forEach(([sel, val]) => {
        const el = overlay.querySelector(sel);
        if (el && val) el.value = val;
      });
    }

    // Populate saved address select
    if (savedSelect) {
      savedSelect.innerHTML = savedAddresses.length
        ? savedAddresses.map((a) => `<option value="${a.id}">${a.label || 'Address'} · ${a.addressLine}, ${a.city}</option>`).join('')
        : '<option value="">No saved addresses</option>';
    }

    buildPaymentChips(payments);
    buildSlotChips(slots);

    updateCheckoutBill();

  } catch (e) {
    showToast('Could not load checkout details. Please retry.', 'error');
    close();
    return;
  }

  // ── place order ───────────────────────────────────────────────────────────
  const placeBtn = overlay.querySelector('#co-place-btn');
  placeBtn?.addEventListener('click', async () => {
    const form = overlay.querySelector('#co-addr-form');
    const deliveryDetails = orderType === 'delivery' ? {
      fullName:    overlay.querySelector('#co-fname')?.value.trim(),
      phoneNumber: overlay.querySelector('#co-phone')?.value.trim(),
      houseNumber: overlay.querySelector('#co-house')?.value.trim(),
      addressLine: overlay.querySelector('#co-area')?.value.trim(),
      landmark:    overlay.querySelector('#co-landmark')?.value.trim() || null,
      city:        overlay.querySelector('#co-city')?.value.trim(),
      state:       'Odisha',
      pincode:     overlay.querySelector('#co-pincode')?.value.trim(),
    } : null;

    // Validate delivery fields
    if (orderType === 'delivery') {
      const required = ['fullName', 'phoneNumber', 'houseNumber', 'addressLine', 'city', 'pincode'];
      for (const key of required) {
        if (!deliveryDetails[key]) {
          showToast('Please fill all required delivery fields (*).', 'error');
          const el = overlay.querySelector(`[name="${key}" i]`) || overlay.querySelector(`#co-${key.replace('Number', '').replace('Line', '').toLowerCase()}`);
          el?.focus();
          return;
        }
      }
    }

    placeBtn.disabled = true;
    placeBtn.textContent = 'Placing…';

    try {
      let addressId = orderType === 'delivery' ? (savedSelect?.value || null) : null;
      const saveAddr = overlay.querySelector('#co-save-addr')?.checked;
      if (orderType === 'delivery' && saveAddr) {
        try {
          const saved = await api.profile.addresses.add({
            label: 'Home',
            ...deliveryDetails,
            isDefault: savedAddresses.length === 0,
          });
          addressId = saved?.data?.id;
        } catch (_) { /* non-fatal */ }
      }

      const result = await api.orders.create({
        orderType,
        deliveryDetails: orderType === 'delivery' ? deliveryDetails : undefined,
        addressId: addressId || undefined,
        paymentMethodId: selectedPaymentId || undefined,
        deliverySlotId: orderType === 'delivery' ? selectedSlotId || undefined : undefined,
        couponCode: cart?.couponCode || undefined,
      });

      showToast('🎉 Order placed successfully!');
      close();
      if (onPlaced) onPlaced(result?.data);
    } catch (e) {
      showToast(e.message || 'Failed to place order. Please retry.', 'error');
      placeBtn.disabled = false;
      placeBtn.textContent = 'Place Order →';
    }
  });
}

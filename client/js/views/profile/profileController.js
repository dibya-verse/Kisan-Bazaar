import { api } from '../../api.js';
import { navigateTo } from '../../router.js';
import { showToast } from '../../modal.js';
import { requireAuth } from '../../hooks/session.js';
import { getProfileLayout } from './profileLayout.js';
import {
  getSecurityTemplate,
  getOverviewTemplate,
  getAddressesTemplate,
  getAddressCardTemplate,
  getAddressFormTemplate,
  getPaymentsTemplate,
  getPaymentCardTemplate,
  getPaymentFormTemplate,
} from './profileTemplates.js';

let currentSection = 'overview';

export function initProfileController(container, ctx) {
  const user = requireAuth({ fallbackPath: '#/login-consumer' });
  if (!user) return;

  container.innerHTML = getProfileLayout(user);

  container.querySelectorAll('.profile-nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentSection = btn.dataset.section;
      updateView(container);
    });
  });

  container.querySelector('#logout-btn')?.addEventListener('click', () => {
    api.logout();
    navigateTo('#/browse');
  });

  updateView(container);
}

function updateView(container) {
  const content = container.querySelector('#profile-dynamic-content');
  const user = api.getStoredUser();
  if (!user) return;
  const canSeeAddressesPayments = user.role === 'consumer';

  container.querySelectorAll('.profile-nav-btn').forEach((btn) => {
    const isActive = btn.dataset.section === currentSection;
    btn.classList.toggle('bg-gray-900', isActive);
    btn.classList.toggle('text-white', isActive);
    btn.classList.toggle('text-gray-400', !isActive);
    btn.classList.toggle('hover:bg-gray-50', !isActive);
    btn.classList.toggle('hover:text-gray-900', !isActive);
  });

  if (currentSection === 'overview') {
    content.innerHTML = getOverviewTemplate(user);
    return;
  }

  if (currentSection === 'security') {
    content.innerHTML = getSecurityTemplate(user);
    const form = content.querySelector('#change-pw-form');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const body = Object.fromEntries(fd);
        const confirmEl = content.querySelector('#confirm-pw');
        if (body.newPassword !== (confirmEl?.value ?? '')) {
          showToast('Passwords do not match', 'error');
          return;
        }
        try {
          await api.auth.changePassword(body);
          showToast('Password changed successfully');
          e.target.reset();
        } catch (err) {
          showToast(err?.message || 'Password change failed', 'error');
        }
      });
    }
    return;
  }

  if (currentSection === 'addresses' && canSeeAddressesPayments) {
    content.innerHTML = getAddressesTemplate();
    bindAddressesSection(container);
    return;
  }

  if (currentSection === 'payments' && canSeeAddressesPayments) {
    content.innerHTML = getPaymentsTemplate();
    bindPaymentsSection(container);
    return;
  }

  content.innerHTML = getOverviewTemplate(user);
}

async function loadAddresses(container) {
  const listEl = container.querySelector('#profile-addresses-list');
  if (!listEl) return;
  try {
    const { data } = await api.profile.addresses.list();
    const addresses = data || [];
    if (addresses.length === 0) {
      listEl.innerHTML = '<p class="text-gray-500 font-bold text-sm py-8">No addresses yet. Add one to use at checkout.</p>';
    } else {
      listEl.innerHTML = addresses.map((addr) => getAddressCardTemplate(addr)).join('');
      bindAddressCardActions(container, addresses);
    }
  } catch (e) {
    listEl.innerHTML = '<p class="text-red-500 font-bold text-sm py-8">Could not load addresses.</p>';
  }
}

function bindAddressCardActions(container, addresses) {
  const listEl = container.querySelector('#profile-addresses-list');
  if (!listEl) return;
  listEl.querySelectorAll('.profile-addr-default').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const card = btn.closest('.profile-address-card');
      const id = card?.dataset?.id;
      if (!id) return;
      try {
        await api.profile.addresses.update(id, { isDefault: true });
        showToast('Default address updated');
        loadAddresses(container);
      } catch (e) {
        showToast(e?.message || 'Failed to update', 'error');
      }
    });
  });
  listEl.querySelectorAll('.profile-addr-edit').forEach((btn) => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.profile-address-card');
      const id = card?.dataset?.id;
      const addr = addresses.find((a) => a.id === id);
      if (!addr) return;
      showAddressForm(container, addr);
    });
  });
  listEl.querySelectorAll('.profile-addr-delete').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const card = btn.closest('.profile-address-card');
      const id = card?.dataset?.id;
      if (!id || !confirm('Remove this address?')) return;
      try {
        await api.profile.addresses.remove(id);
        showToast('Address removed');
        loadAddresses(container);
      } catch (e) {
        showToast(e?.message || 'Failed to remove', 'error');
      }
    });
  });
}

function showAddressForm(container, addr = null) {
  const wrap = container.querySelector('#profile-address-form-wrap');
  const listEl = container.querySelector('#profile-addresses-list');
  if (!wrap || !listEl) return;
  wrap.classList.remove('hidden');
  wrap.innerHTML = getAddressFormTemplate(addr);
  listEl.classList.add('hidden');

  const form = wrap.querySelector('#profile-address-form');
  const cancelBtn = wrap.querySelector('#profile-address-form-cancel');
  const phoneInput = wrap.querySelector('input[name="phoneNumber"]');
  if (phoneInput) {
    phoneInput.addEventListener('input', (e) => {
      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
    });
  }

  cancelBtn?.addEventListener('click', () => {
    wrap.classList.add('hidden');
    wrap.innerHTML = '';
    listEl.classList.remove('hidden');
    loadAddresses(container);
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const id = fd.get('id');
    const body = {
      label: fd.get('label') || 'Home',
      fullName: fd.get('fullName'),
      phoneNumber: fd.get('phoneNumber'),
      addressLine: fd.get('addressLine'),
      houseNumber: fd.get('houseNumber') || null,
      floor: fd.get('floor') || null,
      city: fd.get('city'),
      state: fd.get('state'),
      pincode: fd.get('pincode'),
      isDefault: form.querySelector('#addr-is-default')?.checked ?? false,
    };
    try {
      if (id) {
        await api.profile.addresses.update(id, body);
        showToast('Address updated');
      } else {
        await api.profile.addresses.add(body);
        showToast('Address added');
      }
      wrap.classList.add('hidden');
      wrap.innerHTML = '';
      listEl.classList.remove('hidden');
      loadAddresses(container);
    } catch (err) {
      showToast(err?.message || 'Failed to save address', 'error');
    }
  });
}

function bindAddressesSection(container) {
  loadAddresses(container);
  container.querySelector('#profile-add-address')?.addEventListener('click', () => {
    showAddressForm(container, null);
  });
}

async function loadPayments(container) {
  const listEl = container.querySelector('#profile-payments-list');
  if (!listEl) return;
  try {
    const { data } = await api.profile.payments.list();
    const payments = data || [];
    if (payments.length === 0) {
      listEl.innerHTML = '<p class="text-gray-500 font-bold text-sm py-8">No payment methods yet. Add one for faster checkout.</p>';
    } else {
      listEl.innerHTML = payments.map((pm) => getPaymentCardTemplate(pm)).join('');
      bindPaymentCardActions(container, payments);
    }
  } catch (e) {
    listEl.innerHTML = '<p class="text-red-500 font-bold text-sm py-8">Could not load payment methods.</p>';
  }
}

function bindPaymentCardActions(container, payments) {
  const listEl = container.querySelector('#profile-payments-list');
  if (!listEl) return;
  listEl.querySelectorAll('.profile-pm-default').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const card = btn.closest('.profile-payment-card');
      const id = card?.dataset?.id;
      if (!id) return;
      try {
        await api.profile.payments.update(id, { isDefault: true });
        showToast('Default payment updated');
        loadPayments(container);
      } catch (e) {
        showToast(e?.message || 'Failed to update', 'error');
      }
    });
  });
  listEl.querySelectorAll('.profile-pm-delete').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const card = btn.closest('.profile-payment-card');
      const id = card?.dataset?.id;
      if (!id || !confirm('Remove this payment method?')) return;
      try {
        await api.profile.payments.remove(id);
        showToast('Payment method removed');
        loadPayments(container);
      } catch (e) {
        showToast(e?.message || 'Failed to remove', 'error');
      }
    });
  });
}

function showPaymentForm(container) {
  const wrap = container.querySelector('#profile-payment-form-wrap');
  const listEl = container.querySelector('#profile-payments-list');
  if (!wrap || !listEl) return;
  wrap.classList.remove('hidden');
  wrap.innerHTML = getPaymentFormTemplate();
  listEl.classList.add('hidden');

  const form = wrap.querySelector('#profile-payment-form');
  const cancelBtn = wrap.querySelector('#profile-payment-form-cancel');
  const typeSelect = wrap.querySelector('#payment-type');
  const upiFields = wrap.querySelector('#payment-upi-fields');
  const cardFields = wrap.querySelector('#payment-card-fields');

  function togglePaymentFields() {
    const isCard = typeSelect?.value === 'card';
    if (upiFields) upiFields.classList.toggle('hidden', isCard);
    if (cardFields) cardFields.classList.toggle('hidden', !isCard);
  }
  typeSelect?.addEventListener('change', togglePaymentFields);
  togglePaymentFields();

  cancelBtn?.addEventListener('click', () => {
    wrap.classList.add('hidden');
    wrap.innerHTML = '';
    listEl.classList.remove('hidden');
    loadPayments(container);
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const type = fd.get('type');
    const body = {
      type,
      isDefault: form.querySelector('#pm-is-default')?.checked ?? false,
    };
    if (type === 'upi') {
      body.upiId = fd.get('upiId')?.trim();
      if (!body.upiId) {
        showToast('Enter UPI ID', 'error');
        return;
      }
    } else {
      const last4 = fd.get('last4')?.replace(/\D/g, '').slice(0, 4);
      if (last4?.length !== 4) {
        showToast('Enter last 4 digits of card', 'error');
        return;
      }
      body.last4 = last4;
      body.provider = fd.get('provider')?.trim() || null;
    }
    try {
      await api.profile.payments.add(body);
      showToast('Payment method added');
      wrap.classList.add('hidden');
      wrap.innerHTML = '';
      listEl.classList.remove('hidden');
      loadPayments(container);
    } catch (err) {
      showToast(err?.message || 'Failed to add payment method', 'error');
    }
  });
}

function bindPaymentsSection(container) {
  loadPayments(container);
  container.querySelector('#profile-add-payment')?.addEventListener('click', () => {
    showPaymentForm(container);
  });
}

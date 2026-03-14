import { api } from '../../api.js';
import { showModal, showToast } from '../../modal.js';
import { navigateTo } from '../../router.js';
import { requireAuth } from '../../hooks/session.js';
import { runSafe } from '../../hooks/asyncAction.js';
import {
  renderOrdersRows,
  renderCategoryCards,
  renderProductsRows,
  renderUnassignedRows,
  renderReturnRows,
} from '../admin/renderers.js';
import { getAdminDashboardLayout } from './adminDashboardLayout.js';
import {
  getNoUnassignedQueueTemplate,
  getNoReturnsQueueTemplate,
  getVoucherFormTemplate,
  getVoucherTableRows,
} from './adminDashboardTemplates.js';

let currentTab = 'overview';

export async function initAdminDashboardController(container) {
  const user = requireAuth({ roles: ['admin'] });
  if (!user) return;

  container.innerHTML = getAdminDashboardLayout();

  container.querySelector('#dash-logout').addEventListener('click', () => {
    api.logout();
    navigateTo('#/login');
  });

  container.querySelector('#admin-refresh-dashboard')?.addEventListener('click', async () => {
    await loadData(container);
    showToast('Dashboard refreshed');
  });

  // Tab switching
  container.querySelectorAll('.dash-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.getAttribute('data-tab');
      if (!tab) return;
      currentTab = tab;
      container.querySelectorAll('.dash-panel').forEach((p) => {
        p.classList.toggle('hidden', p.getAttribute('data-panel') !== tab);
      });
      container.querySelectorAll('.dash-tab-btn').forEach((b) => {
        const isActive = b.getAttribute('data-tab') === tab;
        b.classList.toggle('active', isActive);
        b.classList.toggle('bg-gray-900', isActive);
        b.classList.toggle('text-white', isActive);
        b.classList.toggle('text-gray-400', !isActive);
      });
      if (tab === 'vouchers') loadVouchers(container);
    });
  });

  // Platform vouchers: Create button
  container.querySelector('#admin-voucher-create')?.addEventListener('click', () => {
    openVoucherModal(container, null);
  });

  await loadData(container);
}

async function loadData(container) {
  const loaded = await runSafe(async () => {
    const [stats, categories, products, orders, returnsRes] = await Promise.all([
      api.dashboard.adminStats(),
      api.categories.list(),
      api.products.list({ limit: 100 }),
      api.orders.list({ limit: 50 }),
      api.returns.list({ status: 'requested' }),
    ]);

    const recentOrders = orders.data || [];
    const unassigned = recentOrders.filter((o) => ['accepted', 'dispatched'].includes(o.status) && !o.assignment).slice(0, 8);

    renderStats(container, stats.data);
    renderOrdersTable(container, stats.data.recentOrders || recentOrders);
    renderCategoriesGrid(container, categories.data);
    renderProductsTable(container, products.data);
    renderUnassignedQueue(container, unassigned);
    renderReturnsQueue(container, returnsRes.data || []);

    return true;
  }, { errorMessage: 'Failed to load admin data' });

  if (!loaded) return;

  const syncEl = container.querySelector('#admin-last-sync');
  if (syncEl) {
    const now = new Date();
    syncEl.textContent = `Last sync: ${now.toLocaleTimeString()}`;
  }

  container.querySelectorAll('.admin-return-approve').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-id');
      const approved = await runSafe(async () => {
        await api.returns.updateStatus(id, 'approved');
        return true;
      }, { errorMessage: 'Action failed' });

      if (!approved) return;

      showToast('Return approved');
      await loadData(container);
    });
  });
}

function renderStats(container, stats = {}) {
  container.querySelector('#stat-revenue').textContent = `₹${(stats.totalSales || 0).toLocaleString()}`;
  container.querySelector('#stat-orders').textContent = stats.orders || 0;
  container.querySelector('#stat-products').textContent = stats.products || 0;
}

function renderOrdersTable(container, orders = []) {
  const tbody = container.querySelector('#orders-tbody');
  if (!tbody) return;
  tbody.innerHTML = renderOrdersRows(orders);
}

function renderCategoriesGrid(container, categories = []) {
  const grid = container.querySelector('#categories-grid');
  if (!grid) return;
  grid.innerHTML = renderCategoryCards(categories);
}

function renderProductsTable(container, products = []) {
  const tbody = container.querySelector('#products-tbody');
  if (!tbody) return;
  tbody.innerHTML = renderProductsRows(products);
}

function renderUnassignedQueue(container, orders = []) {
  const tbody = container.querySelector('#unassigned-tbody');
  if (!tbody) return;
  tbody.innerHTML = orders.length
  ? renderUnassignedRows(orders)
  : getNoUnassignedQueueTemplate();
}

function renderReturnsQueue(container, returns = []) {
  const tbody = container.querySelector('#returns-tbody');
  if (!tbody) return;
  tbody.innerHTML = returns.length
  ? renderReturnRows(returns)
  : getNoReturnsQueueTemplate();
}

async function loadVouchers(container) {
  const res = await runSafe(() => api.coupons.list({ limit: 100 }), { errorMessage: 'Failed to load vouchers' });
  if (!res || !res.success) return;
  const all = res.data || [];
  const platformVouchers = all.filter((v) => !v.farmerId);
  const tbody = container.querySelector('#admin-vouchers-tbody');
  if (tbody) tbody.innerHTML = getVoucherTableRows(platformVouchers);
  bindVoucherActions(container);
}

function bindVoucherActions(container) {
  const panel = container.querySelector('#admin-panel-vouchers');
  if (!panel) return;
  panel.querySelectorAll('.voucher-edit').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-id');
      const res = await api.coupons.get(id);
      if (res && res.success && res.data) openVoucherModal(container, res.data);
    });
  });
  panel.querySelectorAll('.voucher-deactivate').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-id');
      const active = btn.getAttribute('data-active') === 'true';
      const ok = await runSafe(() => api.coupons.update(id, { isActive: !active }), { errorMessage: 'Update failed' });
      if (ok) {
        showToast(active ? 'Voucher deactivated' : 'Voucher activated');
        loadVouchers(container);
      }
    });
  });
  panel.querySelectorAll('.voucher-delete').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-id');
      showModal({
        title: 'Delete voucher',
        body: 'This cannot be undone. Delete this voucher?',
        danger: true,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        onConfirm: async () => {
          const ok = await runSafe(() => api.coupons.delete(id), { errorMessage: 'Delete failed' });
          if (ok) {
            showToast('Voucher deleted');
            loadVouchers(container);
          }
        },
      });
    });
  });
}

function openVoucherModal(container, coupon) {
  const isEdit = !!coupon;
  showModal({
    title: isEdit ? 'Edit voucher' : 'Create platform voucher',
    body: getVoucherFormTemplate(coupon),
    confirmText: isEdit ? 'Save' : 'Create',
    cancelText: 'Cancel',
    onConfirm: async () => {
      const overlay = document.querySelector('.modal-overlay');
      const form = overlay && overlay.querySelector('#admin-voucher-form');
      if (!form) return;
      const code = form.code.value.trim().toUpperCase();
      const type = form.type.value;
      const value = parseFloat(form.value.value);
      const minOrderAmount = form.minOrderAmount.value ? parseFloat(form.minOrderAmount.value) : null;
      const maxUses = form.maxUses.value ? parseInt(form.maxUses.value, 10) : null;
      const validFrom = form.validFrom.value ? new Date(form.validFrom.value).toISOString() : new Date().toISOString();
      const validTo = form.validTo.value ? new Date(form.validTo.value).toISOString() : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      const isActive = form.isActive ? form.isActive.checked : true;
      if (isEdit) {
        const ok = await runSafe(
          () => api.coupons.update(coupon.id, { type, value, minOrderAmount, maxUses, validFrom, validTo, isActive }),
          { errorMessage: 'Update failed' }
        );
        if (ok) {
          showToast('Voucher updated');
          loadVouchers(container);
        }
      } else {
        const ok = await runSafe(
          () => api.coupons.create({ code, type, value, minOrderAmount, maxUses, validFrom, validTo }),
          { errorMessage: 'Create failed' }
        );
        if (ok) {
          showToast('Voucher created');
          loadVouchers(container);
        }
      }
    },
  });
}

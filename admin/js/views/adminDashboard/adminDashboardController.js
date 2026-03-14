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
  getCategoryFormTemplate,
} from './adminDashboardTemplates.js';

let currentTab = 'overview';

export async function initAdminDashboardController(container) {
  const user = requireAuth({ roles: ['admin'] });
  if (!user) return;

  container.innerHTML = getAdminDashboardLayout();

  const initialEl = container.querySelector('#admin-user-initial');
  const nameEl = container.querySelector('#admin-user-name');
  if (initialEl && user?.firstName) initialEl.textContent = user.firstName[0].toUpperCase();
  if (nameEl) nameEl.textContent = [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim() || 'Admin';

  container.querySelector('#dash-logout').addEventListener('click', () => {
    api.logout();
    navigateTo('#/login');
  });

  container.querySelector('#admin-refresh-dashboard')?.addEventListener('click', async () => {
    await loadData(container);
    showToast('Dashboard refreshed');
  });

  container.querySelector('#admin-refresh-orders')?.addEventListener('click', async () => {
    await loadData(container);
    showToast('Orders refreshed');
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
      if (tab === 'fees') loadFees(container);
    });
  });

  container.querySelector('#admin-fees-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const body = {
      handlingCharge: Number(form.handlingCharge?.value) ?? 0,
      deliveryCharge: Number(form.deliveryCharge?.value) ?? 0,
      deliveryFreeAboveAmount: Number(form.deliveryFreeAboveAmount?.value) ?? 500,
    };
    const ok = await runSafe(async () => {
      await api.config.updateFees(body);
      return true;
    }, { errorMessage: 'Failed to save fees' });
    if (ok) showToast('Platform fees updated');
  });

  // Platform vouchers: Create button
  container.querySelector('#admin-voucher-create')?.addEventListener('click', () => {
    openVoucherModal(container, null);
  });

  await loadData(container);
}

async function loadFees(container) {
  const res = await runSafe(() => api.config.getFees(), { errorMessage: 'Failed to load fees' });
  if (!res?.data) return;
  const d = res.data;
  const handling = container.querySelector('#fee-handling');
  const delivery = container.querySelector('#fee-delivery');
  const freeAbove = container.querySelector('#fee-free-above');
  if (handling) handling.value = d.handlingCharge ?? 0;
  if (delivery) delivery.value = d.deliveryCharge ?? 0;
  if (freeAbove) freeAbove.value = d.deliveryFreeAboveAmount ?? 500;
}

async function loadData(container) {
  const results = await Promise.allSettled([
    api.dashboard.adminStats(),
    api.categories.list(),
    api.products.list({ limit: 100 }),
    api.orders.list({ limit: 50 }),
    api.returns.list({ status: 'requested' }),
  ]);
  const [statsRes, categoriesRes, productsRes, ordersRes, returnsRes] = results;

  const stats = statsRes.status === 'fulfilled' && statsRes.value?.data ? statsRes.value.data : null;
  let categories = categoriesRes.status === 'fulfilled' && categoriesRes.value?.data ? categoriesRes.value.data : [];
  let products = productsRes.status === 'fulfilled' && productsRes.value?.data ? productsRes.value.data : [];
  let ordersList = ordersRes.status === 'fulfilled' && ordersRes.value?.data ? ordersRes.value.data : [];
  const returnsList = returnsRes.status === 'fulfilled' && returnsRes.value?.data ? returnsRes.value.data : [];

  // Sort orders by date (newest first)
  ordersList = [...ordersList].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  const recentOrders = stats?.recentOrders?.length ? [...stats.recentOrders].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)) : ordersList.slice(0, 10);
  const unassigned = ordersList.filter((o) => ['pending', 'accepted', 'dispatched'].includes(o.status) && !o.assignment).slice(0, 20);

  // Sort categories by name
  categories = [...categories].sort((a, b) => (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' }));
  // Sort products by category name then product name
  products = [...products].sort((a, b) => {
    const catA = (a.category?.name ?? a.categoryName ?? '').toString();
    const catB = (b.category?.name ?? b.categoryName ?? '').toString();
    if (catA !== catB) return catA.localeCompare(catB, undefined, { sensitivity: 'base' });
    return (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' });
  });

  renderStats(container, stats || {});
  renderOrdersTable(container, recentOrders);
  renderOrdersTableFull(container, ordersList);
  renderCategoriesGrid(container, categories);
  renderProductsTable(container, products);
  renderUnassignedQueue(container, unassigned);
  renderReturnsQueue(container, returnsList);

  const syncEl = container.querySelector('#admin-last-sync');
  if (syncEl) {
    const now = new Date();
    syncEl.textContent = `Last sync: ${now.toLocaleTimeString()}`;
  }

  bindCategoryActions(container);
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
  const rev = container.querySelector('#stat-revenue');
  const ord = container.querySelector('#stat-orders');
  const prod = container.querySelector('#stat-products');
  if (rev) rev.textContent = `₹${(stats.totalSales || 0).toLocaleString()}`;
  if (ord) ord.textContent = stats.orders ?? 0;
  if (prod) prod.textContent = stats.products ?? 0;
}

function renderOrdersTable(container, orders = []) {
  const tbody = container.querySelector('#orders-tbody');
  if (!tbody) return;
  tbody.innerHTML = renderOrdersRows(orders);
}

function renderOrdersTableFull(container, orders = []) {
  const tbody = container.querySelector('#orders-tbody-full');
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

function bindCategoryActions(container) {
  container.querySelector('#admin-add-category')?.addEventListener('click', () => openCategoryModal(container, null));
  container.querySelector('#admin-categories-manage')?.addEventListener('click', () => loadData(container));
}

function openCategoryModal(container, category) {
  const isEdit = !!category;
  showModal({
    title: isEdit ? 'Edit category' : 'Add category',
    body: getCategoryFormTemplate(category),
    confirmText: isEdit ? 'Save' : 'Create',
    cancelText: 'Cancel',
    onConfirm: async () => {
      const overlay = document.querySelector('.modal-overlay');
      const form = overlay && overlay.querySelector('#admin-category-form');
      if (!form) return;
      const name = form.name.value.trim();
      const slug = form.slug.value.trim().toLowerCase().replace(/\s+/g, '-');
      const description = form.description?.value?.trim() || null;
      if (!name || !slug) {
        showToast('Name and slug required', 'error');
        return;
      }
      const ok = await runSafe(async () => {
        if (isEdit) {
          await api.categories.update(category.id, { name, description });
        } else {
          await api.categories.create({ name, slug, description });
        }
        return true;
      }, { errorMessage: isEdit ? 'Update failed' : 'Create failed' });
      if (ok) {
        showToast(isEdit ? 'Category updated' : 'Category created');
        loadData(container);
      }
    },
  });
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

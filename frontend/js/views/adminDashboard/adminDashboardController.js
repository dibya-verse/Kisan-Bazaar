import { api } from '../../api.js';
import { showToast } from '../../modal.js';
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
import { getNoUnassignedQueueTemplate, getNoReturnsQueueTemplate } from './adminDashboardTemplates.js';

let currentTab = 'overview';

export async function initAdminDashboardController(container) {
  const user = requireAuth({ roles: ['admin'] });
  if (!user) return;

  container.innerHTML = getAdminDashboardLayout();

  container.querySelector('#dash-logout').addEventListener('click', () => {
    api.logout();
    navigateTo('#/login');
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

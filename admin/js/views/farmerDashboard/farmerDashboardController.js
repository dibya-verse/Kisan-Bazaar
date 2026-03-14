import { api, getImageSrc } from '../../api.js';
import { showModal, showToast } from '../../modal.js';
import { navigateTo } from '../../router.js';
import { icons } from '../../utils/icons.js';
import { requireAuth } from '../../hooks/session.js';
import { runSafe } from '../../hooks/asyncAction.js';
import { getFarmerDashboardLayout } from './farmerDashboardLayout.js';
import { getProductDialogTemplate, getFarmerOrderDetailTemplate } from './farmerDashboardTemplates.js';
import { getVoucherFormTemplate, getVoucherTableRows } from '../adminDashboard/adminDashboardTemplates.js';

let currentTab = 'overview';
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
const CROP_SIZE = 400; // square side for product thumb

function cropImageToSquare(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const size = Math.min(img.width, img.height, CROP_SIZE);
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const sx = (img.width - size) / 2;
      const sy = (img.height - size) / 2;
      ctx.drawImage(img, sx, sy, size, size, 0, 0, size, size);
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Crop failed'))),
        'image/jpeg',
        0.9
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };
    img.src = url;
  });
}

export async function initFarmerDashboardController(container) {
  const storedUser = requireAuth({ roles: ['farmer', 'admin'], fallbackPath: '#/' });
  if (!storedUser) {
    if (document.querySelector('#auth-required')) document.querySelector('#auth-required').classList.remove('hidden');
    return;
  }

  const userRes = await runSafe(() => api.auth.me(), {
    errorMessage: 'Failed to verify account session',
  });
  if (!userRes?.data) {
    if (document.querySelector('#auth-required')) document.querySelector('#auth-required').classList.remove('hidden');
    return;
  }
  const user = userRes.data;

  container.innerHTML = getFarmerDashboardLayout();

  const initialEl = container.querySelector('#user-initial');
  const nameEl = container.querySelector('#user-name');
  const greetingEl = container.querySelector('#greeting');
  const dateEl = container.querySelector('#greeting-date');
  const contentEl = container.querySelector('#dashboard-content');
  if (initialEl) initialEl.textContent = (user.firstName || 'F')[0].toUpperCase();
  if (nameEl) nameEl.textContent = [user.firstName, user.lastName].filter(Boolean).join(' ').trim() || 'Farmer';
  if (greetingEl) greetingEl.textContent = 'Hello, ' + (user.firstName || 'Farmer');
  if (dateEl) dateEl.textContent = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  if (contentEl) contentEl.classList.remove('hidden');

  const dataRes = await runSafe(() => Promise.all([
    api.orders.list({ limit: 50 }),
    api.dashboard.farmerStats(),
    api.products.list({ my: 'true', limit: 50 })
  ]), {
    errorMessage: 'Failed to load dashboard data',
  });
  
  if (!dataRes) return;
  const [ordersRes, statsRes, productsRes] = dataRes;

  const orders = ordersRes.data || [];
  const stats = statsRes.data || {};
  
  const badge = container.querySelector('#nav-orders-badge');
  if (badge) {
    badge.textContent = stats.pendingOrders || 0;
    badge.classList.toggle('invisible', (stats.pendingOrders || 0) === 0);
  }
  
  container.querySelector('#stat-earnings').textContent = '₹' + (stats.totalSales || 0).toLocaleString('en-IN');
  container.querySelector('#stat-orders-num').textContent = stats.orderCount || 0;
  container.querySelector('#stat-products-num').textContent = stats.products || 0;

  const products = productsRes.data || [];

  renderOrdersTable(container, orders.slice(0, 5), 'orders-tbody');
  renderOrdersTable(container, orders, 'orders-tbody-full');
  renderProductsList(container, products);
  
  // Setup Chart
  setupChart(container);

  // Bind side tabs
  container.querySelectorAll('.dash-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      switchTab(container, btn.dataset.tab);
      if (btn.dataset.tab === 'vouchers') loadFarmerVouchers(container);
    });
  });

  container.querySelector('#farmer-voucher-create')?.addEventListener('click', () => openFarmerVoucherModal(container, null));

  // Bind form triggers
  container.querySelectorAll('.add-product-trigger').forEach(btn => {
    btn.addEventListener('click', () => showProductDialog(container));
  });

  container.querySelector('.view-all-orders')?.addEventListener('click', () => switchTab(container, 'orders'));

  container.querySelector('#dash-logout')?.addEventListener('click', () => {
    api.logout();
    navigateTo('#/login');
  });

  container.querySelector('.dash-profile-link')?.addEventListener('click', () => {
    navigateTo('#/profile');
  });

  switchTab(container, currentTab);
}

function setupChart(container) {
  const ctxPrice = container.querySelector('#priceTrendChart');
  if (ctxPrice && window.Chart) {
    new Chart(ctxPrice, {
      type: 'line',
      data: {
        labels: ['Feb 1', 'Feb 8', 'Feb 15', 'Feb 22', 'Mar 1', 'Mar 8', 'Mar 12'],
        datasets: [{
          label: 'Market Price Average (₹)',
          data: [18, 20, 19, 24, 22, 21, 22.5],
          borderColor: '#16a34a',
          backgroundColor: 'rgba(22, 163, 74, 0.05)',
          fill: true,
          tension: 0.4,
          borderWidth: 3,
          pointRadius: 0,
          pointHoverRadius: 6,
          pointHoverBackgroundColor: '#16a34a',
          pointHoverBorderColor: '#fff',
          pointHoverBorderWidth: 3
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { font: { size: 10, weight: '900' }, color: '#9ca3af' } },
          y: { 
            grid: { color: 'rgba(0,0,0,0.03)', borderDash: [5, 5] }, 
            ticks: { font: { size: 10, weight: '700' }, color: '#9ca3af', callback: v => '₹' + v } 
          }
        },
        interaction: { intersect: false, mode: 'index' }
      }
    });
  }
}

function switchTab(container, tabId) {
  currentTab = tabId;
  // Update buttons
  container.querySelectorAll('.dash-tab-btn').forEach(btn => {
    const isActive = btn.dataset.tab === tabId;
    const span = btn.querySelector('span');
    if (isActive) {
      btn.classList.add('bg-green-50', 'text-green-700', 'shadow-sm');
      btn.classList.remove('text-gray-500', 'hover:bg-gray-50');
      if (span) { span.classList.remove('opacity-50'); span.classList.add('text-green-600'); }
    } else {
      btn.classList.remove('bg-green-50', 'text-green-700', 'shadow-sm');
      btn.classList.add('text-gray-500', 'hover:bg-gray-50');
      if (span) { span.classList.add('opacity-50'); span.classList.remove('text-green-600'); }
    }
  });

  // Update panels
  container.querySelectorAll('[data-panel]').forEach(panel => {
    panel.classList.toggle('hidden', panel.dataset.panel !== tabId);
  });
}

async function loadFarmerVouchers(container) {
  const res = await runSafe(() => api.coupons.list({ limit: 100 }), { errorMessage: 'Failed to load vouchers' });
  if (!res || !res.success) return;
  const list = res.data || [];
  const tbody = container.querySelector('#farmer-vouchers-tbody');
  if (tbody) tbody.innerHTML = getVoucherTableRows(list, 'No discount vouchers yet. Create one above.');
  bindFarmerVoucherActions(container);
}

function bindFarmerVoucherActions(container) {
  const panel = container.querySelector('[data-panel="vouchers"]');
  if (!panel) return;
  panel.querySelectorAll('.voucher-edit').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-id');
      const res = await api.coupons.get(id);
      if (res && res.success && res.data) openFarmerVoucherModal(container, res.data);
    });
  });
  panel.querySelectorAll('.voucher-deactivate').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-id');
      const active = btn.getAttribute('data-active') === 'true';
      const ok = await runSafe(() => api.coupons.update(id, { isActive: !active }), { errorMessage: 'Update failed' });
      if (ok) {
        showToast(active ? 'Voucher deactivated' : 'Voucher activated');
        loadFarmerVouchers(container);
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
            loadFarmerVouchers(container);
          }
        },
      });
    });
  });
}

function openFarmerVoucherModal(container, coupon) {
  const isEdit = !!coupon;
  showModal({
    title: isEdit ? 'Edit voucher' : 'Create discount voucher',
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
          loadFarmerVouchers(container);
        }
      } else {
        const ok = await runSafe(
          () => api.coupons.create({ code, type, value, minOrderAmount, maxUses, validFrom, validTo }),
          { errorMessage: 'Create failed' }
        );
        if (ok) {
          showToast('Voucher created');
          loadFarmerVouchers(container);
        }
      }
    },
  });
}

function renderOrdersTable(container, orders, tbodyId) {
  const isOverview = tbodyId === 'orders-tbody';
  const tableWrap = container.querySelector(isOverview ? '#orders-table' : '#orders-table-full');
  const emptyEl = container.querySelector(isOverview ? '#orders-empty' : '#orders-empty-full');
  
  if (!tableWrap) return;
  if (!orders.length) {
    emptyEl?.classList.remove('hidden');
    tableWrap.innerHTML = '';
    return;
  }
  
  emptyEl?.classList.add('hidden');
  tableWrap.innerHTML = `
    <table class="w-full text-left border-collapse">
      <thead>
        <tr class="text-[10px] font-black uppercase text-gray-500 tracking-widest border-b border-gray-200 bg-gray-50/50">
          <th class="py-4 px-6 rounded-tl-2xl">Order ID</th>
          <th class="py-4 px-6">Customer</th>
          <th class="py-4 px-6">Amount</th>
          <th class="py-4 px-6">Status</th>
          <th class="py-4 px-6 text-right rounded-tr-2xl">Actions</th>
        </tr>
      </thead>
      <tbody id="${tbodyId}" class="divide-y divide-gray-100 bg-white"></tbody>
    </table>
  `;

  const tbody = container.querySelector('#' + tbodyId);
  orders.forEach((o) => {
    const tr = document.createElement('tr');
    tr.className = 'group hover:bg-gray-50 transition-colors cursor-default';
    
    let statusBadge = '';
    switch(o.status) {
      case 'pending': statusBadge = '<span class="bg-yellow-100 text-yellow-700 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-tight shadow-sm border border-yellow-200/50">Pending</span>'; break;
      case 'accepted': statusBadge = '<span class="bg-blue-100 text-blue-700 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-tight shadow-sm border border-blue-200/50">Accepted</span>'; break;
      case 'dispatched': statusBadge = '<span class="bg-indigo-100 text-indigo-700 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-tight shadow-sm border border-indigo-200/50">Dispatched</span>'; break;
      case 'delivered': statusBadge = '<span class="bg-green-100 text-green-700 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-tight shadow-sm border border-green-200/50">Delivered</span>'; break;
      default: statusBadge = `<span class="bg-gray-100 text-gray-600 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-tight shadow-sm border border-gray-200/50">${o.status}</span>`;
    }

    tr.innerHTML = `
      <td class="py-4 px-6 font-bold text-gray-900 text-sm whitespace-nowrap">#${o.id.slice(-6).toUpperCase()}</td>
      <td class="py-4 px-6 text-sm text-gray-600 font-medium whitespace-nowrap">${(o.client || o.user)?.firstName || 'Guest'}</td>
      <td class="py-4 px-6 text-sm font-black text-gray-900 whitespace-nowrap">₹${o.total}</td>
      <td class="py-4 px-6 whitespace-nowrap">${statusBadge}</td>
      <td class="py-4 px-6 text-right">
        <div class="flex justify-end gap-2">
          <button type="button" class="p-2 bg-white border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-100 hover:text-gray-900 shadow-sm transition-all view-btn" title="View Details"><span class="inline-flex [&_svg]:w-5 [&_svg]:h-5">${icons.eye}</span></button>
          ${o.status === 'pending' ? `<button type="button" class="p-2 bg-white border border-green-200 text-green-600 rounded-xl hover:bg-green-600 hover:text-white shadow-sm transition-all accept-btn" title="Accept">${icons.check}</button>` : ''}
          ${o.status === 'accepted' && o.orderType === 'pickup' ? `<button type="button" class="p-2 bg-white border border-green-200 text-green-600 rounded-xl hover:bg-green-600 hover:text-white shadow-sm transition-all deliver-btn" title="Mark delivered">${icons.check}</button>` : ''}
          ${o.status === 'accepted' && o.orderType !== 'pickup' ? `<button type="button" class="p-2 bg-white border border-indigo-200 text-indigo-600 rounded-xl hover:bg-indigo-600 hover:text-white shadow-sm transition-all dispatch-btn" title="Dispatch">${icons.box}</button>` : ''}
          ${['accepted', 'dispatched', 'delivered'].includes(o.status) ? `<button type="button" class="p-2 bg-white border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-900 hover:text-white shadow-sm transition-all invoice-btn" title="Invoice"><span class="inline-flex [&_svg]:w-5 [&_svg]:h-5">${icons.document}</span></button>` : ''}        </div>
      </td>
    `;    
    tr.querySelector('.view-btn').addEventListener('click', () => showFarmerOrderDetail(o.id));
    tr.querySelector('.invoice-btn')?.addEventListener('click', () => api.orders.downloadInvoice(o.id));
    tr.querySelector('.accept-btn')?.addEventListener('click', () => updateStatus(container, o.id, 'accepted'));
    tr.querySelector('.dispatch-btn')?.addEventListener('click', () => updateStatus(container, o.id, 'dispatched'));
    tr.querySelector('.deliver-btn')?.addEventListener('click', () => updateStatus(container, o.id, 'delivered'));
    tbody.appendChild(tr);
  });
}

function showFarmerOrderDetail(orderId) {
  const overlay = document.createElement('div');
  overlay.className = 'fixed inset-0 bg-gray-900/40 backdrop-blur-sm z-[300] flex items-center justify-center p-6 fade-in';
  overlay.innerHTML = `
    <div class="bg-white rounded-3xl w-full max-w-3xl max-h-[90vh] min-h-0 flex flex-col shadow-2xl slide-up relative border border-gray-100">
      <button class="absolute top-6 right-6 z-20 p-2 text-gray-400 bg-gray-50 rounded-xl hover:bg-gray-100 hover:text-gray-900 transition-colors close-modal">${icons.x}</button>
      <div class="p-8 md:p-10 pb-12 overflow-y-auto flex-1 min-h-0">
        <div class="pr-10">
          <h2 class="text-2xl font-black text-gray-900 tracking-tight mb-2">Order Summary</h2>
          <p class="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-8 border-b border-gray-100 pb-6">Logistics & Fulfillment</p>
        </div>
        <div id="order-detail-content" class="space-y-8">
           <div class="animate-pulse py-12 flex flex-col items-center justify-center gap-4">
               <div class="w-10 h-10 border-4 border-gray-100 border-t-green-500 rounded-full animate-spin"></div>
               <span class="text-gray-400 font-bold uppercase tracking-widest text-[10px]">Fetching Details...</span>
           </div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  overlay.querySelector('.close-modal')?.addEventListener('click', () => overlay.remove());

  api.orders.get(orderId).then((res) => {
    const order = res?.data ?? res;
    if (!order || !order.id) {
      showToast('Failed to load order details', 'error');
      overlay.remove();
      return;
    }
    const content = overlay.querySelector('#order-detail-content');
    content.innerHTML = getFarmerOrderDetailTemplate(order);
    const invBtn = content.querySelector('.download-invoice-btn');
    if (invBtn) invBtn.addEventListener('click', () => api.orders.downloadInvoice(order.id));
  }).catch((err) => {
    showToast(err?.message || 'Failed to load order details', 'error');
    overlay.remove();
  });
}

function renderProductsList(container, products) {
  const list = container.querySelector('#products-list');
  const empty = container.querySelector('#products-empty');
  if (!products.length) {
    empty?.classList.remove('hidden');
    list.innerHTML = '';
    return;
  }
  empty?.classList.add('hidden');
  
  list.className = 'col-span-1 md:col-span-2 overflow-x-auto'; // Overrides grid
  list.innerHTML = `
    <div class="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden min-w-[800px]">
      <table class="w-full text-left border-collapse">
        <thead>
          <tr class="text-[10px] font-black uppercase text-gray-500 tracking-widest border-b border-gray-200 bg-gray-50/50">
            <th class="py-4 px-6 rounded-tl-3xl w-1/3">Product</th>
            <th class="py-4 px-6">Category</th>
            <th class="py-4 px-6">Price</th>
            <th class="py-4 px-6">Stock</th>
            <th class="py-4 px-6">Status</th>
            <th class="py-4 px-6 text-right rounded-tr-3xl">Actions</th>
          </tr>
        </thead>
        <tbody id="products-table-body" class="divide-y divide-gray-100 bg-white"></tbody>
      </table>
    </div>
  `;
  
  const tbody = list.querySelector('#products-table-body');

  products.forEach((p) => {
    const tr = document.createElement('tr');
    tr.className = 'hover:bg-gray-50 transition-colors group cursor-default';
    
    const isOut = p.stock === 0 || !p.isActive;
    const stockClass = isOut ? 'text-red-500' : (p.stock < 10 ? 'text-orange-500' : 'text-gray-900');
    const statusBadge = isOut 
      ? '<span class="bg-red-100 text-red-700 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-tight shadow-sm border border-red-200/50">Out of Stock</span>'
      : '<span class="bg-green-100 text-green-700 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-tight shadow-sm border border-green-200/50">Active</span>';

    tr.innerHTML = `
      <td class="py-4 px-6">
        <div class="flex items-center gap-4">
          <div class="w-12 h-12 bg-gray-50 rounded-xl overflow-hidden flex-shrink-0 border border-gray-200 shadow-sm">
            <img src="${getImageSrc(p.imageUrl)}" alt="" class="w-full h-full object-cover transition-transform group-hover:scale-110 duration-500" onerror="this.src='https://placehold.co/100x100?text=Farm'"/>
          </div>
          <span class="font-bold text-gray-900 text-sm whitespace-nowrap">${p.name}</span>
        </div>
      </td>
      <td class="py-4 px-6 text-sm text-gray-600 font-medium whitespace-nowrap">${p.category?.name || 'Produce'}</td>
      <td class="py-4 px-6 text-sm font-black text-gray-900 whitespace-nowrap">₹${p.price}<span class="text-xs text-gray-400 font-normal">/${p.unit}</span></td>
      <td class="py-4 px-6 text-sm font-black ${stockClass}">${p.stock}</td>
      <td class="py-4 px-6 whitespace-nowrap">${statusBadge}</td>
      <td class="py-4 px-6 text-right">
        <div class="flex justify-end gap-2">
          ${!isOut ? `<button class="p-2 bg-white border border-amber-200 text-amber-600 rounded-xl hover:bg-amber-500 hover:text-white shadow-sm transition-all out-stock-btn" title="Mark Out of Stock">${icons.x || 'X'}</button>` : ''}
          <button class="p-2 bg-white border border-gray-200 text-gray-600 rounded-xl hover:bg-green-600 hover:border-green-600 hover:text-white shadow-sm transition-all edit-btn" title="Edit Product">${icons.pencil}</button>
          <button class="p-2 bg-white border border-red-200 text-red-500 rounded-xl hover:bg-red-500 hover:text-white shadow-sm transition-all delete-btn" title="Delete Product">${icons.trash}</button>
        </div>
      </td>
    `;
    
    tr.querySelector('.out-stock-btn')?.addEventListener('click', () => markProductOut(container, p.id));
    tr.querySelector('.edit-btn').addEventListener('click', () => showProductDialog(container, p));
    tr.querySelector('.delete-btn').addEventListener('click', () => deleteProduct(container, p.id));
    tbody.appendChild(tr);
  });
}

async function updateStatus(container, id, status) {
  const updated = await runSafe(() => api.orders.updateStatus(id, status));
  if (updated) {
    showToast(`Order marked as ${status}`);
    initFarmerDashboardController(container);
  }
}

async function markProductOut(container, id) {
  const updated = await runSafe(() => api.products.update(id, { stock: 0, isActive: false }));
  if (updated) {
    showToast('Product marked out of stock');
    initFarmerDashboardController(container);
  }
}

async function deleteProduct(container, id) {
  showModal({
    title: 'Delete Product?',
    body: 'This action cannot be undone. Permanent removal from marketplace.',
    confirmText: 'Delete',
    danger: true,
    onConfirm: async () => {
      const deleted = await runSafe(() => api.products.delete(id));
      if (deleted) {
        showToast('Product deleted');
        initFarmerDashboardController(container);
      }
    },
  });
}

function showProductDialog(container, product = null) {
  const overlay = document.createElement('div');
  overlay.className = 'fixed inset-0 z-[200] flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm fade-in';

  const initialImages = (() => {
    if (product?.imageUrls) {
      try { return JSON.parse(product.imageUrls); } catch (_) { return []; }
    }
    return product?.imageUrl ? [product.imageUrl] : [];
  })().filter(Boolean);

  overlay.innerHTML = getProductDialogTemplate(product);

  document.body.appendChild(overlay);

  const imagesContainer = overlay.querySelector('#product-images-container');
  const addImageBtn = overlay.querySelector('#add-product-image-btn');
  const fileInput = overlay.querySelector('#img-file-input');
  const uploadBtn = overlay.querySelector('#img-upload-btn');

  function addImageRow(url = '') {
    const row = document.createElement('div');
    row.className = 'product-image-row flex items-center gap-3 p-3 border border-gray-200 rounded-xl bg-gray-50/50';
    row.innerHTML = `
      <div class="img-preview w-16 h-16 rounded-lg border border-gray-200 bg-white flex items-center justify-center overflow-hidden flex-shrink-0">
        ${url ? `<img src="${getImageSrc(url)}" class="w-full h-full object-cover" onerror="this.parentElement.innerHTML='<span class=text-gray-300 text-2xl>${icons.camera || ''}</span>'"/>` : `<span class="text-gray-300 text-2xl">${icons.camera || ''}</span>`}
      </div>
      <input type="hidden" class="product-image-url" value="${url || ''}"/>
      <span class="flex-1 text-xs font-bold text-gray-500">${url ? 'Uploaded' : 'Upload to add image'}</span>
      <button type="button" class="remove-image py-2 px-3 text-red-600 text-xs font-black hover:bg-red-50 rounded-lg flex-shrink-0">Remove</button>
    `;
    row.querySelector('.remove-image').addEventListener('click', () => row.remove());
    imagesContainer.appendChild(row);
  }
  function setImageRowUrl(row, url) {
    const input = row.querySelector('.product-image-url');
    const prev = row.querySelector('.img-preview');
    if (input) input.value = url || '';
    if (prev) prev.innerHTML = url ? `<img src="${getImageSrc(url)}" class="w-full h-full object-cover" onerror="this.parentElement.innerHTML='<span class=text-gray-300 text-2xl>${icons.camera || ''}</span>'"/>` : `<span class="text-gray-300 text-2xl">${icons.camera || ''}</span>`;
    const label = row.querySelector('.flex-1.text-xs');
    if (label) label.textContent = url ? 'Uploaded' : 'Upload to add image';
  }
  initialImages.forEach((url) => addImageRow(url));
  if (initialImages.length === 0) addImageRow('');
  addImageBtn?.addEventListener('click', () => addImageRow(''));

  uploadBtn?.addEventListener('click', () => fileInput?.click());
  fileInput?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) { showToast('Invalid format (JPG/PNG/WEBP)', 'error'); return; }
    if (file.size > MAX_IMAGE_SIZE) { showToast('Image too large (>5MB)', 'error'); return; }
    uploadBtn.disabled = true;
    try {
      const blob = await cropImageToSquare(file);
      const res = await api.upload.image(new File([blob], 'image.jpg', { type: 'image/jpeg' }));
      const newUrl = res?.data?.url ?? res?.url;
      if (newUrl) addImageRow(newUrl);
      showToast('Image uploaded');
    } catch (err) {
      showToast(err?.message || 'Upload failed', 'error');
    } finally {
      uploadBtn.disabled = false;
      e.target.value = '';
    }
  });

  const variantsContainer = overlay.querySelector('#variants-container');
  const addVariantBtn = overlay.querySelector('#add-variant-btn');
  function toFixed2(val) {
    const n = Number(val);
    return Number.isFinite(n) ? n.toFixed(2) : '';
  }
  function addVariantRow(v = {}) {
    const block = document.createElement('div');
    block.className = 'variant-row grid grid-cols-2 md:grid-cols-4 gap-5 p-4 rounded-xl border border-gray-200 bg-gray-50/50 relative';
    block.innerHTML = `
      <div>
        <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Price (₹)</label>
        <div class="relative">
          <span class="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-gray-400 text-sm">₹</span>
          <input type="number" class="variant-price w-full bg-gray-50 border border-gray-200 rounded-xl py-3 pl-8 px-4 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-500 focus:ring-4 focus:ring-green-500/10 transition-all shadow-sm" step="0.01" min="0" value="${v.price != null ? toFixed2(v.price) : ''}" placeholder="0.00"/>
        </div>
      </div>
      <div>
        <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1.5 ml-1">MRP (₹)</label>
        <div class="relative">
          <span class="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-gray-400 text-sm">₹</span>
          <input type="number" class="variant-mrp w-full bg-gray-50 border border-gray-200 rounded-xl py-3 pl-8 px-4 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-500 focus:ring-4 focus:ring-green-500/10 transition-all shadow-sm" step="0.01" min="0" value="${v.mrp != null ? toFixed2(v.mrp) : ''}" placeholder="Optional"/>
        </div>
      </div>
      <div>
        <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Unit</label>
        <input type="text" class="variant-unit w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-500 focus:ring-4 focus:ring-green-500/10 transition-all shadow-sm" value="${v.unit || ''}" placeholder="kg, 500g"/>
      </div>
      <div>
        <label class="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Stock</label>
        <input type="number" class="variant-stock w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-500 focus:ring-4 focus:ring-green-500/10 transition-all shadow-sm" min="0" value="${v.stock ?? ''}" placeholder="0"/>
      </div>
      <div class="col-span-2 md:col-span-4 flex items-end justify-end">
        <button type="button" class="remove-variant text-red-600 text-xs font-black hover:bg-red-50 rounded-lg px-3 py-2 border border-red-100">Remove</button>
      </div>
    `;
    block.querySelector('.remove-variant').addEventListener('click', () => block.remove());
    variantsContainer.appendChild(block);
  }
  (product?.variants || []).slice(1).forEach(v => addVariantRow({ unit: v.unit, price: v.price, mrp: v.mrp, stock: v.stock }));
  addVariantBtn?.addEventListener('click', () => addVariantRow());

  api.categories.list().then(res => {
    const sel = overlay.querySelector('#cat-select');
    res.data?.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.id; opt.textContent = c.name; opt.selected = product?.categoryId === c.id;
      sel.appendChild(opt);
    });
  });

  const close = () => overlay.remove();
  overlay.querySelector('.close-btn').addEventListener('click', close);
  
  overlay.querySelector('#prod-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const submitBtn = document.getElementById('submit-prod-btn');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span class="flex items-center justify-center gap-2"><div class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> Saving...</span>`;

    const fd = new FormData(e.target);
    const body = Object.fromEntries(fd);
    const round2 = (x) => (x != null && x !== '' ? parseFloat(Number(x).toFixed(2)) : null);
    body.price = round2(body.price) ?? 0;
    body.stock = Math.max(0, parseInt(body.stock) || 0);
    body.isActive = body.isActive === 'true';
    body.isReturnable = body.isReturnable !== 'false';
    body.mrp = round2(body.mrp);
    const imageUrls = Array.from(overlay.querySelectorAll('.product-image-url'))
      .map((inp) => inp.value?.trim())
      .filter(Boolean);
    body.imageUrls = imageUrls;
    body.imageUrl = imageUrls[0] || null;

    const variantRows = overlay.querySelectorAll('.variant-row');
    const extraVariants = Array.from(variantRows)
      .map((row) => ({
        unit: row.querySelector('.variant-unit')?.value?.trim() || '',
        price: round2(row.querySelector('.variant-price')?.value) ?? 0,
        mrp: (() => { const v = row.querySelector('.variant-mrp')?.value; return v !== '' && v != null ? round2(v) : null; })(),
        stock: Math.max(0, parseInt(row.querySelector('.variant-stock')?.value) || 0),
      }))
      .filter((v) => v.unit && v.price > 0);
    body.variants = extraVariants;

    try {
      if (product) await api.products.update(product.id, body);
      else await api.products.create(body);
      showToast(product ? 'Product Updated Successfully' : 'Product Published Successfully');
      close();
      initFarmerDashboardController(container);
    } catch (err) {
      showToast(err.message || 'Action failed', 'error');
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    }
  });
}
import { api, getImageSrc } from '../api.js';
import { showModal, showToast } from '../modal.js';
import { navigateTo } from '../router.js';
import { icons } from '../utils/icons.js';
import { requireAuth } from '../hooks/session.js';
import { runSafe } from '../hooks/asyncAction.js';

let currentTab = 'overview';
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
const CROP_SIZE = 400; // square side for product thumb

/** Center-crops image to a square and returns a Blob (JPEG). */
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

async function init(container) {
  const storedUser = requireAuth({ roles: ['farmer', 'admin'], fallbackPath: '#/' });
  if (!storedUser) {
    container.querySelector('#auth-required')?.classList.remove('hidden');
    return;
  }

  const userRes = await runSafe(() => api.auth.me(), {
    errorMessage: 'Failed to verify account session',
  });
  if (!userRes?.data) {
    container.querySelector('#auth-required')?.classList.remove('hidden');
    return;
  }
  const user = userRes.data;

  container.querySelector('#user-initial').textContent = (user.firstName || 'F')[0];
  container.querySelector('#user-name').textContent = (user.firstName || '') + ' ' + (user.lastName || '');
  container.querySelector('#greeting').textContent = 'Hello, ' + (user.firstName || 'Farmer');
  container.querySelector('#greeting-date').textContent = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  container.querySelector('#dashboard-content').classList.remove('hidden');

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
  switchTab(container, currentTab);
}

function switchTab(container, tabId) {
  currentTab = tabId;
  // Update buttons
  container.querySelectorAll('.dash-tab-btn').forEach(btn => {
    const isActive = btn.dataset.tab === tabId;
    if (isActive) {
      btn.classList.add('bg-green-50', 'text-green-600');
      btn.classList.remove('text-gray-400');
      btn.querySelector('span').classList.remove('opacity-50');
    } else {
      btn.classList.remove('bg-green-50', 'text-green-600');
      btn.classList.add('text-gray-400');
      btn.querySelector('span').classList.add('opacity-50');
    }
  });

  // Update panels
  container.querySelectorAll('[data-panel]').forEach(panel => {
    panel.classList.toggle('hidden', panel.dataset.panel !== tabId);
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
        <tr class="text-[10px] font-black uppercase text-gray-400 tracking-widest border-b border-gray-100">
          <th class="py-4 px-2">Order ID</th>
          <th class="py-4 px-2">Customer</th>
          <th class="py-4 px-2">Amount</th>
          <th class="py-4 px-2">Status</th>
          <th class="py-4 px-2 text-right">Actions</th>
        </tr>
      </thead>
      <tbody id="${tbodyId}" class="divide-y divide-gray-50"></tbody>
    </table>
  `;

  const tbody = container.querySelector('#' + tbodyId);
  orders.forEach((o) => {
    const tr = document.createElement('tr');
    tr.className = 'group hover:bg-gray-50/50 transition-colors';
    
    let statusBadge = '';
    switch(o.status) {
      case 'pending': statusBadge = '<span class="bg-yellow-100 text-yellow-700 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-tight">Pending</span>'; break;
      case 'accepted': statusBadge = '<span class="bg-blue-100 text-blue-700 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-tight">Accepted</span>'; break;
      case 'dispatched': statusBadge = '<span class="bg-indigo-100 text-indigo-700 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-tight">Dispatched</span>'; break;
      case 'delivered': statusBadge = '<span class="bg-green-100 text-green-700 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-tight">Delivered</span>'; break;
      default: statusBadge = `<span class="bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-tight">${o.status}</span>`;
    }

    tr.innerHTML = `
      <td class="py-4 px-2 font-bold text-gray-900 text-sm">#${o.id.slice(-6).toUpperCase()}</td>
      <td class="py-4 px-2 text-sm text-gray-600 font-medium">${o.user?.firstName || 'Guest'}</td>
      <td class="py-4 px-2 text-sm font-black text-gray-900">₹${o.total}</td>
      <td class="py-4 px-2">${statusBadge}</td>
      <td class="py-4 px-2 text-right">
        <div class="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
           <button type="button" class="p-2 bg-gray-100 text-gray-900 rounded-lg hover:bg-gray-200 transition-colors view-btn" title="View Details">${icons.eye || '👁'}</button>
           ${o.status === 'pending' ? `<button type="button" class="p-2 bg-green-100 text-green-600 rounded-lg hover:bg-green-600 hover:text-white transition-colors accept-btn" title="Accept">${icons.check}</button>` : ''}
           ${o.status === 'accepted' ? `<button type="button" class="p-2 bg-indigo-100 text-indigo-600 rounded-lg hover:bg-indigo-600 hover:text-white transition-colors dispatch-btn" title="Dispatch">${icons.box}</button>` : ''}
           ${['accepted', 'dispatched', 'delivered'].includes(o.status) ? `<button type="button" class="p-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-900 hover:text-white transition-colors invoice-btn" title="Invoice">${icons.document || '📄'}</button>` : ''}
        </div>
      </td>
    `;
    
    tr.querySelector('.view-btn').addEventListener('click', () => showFarmerOrderDetail(o.id));
    tr.querySelector('.invoice-btn')?.addEventListener('click', () => api.orders.downloadInvoice(o.id));
    tr.querySelector('.accept-btn')?.addEventListener('click', () => updateStatus(container, o.id, 'accepted'));
    tr.querySelector('.dispatch-btn')?.addEventListener('click', () => updateStatus(container, o.id, 'dispatched'));
    tbody.appendChild(tr);
  });
}

function showFarmerOrderDetail(orderId) {
  const overlay = document.createElement('div');
  overlay.className = 'fixed inset-0 bg-gray-900/40 backdrop-blur-sm z-[300] flex items-center justify-center p-6 fade-in';
  overlay.innerHTML = `
    <div class="bg-white rounded-[2.5rem] max-w-lg w-full max-h-[90vh] overflow-hidden shadow-2xl slide-up relative">
      <button class="absolute top-6 right-6 z-20 p-2 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors close-modal">${icons.x}</button>
      <div class="p-8 pb-12 overflow-y-auto max-h-[90vh]">
        <h2 class="text-2xl font-black text-gray-900 tracking-tight mb-8">Order Logistics</h2>
        <div id="order-detail-content" class="space-y-8">
           <div class="animate-pulse py-12 text-center text-gray-300 font-bold uppercase tracking-widest text-xs">Fetching Details...</div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  overlay.querySelector('.close-modal')?.addEventListener('click', () => overlay.remove());

  api.orders.get(orderId).then(({ data: order }) => {
    const content = overlay.querySelector('#order-detail-content');
    const itemsHtml = order.items.map(i => `
      <div class="flex items-center gap-4 py-3">
        <div class="w-12 h-12 bg-gray-50 rounded-xl overflow-hidden border border-gray-100">
           <img src="${getImageSrc(i.product?.imageUrl)}" class="w-full h-full object-cover"/>
        </div>
        <div class="flex-1 min-w-0">
          <p class="font-black text-gray-900 text-sm truncate">${i.product?.name}</p>
          <p class="text-[10px] font-bold text-gray-400 uppercase tracking-widest">${i.quantity} Units @ ₹${i.price}</p>
        </div>
        <p class="font-black text-gray-900">₹${i.price * i.quantity}</p>
      </div>
    `).join('');

    content.innerHTML = `
      <div class="bg-gray-50 rounded-3xl p-6 border border-gray-100/50">
        <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Customer Info</p>
        <p class="text-sm font-black text-gray-900">${order.user.firstName} ${order.user.lastName}</p>
        <p class="text-[10px] font-bold text-gray-500 mt-1">${order.user.phone || 'No phone'}</p>
        <p class="text-[10px] font-bold text-gray-500 mt-0.5">${order.user.location || 'No location'}</p>
      </div>

      <div class="space-y-2">
        <h3 class="text-xs font-black text-gray-300 uppercase tracking-widest">Items Sold</h3>
        <div class="divide-y divide-gray-50">${itemsHtml}</div>
      </div>

      ${order.status === 'delivered' && order.proofOfDeliveryUrl ? `
      <div class="space-y-4 pt-4 border-t border-gray-50">
        <h3 class="text-xs font-black text-gray-300 uppercase tracking-widest">Fulfillment Proof</h3>
        <div class="rounded-3xl overflow-hidden border border-gray-100 shadow-sm aspect-video bg-gray-50">
           <img src="${getImageSrc(order.proofOfDeliveryUrl)}" class="w-full h-full object-cover"/>
        </div>
      </div>
      ` : ''}

      ${['accepted', 'dispatched', 'delivered'].includes(order.status) ? `
      <div class="pt-6">
        <button type="button" class="download-invoice-btn w-full bg-gray-900 text-white py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all" data-order-id="${order.id}">Download Invoice</button>
      </div>
      ` : ''}
    `;
    const invBtn = content.querySelector('.download-invoice-btn');
    if (invBtn) invBtn.addEventListener('click', () => api.orders.downloadInvoice(order.id));
  }).catch(() => {
    showToast('Failed to load order details', 'error');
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
    <div class="bg-white rounded-[2rem] border border-gray-100 shadow-sm overflow-hidden min-w-[800px]">
      <table class="w-full text-left border-collapse">
        <thead>
          <tr class="text-[10px] font-black uppercase text-gray-400 tracking-widest border-b border-gray-100 bg-gray-50">
            <th class="py-4 px-6 rounded-tl-2xl w-1/3">Product</th>
            <th class="py-4 px-6">Category</th>
            <th class="py-4 px-6">Price</th>
            <th class="py-4 px-6">Stock</th>
            <th class="py-4 px-6">Status</th>
            <th class="py-4 px-6 text-right rounded-tr-2xl">Actions</th>
          </tr>
        </thead>
        <tbody id="products-table-body" class="divide-y divide-gray-50"></tbody>
      </table>
    </div>
  `;
  
  const tbody = list.querySelector('#products-table-body');

  products.forEach((p) => {
    const tr = document.createElement('tr');
    tr.className = 'hover:bg-gray-50/50 transition-colors group';
    
    const isOut = p.stock === 0 || !p.isActive;
    const stockClass = isOut ? 'text-red-500' : (p.stock < 10 ? 'text-orange-500' : 'text-gray-900');
    const statusBadge = isOut 
      ? '<span class="bg-red-100 text-red-700 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-tight">Out of Stock</span>'
      : '<span class="bg-green-100 text-green-700 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-tight">Active</span>';

    tr.innerHTML = `
      <td class="py-4 px-6">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 bg-gray-50 rounded-lg overflow-hidden flex-shrink-0 border border-gray-100">
            <img src="${getImageSrc(p.imageUrl)}" alt="" class="w-full h-full object-cover" onerror="this.src='https://placehold.co/100x100?text=Farm'"/>
          </div>
          <span class="font-bold text-gray-900 text-sm whitespace-nowrap">${p.name}</span>
        </div>
      </td>
      <td class="py-4 px-6 text-sm text-gray-500 font-medium whitespace-nowrap">${p.category?.name || 'Produce'}</td>
      <td class="py-4 px-6 text-sm font-black text-gray-900 whitespace-nowrap">₹${p.price}<span class="text-xs text-gray-400 font-normal">/${p.unit}</span></td>
      <td class="py-4 px-6 text-sm font-black ${stockClass}">${p.stock}</td>
      <td class="py-4 px-6">${statusBadge}</td>
      <td class="py-4 px-6 text-right">
        <div class="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          ${!isOut ? `<button class="p-2 bg-amber-50 text-amber-600 rounded-xl hover:bg-amber-500 hover:text-white transition-all out-stock-btn" title="Mark Out of Stock">${icons.x || 'X'}</button>` : ''}
          <button class="p-2 bg-gray-50 text-gray-600 rounded-xl hover:bg-green-600 hover:text-white transition-all edit-btn" title="Edit Product">${icons.pencil}</button>
          <button class="p-2 bg-red-50 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all delete-btn" title="Delete Product">${icons.trash}</button>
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
    init(container);
  }
}

async function markProductOut(container, id) {
  const updated = await runSafe(() => api.products.update(id, { stock: 0, isActive: false }));
  if (updated) {
    showToast('Product marked out of stock');
    init(container);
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
        init(container);
      }
    },
  });
}

function showProductDialog(container, product = null) {
  const overlay = document.createElement('div');
  overlay.className = 'fixed inset-0 z-[200] flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm fade-in';
  const imgUrl = product?.imageUrl || '';
  
  overlay.innerHTML = `
    <div role="dialog" aria-modal="true" aria-labelledby="modal-title" class="bg-white rounded-[2.5rem] w-full max-w-lg max-h-[90vh] shadow-2xl relative overflow-hidden flex flex-col slide-up">
      <button aria-label="Close dialog" class="absolute top-6 right-6 z-20 p-2 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors close-btn">${icons.x}</button>
      <div class="p-8 pb-12 overflow-y-auto">
        <div class="flex justify-between items-center mb-10">
          <h2 id="modal-title" class="text-2xl font-black text-gray-900 tracking-tight">${product ? 'Edit Product' : 'Add New Listing'}</h2>
        </div>
        <form class="space-y-4" id="prod-form">
          <div class="grid grid-cols-2 gap-4">
             <div class="col-span-2">
               <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1" for="prod-name">Product Name</label>
               <input type="text" id="prod-name" name="name" class="w-full bg-gray-50 border border-gray-100 rounded-xl py-3 px-4 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all" value="${product?.name || ''}" aria-required="true" required/>
             </div>
             <div class="col-span-2">
               <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1" for="prod-desc">Description</label>
               <textarea id="prod-desc" name="description" rows="2" class="w-full bg-gray-50 border border-gray-100 rounded-xl py-3 px-4 text-sm font-medium text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all" placeholder="Describe your product...">${product?.description || ''}</textarea>
             </div>
             <div>
               <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1" for="cat-select">Category</label>
               <select name="categoryId" id="cat-select" class="w-full bg-gray-50 border border-gray-100 rounded-xl py-3 px-4 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all" aria-required="true" required>
                  <option value="">Select...</option>
               </select>
             </div>
             <div>
               <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1" for="prod-stock">Stock Amount</label>
               <input type="number" id="prod-stock" name="stock" class="w-full bg-gray-50 border border-gray-100 rounded-xl py-3 px-4 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all" value="${product?.stock || '0'}" aria-required="true" required/>
             </div>
             <div>
               <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1" for="prod-price">Price (₹)</label>
               <input type="number" id="prod-price" name="price" step="0.01" class="w-full bg-gray-50 border border-gray-100 rounded-xl py-3 px-4 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all" value="${product?.price || '0'}" aria-required="true" required/>
             </div>
             <div>
               <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1" for="prod-unit">Unit</label>
               <input type="text" id="prod-unit" name="unit" class="w-full bg-gray-50 border border-gray-100 rounded-xl py-3 px-4 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all" value="${product?.unit || 'kg'}" aria-required="true" required/>
             </div>
             <div class="col-span-2">
               <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1" for="prod-loc">Farm Location (City/Area)</label>
               <input type="text" id="prod-loc" name="location" class="w-full bg-gray-50 border border-gray-100 rounded-xl py-3 px-4 text-sm font-bold text-gray-900 outline-none focus:bg-white focus:border-green-600 transition-all" value="${product?.location || ''}" placeholder="e.g. Nashik, Maharashtra"/>
             </div>
             <div class="col-span-2">
               <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Status</label>
               <div class="flex items-center gap-6">
                 <label class="flex items-center gap-2 cursor-pointer">
                   <input type="radio" name="isActive" value="true" ${!product || product.isActive !== false ? 'checked' : ''} class="w-4 h-4 text-green-600 focus:ring-green-500 border-gray-300">
                   <span class="text-sm font-bold text-gray-900">Active</span>
                 </label>
                 <label class="flex items-center gap-2 cursor-pointer">
                   <input type="radio" name="isActive" value="false" ${product && product.isActive === false ? 'checked' : ''} class="w-4 h-4 text-green-600 focus:ring-green-500 border-gray-300">
                   <span class="text-sm font-bold text-gray-900">Out of Stock / Hidden</span>
                 </label>
               </div>
             </div>
          </div>
          
          <div class="space-y-2">
            <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Product Media</label>
            <div class="flex items-center gap-4">
               <div id="img-preview-container" class="w-20 h-20 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200 flex items-center justify-center overflow-hidden flex-shrink-0" aria-hidden="true">
                  ${imgUrl ? `<img src="${getImageSrc(imgUrl)}" class="w-full h-full object-cover"/>` : `<span class="text-gray-300">${icons.camera || '📷'}</span>`}
               </div>
               <div class="flex-1 space-y-2">
                  <input type="file" id="img-file-input" class="hidden" accept="image/*" aria-label="Upload product photo"/>
                  <div class="flex gap-2">
                    <button type="button" id="img-upload-btn" class="flex-1 py-2 bg-gray-50 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-gray-100 transition-all border-none cursor-pointer">Upload Photo</button>
                    <button type="button" id="img-remove-btn" class="py-2 px-3 bg-red-50 text-red-500 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-red-100 transition-all border-none cursor-pointer ${imgUrl ? '' : 'hidden'}">Remove</button>
                  </div>
                  <input type="url" name="imageUrl" id="img-url-input" class="w-full bg-white border border-gray-100 rounded-xl py-2 px-4 text-[10px] font-bold text-gray-500 outline-none" value="${imgUrl}" aria-label="Image URL" placeholder="Or paste image URL..."/>
               </div>
            </div>
          </div>

          <button type="submit" class="w-full bg-green-600 text-white rounded-2xl py-4 font-black text-lg shadow-lg shadow-green-600/20 hover:bg-green-700 hover:-translate-y-0.5 transition-all mt-4" id="submit-prod-btn">
            ${product ? 'Update Listing' : 'Publish Product'}
          </button>
        </form>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  // Handle Image Upload, Crop, Remove
  const fileInput = overlay.querySelector('#img-file-input');
  const urlInput = overlay.querySelector('#img-url-input');
  const preview = overlay.querySelector('#img-preview-container');
  const removeBtn = overlay.querySelector('#img-remove-btn');

  function updateRemoveButtonVisibility() {
    const hasImage = urlInput.value.trim() !== '' || preview.querySelector('img');
    removeBtn.classList.toggle('hidden', !hasImage);
  }

  overlay.querySelector('#img-upload-btn').addEventListener('click', () => fileInput.click());

  removeBtn.addEventListener('click', () => {
    urlInput.value = '';
    fileInput.value = '';
    preview.innerHTML = `<span class="text-gray-300">${icons.camera || '📷'}</span>`;
    removeBtn.classList.add('hidden');
  });

  urlInput.addEventListener('input', updateRemoveButtonVisibility);

  fileInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) { showToast('Invalid format (JPG/PNG/WEBP)', 'error'); return; }
    if (file.size > MAX_IMAGE_SIZE) { showToast('Image too large (>5MB)', 'error'); return; }

    const submitBtn = overlay.querySelector('#submit-prod-btn');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Uploading...';
    preview.innerHTML = `<div class="w-6 h-6 border-2 border-gray-200 border-t-green-600 rounded-full animate-spin"></div>`;

    try {
      const blob = await cropImageToSquare(file);
      const croppedFile = new File([blob], 'image.jpg', { type: 'image/jpeg' });
      const res = await api.upload.image(croppedFile);
      const newUrl = res?.data?.url ?? res?.url;
      urlInput.value = newUrl;
      preview.innerHTML = `<img src="${getImageSrc(newUrl)}" class="w-full h-full object-cover"/>`;
      removeBtn.classList.remove('hidden');
      showToast('Image uploaded');
    } catch (err) {
      showToast(err?.message || 'Upload failed', 'error');
      preview.innerHTML = `<span class="text-gray-300">${icons.camera || '📷'}</span>`;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = product ? 'Update Listing' : 'Publish Product';
    }
    e.target.value = '';
  });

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
    const fd = new FormData(e.target);
    const body = Object.fromEntries(fd);
    body.price = parseFloat(body.price);
    body.stock = parseInt(body.stock);
    body.isActive = body.isActive === 'true';
    if (body.imageUrl === '') body.imageUrl = null;

    try {
      if (product) await api.products.update(product.id, body);
      else await api.products.create(body);
      showToast(product ? 'Updated' : 'Created');
      close();
      init(container);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

export function renderFarmerDashboard(container) {
  container.innerHTML = `
    <div class="min-h-screen bg-gray-50 flex flex-col md:flex-row ">
      <!-- Sidebar -->
      <aside class="w-full md:w-72 bg-white border-r border-gray-100 flex flex-col pt-8 px-6 pb-20 sticky top-20 md:h-[calc(100vh-80px)] z-40 overflow-y-auto">
        <div class="flex items-center gap-4 mb-10 px-2 group cursor-pointer dash-profile-link" data-nav="#/profile">
           <div class="w-12 h-12 bg-green-600 text-white font-black text-xl flex items-center justify-center rounded-2xl shadow-lg shadow-green-600/20 border-2 border-white group-hover:scale-110 group-hover:rotate-3 transition-all" id="user-initial">F</div>
           <div>
             <h3 class="font-black text-gray-900 text-sm tracking-tight leading-none truncate w-32" id="user-name">Farmer</h3>
             <span class="text-[10px] font-black text-green-600 uppercase tracking-widest mt-1.5 inline-block bg-green-50 px-2 py-0.5 rounded-md">Verified Farmer</span>
           </div>
        </div>

        <div class="nav-label px-2 text-[10px] font-black text-gray-300 uppercase tracking-widest mb-4">Market Operations</div>
        <nav class="flex flex-col gap-1.5">
          <button class="dash-tab-btn group w-full flex items-center gap-4 px-4 py-4 rounded-2xl border-none cursor-pointer font-black text-xs uppercase tracking-tight transition-all hover:bg-gray-50" data-tab="overview">
            <span class="w-5 h-5 opacity-50 group-hover:opacity-100 transition-opacity">${icons.grid}</span>
            Summary
          </button>
          <button class="dash-tab-btn group w-full flex items-center gap-4 px-4 py-4 rounded-2xl border-none cursor-pointer font-black text-xs uppercase tracking-tight transition-all relative hover:bg-gray-50" data-tab="orders">
            <span class="w-5 h-5 opacity-50 group-hover:opacity-100 transition-opacity">${icons.cart}</span>
            Orders
            <span id="nav-orders-badge" class="absolute right-4 top-1/2 -translate-y-1/2 bg-yellow-400 text-gray-900 text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center shadow-sm invisible">0</span>
          </button>
          <button class="dash-tab-btn group w-full flex items-center gap-4 px-4 py-4 rounded-2xl border-none cursor-pointer font-black text-xs uppercase tracking-tight transition-all hover:bg-gray-50" data-tab="inventory">
            <span class="w-5 h-5 opacity-50 group-hover:opacity-100 transition-opacity">${icons.box}</span>
            Inventory
          </button>
        </nav>

        <div class="nav-label px-2 text-[10px] font-black text-gray-300 uppercase tracking-widest mt-10 mb-4">Quick Actions</div>
        <div class="px-2">
           <button class="w-full bg-green-600 text-white py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-green-600/20 hover:bg-green-700 hover:-translate-y-1 transition-all add-product-trigger">
             ${icons.plus} Create Listing
           </button>
        </div>

        <div class="mt-auto px-2 pt-8 border-t border-gray-100">
           <button id="dash-logout" class="w-full flex items-center gap-4 px-4 py-3 text-gray-400 font-black text-[10px] uppercase tracking-widest hover:text-red-500 transition-all bg-transparent border-none cursor-pointer group">
             <span class="w-5 h-5 group-hover:scale-110 transition-transform">${icons.logout || icons.trash}</span>
             Sign Out
           </button>
        </div>
      </aside>

      <!-- Main Content -->
      <main class="flex-1 p-6 md:p-12">
        <header class="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div>
            <h2 class="text-3xl font-black text-gray-900 tracking-tighter" id="greeting">Hello, Farmer</h2>
            <p class="text-gray-400 font-bold text-xs uppercase tracking-widest mt-1" id="greeting-date">Today's Market Status</p>
          </div>
          <div class="flex items-center gap-3">
             <div class="bg-white border border-gray-100 rounded-2xl p-3 flex items-center gap-4 shadow-sm">
                <span class="w-8 h-8 flex items-center justify-center bg-blue-50 text-blue-500 rounded-xl">${icons.bell}</span>
                <div>
                   <p class="text-[10px] font-black text-gray-400 uppercase leading-none">Market Activity</p>
                   <p class="text-xs font-black text-gray-900 mt-1">High Demand</p>
                </div>
             </div>
          </div>
        </header>

        <div id="dashboard-content" class="hidden">
            <!-- OVERVIEW -->
            <div data-panel="overview" class="space-y-8 animate-in">
               <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <div class="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm relative overflow-hidden group">
                     <div class="absolute top-0 right-0 w-24 h-24 bg-green-500/5 rounded-bl-[4rem] group-hover:scale-110 transition-transform"></div>
                     <div class="w-10 h-10 bg-green-50 text-green-600 rounded-xl flex items-center justify-center mb-3">${icons.box}</div>
                     <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Active Listings</p>
                     <h3 class="text-3xl font-black text-gray-900 mt-1" id="stat-products-num">0</h3>
                  </div>
                  <div class="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm relative overflow-hidden group">
                     <div class="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-bl-[4rem] group-hover:scale-110 transition-transform"></div>
                     <div class="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mb-3">${icons.cart}</div>
                     <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Orders Handled</p>
                     <h3 class="text-3xl font-black text-gray-900 mt-1" id="stat-orders-num">0</h3>
                  </div>
                  <div class="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm relative overflow-hidden group">
                     <div class="absolute top-0 right-0 w-24 h-24 bg-yellow-500/5 rounded-bl-[4rem] group-hover:scale-110 transition-transform"></div>
                     <div class="w-10 h-10 bg-yellow-50 text-yellow-600 rounded-xl flex items-center justify-center mb-3">${icons.plus}</div>
                     <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Total Revenue</p>
                     <h3 class="text-3xl font-black text-gray-900 mt-1" id="stat-earnings">₹0</h3>
                  </div>
                  <div class="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm relative overflow-hidden group">
                     <div class="absolute top-0 right-0 w-24 h-24 bg-red-500/5 rounded-bl-[4rem] group-hover:scale-110 transition-transform"></div>
                     <div class="w-10 h-10 bg-red-50 text-red-600 rounded-xl flex items-center justify-center mb-3">${icons.user || '⭐'}</div>
                     <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Farmer Rating</p>
                     <h3 class="text-3xl font-black text-gray-900 mt-1">4.8</h3>
                  </div>
               </div>

               <!-- MANDI RATES TICKER -->
               <div class="bg-[#002f34] p-4 rounded-3xl overflow-hidden relative">
                  <div class="flex items-center gap-4">
                     <div class="bg-green-600 text-white px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest whitespace-nowrap shadow-lg shadow-green-600/20">LIVE MANDI RATES</div>
                     <div class="flex-1 overflow-hidden">
                        <div class="flex gap-12 animate-scroll-text whitespace-nowrap font-bold text-xs text-white/80">
                           <span>🍅 Onion (Nashik): ₹22/kg <span class="text-red-400">↓ 2%</span></span>
                           <span>🍅 Tomato (Pimpalgaon): ₹18/kg <span class="text-green-400">↑ 5%</span></span>
                           <span>🥬 Spinach (Local): ₹15/bunch <span class="text-green-400">↑ 1%</span></span>
                           <span>🌽 Sweet Corn: ₹12/pc <span class="text-gray-400">─ 0%</span></span>
                           <span>🥔 Potato (Indore): ₹14/kg <span class="text-red-400">↓ 1%</span></span>
                           <!-- Duplicate for seamless loop -->
                           <span>🍅 Onion (Nashik): ₹22/kg <span class="text-red-400">↓ 2%</span></span>
                        </div>
                     </div>
                  </div>
               </div>

               <!-- INSIGHTS ROW -->
               <div class="grid grid-cols-1 xl:grid-cols-3 gap-6">
                  <!-- Price Trend Chart -->
                  <div class="xl:col-span-2 bg-white rounded-[2.5rem] border border-gray-100 shadow-sm p-8 flex flex-col">
                     <div class="flex justify-between items-center mb-8">
                        <div>
                           <h3 class="text-xl font-black text-gray-900 tracking-tight">Market Price Trends</h3>
                           <p class="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">Estimated demand for coming weeks</p>
                        </div>
                        <div class="flex bg-gray-50 p-1 rounded-xl">
                           <button class="px-4 py-2 bg-white rounded-lg shadow-sm font-black text-[8px] uppercase tracking-widest text-gray-900 border-none cursor-pointer scale-100 active:scale-95 transition-transform">Monthly</button>
                           <button class="px-4 py-2 bg-transparent rounded-lg font-black text-[8px] uppercase tracking-widest text-gray-400 border-none cursor-pointer scale-100 active:scale-95 transition-transform">Weekly</button>
                        </div>
                     </div>
                     <div class="flex-1 min-h-[250px] relative">
                        <canvas id="priceTrendChart"></canvas>
                     </div>
                  </div>

                  <!-- Weather & Harvest Info -->
                  <div class="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm p-8 flex flex-col justify-between">
                     <div>
                        <div class="flex justify-between items-center mb-6">
                           <h3 class="text-xl font-black text-gray-900 tracking-tight">Farm Condition</h3>
                           <span class="p-2 bg-blue-50 text-blue-500 rounded-xl">${icons.mapPin}</span>
                        </div>
                        
                        <div class="space-y-6">
                          <div class="flex items-center gap-6">
                             <div class="text-4xl">🌤️</div>
                             <div>
                                <p class="text-4xl font-black text-gray-900">28°C</p>
                                <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest">Partly Cloudy · Nashik</p>
                             </div>
                          </div>
                          
                          <div class="grid grid-cols-2 gap-3">
                             <div class="bg-gray-50 p-4 rounded-2xl">
                                <p class="text-[8px] font-black text-gray-400 uppercase tracking-widest mb-1">Humidity</p>
                                <p class="text-sm font-black text-gray-900">62%</p>
                             </div>
                             <div class="bg-gray-50 p-4 rounded-2xl">
                                <p class="text-[8px] font-black text-gray-400 uppercase tracking-widest mb-1">UV Index</p>
                                <p class="text-sm font-black text-gray-900">Low</p>
                             </div>
                          </div>
                        </div>
                     </div>

                     <div class="mt-8 pt-8 border-t border-gray-50">
                        <div class="flex items-start gap-4 p-4 bg-green-50 rounded-2xl">
                           <span class="text-green-600 mt-1">${icons.shieldCheck || '✓'}</span>
                           <p class="text-xs font-black text-green-800 leading-relaxed uppercase tracking-tight">Best time for harvest is between 7 AM - 10 AM tomorrow for maximum freshness.</p>
                        </div>
                     </div>
                  </div>
               </div>

               <div class="bg-white rounded-[2rem] border border-gray-100 shadow-sm overflow-hidden">
                 <div class="p-8 border-b border-gray-50 flex justify-between items-center">
                    <h3 class="text-xl font-black text-gray-900 tracking-tight">Recent Deliveries</h3>
                    <button class="text-xs font-black text-green-600 uppercase tracking-widest hover:underline bg-transparent border-none cursor-pointer view-all-orders">View History</button>
                 </div>
                 <div class="p-4 overflow-x-auto" id="orders-table"></div>
                  <div id="orders-empty" class="hidden p-20 text-center">
                    <div class="text-gray-200">${icons.box}</div>
                    <p class="mt-4 font-bold text-gray-300 uppercase text-xs tracking-widest">No recent transactions</p>
                 </div>
               </div>
            </div>

           <!-- INVENTORY -->
           <div data-panel="inventory" class="hidden animate-in">
              <div class="flex justify-between items-end mb-8">
                 <div>
                    <h3 class="text-2xl font-black text-gray-900 tracking-tight">Product Inventory</h3>
                    <p class="text-gray-400 font-bold text-xs uppercase tracking-widest mt-1">Manage your active marketplace listings</p>
                 </div>
                 <button class="bg-gray-900 text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg hover:bg-black transition-all add-product-trigger">
                    ${icons.plus} Register Produce
                 </button>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4" id="products-list"></div>
                <div id="products-empty" class="hidden p-32 text-center rounded-[3rem] border-2 border-dashed border-gray-200">
                  <div class="w-20 h-20 bg-gray-50 text-gray-200 rounded-full flex items-center justify-center mb-6">${icons.box}</div>
                  <h4 class="font-black text-gray-900 text-xl tracking-tight">Inventory is Empty</h4>
                  <p class="text-gray-400 font-medium mt-2 max-w-xs mx-auto">Start listing your fresh farm products to reach thousands of customers.</p>
                  <button class="bg-green-600 text-white mt-8 px-10 py-4 rounded-2xl font-black text-sm shadow-xl hover:bg-green-700 transition-all add-product-trigger">Create My First Listing</button>
              </div>
           </div>

           <!-- FULL ORDERS -->
           <div data-panel="orders" class="hidden animate-in">
              <div class="bg-white rounded-[2rem] border border-gray-100 shadow-sm overflow-hidden">
                <div class="p-8 border-b border-gray-50">
                   <h3 class="text-xl font-black text-gray-900 tracking-tight">Order Management</h3>
                   <p class="text-gray-400 font-bold text-xs uppercase tracking-widest mt-1">Accept & Fulfill incoming orders</p>
                </div>
                <div class="p-4 overflow-x-auto" id="orders-table-full"></div>
                <div id="orders-empty-full" class="hidden p-32 text-center">
                   <p class="font-bold text-gray-300 uppercase text-xs tracking-widest">No order history found</p>
                </div>
              </div>
           </div>
        </div>
      </main>
    </div>

    <style>
      @keyframes slideUp { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }
      @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
      @keyframes scrollText {
        0% { transform: translateX(0); }
        100% { transform: translateX(-50%); }
      }
      .animate-scroll-text {
        animation: scrollText 30s linear infinite;
        width: max-content;
      }
      .slide-up { animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
      .fade-in { animation: fadeIn 0.4s ease-out; }
      .animate-in { animation: slideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) both; }
      
      /* Smooth scroll for side panels */
      .dash-panel { scroll-behavior: smooth; }
      
      /* Custom Table Hover Effects */
      tbody tr:hover { background-color: rgba(249, 250, 251, 0.8) !important; }
      .group:hover .group-hover\:opacity-100 { opacity: 1 !important; transform: translateX(0); }
      .group .group-hover\:opacity-100 { transform: translateX(10px); transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
    </style>
  `;

  // Initialize Price Trends Chart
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

  // Bind side tabs
  container.querySelectorAll('.dash-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(container, btn.dataset.tab));
  });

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

  init(container);
}

import { api } from '../api.js';
import { showToast } from '../modal.js';
import { navigateTo } from '../router.js';

export function renderAddProduct(container, ctx) {
  const productId = (ctx && ctx.params && typeof ctx.params.get === 'function' && ctx.params.get('id')) || null;
  container.innerHTML = `
    <div class="bg-[#f3f7f4] min-h-screen flex">
      <aside class="hidden md:flex w-60 flex-shrink-0 bg-[var(--nav-bg)] min-h-screen flex-col p-4 border-r border-[var(--nav-border)]">
        <span class="p-4 font-display text-xl text-[var(--gold)] border-b border-white/10">Kisan<span class="text-white">Bazaar</span></span>
        <nav class="p-4 flex-1 flex flex-col gap-1">
          <button type="button" data-nav="#/farmer" class="text-left py-2 px-4 text-white/70 hover:text-white rounded-lg border-none cursor-pointer">Dashboard</button>
          <button type="button" data-nav="#/add-product" class="text-left py-2 px-4 text-white bg-[var(--green-mid)] rounded-lg border-none cursor-pointer">Add Product</button>
          <button type="button" data-nav="#/browse" class="text-left py-2 px-4 text-white/70 hover:text-white rounded-lg border-none cursor-pointer">Browse</button>
        </nav>
      </aside>
      <main class="flex-1 p-8">
        <div class="max-w-2xl">
          <h1 class="font-display text-2xl text-[var(--green-dark)] mb-2">Add Product</h1>
          <p class="text-sm text-[var(--text-muted)] mb-6">List your produce for consumers to buy</p>
          <div id="auth-required" class="hidden card">
            <p class="text-[var(--text-muted)] mb-4">Please log in as a farmer.</p>
            <button type="button" data-nav="#/login" class="btn-primary">Login</button>
          </div>
          <form id="product-form" class="card space-y-4 hidden">
            <div>
              <label class="label">Product name *</label>
              <input type="text" id="name" class="input" required placeholder="e.g. Fresh Tomatoes"/>
            </div>
            <div>
              <label class="label">Description</label>
              <textarea id="description" class="input min-h-[80px]" placeholder="Short description"></textarea>
            </div>
            <div>
              <label class="label">Category *</label>
              <select id="categoryId" class="input" required></select>
            </div>
            <div>
              <label class="label">Image URL</label>
              <input type="url" id="imageUrl" class="input" placeholder="https://example.com/image.jpg"/>
              <p class="text-xs text-[var(--text-muted)] mt-1">Optional. Link to a product image.</p>
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="label">Price (₹) *</label>
                <input type="number" id="price" class="input" min="0" step="0.01" required placeholder="28"/>
              </div>
              <div>
                <label class="label">Unit *</label>
                <input type="text" id="unit" class="input" required placeholder="kg, bunch, piece"/>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="label">Stock *</label>
                <input type="number" id="stock" class="input" min="0" required placeholder="50"/>
              </div>
              <div>
                <label class="label">Location</label>
                <input type="text" id="location" class="input" placeholder="Nashik"/>
              </div>
            </div>
            <div class="flex gap-3 pt-4">
              <button type="submit" class="btn-primary flex-1 py-3">Save Product</button>
              <button type="button" data-nav="#/farmer" class="btn-ghost py-3">Cancel</button>
            </div>
          </form>
        </div>
      </main>
    </div>
  `;
  container.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => navigateTo(btn.getAttribute('data-nav')));
  });

  (async function init() {
    if (!api.isLoggedIn()) {
      container.querySelector('#auth-required').classList.remove('hidden');
      return;
    }
    const { data: user } = await api.auth.me().catch(() => ({ data: null }));
    if (!user || (user.role !== 'farmer' && user.role !== 'admin')) {
      container.querySelector('#auth-required').classList.remove('hidden');
      const p = container.querySelector('#auth-required p');
      if (p) p.textContent = 'Farmer account required.';
      return;
    }
    const { data: categories } = await api.categories.list();
    const sel = container.querySelector('#categoryId');
    sel.innerHTML = '<option value="">Select category</option>';
    categories.forEach((c) => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = c.name;
      sel.appendChild(opt);
    });
    if (productId) {
      const { data: product } = await api.products.get(productId).catch(() => ({ data: null }));
      if (product && (product.farmerId === user.id || user.role === 'admin')) {
        container.querySelector('#name').value = product.name;
        container.querySelector('#description').value = product.description || '';
        container.querySelector('#categoryId').value = product.categoryId;
        container.querySelector('#price').value = product.price;
        container.querySelector('#unit').value = product.unit;
        container.querySelector('#stock').value = product.stock;
        container.querySelector('#location').value = product.location || '';
        container.querySelector('#imageUrl').value = product.imageUrl || '';
        container.querySelector('h1').textContent = 'Edit Product';
      }
    }
    container.querySelector('#product-form').classList.remove('hidden');
  })();

  container.querySelector('#product-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      name: container.querySelector('#name').value.trim(),
      description: container.querySelector('#description').value.trim() || undefined,
      categoryId: container.querySelector('#categoryId').value,
      price: parseFloat(container.querySelector('#price').value),
      unit: container.querySelector('#unit').value.trim(),
      stock: parseInt(container.querySelector('#stock').value, 10),
      location: container.querySelector('#location').value.trim() || undefined,
      imageUrl: container.querySelector('#imageUrl').value.trim() || undefined,
    };
    try {
      if (productId) {
        await api.products.update(productId, payload);
        showToast('Product updated');
      } else {
        await api.products.create(payload);
        showToast('Product added');
      }
      setTimeout(() => navigateTo('#/farmer'), 800);
    } catch (err) {
      showToast(err.message || 'Failed to save', 'error');
    }
  });
}

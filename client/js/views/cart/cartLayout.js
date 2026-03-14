import { getCartDrawerTemplate, getCartItemTemplate } from './cartTemplates.js';

export function renderCartDrawerLayout(container) {
  container.innerHTML = getCartDrawerTemplate();
}

export function renderCartItems(listContainer, items) {
  listContainer.innerHTML = items.map(item => {
    const p = item.product || {};
    const price = item.variant ? item.variant.price : (p.price || 0);
    const mrp = item.variant ? (item.variant.mrp || item.variant.price) : (p.mrp || p.price || price);
    const unit = item.variant ? item.variant.unit : (p.unit || 'unit');
    return getCartItemTemplate(item, p, price, mrp, unit);
  }).join('');
}

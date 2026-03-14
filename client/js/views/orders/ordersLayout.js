import { getOrdersLayoutTemplate, getOrderCardTemplate } from './ordersTemplates.js';

export function renderOrdersLayout(container, currentFilter) {
  container.innerHTML = getOrdersLayoutTemplate(currentFilter);
}

export function renderOrderCard(order) {
  const card = document.createElement('div');
  card.className = 'bg-white p-6 md:p-8 rounded-[2rem] border border-gray-100 shadow-sm hover:border-green-200 transition-all group cursor-pointer';
  card.innerHTML = getOrderCardTemplate(order);
  return card;
}

import { getOrdersLayoutTemplate, getOrderCardTemplate } from './ordersTemplates.js';

export function renderOrdersLayout(container, currentFilter) {
  container.innerHTML = getOrdersLayoutTemplate(currentFilter);
}

export function renderOrderCard(order) {
  const card = document.createElement('div');
  card.className = 'bg-white p-6 md:p-8 rounded-[2rem] border border-gray-100 shadow-sm hover:border-green-200 transition-all group cursor-pointer';
  
  let statusColor = 'bg-gray-100 text-gray-500';
  if (order.status === 'pending') statusColor = 'bg-yellow-100 text-yellow-700';
  if (order.status === 'accepted') statusColor = 'bg-blue-100 text-blue-700';
  if (order.status === 'dispatched') statusColor = 'bg-indigo-100 text-indigo-700';
  if (order.status === 'delivered') statusColor = 'bg-green-100 text-green-700';
  if (order.status === 'cancelled') statusColor = 'bg-red-100 text-red-700';

  const itemsLabel = order.items.map(i => i.product?.name || 'Item').join(', ');

  card.innerHTML = getOrderCardTemplate(order, statusColor, itemsLabel);
  return card;
}

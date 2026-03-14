import { api } from '../../api.js';
import { showToast } from '../../modal.js';
import { navigateTo } from '../../router.js';
import { openPodVerificationModal } from '../delivery/podModal.js';
import { requireAuth } from '../../hooks/session.js';
import { runSafe } from '../../hooks/asyncAction.js';
import { getDeliveryPortalLayout } from './deliveryPortalLayout.js';
import { getAccessDeniedTemplate, getDeliveryCardTemplate, getEmptyDeliveriesTemplate } from './deliveryPortalTemplates.js';

export function initDeliveryPortalController(container, ctx) {
  const user = requireAuth({ roles: ['delivery', 'admin'] });
  if (!user) {
    container.innerHTML = getAccessDeniedTemplate();
    container.querySelector('#delivery-return-home')?.addEventListener('click', () => (ctx?.navigateTo ? ctx.navigateTo('#/') : navigateTo('#/')));
    return;
  }

  container.innerHTML = getDeliveryPortalLayout();

  async function loadDeliveries() {
    const list = container.querySelector('#deliveries-list');
    const data = await runSafe(async () => {
      const { data } = await api.orders.list({ limit: 50 });
      return data || [];
    }, { errorMessage: 'Load failure' });

    if (!data) return;

    const actionable = data.filter((order) => ['accepted', 'dispatched'].includes(order.status));
    if (actionable.length === 0) {
      list.innerHTML = getEmptyDeliveriesTemplate();
      return;
    }

    list.innerHTML = '';
    actionable.forEach(order => {
      const assignmentStatus = order.assignment?.status || (order.assignment ? 'assigned' : 'unassigned');
      const statusLabel = assignmentStatus.replaceAll('_', ' ');
      
      const div = document.createElement('div');
      div.className = 'delivery-card flex flex-col bg-white rounded-[2.5rem] p-8 border border-gray-100 shadow-sm overflow-hidden relative fade-in min-h-[280px]';
      div.innerHTML = getDeliveryCardTemplate(order, assignmentStatus, statusLabel);

      div.querySelector('.primary-action')?.addEventListener('click', async () => {
        const status = assignmentStatus;
        if (status === 'assigned') {
          const ok = await runSafe(async () => {
            await api.orders.updateAssignment(order.id, { status: 'accepted' });
            return true;
          }, { errorMessage: 'Action failed' });
          if (!ok) return;
          showToast('Assignment accepted');
          await loadDeliveries();
          return;
        }
        if (status === 'accepted') {
          const ok = await runSafe(async () => {
            await api.orders.updateAssignment(order.id, { status: 'out_for_delivery' });
            return true;
          }, { errorMessage: 'Action failed' });
          if (!ok) return;
          showToast('Marked out for delivery');
          await loadDeliveries();
          return;
        }
        openPodVerificationModal(order, loadDeliveries);
      });

      div.querySelector('.secondary-action')?.addEventListener('click', async () => {
        const ok = await runSafe(async () => {
          await api.orders.updateAssignment(order.id, { status: 'out_for_delivery' });
          return true;
        }, { errorMessage: 'Action failed' });
        if (!ok) return;
        showToast('Status updated');
        await loadDeliveries();
      });

      list.appendChild(div);
    });
  }

  container.querySelector('#refresh-deliveries').addEventListener('click', loadDeliveries);
  loadDeliveries();
}
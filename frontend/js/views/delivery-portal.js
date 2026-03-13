import { api } from '../api.js';
import { icons } from '../utils/icons.js';
import { showToast } from '../modal.js';
import { navigateTo } from '../router.js';
import { openPodVerificationModal } from './delivery/podModal.js';
import { requireAuth } from '../hooks/session.js';
import { runSafe } from '../hooks/asyncAction.js';

export function renderDeliveryPortal(container, ctx) {
  const user = requireAuth({ roles: ['delivery', 'admin'] });
  if (!user) {
    container.innerHTML = `
      <div class="p-12 text-center">
        <h2 class="text-2xl font-black text-gray-900">Access Denied</h2>
        <p class="text-gray-400 mt-2">Delivery assistant role required.</p>
        <button type="button" id="delivery-return-home" class="mt-6 bg-green-600 text-white px-8 py-3 rounded-xl font-bold cursor-pointer">Return Home</button>
      </div>
    `;
    container.querySelector('#delivery-return-home')?.addEventListener('click', () => (ctx?.navigateTo ? ctx.navigateTo('#/') : navigateTo('#/')));
    return;
  }

  container.innerHTML = `
    <div class="min-h-screen bg-gray-50 pb-20">
      <div class="max-w-6xl mx-auto px-6 pt-32">
        <header class="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div>
            <h1 class="text-3xl font-black text-gray-900 tracking-tighter">Delivery Portal</h1>
            <p class="text-gray-400 font-bold text-xs uppercase tracking-widest mt-1">Active Dispatches & Fulfillment</p>
          </div>
          <div class="flex items-center gap-4">
             <div class="bg-white border border-gray-100 rounded-2xl p-3 flex items-center gap-4 shadow-sm">
                <span class="w-8 h-8 flex items-center justify-center bg-indigo-50 text-indigo-500 rounded-xl">${icons.info || 'ℹ'}</span>
                <div>
                   <p class="text-[10px] font-black text-gray-400 uppercase leading-none">Status</p>
                   <p class="text-xs font-black text-gray-900 mt-1">Operational</p>
                </div>
             </div>
             <button id="refresh-deliveries" class="w-12 h-12 flex items-center justify-center bg-white border border-gray-100 rounded-2xl hover:bg-gray-50 hover:scale-105 transition-all shadow-sm">
               <span class="w-5 h-5 text-gray-400">${icons.refresh || '⟳'}</span>
             </button>
          </div>
        </header>

        <div id="deliveries-list" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <div class="col-span-full py-32 text-center">
            <div class="w-12 h-12 border-4 border-gray-200 border-t-green-600 rounded-full animate-spin mx-auto mb-4"></div>
            <p class="text-gray-300 font-black uppercase tracking-widest text-xs">Syncing Route Data...</p>
          </div>
        </div>
      </div>
    </div>
    
    <style>
      .delivery-card { transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
      .delivery-card:hover { transform: translateY(-8px); border-color: #16a34a; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.08); }
      .verify-btn { transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
      .verify-btn:hover { letter-spacing: 0.1em; transform: scale(1.02); }
      @keyframes scaleIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
      .scale-in { animation: scaleIn 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
    </style>
  `;

  async function loadDeliveries() {
    const list = container.querySelector('#deliveries-list');
    const data = await runSafe(async () => {
      const { data } = await api.orders.list({ limit: 50 });
      return data || [];
    }, { errorMessage: 'Load failure' });

    if (!data) return;

    const actionable = data.filter((order) => ['accepted', 'dispatched'].includes(order.status));
    if (actionable.length === 0) {
      list.innerHTML = `
        <div class="col-span-full py-32 text-center bg-white border-2 border-dashed border-gray-100 rounded-[3rem]">
          <h3 class="text-xl font-black text-gray-900">No pending deliveries</h3>
          <p class="text-gray-400 mt-2 font-bold uppercase text-[10px] tracking-widest">All orders have been fulfilled.</p>
        </div>
      `;
      return;
    }

    list.innerHTML = '';
    actionable.forEach(order => {
      const assignmentStatus = order.assignment?.status || (order.assignment ? 'assigned' : 'unassigned');
      const statusLabel = assignmentStatus.replaceAll('_', ' ');
      const div = document.createElement('div');
      div.className = 'delivery-card bg-white rounded-[2.5rem] p-8 border border-gray-100 shadow-sm overflow-hidden relative fade-in';
      div.innerHTML = `
          <div class="absolute top-0 right-0 p-6">
             <span class="bg-indigo-50 text-indigo-600 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border border-indigo-100/50">${statusLabel}</span>
          </div>
          <div class="mb-8">
            <p class="text-[10px] font-black text-gray-300 uppercase tracking-[0.2em] mb-1">Route Identifier</p>
            <h4 class="text-xl font-black text-gray-900">#${order.id.slice(-6).toUpperCase()}</h4>
          </div>
          
          <div class="space-y-6 mb-10">
            <div class="flex items-start gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-100/50">
              <span class="w-10 h-10 flex items-center justify-center bg-white text-green-600 rounded-xl shadow-sm">${icons.user}</span>
              <div class="flex-1 min-w-0">
                <p class="text-xs font-black text-gray-900 truncate">${order.user.firstName} ${order.user.lastName}</p>
                <p class="text-[10px] text-gray-400 font-bold mt-1 tracking-tight">${order.user.phone}</p>
              </div>
            </div>
            <div class="flex items-start gap-4 px-2">
              <span class="w-10 h-10 flex items-center justify-center text-green-600 rounded-xl bg-green-50/50">${icons.mapPin}</span>
              <div class="flex-1">
                <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Destination</p>
                <p class="text-xs text-gray-600 font-medium leading-relaxed">${order.shippingAddress ? [order.shippingAddress.addressLine, order.shippingAddress.city, order.shippingAddress.state, order.shippingAddress.pincode].filter(Boolean).join(', ') : (order.user?.location || 'See order manifest')}</p>
              </div>
            </div>
          </div>

          <div class="space-y-2">
            <button type="button" class="verify-btn primary-action w-full ${assignmentStatus === 'unassigned' ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'bg-gray-900 text-white hover:bg-black'} py-5 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-gray-900/10 transition-all flex items-center justify-center gap-3" data-id="${order.id}" data-status="${assignmentStatus}" ${assignmentStatus === 'unassigned' ? 'disabled' : ''}>
              ${assignmentStatus === 'unassigned' ? 'Awaiting Assignment' : assignmentStatus === 'assigned' ? 'Accept Assignment' : assignmentStatus === 'accepted' ? 'Mark Picked Up' : 'Verify Completion'}
            </button>
            ${assignmentStatus !== 'out_for_delivery' && assignmentStatus !== 'delivered' && assignmentStatus !== 'unassigned' ? `<button type="button" class="secondary-action w-full bg-gray-50 text-gray-700 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-gray-100 transition-all border-none cursor-pointer" data-id="${order.id}">Mark Out For Delivery</button>` : ''}
          </div>
        `;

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
            await api.orders.updateAssignment(order.id, { status: 'picked_up' });
            return true;
          }, { errorMessage: 'Action failed' });
          if (!ok) return;
          showToast('Marked as picked up');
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

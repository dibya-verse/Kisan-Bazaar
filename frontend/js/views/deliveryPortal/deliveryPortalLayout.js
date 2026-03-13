import { icons } from '../../utils/icons.js';

export function getDeliveryPortalLayout() {
  return `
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
}
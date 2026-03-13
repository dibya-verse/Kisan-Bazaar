import { api } from '../api.js';
import { icons } from '../utils/icons.js';
import { showToast, showModal } from '../modal.js';
import { navigateTo } from '../router.js';

export function renderDeliveryPortal(container, ctx) {
  const user = api.getStoredUser();
  if (!user || (user.role !== 'delivery' && user.role !== 'admin')) {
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
    try {
      const { data } = await api.orders.list({ status: 'dispatched' });
      if (data.length === 0) {
        list.innerHTML = `
          <div class="col-span-full py-32 text-center bg-white border-2 border-dashed border-gray-100 rounded-[3rem]">
            <h3 class="text-xl font-black text-gray-900">No pending deliveries</h3>
            <p class="text-gray-400 mt-2 font-bold uppercase text-[10px] tracking-widest">All orders have been fulfilled.</p>
          </div>
        `;
        return;
      }

      list.innerHTML = '';
      data.forEach(order => {
        const div = document.createElement('div');
        div.className = 'delivery-card bg-white rounded-[2.5rem] p-8 border border-gray-100 shadow-sm overflow-hidden relative fade-in';
        div.innerHTML = `
          <div class="absolute top-0 right-0 p-6">
             <span class="bg-indigo-50 text-indigo-600 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border border-indigo-100/50">In Transit</span>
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

          <button class="verify-btn w-full bg-gray-900 text-white py-5 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-gray-900/10 hover:bg-black transition-all flex items-center justify-center gap-3" data-id="${order.id}">
             Verify Completion
          </button>
        `;

        div.querySelector('.verify-btn').addEventListener('click', () => {
          showVerifyModal(order);
        });

        list.appendChild(div);
      });
    } catch (e) {
      showToast('Load failure', 'error');
    }
  }

  function showVerifyModal(order) {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 z-[300] bg-gray-900/40 backdrop-blur-xl flex items-center justify-center p-6 fade-in';
    modal.innerHTML = `
      <div class="bg-white rounded-[3rem] max-w-sm w-full max-h-[90vh] shadow-2xl scale-in relative overflow-hidden flex flex-col">
        <button class="absolute top-6 right-6 z-20 p-2 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors close-modal">${icons.x}</button>
        <div class="p-10 overflow-y-auto">
          <h3 class="text-2xl font-black text-gray-900 tracking-tight mb-2">Confirm Delivery</h3>
          <p class="text-gray-400 font-bold text-[10px] uppercase tracking-widest mb-8">Enter the 6-digit OTP from the customer.</p>
          
          <div class="relative mb-6">
            <input type="text" id="otp-input" maxlength="6" class="w-full text-center text-3xl font-black tracking-[0.5em] py-4 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:border-green-600 outline-none transition-all" placeholder="••••••"/>
          </div>

          <button id="confirm-otp" class="w-full bg-green-600 text-white py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl hover:bg-green-700 transition-all">Complete Fulfillment</button>
          <button id="cancel-otp" class="mt-4 text-gray-400 font-black text-[10px] uppercase tracking-widest hover:text-gray-900 transition-all border-none bg-transparent cursor-pointer">Go Back</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    
    const close = () => modal.remove();
    modal.querySelector('.close-modal').addEventListener('click', close);
    modal.querySelector('#cancel-otp').addEventListener('click', close);

    const otpInput = modal.querySelector('#otp-input');
    const confirmBtn = modal.querySelector('#confirm-otp');
    const stepLabel = modal.querySelector('p.text-gray-400');
    const headerTitle = modal.querySelector('h3');

    // Hide OTP fields initially
    otpInput.parentElement.classList.add('hidden');
    confirmBtn.classList.add('hidden');

    // Create Photo Upload Area
    const uploadArea = document.createElement('div');
    uploadArea.className = 'mb-6 p-10 border-4 border-dashed border-gray-100 rounded-[2.5rem] flex flex-col items-center justify-center cursor-pointer hover:border-green-600 hover:bg-green-50/30 transition-all group scale-in';
    uploadArea.innerHTML = `
      <div class="w-16 h-16 bg-gray-50 text-gray-300 rounded-3xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
        <span class="w-8 h-8">${icons.camera || '📸'}</span>
      </div>
      <p class="text-xs font-black text-gray-400 uppercase tracking-widest group-hover:text-green-600">Snap PoD Photo</p>
      <input type="file" accept="image/*" class="hidden" capture="environment" id="pod-upload-input"/>
    `;
    modal.querySelector('.p-10').insertBefore(uploadArea, otpInput.parentElement);

    let podUrl = '';

    uploadArea.onclick = () => uploadArea.querySelector('input').click();

    uploadArea.querySelector('input').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      uploadArea.innerHTML = `
        <div class="w-12 h-12 border-4 border-gray-200 border-t-green-600 rounded-full animate-spin"></div>
        <p class="text-[10px] font-black text-green-600 uppercase tracking-widest mt-4">Processing Proof...</p>
      `;

      try {
        const res = await api.upload.image(file);
        podUrl = res?.data?.url ?? res?.url;
        
        // Success Transition
        uploadArea.innerHTML = `
          <div class="w-16 h-16 bg-green-100 text-green-600 rounded-3xl flex items-center justify-center mb-4">
            <span class="w-8 h-8">${icons.check || '✓'}</span>
          </div>
          <p class="text-xs font-black text-green-600 uppercase tracking-widest">Photo Captured</p>
        `;
        
        // Show OTP step
        otpInput.parentElement.classList.remove('hidden');
        confirmBtn.classList.remove('hidden');
        stepLabel.textContent = "Final Step: Enter Customer OTP";
        headerTitle.textContent = "Verification Ready";
        
      } catch (err) {
        showToast('Photo upload failed', 'error');
        uploadArea.innerHTML = `
           <p class="text-[10px] font-black text-red-500 uppercase">Retry Upload</p>
        `;
      }
    };

    confirmBtn.addEventListener('click', async () => {
      const otp = otpInput.value;
      if (otp.length !== 6) return showToast('Invalid OTP format', 'error');
      if (!podUrl) return showToast('Proof of Delivery required', 'error');
      
      confirmBtn.disabled = true;
      confirmBtn.innerHTML = `<span class="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>`;

      try {
        await api.orders.verifyOtp(order.id, otp, podUrl);
        showToast('Fulfillment complete!');
        modal.remove();
        loadDeliveries();
      } catch (err) {
        confirmBtn.disabled = false;
        confirmBtn.textContent = "Complete Fulfillment";
        showToast(err.message, 'error');
      }
    });
  }

  container.querySelector('#refresh-deliveries').addEventListener('click', loadDeliveries);
  loadDeliveries();
}

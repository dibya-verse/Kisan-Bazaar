import { api } from '../../api.js';
import { showToast } from '../../modal.js';
import { icons } from '../../utils/icons.js';

export function openPodVerificationModal(order, onDone) {
  const isCod = !order?.paymentMethodId;
  const modal = document.createElement('div');
  modal.className = 'fixed inset-0 z-[300] bg-gray-900/40 backdrop-blur-xl flex items-center justify-center p-6 fade-in';
  modal.innerHTML = `
    <div class="bg-white rounded-[3rem] max-w-sm w-full max-h-[90vh] shadow-2xl scale-in relative overflow-hidden flex flex-col">
      <button type="button" class="absolute top-6 right-6 z-20 p-2 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors close-modal">${icons.x || '✕'}</button>
      <div class="p-10 overflow-y-auto">
        <h3 class="text-2xl font-black text-gray-900 tracking-tight mb-2">Confirm Delivery</h3>
        <p class="text-gray-400 font-bold text-[10px] uppercase tracking-widest mb-8">Upload proof and verify OTP.</p>

        <div class="mb-6 p-10 border-4 border-dashed border-gray-100 rounded-[2.5rem] flex flex-col items-center justify-center cursor-pointer hover:border-green-600 hover:bg-green-50/30 transition-all group upload-area">
          <div class="w-16 h-16 bg-gray-50 text-gray-300 rounded-3xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <span class="w-8 h-8">${icons.camera || '📸'}</span>
          </div>
          <p class="text-xs font-black text-gray-400 uppercase tracking-widest group-hover:text-green-600">Snap PoD Photo</p>
          <input type="file" accept="image/*" class="hidden" capture="environment" id="pod-upload-input"/>
        </div>

        <div class="relative mb-6 otp-wrap hidden">
          <input type="text" id="otp-input" maxlength="6" class="w-full text-center text-3xl font-black tracking-[0.5em] py-4 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:border-green-600 outline-none transition-all" placeholder="••••••"/>
        </div>

        <div class="cod-wrap hidden mb-6 p-3 bg-amber-50 border border-amber-100 rounded-xl">
          <label class="flex items-center gap-2 text-[11px] font-bold text-amber-800">
            <input type="checkbox" id="cod-collected" class="accent-amber-600" />
            COD cash collected (₹${order?.total || 0})
          </label>
        </div>

        <button type="button" id="confirm-otp" class="w-full bg-green-600 text-white py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl hover:bg-green-700 transition-all hidden">Complete Fulfillment</button>
        <button type="button" id="cancel-otp" class="mt-4 text-gray-400 font-black text-[10px] uppercase tracking-widest hover:text-gray-900 transition-all border-none bg-transparent cursor-pointer">Go Back</button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  let podUrl = '';

  const close = () => modal.remove();
  modal.querySelector('.close-modal')?.addEventListener('click', close);
  modal.querySelector('#cancel-otp')?.addEventListener('click', close);

  const uploadArea = modal.querySelector('.upload-area');
  const fileInput = modal.querySelector('#pod-upload-input');
  const otpWrap = modal.querySelector('.otp-wrap');
  const codWrap = modal.querySelector('.cod-wrap');
  const confirmBtn = modal.querySelector('#confirm-otp');
  const codCollectedInput = modal.querySelector('#cod-collected');

  uploadArea.addEventListener('click', () => fileInput.click());

  fileInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    uploadArea.innerHTML = `
      <div class="w-12 h-12 border-4 border-gray-200 border-t-green-600 rounded-full animate-spin"></div>
      <p class="text-[10px] font-black text-green-600 uppercase tracking-widest mt-4">Processing Proof...</p>
    `;

    try {
      const res = await api.upload.image(file);
      podUrl = res?.data?.url ?? res?.url;
      uploadArea.innerHTML = `
        <div class="w-16 h-16 bg-green-100 text-green-600 rounded-3xl flex items-center justify-center mb-4">
          <span class="w-8 h-8">${icons.check || '✓'}</span>
        </div>
        <p class="text-xs font-black text-green-600 uppercase tracking-widest">Photo Captured</p>
      `;
      otpWrap.classList.remove('hidden');
      if (isCod) codWrap?.classList.remove('hidden');
      confirmBtn.classList.remove('hidden');
    } catch (err) {
      showToast('Photo upload failed', 'error');
      close();
    }
  });

  confirmBtn.addEventListener('click', async () => {
    const otp = modal.querySelector('#otp-input')?.value || '';
    if (otp.length !== 6) {
      showToast('Invalid OTP format', 'error');
      return;
    }
    if (!podUrl) {
      showToast('Proof of delivery is required', 'error');
      return;
    }
    if (isCod && !codCollectedInput?.checked) {
      showToast('Please confirm COD cash collection', 'error');
      return;
    }

    confirmBtn.disabled = true;
    confirmBtn.innerHTML = '<span class="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>';

    try {
      if (isCod) {
        await api.orders.updateAssignment(order.id, {
          status: 'out_for_delivery',
          notes: `COD_COLLECTED:₹${order?.total || 0}`,
        });
      }
      await api.orders.verifyOtp(order.id, otp, podUrl);
      showToast('Fulfillment complete');
      close();
      if (onDone) onDone();
    } catch (err) {
      confirmBtn.disabled = false;
      confirmBtn.textContent = 'Complete Fulfillment';
      showToast(err.message || 'Verification failed', 'error');
    }
  });
}

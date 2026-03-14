import { icons } from './utils/icons.js';

export function showModal(options) {
  const { title, body, onConfirm, onCancel, confirmText = 'Confirm', cancelText = 'Cancel', danger = false } = options;
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'modal-title');
  overlay.innerHTML = `
    <div class="modal-box relative overflow-hidden flex flex-col" role="document">
      <button type="button" class="absolute top-4 right-4 p-2 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors close-modal-standard">${icons.x}</button>
      <div class="p-8 overflow-y-auto max-h-[calc(90vh-100px)]">
        <h2 id="modal-title" class="modal-title">${title}</h2>
        <div class="mt-3 text-sm text-gray-600">${body}</div>
        <div class="modal-actions mt-8 flex justify-end gap-3">
          <button type="button" class="btn-ghost modal-cancel px-5 py-2.5 font-black text-[10px] uppercase tracking-widest">${cancelText}</button>
          <button type="button" class="${danger ? 'btn-danger' : 'btn-primary'} modal-confirm px-5 py-2.5 font-black text-[10px] uppercase tracking-widest">${confirmText}</button>
        </div>
      </div>
    </div>
  `;
  const close = () => {
    overlay.remove();
    document.body.style.overflow = '';
    if (onCancel) onCancel();
  };
  overlay.querySelector('.modal-cancel').addEventListener('click', close);
  overlay.querySelector('.close-modal-standard').addEventListener('click', close);
  overlay.querySelector('.modal-confirm').addEventListener('click', async () => {
    if (onConfirm) {
      const result = onConfirm();
      if (result && typeof result.then === 'function') await result;
    }
    close();
  });
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });
  document.addEventListener('keydown', function esc(e) {
    if (e.key === 'Escape') {
      close();
      document.removeEventListener('keydown', esc);
    }
  });
  document.body.style.overflow = 'hidden';
  document.body.appendChild(overlay);
}

export function showToast(message, type = 'success') {
  const el = document.createElement('div');
  el.className = `fixed bottom-4 right-4 z-50 rounded-lg px-4 py-3 shadow-lg ${type === 'error' ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`;
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

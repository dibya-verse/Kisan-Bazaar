export function showModal(options) {
  const { title, body, onConfirm, onCancel, confirmText = 'Confirm', cancelText = 'Cancel', danger = false } = options;
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'modal-title');
  overlay.innerHTML = `
    <div class="modal-box" role="document">
      <h2 id="modal-title" class="modal-title">${title}</h2>
      <div class="mt-3 text-sm text-gray-600">${body}</div>
      <div class="modal-actions">
        <button type="button" class="btn-ghost modal-cancel">${cancelText}</button>
        <button type="button" class="${danger ? 'btn-danger' : 'btn-primary'} modal-confirm">${confirmText}</button>
      </div>
    </div>
  `;
  const close = () => {
    overlay.remove();
    document.body.style.overflow = '';
    if (onCancel) onCancel();
  };
  overlay.querySelector('.modal-cancel').addEventListener('click', close);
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

import { showToast } from '../modal.js';

export async function runSafe(action, options = {}) {
  const {
    errorMessage = 'Action failed',
    onError,
  } = options;

  try {
    return await action();
  } catch (e) {
    if (onError) onError(e);
    showToast(e?.message || errorMessage, 'error');
    return null;
  }
}

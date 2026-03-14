import { api } from '../../api.js';
import { navigateTo } from '../../router.js';
import { showToast } from '../../modal.js';
import { requireAuth } from '../../hooks/session.js';
import { getProfileLayout } from './profileLayout.js';
import { getSecurityTemplate, getOverviewTemplate, getAddressesTemplate, getPaymentsTemplate } from './profileTemplates.js';

let currentSection = 'overview';

export function initProfileController(container, ctx) {
  const user = requireAuth({ fallbackPath: '#/login' });
  if (!user) {
    return;
  }

  container.innerHTML = getProfileLayout(user);

  container.querySelectorAll('.profile-nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      currentSection = btn.dataset.section;
      updateView(container);
    });
  });

  container.querySelector('#logout-btn').addEventListener('click', () => {
    api.logout();
    navigateTo('#/login');
  });

  updateView(container);
}

function updateView(container) {
  const content = container.querySelector('#profile-dynamic-content');
  const user = api.getStoredUser();
  const canSeeAddressesPayments = user && (user.role === 'consumer' || user.role === 'admin');

  container.querySelectorAll('.profile-nav-btn').forEach(btn => {
    const isActive = btn.dataset.section === currentSection;
    btn.classList.toggle('bg-gray-900', isActive);
    btn.classList.toggle('text-white', isActive);
    btn.classList.toggle('text-gray-400', !isActive);
    btn.classList.toggle('hover:bg-gray-50', !isActive);
    btn.classList.toggle('hover:text-gray-900', !isActive);
  });

  if (currentSection === 'overview') {
    content.innerHTML = getOverviewTemplate(user);
  } else if (currentSection === 'addresses' && canSeeAddressesPayments) {
    content.innerHTML = getAddressesTemplate(); // Fallback/Overview is what the original did essentially, but let's keep separate
  } else if (currentSection === 'payments' && canSeeAddressesPayments) {
    content.innerHTML = getPaymentsTemplate();
  } else if (currentSection === 'security') {
    content.innerHTML = getSecurityTemplate();
    content.querySelector('#change-pw-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const body = Object.fromEntries(fd);
      if (body.newPassword !== content.querySelector('#confirm-pw').value) {
        return showToast('Passwords do not match', 'error');
      }
      try {
        await api.auth.changePassword(body);
        showToast('Password changed successfully');
        e.target.reset();
      } catch (err) {
        showToast(err.message || 'Password change failed', 'error');
      }
    });
  } else {
    // If unauthorized or fallback
    content.innerHTML = getOverviewTemplate(user);
  }
}

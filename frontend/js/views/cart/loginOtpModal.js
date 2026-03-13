import { api } from '../../api.js';
import { showToast } from '../../modal.js';
import { navigateTo } from '../../router.js';

export function openLoginOtpModal(options = {}) {
  const {
    title = 'Login To Continue',
    subtitle = 'Enter your mobile number and verify OTP to continue.',
    showPartnerPathLink = false,
  } = options;

  return new Promise((resolve, reject) => {
    const overlay = document.createElement('div');
    overlay.className = 'kb-login-overlay';
    overlay.innerHTML = `
      <div class="kb-login-modal" role="dialog" aria-modal="true" aria-label="Login to continue">
        <button type="button" class="kb-login-close" aria-label="Close">✕</button>
        <h3 class="kb-login-title">${title}</h3>
        <p class="kb-login-subtitle">${subtitle}</p>

        <div class="kb-login-field">
          <label for="kb-login-phone">Mobile Number</label>
          <input id="kb-login-phone" type="tel" placeholder="e.g. 9876543210" maxlength="15" />
        </div>

        <button type="button" class="kb-login-send">Send OTP</button>

        <div class="kb-login-otp hidden">
          <div class="kb-login-field">
            <label for="kb-login-otp">Enter OTP</label>
            <input id="kb-login-otp" type="text" placeholder="6-digit OTP" maxlength="6" />
          </div>
          <button type="button" class="kb-login-verify">Verify & Login</button>
        </div>

        ${showPartnerPathLink ? `
          <div class="kb-login-partner-row">
            <button type="button" class="kb-login-partner-link">Farmer / Delivery / Admin Login</button>
          </div>
        ` : ''}
      </div>
    `;

    const close = () => {
      overlay.remove();
      document.body.style.overflow = '';
      reject(new Error('LOGIN_CANCELLED'));
    };

    const closeBtn = overlay.querySelector('.kb-login-close');
    const sendBtn = overlay.querySelector('.kb-login-send');
    const verifyWrap = overlay.querySelector('.kb-login-otp');
    const verifyBtn = overlay.querySelector('.kb-login-verify');
    const phoneInput = overlay.querySelector('#kb-login-phone');
    const otpInput = overlay.querySelector('#kb-login-otp');

    closeBtn?.addEventListener('click', close);
    overlay.querySelector('.kb-login-partner-link')?.addEventListener('click', () => {
      overlay.remove();
      document.body.style.overflow = '';
      navigateTo('#/login-partner');
      reject(new Error('LOGIN_CANCELLED'));
    });
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close();
    });

    let identifier = '';

    sendBtn?.addEventListener('click', async () => {
      identifier = String(phoneInput?.value || '').trim();
      if (!identifier) {
        showToast('Enter mobile number', 'error');
        return;
      }

      sendBtn.disabled = true;
      sendBtn.textContent = 'Sending...';
      try {
        await api.auth.sendOtp(identifier);
        showToast('OTP sent successfully');
        verifyWrap?.classList.remove('hidden');
        otpInput?.focus();
      } catch (e) {
        showToast(e.message || 'Failed to send OTP', 'error');
      } finally {
        sendBtn.disabled = false;
        sendBtn.textContent = 'Send OTP';
      }
    });

    verifyBtn?.addEventListener('click', async () => {
      const otp = String(otpInput?.value || '').trim();
      if (!identifier) {
        showToast('Enter mobile number first', 'error');
        return;
      }
      if (otp.length !== 6) {
        showToast('Enter 6-digit OTP', 'error');
        return;
      }

      verifyBtn.disabled = true;
      verifyBtn.textContent = 'Verifying...';
      try {
        const { data } = await api.auth.loginOtp(identifier, otp);
        if (!data?.token || !data?.user) {
          throw new Error('Invalid login response');
        }

        if (data.user.role !== 'consumer') {
          throw new Error('Only consumer accounts can place orders');
        }

        api.setToken(data.token);
        api.setStoredUser(data.user);
        window.dispatchEvent(new CustomEvent('kb-auth-changed'));

        overlay.remove();
        document.body.style.overflow = '';
        resolve(data.user);
      } catch (e) {
        showToast(e.message || 'Login failed', 'error');
      } finally {
        verifyBtn.disabled = false;
        verifyBtn.textContent = 'Verify & Login';
      }
    });

    document.body.style.overflow = 'hidden';
    document.body.appendChild(overlay);
    phoneInput?.focus();
  });
}

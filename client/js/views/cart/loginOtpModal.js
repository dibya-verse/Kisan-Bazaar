import { api } from '../../api.js';
import { showToast } from '../../modal.js';
import { navigateTo } from '../../router.js';

function wireOtpBoxes(container, onSubmit) {
  const inputs = container.querySelectorAll('.kb-otp-box');
  if (!inputs.length) return;
  inputs.forEach((input, i) => {
    input.addEventListener('input', (e) => {
      const v = e.target.value.replace(/\D/g, '').slice(-1);
      e.target.value = v;
      if (v && inputs[i + 1]) inputs[i + 1].focus();
      const full = Array.from(inputs).map((inp) => inp.value).join('');
      if (full.length === 6) onSubmit(full);
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !e.target.value && inputs[i - 1]) inputs[i - 1].focus();
      if (e.key === 'ArrowLeft' && inputs[i - 1]) inputs[i - 1].focus();
      if (e.key === 'ArrowRight' && inputs[i + 1]) inputs[i + 1].focus();
    });
    input.addEventListener('paste', (e) => {
      e.preventDefault();
      const pasted = (e.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, 6);
      pasted.split('').forEach((ch, j) => {
        if (inputs[j]) { inputs[j].value = ch; }
      });
      if (inputs[pasted.length - 1]) inputs[pasted.length - 1].focus();
      if (pasted.length === 6) onSubmit(pasted);
    });
  });
}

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

        <div id="kb-login-step1" class="kb-login-step">
          <p class="kb-login-subtitle">${subtitle}</p>
          <div class="kb-login-field">
            <label for="kb-login-phone">Mobile Number</label>
            <input id="kb-login-phone" type="tel" placeholder="e.g. 9876543210" maxlength="15" inputmode="numeric" />
          </div>
          <button type="button" class="kb-login-send">Send OTP</button>
        </div>

        <div id="kb-login-step2" class="kb-login-step hidden">
          <p class="kb-login-subtitle kb-login-otp-sent">We sent a 6-digit code to your number. Enter it below.</p>
          <div class="kb-otp-row" aria-label="OTP digits">
            ${[0, 1, 2, 3, 4, 5].map((i) => `<input class="kb-otp-box" type="text" inputmode="numeric" maxlength="1" pattern="[0-9]" data-otp-idx="${i}" aria-label="Digit ${i + 1}" />`).join('')}
          </div>
          <button type="button" class="kb-login-verify">Verify & Login</button>
          <button type="button" class="kb-login-resend">Resend OTP</button>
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
    const step1 = overlay.querySelector('#kb-login-step1');
    const step2 = overlay.querySelector('#kb-login-step2');
    const sendBtn = overlay.querySelector('.kb-login-send');
    const verifyBtn = overlay.querySelector('.kb-login-verify');
    const resendBtn = overlay.querySelector('.kb-login-resend');
    const phoneInput = overlay.querySelector('#kb-login-phone');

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

    function showStep2() {
      step1?.classList.add('hidden');
      step2?.classList.remove('hidden');
      overlay.querySelector('.kb-otp-box')?.focus();
    }

    function showStep1() {
      step2?.classList.add('hidden');
      step1?.classList.remove('hidden');
      phoneInput?.focus();
    }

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
        showToast('OTP sent');
        showStep2();
      } catch (e) {
        showToast(e.message || 'Failed to send OTP', 'error');
      } finally {
        sendBtn.disabled = false;
        sendBtn.textContent = 'Send OTP';
      }
    });

    async function doVerify(otp) {
      if (!identifier || otp.length !== 6) return;
      verifyBtn.disabled = true;
      verifyBtn.textContent = 'Verifying...';
      try {
        const res = await api.auth.loginOtp(identifier, otp);
        const data = res?.data ?? res;
        if (!data?.token || !data?.user) throw new Error('Invalid login response');
        if (data.user.role !== 'consumer') throw new Error('Only consumer accounts can place orders');
        api.setToken(data.token);
        api.setStoredUser(data.user);
        overlay.remove();
        document.body.style.overflow = '';
        window.dispatchEvent(new CustomEvent('kb-auth-changed'));
        resolve(data.user);
      } catch (e) {
        showToast(e.message || 'Login failed', 'error');
      } finally {
        verifyBtn.disabled = false;
        verifyBtn.textContent = 'Verify & Login';
      }
    }

    wireOtpBoxes(overlay, (fullOtp) => doVerify(fullOtp));

    verifyBtn?.addEventListener('click', () => {
      const otp = Array.from(overlay.querySelectorAll('.kb-otp-box')).map((inp) => inp.value).join('');
      if (otp.length !== 6) {
        showToast('Enter 6-digit OTP', 'error');
        return;
      }
      doVerify(otp);
    });

    resendBtn?.addEventListener('click', async () => {
      resendBtn.disabled = true;
      try {
        await api.auth.sendOtp(identifier);
        showToast('OTP resent');
        overlay.querySelectorAll('.kb-otp-box').forEach((inp) => { inp.value = ''; });
        overlay.querySelector('.kb-otp-box')?.focus();
      } catch (e) {
        showToast(e.message || 'Failed to resend', 'error');
      } finally {
        resendBtn.disabled = false;
      }
    });

    document.body.style.overflow = 'hidden';
    document.body.appendChild(overlay);
    phoneInput?.focus();
  });
}

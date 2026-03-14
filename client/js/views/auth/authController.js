import { api } from '../../api.js';
import { AppConfig } from '../../config.js';
import { showToast } from '../../modal.js';
import { navigateTo } from '../../router.js';
import { icons } from '../../utils/icons.js';
import { getRoleSpecificPayload } from './onboardingConfig.js';
import { renderAuthLayout } from './authLayout.js';
import {
  getAuthScreenConfig,
  buildOnboardingUi,
  renderLoginContent,
  getConsumerPhoneOtpContent,
} from './authTemplates.js';

function normalisePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 10) return digits;
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return digits.slice(0, 10);
}

function bindConsumerPhoneOtpFlow(container) {
  const phoneStep = container.querySelector('#consumer-phone-step');
  const otpStep = container.querySelector('#consumer-otp-step');
  const phoneInput = container.querySelector('#consumer-phone');
  const sendBtn = container.querySelector('#consumer-send-otp');
  const verifyBtn = container.querySelector('#consumer-verify');
  const resendBtn = container.querySelector('#consumer-resend');
  const backBtn = container.querySelector('.back-to-phone');
  const errEl = container.querySelector('#consumer-phone-err');
  const otpBoxes = container.querySelectorAll('.consumer-otp-box');

  let phone = '';

  if (phoneInput) {
    phoneInput.addEventListener('input', (e) => {
      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
    });
  }

  backBtn?.addEventListener('click', () => {
    otpStep?.classList.add('hidden');
    phoneStep?.classList.remove('hidden');
  });

  sendBtn?.addEventListener('click', async () => {
    const raw = phoneInput?.value?.trim() || '';
    phone = normalisePhone(raw);
    if (phone.length < 10) {
      if (errEl) { errEl.textContent = 'Enter a valid 10-digit mobile number'; errEl.classList.remove('hidden'); }
      return;
    }
    if (errEl) errEl.classList.add('hidden');
    sendBtn.disabled = true;
    sendBtn.textContent = 'Sending…';
    try {
      await api.post('/auth/send-otp', { phone });
      phoneStep?.classList.add('hidden');
      otpStep?.classList.remove('hidden');
      otpBoxes.forEach((b) => { b.value = ''; });
      otpBoxes[0]?.focus();
    } catch (e) {
      showToast(e?.message || 'Failed to send OTP', 'error');
    } finally {
      sendBtn.disabled = false;
      sendBtn.textContent = 'Send OTP';
    }
  });

  const doVerify = async () => {
    const otp = Array.from(otpBoxes).map((b) => b.value).join('');
    if (otp.length !== 6) {
      showToast('Enter 6-digit OTP', 'error');
      return;
    }
    verifyBtn.disabled = true;
    verifyBtn.textContent = 'Verifying…';
    try {
      const res = await api.post('/auth/login-otp', { phone, otp });
      const data = res?.data ?? res;
      if (!data?.token || !data?.user) throw new Error('Invalid response');
      if (data.user.role !== 'consumer') throw new Error('Use the partner portal for this account.');
      api.setToken(data.token);
      api.setStoredUser(data.user);
      window.dispatchEvent(new CustomEvent('kb-auth-changed'));
      navigateTo('#/browse');
    } catch (e) {
      showToast(e?.message || 'Invalid or expired code. Try again.', 'error');
      otpBoxes.forEach((b) => { b.value = ''; });
      otpBoxes[0]?.focus();
    } finally {
      verifyBtn.disabled = false;
      verifyBtn.textContent = 'Verify & continue';
    }
  };

  otpBoxes.forEach((box, i) => {
    box.addEventListener('input', (e) => {
      const v = e.target.value.replace(/\D/g, '').slice(-1);
      e.target.value = v;
      if (v && otpBoxes[i + 1]) otpBoxes[i + 1].focus();
      if (Array.from(otpBoxes).every((b) => b.value)) doVerify();
    });
    box.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !e.target.value && otpBoxes[i - 1]) otpBoxes[i - 1].focus();
    });
  });

  verifyBtn?.addEventListener('click', doVerify);
  resendBtn?.addEventListener('click', async () => {
    if (!phone) return;
    resendBtn.disabled = true;
    try {
      await api.post('/auth/send-otp', { phone });
      showToast('OTP resent');
      otpBoxes.forEach((b) => { b.value = ''; });
      otpBoxes[0]?.focus();
    } catch (e) {
      showToast(e?.message || 'Resend failed', 'error');
    } finally {
      resendBtn.disabled = false;
    }
  });
}

function switchAuthStep(container, stepId) {
  const steps = ['step-identity', 'step-auth', 'step-onboarding', 'step-register-fields', 'otp-section', 'success-section'];
  steps.forEach((id) => {
    const el = container.querySelector('#' + id);
    if (el) el.classList.add('hidden');
  });
  const target = container.querySelector('#' + stepId);
  if (target) target.classList.remove('hidden');
}

function wireOtpInputs(inputs) {
  inputs.forEach((input, i) => {
    input.addEventListener('input', () => {
      if (input.value && inputs[i + 1]) inputs[i + 1].focus();
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !input.value && inputs[i - 1]) inputs[i - 1].focus();
    });
  });
}

export function renderAuthPage(container, ctx) {
  const path = ctx?.path || '/login-consumer';
  const screen = getAuthScreenConfig(path);

  // Consumer: number + OTP only (no email, no password, no separate register)
  if (path === '/login-consumer' || path === '/register-consumer') {
    container.innerHTML = renderAuthLayout({
      sideTone: 'consumer',
      heading: 'Sign in',
      subtitle: 'Enter your mobile number to continue. We’ll send a one-time code.',
      content: getConsumerPhoneOtpContent(icons),
      footerCta: '',
    });
    return bindConsumerPhoneOtpFlow(container);
  }

  if (screen.mode === 'login') {
    container.innerHTML = renderAuthLayout({
      sideTone: screen.audience === 'partner' ? 'partner' : 'consumer',
      heading: screen.heading,
      subtitle: screen.subtitle,
      content: renderLoginContent(icons, screen.audience),
      footerCta: screen.footer,
    });
    return bindLoginFlow(container);
  }

  const onboardingUi = buildOnboardingUi(icons, screen.audience);
  container.innerHTML = renderAuthLayout({
    sideTone: screen.audience === 'partner' ? 'partner' : 'consumer',
    heading: screen.heading,
    subtitle: screen.subtitle,
    content: onboardingUi.content,
    footerCta: screen.footer,
  });
  return bindRegisterFlow(container, screen, onboardingUi);
}

function bindLoginFlow(container) {
  let currentEmail = '';

  const btnIdContinue = container.querySelector('#btn-id-continue');
  const btnAuthFinal = container.querySelector('#btn-auth-final');
  const toggleAuthMode = container.querySelector('#toggle-auth-mode');
  const authPassWrap = container.querySelector('#auth-pass-wrap');
  const authOtpWrap = container.querySelector('#auth-otp-wrap');
  const btnSendLoginOtp = container.querySelector('#btn-auth-send-otp');
  const authOtpInputs = Array.from(container.querySelectorAll('.auth-otp-input'));

  container.querySelector('.back-to-id')?.addEventListener('click', () => switchAuthStep(container, 'step-identity'));

  wireOtpInputs(authOtpInputs);

  btnIdContinue?.addEventListener('click', async () => {
    const email = container.querySelector('#id-input-email')?.value.trim();
    if (!email) {
      container.querySelector('#id-email-err')?.classList.remove('hidden');
      return;
    }

    const spinner = container.querySelector('#id-spinner');
    btnIdContinue.disabled = true;
    spinner?.classList.remove('hidden');

    try {
      const response = await api.auth.checkUser(email);
      const data = response.data || response;
      currentEmail = data.email || email;
      const initial = data.firstName?.[0] || 'U';
      const welcomeName = container.querySelector('#welcome-name');
      const welcomeRole = container.querySelector('#welcome-role');
      const welcomeInitial = container.querySelector('#welcome-initial');
      if (welcomeName) welcomeName.textContent = `Welcome Back, ${data.firstName}`;
      if (welcomeRole) welcomeRole.textContent = `Account Type: ${String(data.role || '').toUpperCase()}`;
      if (welcomeInitial) welcomeInitial.textContent = initial;
      switchAuthStep(container, 'step-auth');
    } catch (e) {
      if (e.status === 404) {
        showToast('Account not found. Please register first.', 'warning');
      } else {
        showToast(e.message, 'error');
      }
    } finally {
      btnIdContinue.disabled = false;
      spinner?.classList.add('hidden');
    }
  });

  toggleAuthMode?.addEventListener('change', (event) => {
    const useOtp = Boolean(event.target.checked);
    authPassWrap?.classList.toggle('hidden', useOtp);
    authOtpWrap?.classList.toggle('hidden', !useOtp);
    btnSendLoginOtp?.classList.toggle('hidden', !useOtp);
    const text = container.querySelector('#btn-auth-text');
    if (text) text.textContent = useOtp ? 'Verify OTP & Enter' : 'Authorize Session';
  });

  btnSendLoginOtp?.addEventListener('click', async () => {
    if (!currentEmail) return;
    try {
      btnSendLoginOtp.disabled = true;
      await api.auth.sendOtp(currentEmail);
      showToast('OTP sent to ' + currentEmail);
      authOtpInputs[0]?.focus();
    } catch (e) {
      showToast(e.message || 'Failed to send OTP', 'error');
    } finally {
      btnSendLoginOtp.disabled = false;
    }
  });

  container.querySelector('#auth-toggle-pw')?.addEventListener('click', (event) => {
    const input = container.querySelector('#auth-password');
    if (!input) return;
    input.type = input.type === 'password' ? 'text' : 'password';
    event.currentTarget.textContent = input.type === 'password' ? 'Show' : 'Hide';
  });

  btnAuthFinal?.addEventListener('click', async () => {
    const isOtp = Boolean(toggleAuthMode?.checked);
    const secureChecked = Boolean(container.querySelector('#confirm-secure-msg')?.checked);
    if (!secureChecked) {
      showToast('Please confirm secure message acknowledgement', 'warning');
      return;
    }

    const spinner = container.querySelector('#auth-spinner');
    const text = container.querySelector('#btn-auth-text');
    btnAuthFinal.disabled = true;
    spinner?.classList.remove('hidden');
    text?.classList.add('opacity-0');

    try {
      let response;
      if (isOtp) {
        const otp = authOtpInputs.map((item) => item.value).join('');
        if (otp.length < 6) throw new Error('6-digit OTP required');
        response = await api.auth.loginOtp(currentEmail, otp);
      } else {
        const password = container.querySelector('#auth-password')?.value || '';
        if (!password) throw new Error('Password required');
        response = await api.auth.login({ email: currentEmail, password });
      }

      const data = response?.data || response;
      if (!data?.token || !data?.user) {
        throw new Error('Invalid login response');
      }
      api.setToken(data.token);
      api.setStoredUser(data.user);
      window.dispatchEvent(new CustomEvent('kb-auth-changed'));

      const role = data.user?.role;
      let target = '#/browse';
      if (role === 'farmer') target = '#/farmer';
      else if (role === 'delivery') target = '#/delivery';
      else if (role === 'admin') {
        const adminBase = AppConfig.ADMIN_APP_URL || 'http://localhost:8081';
        window.location.href = `${adminBase}#/admin`;
        return;
      }

      navigateTo(target);
    } catch (e) {
      showToast(e.message, 'error');
      btnAuthFinal.disabled = false;
      spinner?.classList.add('hidden');
      text?.classList.remove('opacity-0');
    }
  });
}

function bindRegisterFlow(container, screen, onboardingUi) {
  let currentEmail = '';
  let registerRole = '';
  let registerSteps = [];
  let registerStepIndex = 0;
  let resendTimer = 30;
  let resendInterval = null;

  const roleCards = container.querySelectorAll('.role-card');
  const btnOnboardingNext = container.querySelector('#btn-onboarding-next');
  const btnRegPrev = container.querySelector('#btn-reg-prev');
  const btnRegNext = container.querySelector('#btn-reg-next');
  const regStepPanels = container.querySelector('#reg-step-panels');
  const regStepTitle = container.querySelector('#reg-step-title');
  const regStepSubtitle = container.querySelector('#reg-step-subtitle');
  const regStepProgress = container.querySelector('#reg-step-progress');

  const readValue = (selector) => String(container.querySelector(selector)?.value || '').trim();

  function startResendTimer() {
    resendTimer = 30;
    const btn = container.querySelector('#btn-resend-otp');
    const timerEl = container.querySelector('#otp-timer');
    if (!btn) return;
    btn.disabled = true;
    if (resendInterval) clearInterval(resendInterval);

    resendInterval = setInterval(() => {
      resendTimer -= 1;
      if (timerEl) timerEl.textContent = `(in ${resendTimer}s)`;
      if (resendTimer <= 0) {
        clearInterval(resendInterval);
        btn.disabled = false;
        if (timerEl) timerEl.textContent = '';
      }
    }, 1000);
  }

  function syncRegisterStepUi() {
    const activeStep = registerSteps[registerStepIndex];
    if (!activeStep) return;
    if (regStepTitle) regStepTitle.textContent = activeStep.title;
    if (regStepSubtitle) regStepSubtitle.textContent = activeStep.subtitle;
    if (regStepProgress) regStepProgress.innerHTML = onboardingUi.renderProgress(registerSteps.length, registerStepIndex);

    container.querySelectorAll('.reg-step-panel').forEach((panel) => {
      const panelIndex = Number(panel.dataset.stepIndex || '-1');
      panel.classList.toggle('hidden', panelIndex !== registerStepIndex);
    });

    if (btnRegPrev) btnRegPrev.disabled = registerStepIndex === 0;
    const regBtnText = container.querySelector('#reg-btn-text');
    const isLast = registerStepIndex === registerSteps.length - 1;
    if (regBtnText) regBtnText.textContent = isLast ? 'Initialize Identity OTP' : 'Continue';
  }

  function seedRegisterPanels() {
    registerSteps = onboardingUi.getStepDefs(registerRole);
    registerStepIndex = 0;
    if (regStepPanels) regStepPanels.innerHTML = onboardingUi.renderSteps(registerSteps);
    if (currentEmail) {
      const emailInput = container.querySelector('#reg-email');
      if (emailInput && !emailInput.value) emailInput.value = currentEmail;
    }
    syncRegisterStepUi();
  }

  function validateCurrentStep() {
    const panel = container.querySelector(`.reg-step-panel[data-step-index="${registerStepIndex}"]`);
    if (!panel) return true;
    const required = panel.querySelectorAll('[data-required="true"]');
    for (const field of required) {
      if (!String(field.value || '').trim()) {
        field.focus();
        showToast('Please complete required fields.', 'warning');
        return false;
      }
    }
    return true;
  }

  async function submitRegistration() {
    const fields = {
      email: readValue('#reg-email'),
      firstName: readValue('#reg-fname'),
      lastName: readValue('#reg-lname'),
      phone: readValue('#reg-phone'),
      password: readValue('#reg-password'),
      role: registerRole,
      ...getRoleSpecificPayload(registerRole, readValue),
    };

    if (!fields.email || !fields.firstName || !fields.password) {
      showToast('Identity details incomplete', 'error');
      return;
    }

    const spinner = container.querySelector('#reg-spinner');
    if (btnRegNext) btnRegNext.disabled = true;
    spinner?.classList.remove('hidden');

    try {
      await api.auth.register(fields);
      currentEmail = fields.email;
      switchAuthStep(container, 'otp-section');
      startResendTimer();
      showToast('Registration successful. OTP sent.');
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      if (btnRegNext) btnRegNext.disabled = false;
      spinner?.classList.add('hidden');
    }
  }

  if (screen.audience === 'consumer') {
    const consumerCard = Array.from(roleCards).find((card) => card.dataset.regRole === 'consumer');
    if (consumerCard) {
      consumerCard.classList.add('selected', 'border-green-600', 'bg-white');
      registerRole = 'consumer';
      btnOnboardingNext.disabled = false;
    }
    roleCards.forEach((card) => {
      if (card.dataset.regRole !== 'consumer') card.classList.add('hidden');
    });
  }

  roleCards.forEach((card) => {
    card.addEventListener('click', () => {
      roleCards.forEach((el) => el.classList.remove('selected', 'border-green-600', 'bg-white'));
      card.classList.add('selected', 'border-green-600', 'bg-white');
      registerRole = card.dataset.regRole || '';
      btnOnboardingNext.disabled = !registerRole;
    });
  });

  btnOnboardingNext?.addEventListener('click', () => {
    if (!registerRole) return;
    switchAuthStep(container, 'step-register-fields');
    seedRegisterPanels();
  });

  container.querySelector('.back-to-goals')?.addEventListener('click', () => {
    switchAuthStep(container, 'step-onboarding');
  });

  btnRegPrev?.addEventListener('click', () => {
    if (registerStepIndex <= 0) {
      switchAuthStep(container, 'step-onboarding');
      return;
    }
    registerStepIndex -= 1;
    syncRegisterStepUi();
  });

  btnRegNext?.addEventListener('click', async () => {
    if (!validateCurrentStep()) return;
    const isLast = registerStepIndex === registerSteps.length - 1;
    if (!isLast) {
      registerStepIndex += 1;
      syncRegisterStepUi();
      return;
    }
    await submitRegistration();
  });

  const otpInputs = Array.from(container.querySelectorAll('.otp-input'));
  wireOtpInputs(otpInputs);

  container.querySelector('#btn-verify-otp')?.addEventListener('click', async () => {
    const otp = otpInputs.map((i) => i.value).join('');
    if (otp.length < 6) {
      showToast('Enter full OTP code', 'warning');
      return;
    }

    const btn = container.querySelector('#btn-verify-otp');
    const spinner = container.querySelector('#verify-spinner');
    btn.disabled = true;
    spinner?.classList.remove('hidden');

    try {
      const { data } = await api.auth.verifyOtp(currentEmail, otp);
      api.setToken(data.token);
      api.setStoredUser(data.user);
      switchAuthStep(container, 'success-section');

      const role = data.user?.role;
      const target = role === 'farmer' ? '#/farmer' : role === 'delivery' ? '#/delivery' : '#/browse';
      setTimeout(() => navigateTo(target), 1200);
    } catch (e) {
      showToast(e.message, 'error');
      btn.disabled = false;
      spinner?.classList.add('hidden');
    }
  });

  container.querySelector('#btn-resend-otp')?.addEventListener('click', async () => {
    try {
      await api.auth.sendOtp(currentEmail);
      showToast('OTP resent');
      startResendTimer();
    } catch (e) {
      showToast(e.message, 'error');
    }
  });
}

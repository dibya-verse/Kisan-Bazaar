import {
  ONBOARDING_ROLE_CONFIG,
  getAvailableRoles,
  getRoleStepDefinitions,
} from './onboardingConfig.js';
import {
  renderRoleCards,
  renderStepIndicator,
  renderStepPanels,
} from './onboardingComponents.js';

export function getAuthScreenConfig(path) {
  if (path === '/register-consumer') {
    return {
      mode: 'register',
      audience: 'consumer',
      heading: 'Create Consumer Account',
      subtitle: 'A quick guided setup for faster checkout and order tracking.',
      footer: 'Already have an account? <a href="#/login-consumer" class="auth-inline-link">Login here</a>',
    };
  }

  return {
    mode: 'login',
    audience: 'consumer',
    heading: 'Consumer Login',
    subtitle: 'Sign in with your mobile/email and continue shopping.',
    footer: 'New customer? <a href="#/register-consumer" class="auth-inline-link">Create account</a>',
  };
}

/** Consumer-only: phone + OTP (no email, no password, login = register) */
export function getConsumerPhoneOtpContent(icons) {
  return `
    <section id="consumer-phone-step" class="auth-step-block">
      <label class="auth-label">Mobile number</label>
      <div class="auth-input-wrap">
        <span class="auth-input-icon">${icons.phone || ''}</span>
        <input type="tel" id="consumer-phone" class="auth-input" placeholder="10-digit number only" maxlength="10" inputmode="numeric" pattern="[0-9]*" autocomplete="tel"/>
      </div>
      <p class="auth-error hidden" id="consumer-phone-err"></p>
      <button type="button" id="consumer-send-otp" class="auth-btn auth-btn--primary">Send OTP</button>
    </section>
    <section id="consumer-otp-step" class="auth-step-block hidden">
      <button type="button" class="auth-link-btn back-to-phone">← Back</button>
      <p class="auth-helper mb-4">We sent a 6-digit code to your number. Enter it below.</p>
      <div class="consumer-otp-row flex gap-2 justify-center mb-4">
        ${[0,1,2,3,4,5].map(i => `<input type="text" class="consumer-otp-box w-12 h-14 text-center text-xl font-black border-2 border-gray-200 rounded-xl focus:border-green-500 focus:ring-2 focus:ring-green-200 outline-none" maxlength="1" inputmode="numeric" data-idx="${i}"/>`).join('')}
      </div>
      <button type="button" id="consumer-verify" class="auth-btn auth-btn--primary">Verify & continue</button>
      <button type="button" id="consumer-resend" class="auth-link-btn mt-2">Resend OTP</button>
    </section>
  `;
}

export function renderLoginContent(icons, audience) {
  return `
    <section id="step-identity" class="auth-step-block">
      <label class="auth-label">Mobile or Email</label>
      <div class="auth-input-wrap">
        <span class="auth-input-icon">${icons.user}</span>
        <input type="text" id="id-input-email" class="auth-input" placeholder="e.g. 9876543210 or name@domain.com"/>
      </div>
      <p class="auth-error hidden" id="id-email-err">Please enter a valid identity.</p>
      <button type="button" id="btn-id-continue" class="auth-btn auth-btn--primary">
        <span>Continue</span>
        <div class="auth-spinner hidden" id="id-spinner"></div>
      </button>
      ${audience === 'consumer' ? `
        <p class="auth-helper">Shopping account sign in supports password and OTP.</p>
      ` : `
        <p class="auth-helper">Partner login supports secure password and OTP fallback.</p>
      `}
    </section>

    <section id="step-auth" class="auth-step-block hidden">
      <button type="button" class="auth-link-btn back-to-id">Back</button>

      <div class="auth-profile-pill">
        <div class="auth-profile-pill__avatar" id="welcome-initial">U</div>
        <div>
          <h3 id="welcome-name">Welcome Back</h3>
          <p id="welcome-role">Account Type</p>
        </div>
      </div>

      <label class="auth-checkline">
        <input type="checkbox" id="confirm-secure-msg"/>
        <span>I confirm secure message visibility before login.</span>
      </label>

      <div id="auth-pass-wrap" class="auth-field-stack">
        <div class="auth-row-between">
          <label class="auth-label">Password</label>
          <button type="button" id="btn-forgot-link" class="auth-link-btn">Forgot?</button>
        </div>
        <div class="auth-input-wrap">
          <span class="auth-input-icon">${icons.shieldCheck}</span>
          <input type="password" id="auth-password" class="auth-input" placeholder="••••••••"/>
          <button type="button" id="auth-toggle-pw" class="auth-link-btn auth-link-btn--inline">Show</button>
        </div>
      </div>

      <div id="auth-otp-wrap" class="hidden auth-field-stack">
        <label class="auth-label">OTP Code</label>
        <div class="auth-otp-grid">
          ${[0, 1, 2, 3, 4, 5].map(i => `
            <input type="text" maxlength="1" class="auth-otp-input" data-auth-idx="${i}"/>
          `).join('')}
        </div>
      </div>

      <div class="auth-row-between">
        <label class="auth-toggle-line">
          <input type="checkbox" id="toggle-auth-mode"/>
          <span>Use OTP Instead</span>
        </label>
        <button type="button" id="btn-auth-send-otp" class="auth-link-btn hidden">Send OTP</button>
      </div>

      <button type="button" id="btn-auth-final" class="auth-btn auth-btn--primary">
        <span id="btn-auth-text">Authorize Session</span>
        <div class="auth-spinner hidden" id="auth-spinner"></div>
      </button>
    </section>
  `;
}

export function buildOnboardingUi(icons, audience) {
  const roleKeys = getAvailableRoles('consumer');
  const roleCardsHtml = renderRoleCards(roleKeys, ONBOARDING_ROLE_CONFIG, icons);

  return {
    content: `
      <section id="step-onboarding" class="auth-step-block">
        <h3 class="auth-subhead">Select account track</h3>
        <p class="auth-helper">Each role has a different verification journey.</p>
        <div class="auth-role-grid">${roleCardsHtml}</div>
        <button type="button" id="btn-onboarding-next" class="auth-btn auth-btn--dark" disabled>Continue</button>
      </section>

      <section id="step-register-fields" class="auth-step-block hidden">
        <div class="auth-row-between">
          <button type="button" class="auth-link-btn back-to-goals">Back</button>
          <div id="reg-step-progress" class="auth-progress"></div>
        </div>
        <h3 id="reg-step-title" class="auth-subhead"></h3>
        <p id="reg-step-subtitle" class="auth-helper"></p>
        <div id="reg-step-panels" class="auth-field-stack"></div>
        <div class="auth-register-actions">
          <button type="button" id="btn-reg-prev" class="auth-btn auth-btn--light">Previous</button>
          <button type="button" id="btn-reg-next" class="auth-btn auth-btn--primary">
            <span id="reg-btn-text">Continue</span>
            <div class="auth-spinner hidden" id="reg-spinner"></div>
          </button>
        </div>
      </section>

      <section id="otp-section" class="auth-step-block hidden">
        <h3 class="auth-subhead">Verify OTP</h3>
        <p class="auth-helper" id="otp-sent-text">We sent a 6-digit OTP to your email.</p>
        <div class="auth-otp-grid auth-otp-grid--large">
          ${[0, 1, 2, 3, 4, 5].map(i => `
            <input type="text" maxlength="1" class="otp-input" data-index="${i}"/>
          `).join('')}
        </div>
        <button type="button" id="btn-verify-otp" class="auth-btn auth-btn--dark">
          <span id="verify-btn-text">Confirm & Activate</span>
          <div class="auth-spinner hidden" id="verify-spinner"></div>
        </button>
        <button type="button" id="btn-resend-otp" class="auth-link-btn">Resend code <span id="otp-timer"></span></button>
      </section>

      <section id="success-section" class="auth-step-block hidden auth-success-block">
        <div class="auth-success-icon">${icons.checkCircle}</div>
        <h3 class="auth-subhead">Access Granted</h3>
        <p class="auth-helper">Redirecting to your dashboard...</p>
      </section>
    `,
    roleKeys,
    getStepDefs: (role) => getRoleStepDefinitions(role),
    renderSteps: (steps) => renderStepPanels(steps),
    renderProgress: (total, current) => renderStepIndicator(total, current),
  };
}

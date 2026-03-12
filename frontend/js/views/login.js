import { api } from '../api.js';
import { showToast } from '../modal.js';
import { navigateTo } from '../router.js';

let currentRole = 'farmer';

function showErr(container, id, show) {
  const el = container.querySelector('#' + id);
  if (el) el.classList.toggle('show', show);
}

function switchTab(container, tab) {
  container.querySelector('#login-section').classList.toggle('hidden', tab !== 'login');
  container.querySelector('#register-section').classList.toggle('hidden', tab !== 'register');
  container.querySelector('#success-section').classList.add('hidden');
  container.querySelectorAll('.tab-btn').forEach((b, i) => {
    b.classList.toggle('active', (tab === 'login' && i === 0) || (tab === 'register' && i === 1));
  });
}

export function renderLogin(container, ctx) {
  const params = ctx.params || new URLSearchParams();
  if (params.get('role') === 'consumer') currentRole = 'consumer';
  container.innerHTML = `
    <div class="min-h-screen flex bg-[var(--cream)]">
      <div class="hero-bg-side flex-1 min-h-screen hidden md:flex flex-col justify-center px-12 lg:px-16">
        <span class="font-display text-2xl text-[var(--gold)] mb-12">Kisan<span class="text-[var(--text-on-dark)]">Bazaar</span></span>
        <h2 class="font-display text-3xl text-white leading-tight mb-4">Grow More,<br>Earn <em class="not-italic text-[var(--gold)]">More.</em></h2>
        <p class="text-white/90 max-w-sm mb-10">Join thousands of farmers and consumers building a fairer, fresher food ecosystem.</p>
      </div>
      <div class="flex-1 flex flex-col justify-center items-center p-8 md:p-12">
        <div class="w-full max-w-md">
          <div class="flex bg-gray-200 rounded-xl p-1 mb-8">
            <button type="button" id="tab-login" class="tab-btn flex-1 py-2.5 rounded-lg border-none bg-transparent font-semibold text-[var(--text-muted)] cursor-pointer transition-all active">Login</button>
            <button type="button" id="tab-register" class="tab-btn flex-1 py-2.5 rounded-lg border-none bg-transparent font-semibold text-[var(--text-muted)] cursor-pointer transition-all">Register</button>
          </div>
          <div id="login-section">
            <h2 class="font-display text-2xl text-[var(--green-dark)] mb-1">Welcome Back!</h2>
            <p class="text-[var(--text-muted)] text-sm mb-6">Login to your KisanBazaar account</p>
            <div class="mb-4">
              <label class="label">Email</label>
              <input type="email" id="login-email" class="input pl-10" placeholder="you@example.com"/>
              <div class="field-error hidden text-red-500 text-xs mt-1" id="login-email-err">Please enter a valid email.</div>
            </div>
            <div class="mb-4">
              <label class="label">Password</label>
              <div class="relative">
                <input type="password" id="login-password" class="input pl-10 pr-10" placeholder="Password"/>
                <button type="button" id="btn-toggle-pw" class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 cursor-pointer text-sm">Show</button>
              </div>
              <div class="field-error hidden text-red-500 text-xs mt-1" id="login-pw-err">Password required.</div>
            </div>
            <button type="button" id="btn-login" class="btn-primary w-full py-3 mt-2">
              <span id="login-btn-text">Login</span>
              <span class="spinner hidden inline-block ml-2" id="login-spinner"></span>
            </button>
            <p class="text-center text-sm text-[var(--text-muted)] mt-6">New? <a href="#" id="link-register" class="text-[var(--green-mid)] font-semibold no-underline">Create an account</a></p>
          </div>
          <div id="register-section" class="hidden">
            <h2 class="font-display text-2xl text-[var(--green-dark)] mb-1">Join KisanBazaar</h2>
            <p class="text-[var(--text-muted)] text-sm mb-6">Create your account</p>
            <div class="flex gap-3 mb-6">
              <button type="button" class="role-btn flex-1 p-4 rounded-xl border-2 border-gray-200 bg-white cursor-pointer text-center transition-all selected">
                <span class="text-2xl block mb-1">Farmer</span>
                <span class="text-sm font-bold text-[var(--green-dark)]">Sell your harvest</span>
              </button>
              <button type="button" class="role-btn flex-1 p-4 rounded-xl border-2 border-gray-200 bg-white cursor-pointer text-center transition-all">
                <span class="text-2xl block mb-1">Consumer</span>
                <span class="text-sm font-bold text-[var(--green-dark)]">Buy fresh produce</span>
              </button>
            </div>
            <div class="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label class="label">First Name</label>
                <input type="text" id="reg-fname" class="input" placeholder="First"/>
                <div class="field-error hidden text-red-500 text-xs mt-1" id="reg-fname-err">Required.</div>
              </div>
              <div>
                <label class="label">Last Name</label>
                <input type="text" id="reg-lname" class="input" placeholder="Last"/>
                <div class="field-error hidden text-red-500 text-xs mt-1" id="reg-lname-err">Required.</div>
              </div>
            </div>
            <div class="mb-4">
              <label class="label">Email</label>
              <input type="email" id="reg-email" class="input" placeholder="you@example.com"/>
              <div class="field-error hidden text-red-500 text-xs mt-1" id="reg-email-err">Valid email required.</div>
            </div>
            <div class="mb-4">
              <label class="label">Phone</label>
              <input type="tel" id="reg-phone" class="input" placeholder="+91 98765 43210"/>
              <div class="field-error hidden text-red-500 text-xs mt-1" id="reg-phone-err">Valid phone required.</div>
            </div>
            <div class="mb-4">
              <label class="label">Location / City</label>
              <input type="text" id="reg-location" class="input" placeholder="Nashik, Maharashtra"/>
            </div>
            <div class="mb-4">
              <label class="label">Password</label>
              <input type="password" id="reg-password" class="input" placeholder="Min 6 characters"/>
              <div class="field-error hidden text-red-500 text-xs mt-1" id="reg-pw-err">Min 6 characters.</div>
            </div>
            <button type="button" id="btn-register" class="btn-primary w-full py-3 mt-2">
              <span id="reg-btn-text">Create Account</span>
              <span class="spinner hidden inline-block ml-2" id="reg-spinner"></span>
            </button>
            <p class="text-center text-sm text-[var(--text-muted)] mt-6">Have an account? <a href="#" id="link-login" class="text-[var(--green-mid)] font-semibold no-underline">Login</a></p>
          </div>
          <div id="success-section" class="hidden text-center py-10">
            <p class="text-4xl mb-4">✓</p>
            <h3 id="success-title" class="font-display text-xl text-[var(--green-dark)] mb-2">Welcome!</h3>
            <p id="success-desc" class="text-[var(--text-muted)] mb-6"></p>
            <button type="button" id="success-btn" class="btn-primary">Continue</button>
          </div>
        </div>
      </div>
    </div>
  `;

  if (params.get('tab') === 'register') switchTab(container, 'register');
  if (currentRole === 'consumer') {
    const roleBtns = container.querySelectorAll('.role-btn');
    if (roleBtns[0]) roleBtns[0].classList.remove('selected');
    if (roleBtns[1]) roleBtns[1].classList.add('selected');
  }

  container.querySelector('#tab-login').addEventListener('click', () => switchTab(container, 'login'));
  container.querySelector('#tab-register').addEventListener('click', () => switchTab(container, 'register'));
  container.querySelectorAll('.role-btn').forEach((btn, i) => {
    btn.addEventListener('click', (e) => {
      currentRole = i === 0 ? 'farmer' : 'consumer';
      container.querySelectorAll('.role-btn').forEach((b) => b.classList.remove('selected'));
      e.currentTarget.classList.add('selected');
    });
  });
  container.querySelector('#btn-toggle-pw').addEventListener('click', () => {
    const input = container.querySelector('#login-password');
    const btn = container.querySelector('#btn-toggle-pw');
    input.type = input.type === 'password' ? 'text' : 'password';
    btn.textContent = input.type === 'password' ? 'Show' : 'Hide';
  });
  container.querySelector('#link-register').addEventListener('click', (e) => { e.preventDefault(); switchTab(container, 'register'); });
  container.querySelector('#link-login').addEventListener('click', (e) => { e.preventDefault(); switchTab(container, 'login'); });

  container.querySelector('#btn-login').addEventListener('click', async () => {
    const email = container.querySelector('#login-email').value.trim();
    const pw = container.querySelector('#login-password').value;
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showErr(container, 'login-email-err', true); return; }
    showErr(container, 'login-email-err', false);
    if (!pw) { showErr(container, 'login-pw-err', true); return; }
    showErr(container, 'login-pw-err', false);
    const btnText = container.querySelector('#login-btn-text');
    const spinner = container.querySelector('#login-spinner');
    btnText.classList.add('opacity-0');
    spinner.classList.remove('hidden');
    try {
      const { data } = await api.auth.login({ email, password: pw });
      api.setToken(data.token);
      container.querySelector('#login-section').classList.add('hidden');
      container.querySelector('#success-title').textContent = 'Login Successful!';
      container.querySelector('#success-desc').textContent = 'Redirecting...';
      const redirect = data.user.role === 'farmer' ? '#/farmer' : '#/browse';
      container.querySelector('#success-btn').textContent = 'Continue →';
      container.querySelector('#success-section').classList.remove('hidden');
      setTimeout(() => navigateTo(redirect), 1000);
    } catch (e) {
      showToast(e.message || 'Login failed', 'error');
      showErr(container, 'login-pw-err', true);
    } finally {
      btnText.classList.remove('opacity-0');
      spinner.classList.add('hidden');
    }
  });

  container.querySelector('#btn-register').addEventListener('click', async () => {
    const fname = container.querySelector('#reg-fname').value.trim();
    const lname = container.querySelector('#reg-lname').value.trim();
    const email = container.querySelector('#reg-email').value.trim();
    const phone = container.querySelector('#reg-phone').value.trim();
    const locationVal = container.querySelector('#reg-location').value.trim();
    const pw = container.querySelector('#reg-password').value;
    ['reg-fname-err', 'reg-lname-err', 'reg-email-err', 'reg-phone-err', 'reg-pw-err'].forEach((id) => showErr(container, id, false));
    let valid = true;
    if (!fname) { showErr(container, 'reg-fname-err', true); valid = false; }
    if (!lname) { showErr(container, 'reg-lname-err', true); valid = false; }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showErr(container, 'reg-email-err', true); valid = false; }
    if (!phone || phone.replace(/\D/g, '').length < 10) { showErr(container, 'reg-phone-err', true); valid = false; }
    if (!pw || pw.length < 6) { showErr(container, 'reg-pw-err', true); valid = false; }
    if (!valid) return;
    const btnText = container.querySelector('#reg-btn-text');
    const spinner = container.querySelector('#reg-spinner');
    btnText.classList.add('opacity-0');
    spinner.classList.remove('hidden');
    try {
      const { data } = await api.auth.register({ email, password: pw, role: currentRole, firstName: fname, lastName: lname, phone: phone || undefined, location: locationVal || undefined });
      api.setToken(data.token);
      container.querySelector('#register-section').classList.add('hidden');
      container.querySelector('#success-title').textContent = 'Account Created!';
      container.querySelector('#success-desc').textContent = `Welcome, ${fname}! Redirecting...`;
      const redirect = currentRole === 'farmer' ? '#/farmer' : '#/browse';
      container.querySelector('#success-btn').textContent = 'Continue →';
      container.querySelector('#success-section').classList.remove('hidden');
      setTimeout(() => navigateTo(redirect), 1000);
    } catch (e) {
      showToast(e.message || 'Registration failed', 'error');
      if (e.code === 'CONFLICT') showErr(container, 'reg-email-err', true);
    } finally {
      btnText.classList.remove('opacity-0');
      spinner.classList.add('hidden');
    }
  });

  container.querySelector('#success-btn').addEventListener('click', () => navigateTo('#/browse'));
}

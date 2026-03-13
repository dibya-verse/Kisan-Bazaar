import { api } from '../api.js';
import { showToast } from '../modal.js';
import { navigateTo } from '../router.js';
import { icons } from '../utils/icons.js';

let currentRole = 'farmer';

function showErr(container, id, show) {
  const el = container.querySelector('#' + id);
  if (el) el.classList.toggle('hidden', !show);
}

function switchTab(container, tab) {
  const loginSection = container.querySelector('#login-section');
  const registerSection = container.querySelector('#register-section');
  const forgotSection = container.querySelector('#forgot-section');
  const resetSection = container.querySelector('#reset-section');
  const successSection = container.querySelector('#success-section');
  const tabLogin = container.querySelector('#tab-login');
  const tabRegister = container.querySelector('#tab-register');
  const tabContainer = container.querySelector('#tab-container');

  [loginSection, registerSection, forgotSection, resetSection, successSection].forEach(s => s?.classList.add('hidden'));
  tabContainer?.classList.remove('hidden');

  if (tab === 'login') {
    loginSection.classList.remove('hidden');
    tabLogin.classList.add('bg-white', 'text-gray-900', 'shadow-sm');
    tabLogin.classList.remove('text-gray-500');
    tabRegister.classList.remove('bg-white', 'text-gray-900', 'shadow-sm');
    tabRegister.classList.add('text-gray-500');
  } else if (tab === 'register') {
    registerSection.classList.remove('hidden');
    tabRegister.classList.add('bg-white', 'text-gray-900', 'shadow-sm');
    tabRegister.classList.remove('text-gray-500');
    tabLogin.classList.remove('bg-white', 'text-gray-900', 'shadow-sm');
    tabLogin.classList.add('text-gray-500');
  } else if (tab === 'forgot') {
    forgotSection.classList.remove('hidden');
    tabContainer.classList.add('hidden');
  } else if (tab === 'reset') {
    resetSection.classList.remove('hidden');
    tabContainer.classList.add('hidden');
  }
}


export function renderLogin(container, ctx) {
  const params = ctx.params || new URLSearchParams();
  if (params.get('role') === 'consumer') currentRole = 'consumer';
  
  container.innerHTML = `
    <div class="min-h-screen flex bg-gray-50">
      <!-- Left Side Visual (Desktop Only) -->
      <div class="hidden lg:flex w-1/2 bg-green-600 p-12 flex-col justify-between text-white relative overflow-hidden">
        <div class="absolute inset-0 opacity-10 pointer-events-none">
          <svg width="100%" height="100%"><pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M 40 0 L 0 0 0 40" fill="none" stroke="currentColor" stroke-width="1"/></pattern><rect width="100%" height="100%" fill="url(#grid)" /></svg>
        </div>
        <div class="relative z-10">
          <a href="#/" class="text-2xl font-black tracking-tighter no-underline text-white">Kisan<span class="text-green-200">Bazaar</span></a>
          <h1 class="mt-20 text-5xl font-black leading-tight tracking-tight">The future of<br/>fresh food is <span class="text-green-200 underline">direct.</span></h1>
          <p class="mt-6 text-xl text-green-50 max-w-md font-medium leading-relaxed opacity-90">Embrace the revolution of farm-to-table. Trusted by 25,000+ farmers across India.</p>
        </div>
        
        <div class="relative z-10 bg-white/10 backdrop-blur-md rounded-3xl p-6 border border-white/20">
          <div class="flex items-center gap-4">
            <div class="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center text-white font-bold shadow-lg shadow-green-900/20">✓</div>
            <div>
              <p class="font-bold text-lg">Verified Ecosystem</p>
              <p class="text-sm text-green-100 opacity-80 font-medium">Safe payments & verified farm produce.</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Right Side Form -->
      <div class="flex-1 flex flex-col justify-center items-center p-6 md:p-12">
        <div class="w-full max-w-[400px]">
          <div class="mb-10 text-center lg:text-left">
            <h2 class="text-3xl font-black text-gray-900 tracking-tight">Welcome to KisanBazaar</h2>
            <p class="text-gray-500 font-medium mt-2">Join the direct-from-farm revolution today.</p>
          </div>

          <!-- Tabs -->
          <div id="tab-container" class="flex bg-gray-100/80 rounded-2xl p-1.5 mb-8 border border-gray-200 shadow-inner">
            <button type="button" id="tab-login" class="flex-1 py-2.5 rounded-xl border-none font-bold text-sm cursor-pointer transition-all">Login</button>
            <button type="button" id="tab-register" class="flex-1 py-2.5 rounded-xl border-none font-bold text-sm cursor-pointer transition-all">Create Account</button>
          </div>


          <!-- Login Form -->
          <div id="login-section">
            <div class="space-y-4">
              <div class="relative">
                <label class="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 ml-1">Email Address</label>
                <div class="relative">
                   <span class="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">${icons.user}</span>
                   <input type="email" id="login-email" class="w-full bg-white border border-gray-200 rounded-2xl py-3.5 pl-12 pr-4 text-gray-900 font-medium focus:ring-2 focus:ring-green-600/20 focus:border-green-600 outline-none transition-all shadow-sm" placeholder="e.g. farmer@fresh.com"/>
                </div>
                <div class="hidden text-red-500 text-xs font-bold mt-1.5 ml-1" id="login-email-err">Please enter a valid email.</div>
              </div>

              <div class="relative">
                <div class="flex justify-between items-center mb-1.5 ml-1">
                  <label class="block text-xs font-bold text-gray-500 uppercase tracking-wider">Password</label>
                  <a href="#" class="text-xs font-bold text-green-600 hover:underline">Forgot?</a>
                </div>
                <div class="relative">
                  <span class="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">${icons.shieldCheck}</span>
                  <input type="password" id="login-password" class="w-full bg-white border border-gray-200 rounded-2xl py-3.5 pl-12 pr-12 text-gray-900 font-medium focus:ring-2 focus:ring-green-600/20 focus:border-green-600 outline-none transition-all shadow-sm" placeholder="••••••••"/>
                  <button type="button" id="btn-toggle-pw" class="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-900 cursor-pointer text-xs font-bold uppercase transition-colors">Show</button>
                </div>
                <div class="hidden text-red-500 text-xs font-bold mt-1.5 ml-1" id="login-pw-err">Password required.</div>
              </div>

              <button type="button" id="btn-login" class="w-full bg-green-600 text-white rounded-2xl py-4 font-black text-lg shadow-lg shadow-green-600/20 hover:bg-green-700 hover:-translate-y-0.5 transition-all mt-4 flex items-center justify-center gap-3">
                <span id="login-btn-text">Sign In</span>
                <div class="hidden w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" id="login-spinner"></div>
              </button>
            </div>
          </div>

          <!-- Forgot Password Form -->
          <div id="forgot-section" class="hidden">
            <div class="space-y-4">
              <div>
                <label class="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 ml-1">Account Email</label>
                <input type="email" id="forgot-email" class="w-full bg-white border border-gray-200 rounded-2xl py-3.5 px-4 text-gray-900 font-medium focus:ring-2 focus:ring-green-600/20 focus:border-green-600 outline-none transition-all shadow-sm" placeholder="e.g. farmer@fresh.com"/>
              </div>
              <button type="button" id="btn-forgot" class="w-full bg-green-600 text-white rounded-2xl py-4 font-black text-lg hover:bg-green-700 transition-all shadow-lg shadow-green-600/10">Send Reset Link</button>
              <button type="button" class="w-full py-2 text-xs font-black text-gray-400 uppercase tracking-widest hover:text-gray-900 back-to-login cursor-pointer border-none bg-transparent mt-4">Back to Login</button>
            </div>
          </div>

          <!-- Reset Password Form -->
          <div id="reset-section" class="hidden">
            <div class="space-y-4">
              <div>
                <label class="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 ml-1">New Password</label>
                <input type="password" id="reset-password" class="w-full bg-white border border-gray-200 rounded-2xl py-3.5 px-4 text-gray-900 font-medium focus:ring-2 focus:ring-green-600/20 focus:border-green-600 outline-none transition-all shadow-sm" placeholder="••••••••"/>
              </div>
              <button type="button" id="btn-reset" class="w-full bg-green-600 text-white rounded-2xl py-4 font-black text-lg hover:bg-green-700 transition-all shadow-lg shadow-green-600/10">Update Password</button>
            </div>
          </div>


          <!-- Register Form -->
          <div id="register-section" class="hidden">
            <div class="space-y-4">
              <div class="grid grid-cols-3 gap-2 mb-2">
                <button type="button" class="role-btn group relative p-4 rounded-2xl border-2 border-gray-100 bg-white cursor-pointer transition-all hover:border-green-200" data-role="farmer">
                  <div class="text-gray-400 group-[.selected]:text-green-600 mb-2 transition-colors">${icons.box}</div>
                  <div class="font-black text-[10px] text-gray-900 uppercase">Farmer</div>
                </button>
                <button type="button" class="role-btn group relative p-4 rounded-2xl border-2 border-gray-100 bg-white cursor-pointer transition-all hover:border-green-200" data-role="consumer">
                   <div class="text-gray-400 group-[.selected]:text-green-600 mb-2 transition-colors">${icons.cart}</div>
                   <div class="font-black text-[10px] text-gray-900 uppercase">Consumer</div>
                </button>
                <button type="button" class="role-btn group relative p-4 rounded-2xl border-2 border-gray-100 bg-white cursor-pointer transition-all hover:border-green-200" data-role="delivery">
                   <div class="text-gray-400 group-[.selected]:text-green-600 mb-2 transition-colors">${icons.shieldCheck}</div>
                   <div class="font-black text-[10px] text-gray-900 uppercase">Delivery</div>
                </button>
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 ml-1">First Name</label>
                  <input type="text" id="reg-fname" class="w-full bg-white border border-gray-100 rounded-xl py-3 px-4 text-gray-900 font-medium focus:ring-2 focus:ring-green-600/10 focus:border-green-600 outline-none transition-all shadow-sm text-sm" placeholder="John"/>
                  <div class="hidden text-red-500 text-[10px] font-bold mt-1 ml-1" id="reg-fname-err">Required</div>
                </div>
                <div>
                  <label class="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Last Name</label>
                  <input type="text" id="reg-lname" class="w-full bg-white border border-gray-100 rounded-xl py-3 px-4 text-gray-900 font-medium focus:ring-2 focus:ring-green-600/10 focus:border-green-600 outline-none transition-all shadow-sm text-sm" placeholder="Doe"/>
                  <div class="hidden text-red-500 text-[10px] font-bold mt-1 ml-1" id="reg-lname-err">Required</div>
                </div>
              </div>

              <div>
                <label class="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Email Address</label>
                <input type="email" id="reg-email" class="w-full bg-white border border-gray-100 rounded-xl py-3 px-4 text-gray-900 font-medium focus:ring-2 focus:ring-green-600/10 focus:border-green-600 outline-none transition-all shadow-sm text-sm" placeholder="farmer@fresh.com"/>
                <div class="hidden text-red-500 text-[10px] font-bold mt-1 ml-1" id="reg-email-err">Valid email required</div>
              </div>

              <div>
                <label class="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Phone Number</label>
                <input type="tel" id="reg-phone" class="w-full bg-white border border-gray-100 rounded-xl py-3 px-4 text-gray-900 font-medium focus:ring-2 focus:ring-green-600/10 focus:border-green-600 outline-none transition-all shadow-sm text-sm" placeholder="+91 98765 43210"/>
                <div class="hidden text-red-500 text-[10px] font-bold mt-1 ml-1" id="reg-phone-err">Valid phone required</div>
              </div>

              <div>
                <label class="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Password</label>
                <input type="password" id="reg-password" class="w-full bg-white border border-gray-100 rounded-xl py-3 px-4 text-gray-900 font-medium focus:ring-2 focus:ring-green-600/10 focus:border-green-600 outline-none transition-all shadow-sm text-sm" placeholder="Min 6 characters"/>
                <div class="hidden text-red-500 text-[10px] font-bold mt-1 ml-1" id="reg-pw-err">Min 6 characters</div>
              </div>

              <button type="button" id="btn-register" class="w-full bg-green-600 text-white rounded-2xl py-4 font-black text-lg shadow-lg hover:bg-green-700 hover:-translate-y-0.5 transition-all mt-4 flex items-center justify-center gap-3">
                <span id="reg-btn-text">Join the Network</span>
                <div class="hidden w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" id="reg-spinner"></div>
              </button>
            </div>
          </div>

          <!-- Success Overlay (Animated) -->
          <div id="success-section" class="hidden text-center py-10 fade-in">
            <div class="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <span class="w-10 h-10">${icons.checkCircle}</span>
            </div>
            <h3 id="success-title" class="text-2xl font-black text-gray-900 mb-2">Success!</h3>
            <p id="success-desc" class="text-gray-500 font-medium mb-8">Your account has been verified.</p>
            <button type="button" id="success-btn" class="w-full bg-gray-900 text-white rounded-2xl py-4 font-black text-lg hover:bg-black transition-all">Proceed to Marketplace</button>
          </div>

          <!-- Footer/Social placeholders for premium vibe -->
          <div class="mt-12 pt-8 border-t border-gray-100 text-center">
            <p class="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Secured by Industry Standards</p>
            <div class="flex justify-center gap-6 opacity-40 grayscale contrast-125">
              <span class="text-xs font-black">BIT-SSL</span>
              <span class="text-xs font-black">256-AES</span>
              <span class="text-xs font-black">VISA-SECURE</span>
            </div>
          </div>
        </div>
      </div>
    </div>
    <style>
      .role-btn.selected {
        border-color: #16a34a !important;
        background-color: #f0fdf4 !important;
        box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
      }
      .fade-in {
        animation: fadeIn 0.4s ease-out;
      }
      @keyframes fadeIn {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
      }
    </style>
  `;

  // Init UI
  const currentTab = params.get('tab') === 'register' ? 'register' : 'login';
  switchTab(container, currentTab);
  
  const role = params.get('role') || currentRole;
  container.querySelectorAll('.role-btn').forEach(btn => {
    if (btn.dataset.role === role) btn.classList.add('selected');
    btn.addEventListener('click', () => {
      container.querySelectorAll('.role-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      currentRole = btn.dataset.role;
    });
  });

  // Handlers
  container.querySelector('#tab-login').addEventListener('click', () => switchTab(container, 'login'));
  container.querySelector('#tab-register').addEventListener('click', () => switchTab(container, 'register'));
  
  container.querySelector('#btn-toggle-pw').addEventListener('click', () => {
    const input = container.querySelector('#login-password');
    const btn = container.querySelector('#btn-toggle-pw');
    input.type = input.type === 'password' ? 'text' : 'password';
    btn.textContent = input.type === 'password' ? 'Show' : 'Hide';
  });

  container.querySelector('a[href="#"][class*="text-green-600"]').addEventListener('click', (e) => {
    e.preventDefault();
    switchTab(container, 'forgot');
  });

  container.querySelectorAll('.back-to-login').forEach(btn => {
    btn.addEventListener('click', () => switchTab(container, 'login'));
  });

  container.querySelector('#btn-forgot')?.addEventListener('click', async () => {
    const email = container.querySelector('#forgot-email').value.trim();
    if (!email) return showToast('Email required', 'error');
    try {
      await api.auth.forgotPassword(email);
      showToast('Reset link sent to your email.');
      // For demo purposes, we show the reset screen immediately
      setTimeout(() => switchTab(container, 'reset'), 1000);
    } catch (e) {
      showToast(e.message, 'error');
    }
  });

  container.querySelector('#btn-reset')?.addEventListener('click', async () => {
    const email = container.querySelector('#forgot-email').value.trim();
    const pw = container.querySelector('#reset-password').value;
    if (!pw || pw.length < 6) return showToast('Password must be 6+ chars', 'error');
    try {
      await api.auth.resetPassword({ email, newPassword: pw, token: 'demo-token' });
      showToast('Password updated! Please login.');
      switchTab(container, 'login');
    } catch (e) {
      showToast(e.message, 'error');
    }
  });


  container.querySelector('#btn-login').addEventListener('click', async () => {
    const email = container.querySelector('#login-email').value.trim();
    const pw = container.querySelector('#login-password').value;
    
    showErr(container, 'login-email-err', false);
    showErr(container, 'login-pw-err', false);

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { 
      showErr(container, 'login-email-err', true); 
      return; 
    }
    if (!pw) { 
      showErr(container, 'login-pw-err', true); 
      return; 
    }

    const btnText = container.querySelector('#login-btn-text');
    const spinner = container.querySelector('#login-spinner');
    const btn = container.querySelector('#btn-login');

    btnText.classList.add('opacity-0');
    spinner.classList.remove('hidden');
    btn.disabled = true;

    try {
      const { data } = await api.auth.login({ email, password: pw });
      api.setToken(data.token);
      if (data.user) api.setStoredUser(data.user);
      
      container.querySelector('#login-section').classList.add('hidden');
      container.querySelector('#tab-login').parentNode.classList.add('hidden');
      container.querySelector('#success-title').textContent = 'Welcome Back!';
      container.querySelector('#success-desc').textContent = `Authenticated as ${data.user.firstName}. Redirecting...`;
      
      const target = data.user.role === 'farmer' ? '#/farmer' : (data.user.role === 'delivery' ? '#/delivery' : '#/browse');
      container.querySelector('#success-section').classList.remove('hidden');
      setTimeout(() => navigateTo(target), 1200);
    } catch (e) {
      showToast(e.message || 'Verification failed. Please check credentials.', 'error');
    } finally {
      btnText.classList.remove('opacity-0');
      spinner.classList.add('hidden');
      btn.disabled = false;
    }
  });

  container.querySelector('#btn-register').addEventListener('click', async () => {
    const fname = container.querySelector('#reg-fname').value.trim();
    const lname = container.querySelector('#reg-lname').value.trim();
    const email = container.querySelector('#reg-email').value.trim();
    const phone = container.querySelector('#reg-phone').value.trim();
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
    const btn = container.querySelector('#btn-register');

    btnText.classList.add('opacity-0');
    spinner.classList.remove('hidden');
    btn.disabled = true;

    try {
      const { data } = await api.auth.register({ 
        email, 
        password: pw, 
        role: currentRole, 
        firstName: fname, 
        lastName: lname, 
        phone: phone || undefined 
      });
      api.setToken(data.token);
      if (data.user) api.setStoredUser(data.user);
      
      container.querySelector('#register-section').classList.add('hidden');
      container.querySelector('#tab-login').parentNode.classList.add('hidden');
      container.querySelector('#success-title').textContent = 'Account Created!';
      container.querySelector('#success-desc').textContent = `Welcome, ${fname}! Setting up your marketplace...`;
      
      const target = currentRole === 'farmer' ? '#/farmer' : (currentRole === 'delivery' ? '#/delivery' : '#/browse');
      container.querySelector('#success-section').classList.remove('hidden');
      setTimeout(() => navigateTo(target), 1500);
    } catch (e) {
      showToast(e.message || 'Registration failed', 'error');
    } finally {
      btnText.classList.remove('opacity-0');
      spinner.classList.add('hidden');
      btn.disabled = false;
    }
  });

  container.querySelector('#success-btn').addEventListener('click', () => {
    const user = api.getStoredUser();
    let target = '#/browse';
    if (user?.role === 'farmer') target = '#/farmer';
    if (user?.role === 'delivery') target = '#/delivery';
    navigateTo(target);
  });
}

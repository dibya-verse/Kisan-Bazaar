import { api } from '../api.js';
import { showToast } from '../modal.js';
import { navigateTo } from '../router.js';
import { icons } from '../utils/icons.js';

let currentRole = 'farmer';

function showErr(container, id, show) {
  const el = container.querySelector('#' + id);
  if (el) el.classList.toggle('hidden', !show);
}

function updateRegisterProgress(container, step) {
  const steps = container.querySelectorAll('.step-indicator');
  steps.forEach((s, i) => {
    if (i < step) {
      s.classList.add('bg-green-600');
      s.classList.remove('bg-gray-200');
    } else {
      s.classList.add('bg-gray-200');
      s.classList.remove('bg-green-600');
    }
  });
}

function switchTab(container, tab) {
  const loginSection = container.querySelector('#login-section');
  const registerSection = container.querySelector('#register-section');
  const forgotSection = container.querySelector('#forgot-section');
  const resetSection = container.querySelector('#reset-section');
  const otpSection = container.querySelector('#otp-section');
  const successSection = container.querySelector('#success-section');
  const tabLogin = container.querySelector('#tab-login');
  const tabRegister = container.querySelector('#tab-register');
  const tabContainer = container.querySelector('#tab-container');

  [loginSection, registerSection, forgotSection, resetSection, otpSection, successSection].forEach(s => s?.classList.add('hidden', 'fade-out'));

  const target = tab === 'login' ? loginSection :
    tab === 'register' ? registerSection :
      tab === 'otp' ? otpSection :
        tab === 'forgot' ? forgotSection :
          tab === 'reset' ? resetSection : successSection;

  if (target) {
    target.classList.remove('hidden', 'fade-out');
    target.classList.add('fade-in');
  }

  if (tab === 'login' || tab === 'register') {
    tabContainer?.classList.remove('hidden');
    if (tab === 'login') {
      tabLogin?.classList.add('bg-white', 'text-gray-900', 'shadow-sm');
      tabRegister?.classList.remove('bg-white', 'text-gray-900', 'shadow-sm');
    } else {
      tabRegister?.classList.add('bg-white', 'text-gray-900', 'shadow-sm');
      tabLogin?.classList.remove('bg-white', 'text-gray-900', 'shadow-sm');
    }
  } else {
    tabContainer?.classList.add('hidden');
  }
}

export function renderLogin(container, ctx) {
  const params = ctx.params || new URLSearchParams();
  if (params.get('role') === 'consumer') currentRole = 'consumer';

  container.innerHTML = `
    <div class="min-h-screen flex bg-gray-50 overflow-hidden">
      <!-- Left Side Visual -->
      <div class="hidden lg:flex w-5/12 bg-[#002f34] p-16 flex-col justify-between text-white relative">
        <div class="absolute inset-0 opacity-20 overflow-hidden pointer-events-none">
          <div class="absolute -top-20 -left-20 w-80 h-80 bg-green-500 rounded-full blur-[100px]"></div>
          <div class="absolute bottom-20 -right-20 w-96 h-96 bg-green-400 rounded-full blur-[120px]"></div>
        </div>
        
        <div class="relative z-10">
          <a href="#/" class="text-3xl font-black tracking-tighter no-underline text-white flex items-center gap-2">
            <div class="w-10 h-10 bg-green-600 rounded-xl flex items-center justify-center text-white shadow-xl shadow-green-600/30">K</div>
            <span>Kisan<span class="text-green-500">Bazaar</span></span>
          </a>
          
          <div class="mt-24 space-y-12">
            <div>
              <h1 class="text-5xl font-black leading-[1.1] tracking-tight mb-6">Empowering Bharat's <span class="text-green-500">Farmers.</span></h1>
              <p class="text-lg text-gray-300 font-medium leading-relaxed max-w-sm">India's largest marketplace connecting fresh produce directly from farms to your table.</p>
            </div>
            
            <div class="grid grid-cols-1 gap-4">
              <div class="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-[2rem] flex items-center gap-4">
                <div class="w-10 h-10 bg-green-500/20 text-green-500 rounded-xl flex items-center justify-center font-black">25K+</div>
                <p class="text-gray-300 font-bold text-xs uppercase tracking-widest">Verified Sellers</p>
              </div>
              <div class="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-[2rem] flex items-center gap-4">
                <div class="w-10 h-10 bg-blue-500/20 text-blue-500 rounded-xl flex items-center justify-center font-black">100%</div>
                <p class="text-gray-300 font-bold text-xs uppercase tracking-widest">Daily Freshness</p>
              </div>
            </div>
          </div>
        </div>

        <div class="relative z-10 flex items-center gap-4 text-[10px] font-black uppercase tracking-widest text-gray-500">
          <span>© 2026 KisanBazaar</span>
          <span class="w-1 h-1 bg-gray-600 rounded-full"></span>
          <a href="#" class="hover:text-white transition-colors">Privacy</a>
          <span class="w-1 h-1 bg-gray-600 rounded-full"></span>
          <a href="#" class="hover:text-white transition-colors">Safety</a>
        </div>
      </div>

      <!-- Right Side Form Container -->
      <div class="flex-1 flex flex-col justify-center items-center p-8 bg-white lg:bg-gray-50 relative overflow-y-auto">
        <div class="w-full max-w-[440px] bg-white lg:p-12 lg:rounded-[3rem] lg:shadow-2xl lg:shadow-gray-200/50 border border-transparent lg:border-gray-100 transition-all min-h-[500px] flex flex-col">
          
          <!-- Tab Navigation (Hidden in identity flow) -->
          <div id="tab-container" class="flex bg-gray-100/50 rounded-2xl p-1.5 mb-10 border border-gray-100">
            <button type="button" id="tab-login" class="flex-1 py-3.5 rounded-xl border-none font-black text-[10px] uppercase tracking-widest cursor-pointer transition-all">Identity Verify</button>
            <button type="button" id="tab-register" class="flex-1 py-3.5 rounded-xl border-none font-black text-[10px] uppercase tracking-widest cursor-pointer transition-all">New Onboarding</button>
          </div>

          <!-- STEP-WISE CONTENT -->
          <div id="auth-main-content" class="flex-1 flex flex-col">
            
            <!-- STEP 1: IDENTITY ENTRY (Login flow start) -->
            <div id="step-identity" class="space-y-6">
              <div class="mb-10">
                <h2 class="text-3xl font-black text-gray-900 tracking-tight">Login Portal</h2>
                <p class="text-gray-400 font-bold text-[10px] uppercase tracking-widest mt-2 leading-relaxed">Enter your registered Mobile Number or Email to proceed.</p>
              </div>
              
              <div class="space-y-6">
                 <div>
                    <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2.5 ml-1">Mobile / Email Identification <span class="text-red-500">*</span></label>
                    <div class="relative group">
                      <span class="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-green-600 transition-colors">${icons.user}</span>
                      <input type="text" id="id-input-email" class="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4.5 pl-14 pr-5 text-gray-900 font-bold focus:bg-white focus:ring-4 focus:ring-green-600/5 focus:border-green-600 outline-none transition-all" placeholder="e.g. 9876543210 or name@domain.com"/>
                    </div>
                    <div class="hidden text-red-500 text-[9px] font-black mt-2 ml-1 uppercase tracking-tight" id="id-email-err">Identification not recognized</div>
                 </div>

                 <button type="button" id="btn-id-continue" class="w-full bg-green-600 text-white rounded-2xl py-5 font-black text-[11px] uppercase tracking-widest shadow-xl shadow-green-600/20 hover:bg-green-700 hover:-translate-y-1 transition-all mt-4 flex items-center justify-center gap-3 group active:scale-95">
                   <span>Continue to Login</span>
                   <span class="w-4 h-4 group-hover:translate-x-1 transition-transform">${icons.check}</span>
                   <div class="hidden w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" id="id-spinner"></div>
                 </button>
                 
                 <div class="pt-6 border-t border-gray-50 text-center">
                    <p class="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Other ways to access</p>
                    <div class="flex justify-center gap-6 mt-4">
                       <button type="button" class="flex items-center gap-2 text-[10px] font-black text-gray-900 uppercase tracking-widest hover:text-green-600 transition-colors bg-transparent border-none cursor-pointer">
                         <span class="p-2 bg-gray-50 rounded-xl">${icons.shieldCheck}</span> Net Banking
                       </button>
                    </div>
                 </div>
              </div>
            </div>

            <!-- STEP 2 (LOGIN): PASSWORD / OTP (Welcome screen) -->
            <div id="step-auth" class="hidden space-y-8 animate-in">
               <button type="button" class="back-to-id p-2 -ml-2 text-gray-400 hover:text-gray-900 transition-colors bg-transparent border-none cursor-pointer">${icons.x}</button>
               
               <div class="flex items-center gap-4 bg-gray-50 p-4 rounded-3xl border border-gray-100">
                  <div class="w-12 h-12 bg-green-600 text-white rounded-2xl flex items-center justify-center font-black text-xl shadow-lg border-2 border-white" id="welcome-initial">U</div>
                  <div>
                    <h3 class="font-black text-gray-900 text-sm tracking-tight" id="welcome-name">Welcome Back User</h3>
                    <p class="text-[9px] font-black text-green-600 uppercase tracking-widest mt-0.5" id="welcome-role">Account Type: Farmer</p>
                  </div>
               </div>

               <div class="space-y-6">
                  <div class="bg-blue-50 p-4 rounded-2xl flex items-start gap-3 border border-blue-100/50">
                    <input type="checkbox" id="confirm-secure-msg" class="mt-0.5 accent-blue-600"/>
                    <label for="confirm-secure-msg" class="text-[10px] font-bold text-blue-900 leading-relaxed uppercase tracking-tight">Please confirm your secure access message displayed above <span class="text-blue-400 font-medium">"Welcome Back User"</span></label>
                  </div>

                  <div id="step-auth-content">
                    <!-- Password Field -->
                    <div id="auth-pass-wrap">
                      <div class="flex justify-between items-center mb-2.5 ml-1">
                        <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest">Input Account Password</label>
                        <button type="button" id="btn-forgot-link" class="text-[10px] font-black text-blue-600 uppercase tracking-widest hover:underline bg-transparent border-none cursor-pointer">Forgot?</button>
                      </div>
                      <div class="relative group">
                        <span class="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-green-600 transition-colors">${icons.shieldCheck}</span>
                        <input type="password" id="auth-password" class="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4.5 pl-14 pr-12 text-gray-900 font-bold focus:bg-white focus:ring-4 focus:ring-green-600/5 focus:border-green-600 outline-none transition-all" placeholder="••••••••"/>
                        <button type="button" id="auth-toggle-pw" class="absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-900 cursor-pointer text-[9px] font-black uppercase tracking-widest">Show</button>
                      </div>
                    </div>

                    <!-- OTP Fields -->
                    <div id="auth-otp-wrap" class="hidden space-y-4">
                      <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2.5 ml-1">Enter Verification Code</label>
                      <div class="flex justify-between gap-2">
                        ${[0, 1, 2, 3, 4, 5].map(i => `
                          <input type="text" maxlength="1" class="auth-otp-input w-full h-14 bg-gray-50 border border-gray-100 rounded-2xl text-center text-xl font-black focus:bg-white focus:border-green-600 outline-none transition-all" data-auth-idx="${i}"/>
                        `).join('')}
                      </div>
                      <p class="text-[9px] font-bold text-gray-400 text-center uppercase tracking-widest leading-relaxed">Check your mailbox for a one-time log-in passcode</p>
                    </div>
                  </div>

                  <div class="flex items-center justify-between pt-2">
                    <label class="flex items-center gap-2 cursor-pointer group">
                      <input type="checkbox" id="toggle-auth-mode" class="hidden peer"/>
                      <div class="w-9 h-5 bg-gray-200 rounded-full relative transition-all peer-checked:bg-green-600">
                        <div class="absolute top-1 left-1 w-3 h-3 bg-white rounded-full transition-all peer-checked:translate-x-4"></div>
                      </div>
                      <span class="text-[9px] font-black text-gray-400 uppercase tracking-widest group-hover:text-green-600 transition-colors">Log In with OTP</span>
                    </label>
                    <button type="button" id="btn-auth-send-otp" class="hidden text-[9px] font-black text-blue-600 uppercase tracking-widest hover:underline bg-transparent border-none cursor-pointer">Re-send Code</button>
                  </div>

                  <button type="button" id="btn-auth-final" class="w-full bg-green-600 text-white rounded-2xl py-5 font-black text-[11px] uppercase tracking-widest shadow-2xl shadow-green-600/20 hover:bg-green-700 hover:-translate-y-1 transition-all mt-4 flex items-center justify-center gap-3 active:scale-95">
                    <span id="btn-auth-text">Authorize My Session</span>
                    <div class="hidden w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" id="auth-spinner"></div>
                  </button>
               </div>
            </div>

            <!-- STEP 1 (REGISTER): ONBOARDING GOAL (Role selection) -->
            <div id="step-onboarding" class="hidden space-y-8 animate-in">
               <div class="text-center">
                 <h2 class="text-3xl font-black text-gray-900 tracking-tight">Start Onboarding</h2>
                 <p class="text-gray-400 font-bold text-[10px] uppercase tracking-widest mt-2 leading-relaxed">Select your primary reason for joining the bazaar</p>
               </div>

               <div class="grid grid-cols-1 gap-4">
                 <button type="button" class="role-card group p-6 rounded-[2rem] border-2 border-gray-50 bg-gray-50/50 flex items-center gap-6 cursor-pointer transition-all hover:bg-white hover:border-green-200 hover:scale-[1.02] active:scale-95" data-reg-role="farmer">
                   <div class="w-16 h-16 bg-white rounded-3xl flex items-center justify-center text-gray-300 group-[.selected]:text-green-600 group-[.selected]:shadow-lg group-[.selected]:shadow-green-500/10 transition-all shadow-sm border border-gray-100">
                     <span class="w-8 h-8">${icons.box}</span>
                   </div>
                   <div class="text-left">
                     <h4 class="font-black text-gray-900 text-sm tracking-tight">Register as a Farmer</h4>
                     <p class="text-[9px] font-bold text-gray-400 uppercase mt-1 tracking-widest">Sell produce directly to consumers</p>
                   </div>
                 </button>

                 <button type="button" class="role-card group p-6 rounded-[2rem] border-2 border-gray-50 bg-gray-50/50 flex items-center gap-6 cursor-pointer transition-all hover:bg-white hover:border-green-200 hover:scale-[1.02] active:scale-95" data-reg-role="consumer">
                   <div class="w-16 h-16 bg-white rounded-3xl flex items-center justify-center text-gray-300 group-[.selected]:text-green-600 group-[.selected]:shadow-lg group-[.selected]:shadow-green-500/10 transition-all shadow-sm border border-gray-100">
                     <span class="w-8 h-8">${icons.cart}</span>
                   </div>
                   <div class="text-left">
                     <h4 class="font-black text-gray-900 text-sm tracking-tight">Register as a Consumer</h4>
                     <p class="text-[9px] font-bold text-gray-400 uppercase mt-1 tracking-widest">Buy fresh farm products daily</p>
                   </div>
                 </button>

                 <button type="button" class="role-card group p-6 rounded-[2rem] border-2 border-gray-50 bg-gray-50/50 flex items-center gap-6 cursor-pointer transition-all hover:bg-white hover:border-green-200 hover:scale-[1.02] active:scale-95" data-reg-role="delivery">
                   <div class="w-16 h-16 bg-white rounded-3xl flex items-center justify-center text-gray-300 group-[.selected]:text-green-600 group-[.selected]:shadow-lg group-[.selected]:shadow-green-500/10 transition-all shadow-sm border border-gray-100">
                     <span class="w-8 h-8">${icons.mapPin}</span>
                   </div>
                   <div class="text-left">
                     <h4 class="font-black text-gray-900 text-sm tracking-tight">Register as a Partner</h4>
                     <p class="text-[9px] font-bold text-gray-400 uppercase mt-1 tracking-widest">Fulfill orders and deliver health</p>
                   </div>
                 </button>
               </div>

               <button type="button" id="btn-onboarding-next" class="w-full bg-[#002f34] text-white rounded-2xl py-5 font-black text-[11px] uppercase tracking-widest shadow-xl shadow-gray-200 hover:bg-black hover:-translate-y-1 transition-all mt-4 disabled:opacity-50 disabled:cursor-not-allowed">
                  Continue Onboarding
               </button>
            </div>

            <!-- STEP 2 (REGISTER): DETAILS COLLECTION -->
            <div id="step-register-fields" class="hidden space-y-6 animate-in">
               <div class="flex items-center justify-between mb-4">
                 <button type="button" class="back-to-goals text-[10px] font-black text-gray-400 uppercase tracking-widest hover:text-gray-900 transition-colors bg-transparent border-none cursor-pointer flex items-center gap-2">
                   <span>${icons.x}</span> Back
                 </button>
                 <div class="flex gap-1.5">
                    <div class="w-6 h-1 bg-green-600 rounded-full"></div>
                    <div class="w-6 h-1 bg-green-600 rounded-full"></div>
                    <div class="w-6 h-1 bg-gray-200 rounded-full"></div>
                 </div>
               </div>

               <div id="reg-form-fields" class="space-y-4">
                  <!-- Common Fields -->
                  <div class="grid grid-cols-2 gap-4">
                    <div>
                      <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">First Name</label>
                      <input type="text" id="reg-fname" class="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 px-4 text-sm font-bold focus:bg-white focus:border-green-600 outline-none transition-all" placeholder="e.g. Rahul"/>
                    </div>
                    <div>
                      <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Last Name</label>
                      <input type="text" id="reg-lname" class="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 px-4 text-sm font-bold focus:bg-white focus:border-green-600 outline-none transition-all" placeholder="Sharma"/>
                    </div>
                  </div>

                  <div>
                    <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Email Identification</label>
                    <input type="email" id="reg-email" class="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 px-4 text-sm font-bold focus:bg-white focus:border-green-600 outline-none transition-all" placeholder="name@domain.com"/>
                  </div>

                  <!-- Role Specific Fields (Farmer) -->
                  <div id="farmer-fields" class="hidden space-y-4">
                    <div>
                      <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Farm / Business Name</label>
                      <input type="text" id="reg-farm-name" class="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 px-4 text-sm font-bold focus:bg-white focus:border-green-600 outline-none transition-all" placeholder="e.g. Green Valley Farms"/>
                    </div>
                    <div>
                      <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Primary Crops & Produce</label>
                      <input type="text" id="reg-crops" class="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 px-4 text-sm font-bold focus:bg-white focus:border-green-600 outline-none transition-all" placeholder="e.g. Wheat, Basmati Rice, Tomatoes"/>
                    </div>
                  </div>

                  <!-- Role Specific Fields (Delivery) -->
                  <div id="delivery-fields" class="hidden space-y-4">
                    <div>
                      <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Vehicle Category</label>
                      <select id="reg-vehicle" class="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 px-4 text-sm font-bold focus:bg-white focus:border-green-600 outline-none transition-all appearance-none">
                         <option value="bike">Two Wheeler (Bike/Scooter)</option>
                         <option value="truck">Light Utility Vehicle (Pickup)</option>
                         <option value="van">Delivery Van</option>
                      </select>
                    </div>
                    <div>
                      <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Driving License Number</label>
                      <input type="text" id="reg-license" class="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 px-4 text-sm font-bold focus:bg-white focus:border-green-600 outline-none transition-all" placeholder="DL-00XXX0000"/>
                    </div>
                  </div>

                  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Contact Number</label>
                      <input type="tel" id="reg-phone" class="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 px-4 text-sm font-bold focus:bg-white focus:border-green-600 outline-none transition-all" placeholder="+91"/>
                    </div>
                    <div>
                      <label class="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Secret Password</label>
                      <input type="password" id="reg-password" class="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 px-4 text-sm font-bold focus:bg-white focus:border-green-600 outline-none transition-all" placeholder="••••••••"/>
                    </div>
                  </div>

                  <button type="button" id="btn-reg-submit" class="w-full bg-green-600 text-white rounded-2xl py-5 font-black text-[11px] uppercase tracking-widest shadow-2xl shadow-green-600/20 hover:bg-green-700 hover:-translate-y-1 transition-all mt-4 flex items-center justify-center gap-3 active:scale-95">
                    <span id="reg-btn-text">Initialize Identity OTP</span>
                    <div class="hidden w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" id="reg-spinner"></div>
                  </button>
               </div>
            </div>

            <!-- OTP SECTION (Verification) -->
            <div id="otp-section" class="hidden space-y-8 animate-in">
              <div class="text-center">
                <div class="w-20 h-20 bg-green-50 text-green-600 rounded-[2rem] flex items-center justify-center mx-auto mb-6 shadow-sm border border-green-100">
                  <span class="w-10 h-10">${icons.shieldCheck}</span>
                </div>
                <h2 class="text-3xl font-black text-gray-900 tracking-tight">Account Verification</h2>
                <p class="text-gray-400 font-bold text-[10px] uppercase tracking-widest mt-2 px-8 leading-relaxed" id="otp-sent-text">A numeric security code has been transmitted to your email.</p>
              </div>

              <div class="flex justify-between gap-3 digit-input-container">
                ${[0, 1, 2, 3, 4, 5].map(i => `
                  <input type="text" maxlength="1" class="otp-input w-full h-18 bg-gray-50 border-2 border-gray-100 rounded-2xl text-center text-3xl font-black focus:bg-white focus:border-green-600 focus:ring-8 focus:ring-green-600/5 outline-none transition-all" data-index="${i}"/>
                `).join('')}
              </div>

            <div class="space-y-4">
                <button type="button" id="btn-verify-otp" class="w-full bg-[#002f34] text-white rounded-2xl py-5 font-black text-[11px] uppercase tracking-widest shadow-xl shadow-gray-200 hover:bg-black hover:-translate-y-1 transition-all flex items-center justify-center gap-3 active:scale-95">
                  <span id="verify-btn-text">Confirm & Activate</span>
                  <div class="hidden w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" id="verify-spinner"></div>
                </button>
                <div class="text-center">
                   <button type="button" id="btn-resend-otp" class="text-[9px] font-black text-gray-400 uppercase tracking-widest hover:text-green-600 transition-colors bg-transparent border-none cursor-pointer">Re-send security code <span id="otp-timer"></span></button>
                </div>
              </div>
            </div>

            <!-- SUCCESS SECTION -->
            <div id="success-section" class="hidden flex-1 flex flex-col items-center justify-center space-y-8 animate-in">
              <div class="relative">
                <div class="w-24 h-24 bg-green-600 rounded-[2.5rem] flex items-center justify-center text-white shadow-2xl shadow-green-600/40 relative z-10 transition-transform duration-700" id="success-check">
                  <span class="w-12 h-12">${icons.checkCircle}</span>
                </div>
                <div class="absolute inset-0 bg-green-100 rounded-full animate-ping scale-150 opacity-20"></div>
              </div>
              <div class="text-center">
                <h2 class="text-3xl font-black text-gray-900 tracking-tight">Access Granted</h2>
                <p class="text-gray-400 font-bold text-[10px] uppercase tracking-widest mt-2 leading-relaxed">Transitioning to your dashboard...</p>
              </div>
            </div>
            
          </div><!-- End auth-main-content -->

        </div>
      </div>
    </div>

    <style>
      .fade-in { animation: fadeIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      .fade-out { opacity: 0; pointer-events: none; transition: opacity 0.3s ease; }
      @keyframes fadeIn {
        from { opacity: 0; transform: translateY(20px) scale(0.98); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      #welcome-initial {
        text-shadow: 0 2px 4px rgba(0,0,0,0.1);
      }
    </style>
  `;

  let currentEmail = '';
  let registerRole = '';
  let resendTimer = 30;
  let resendInterval = null;

  function switchAuthStep(stepId) {
    const steps = [
      'step-identity', 'step-auth', 'step-onboarding', 
      'step-register-fields', 'otp-section', 'success-section'
    ];
    steps.forEach(s => {
      const el = container.querySelector('#' + s);
      if (el) {
        el.classList.add('hidden', 'fade-out');
        el.classList.remove('fade-in');
      }
    });

    const target = container.querySelector('#' + stepId);
    if (target) {
      target.classList.remove('hidden', 'fade-out');
      target.classList.add('fade-in');
    }

    // Tab container visibility
    const tabContainer = container.querySelector('#tab-container');
    if (['step-identity', 'step-onboarding'].includes(stepId)) {
      tabContainer?.classList.remove('hidden');
    } else {
      tabContainer?.classList.add('hidden');
    }
  }

  function startResendTimer() {
    resendTimer = 30;
    const btn = container.querySelector('#btn-resend-otp');
    const timerEl = container.querySelector('#otp-timer');
    btn.disabled = true;

    if (resendInterval) clearInterval(resendInterval);
    resendInterval = setInterval(() => {
      resendTimer--;
      if (timerEl) timerEl.textContent = `(Resend in ${resendTimer}s)`;
      if (resendTimer <= 0) {
        clearInterval(resendInterval);
        btn.disabled = false;
        if (timerEl) timerEl.textContent = '';
      }
    }, 1000);
  }

  // --- IDENTITY STEP ---
  const btnIdContinue = container.querySelector('#btn-id-continue');
  btnIdContinue.addEventListener('click', async () => {
    const email = container.querySelector('#id-input-email').value.trim();
    if (!email) return showErr(container, 'id-email-err', true);
    
    showErr(container, 'id-email-err', false);
    const spinner = container.querySelector('#id-spinner');
    btnIdContinue.disabled = true;
    spinner.classList.remove('hidden');

    try {
      const { data } = await api.auth.checkUser(email);
      currentEmail = email;
      
      // Update Welcome screen
      const welcomeName = container.querySelector('#welcome-name');
      const welcomeRole = container.querySelector('#welcome-role');
      const welcomeInitial = container.querySelector('#welcome-initial');

      if (welcomeName) welcomeName.textContent = `Welcome Back, ${data.firstName}`;
      if (welcomeRole) welcomeRole.textContent = `Account Type: ${data.role.toUpperCase()}`;
      if (welcomeInitial) welcomeInitial.textContent = data.firstName[0];
      
      // Auto-switch to OTP if user is consumer (optional preference, but user asked for it)
      if (data.role === 'consumer') {
          const authMode = container.querySelector('#toggle-auth-mode');
          if (authMode && !authMode.checked) {
              authMode.checked = true;
              authMode.dispatchEvent(new Event('change'));
          }
      }

      switchAuthStep('step-auth');
    } catch (e) {
      if (e.status === 404) {
        // User not found -> Suggest Register
        showToast('Identification not found. Let\'s set up your account.');
        currentEmail = email; // Pre-fill
        container.querySelector('#reg-email').value = email;
        switchAuthStep('step-onboarding');
        const tabR = container.querySelector('#tab-register');
        const tabL = container.querySelector('#tab-login');
        tabR.classList.add('bg-white', 'text-gray-900', 'shadow-sm');
        tabL.classList.remove('bg-white', 'text-gray-900', 'shadow-sm');
      } else {
        showToast(e.message, 'error');
      }
    } finally {
      btnIdContinue.disabled = false;
      spinner.classList.add('hidden');
    }
  });

  // --- LOGIN (AUTH) STEP ---
  const toggleAuthMode = container.querySelector('#toggle-auth-mode');
  const authPassWrap = container.querySelector('#auth-pass-wrap');
  const authOtpWrap = container.querySelector('#auth-otp-wrap');
  const btnSendLoginOtp = container.querySelector('#btn-auth-send-otp');
  const btnAuthFinal = container.querySelector('#btn-auth-final');
  const authOtpInputs = container.querySelectorAll('.auth-otp-input');

  if (toggleAuthMode) {
    toggleAuthMode.addEventListener('change', (e) => {
      if (authPassWrap) authPassWrap.classList.toggle('hidden', e.target.checked);
      if (authOtpWrap) authOtpWrap.classList.toggle('hidden', !e.target.checked);
      if (btnSendLoginOtp) btnSendLoginOtp.classList.toggle('hidden', !e.target.checked);
      const btnText = container.querySelector('#btn-auth-text');
      if (btnText) btnText.textContent = e.target.checked ? 'Verify OTP & Enter' : 'Authorize My Session';
    });
  }

  btnSendLoginOtp.addEventListener('click', async () => {
    try {
      btnSendLoginOtp.disabled = true;
      await api.auth.sendOtp(currentEmail);
      showToast('A secure code was sent to ' + currentEmail);
      authOtpInputs[0].focus();
    } catch (e) {
      showToast(e.message, 'error');
      btnSendLoginOtp.disabled = false;
    }
  });

  authOtpInputs.forEach((input, i) => {
    input.addEventListener('input', () => {
      if (input.value && authOtpInputs[i + 1]) authOtpInputs[i + 1].focus();
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !input.value && authOtpInputs[i - 1]) authOtpInputs[i - 1].focus();
    });
  });

  btnAuthFinal.addEventListener('click', async () => {
    const isOTP = toggleAuthMode.checked;
    const confirmMsg = container.querySelector('#confirm-secure-msg').checked;
    
    if (!confirmMsg) return showToast('Please acknowledge your secure message', 'warning');

    const spinner = container.querySelector('#auth-spinner');
    const text = container.querySelector('#btn-auth-text');
    btnAuthFinal.disabled = true;
    spinner.classList.remove('hidden');
    text.classList.add('opacity-0');

    try {
      let response;
      if (isOTP) {
        const otp = Array.from(authOtpInputs).map(i => i.value).join('');
        if (otp.length < 6) throw new Error('6-digit security code required');
        response = await api.auth.loginOtp(currentEmail, otp);
      } else {
        const password = container.querySelector('#auth-password').value;
        if (!password) throw new Error('Password required for secure access');
        response = await api.auth.login({ email: currentEmail, password });
      }

      const { data } = response;
      api.setToken(data.token);
      api.setStoredUser(data.user);

      switchAuthStep('success-section');
      
      let target = '#/browse';
      if (data.user.role === 'farmer') target = '#/farmer';
      else if (data.user.role === 'admin') target = '#/admin';
      else if (data.user.role === 'delivery') target = '#/delivery';
      
      setTimeout(() => navigateTo(target), 1500);
    } catch (e) {
      showToast(e.message, 'error');
      btnAuthFinal.disabled = false;
      spinner.classList.add('hidden');
      text.classList.remove('opacity-0');
    }
  });

  // --- ONBOARDING (REGISTER) ---
  const roleCards = container.querySelectorAll('.role-card');
  const btnOnboardingNext = container.querySelector('#btn-onboarding-next');

  roleCards.forEach(card => {
    card.addEventListener('click', () => {
      roleCards.forEach(c => c.classList.remove('selected', 'border-green-600', 'bg-white'));
      card.classList.add('selected', 'border-green-600', 'bg-white');
      registerRole = card.dataset.regRole;
      btnOnboardingNext.disabled = false;
    });
  });

  btnOnboardingNext.addEventListener('click', () => {
    switchAuthStep('step-register-fields');
    // Toggle role fields
    container.querySelector('#farmer-fields').classList.toggle('hidden', registerRole !== 'farmer');
    container.querySelector('#delivery-fields').classList.toggle('hidden', registerRole !== 'delivery');
  });

  container.querySelector('.back-to-goals').addEventListener('click', () => switchAuthStep('step-onboarding'));
  container.querySelector('.back-to-id').addEventListener('click', () => switchAuthStep('step-identity'));

  const btnRegSubmit = container.querySelector('#btn-reg-submit');
  btnRegSubmit.addEventListener('click', async () => {
    const fields = {
      email: container.querySelector('#reg-email').value.trim(),
      firstName: container.querySelector('#reg-fname').value.trim(),
      lastName: container.querySelector('#reg-lname').value.trim(),
      phone: container.querySelector('#reg-phone').value.trim(),
      password: container.querySelector('#reg-password').value,
      role: registerRole
    };

    if (registerRole === 'farmer') {
      fields.farmName = container.querySelector('#reg-farm-name').value.trim();
      fields.crops = container.querySelector('#reg-crops').value.trim();
    } else if (registerRole === 'delivery') {
      fields.vehicleType = container.querySelector('#reg-vehicle').value;
      fields.licenseNo = container.querySelector('#reg-license').value.trim();
    }

    if (!fields.email || !fields.firstName || !fields.password) return showToast('Identity details incomplete', 'error');

    const spinner = container.querySelector('#reg-spinner');
    btnRegSubmit.disabled = true;
    spinner.classList.remove('hidden');

    try {
      await api.auth.register(fields);
      currentEmail = fields.email;
      switchAuthStep('otp-section');
      startResendTimer();
      showToast('Registration successful. OTP transmitted.');
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      btnRegSubmit.disabled = false;
      spinner.classList.add('hidden');
    }
  });

  // --- OTP VERIFICATION ---
  const otpInputs = container.querySelectorAll('.otp-input');
  otpInputs.forEach((input, i) => {
    input.addEventListener('input', () => {
      if (input.value && otpInputs[i + 1]) otpInputs[i + 1].focus();
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !input.value && otpInputs[i - 1]) otpInputs[i - 1].focus();
    });
  });

  const btnVerifyOtp = container.querySelector('#btn-verify-otp');
  btnVerifyOtp.addEventListener('click', async () => {
    const otp = Array.from(otpInputs).map(i => i.value).join('');
    if (otp.length < 6) return showToast('Full security code required', 'error');

    const spinner = container.querySelector('#verify-spinner');
    btnVerifyOtp.disabled = true;
    spinner.classList.remove('hidden');

    try {
      const { data } = await api.auth.verifyOtp(currentEmail, otp);
      api.setToken(data.token);
      api.setStoredUser(data.user);

      switchAuthStep('success-section');
      const target = data.user.role === 'farmer' ? '#/farmer' : (data.user.role === 'delivery' ? '#/delivery' : '#/browse');
      setTimeout(() => navigateTo(target), 1500);
    } catch (e) {
      showToast(e.message, 'error');
      btnVerifyOtp.disabled = false;
      spinner.classList.add('hidden');
    }
  });

  container.querySelector('#btn-resend-otp').addEventListener('click', async () => {
    try {
      await api.auth.sendOtp(currentEmail);
      showToast('Fresh OTP transmitted');
      startResendTimer();
    } catch (e) {
      showToast(e.message, 'error');
    }
  });

  // Tab switching (Identity vs New Onboarding)
  container.querySelector('#tab-register').addEventListener('click', () => {
    switchAuthStep('step-onboarding');
    container.querySelector('#tab-register').classList.add('bg-white', 'text-gray-900', 'shadow-sm');
    container.querySelector('#tab-login').classList.remove('bg-white', 'text-gray-900', 'shadow-sm');
  });

  container.querySelector('#tab-login').addEventListener('click', () => {
    switchAuthStep('step-identity');
    container.querySelector('#tab-login').classList.add('bg-white', 'text-gray-900', 'shadow-sm');
    container.querySelector('#tab-register').classList.remove('bg-white', 'text-gray-900', 'shadow-sm');
  });

  // Toggle Password Vis
  container.querySelector('#auth-toggle-pw').addEventListener('click', (e) => {
    const input = container.querySelector('#auth-password');
    input.type = input.type === 'password' ? 'text' : 'password';
    e.target.textContent = input.type === 'password' ? 'Show' : 'Hide';
  });

  // Initial tab setup
  const tabL = container.querySelector('#tab-login');
  if (params.get('tab') === 'register') {
    switchAuthStep('step-onboarding');
    container.querySelector('#tab-register').classList.add('bg-white', 'text-gray-900', 'shadow-sm');
  } else {
    switchAuthStep('step-identity');
    tabL.classList.add('bg-white', 'text-gray-900', 'shadow-sm');
  }
}

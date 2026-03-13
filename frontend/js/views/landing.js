import { navigateTo } from '../router.js';
import { icons } from '../utils/icons.js';

export function renderLanding(container, ctx) {
  container.innerHTML = `
    <!-- Top Hero Section -->
    <section class="bg-white pt-32 pb-20 px-6 md:px-12 overflow-hidden">
      <div class="max-w-7xl mx-auto grid lg:grid-cols-2 gap-20 items-center">
        <div class="relative z-10 text-center lg:text-left">
          <div class="inline-flex items-center gap-3 rounded-2xl border border-green-100 bg-green-50/50 px-5 py-2 text-green-700 shadow-inner text-xs font-black uppercase tracking-widest mb-8">
            <span class="w-4 h-4">${icons.box}</span> Minute Delivery Enabled
          </div>
          <h1 class="text-6xl md:text-8xl font-black text-gray-900 leading-[0.9] mb-8 tracking-tighter">
            FRESH FROM<br/>
            <span class="text-green-600">THE FARM.</span>
          </h1>
          <p class="text-gray-400 text-lg leading-relaxed mb-12 max-w-lg mx-auto lg:mx-0 font-bold uppercase text-xs tracking-widest">
            Directly connecting local growers to your kitchen. Skip the middleman, save on groceries, and support our farmers.
          </p>
          <div class="flex flex-col sm:flex-row gap-5 justify-center lg:justify-start">
            <button type="button" onclick="window.location.hash='#/browse'" class="bg-green-600 text-white hover:bg-green-700 py-6 px-10 rounded-[2rem] cursor-pointer font-black text-sm uppercase tracking-widest shadow-2xl shadow-green-600/30 transition-all hover:-translate-y-1">
              Shop The Harvest
            </button>
            <button type="button" onclick="window.location.hash='#/login?tab=register&role=farmer'" class="bg-gray-900 text-white hover:bg-black py-6 px-10 rounded-[2rem] text-sm font-black uppercase tracking-widest transition-all shadow-xl">
              Become a Seller
            </button>
          </div>
          
          <div class="flex justify-center lg:justify-start gap-12 mt-16 pt-12 border-t border-gray-100">
            <div><div class="text-4xl font-black text-gray-900 tracking-tighter">2.4k+</div><div class="text-[10px] text-gray-400 font-black uppercase tracking-widest mt-1">Verified Farmers</div></div>
            <div><div class="text-4xl font-black text-gray-900 tracking-tighter">40%</div><div class="text-[10px] text-gray-400 font-black uppercase tracking-widest mt-1">Direct Savings</div></div>
          </div>
        </div>
        
        <!-- Hero Visual -->
        <div class="relative group">
          <div class="absolute -inset-4 bg-green-600/5 rounded-[4rem] group-hover:scale-105 transition-transform duration-700"></div>
          <div class="relative bg-white p-6 rounded-[3rem] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] border border-gray-100 flex flex-col gap-6 z-10 transition-all">
            <div class="relative w-full h-[500px] overflow-hidden rounded-[2rem]">
               <img src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=800" alt="Fresh Produce" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" />
               <div class="absolute bottom-6 left-6 right-6 p-6 bg-white/90 backdrop-blur-md rounded-2xl border border-white flex justify-between items-center shadow-2xl">
                  <div>
                    <p class="font-black text-gray-900 text-sm">Organic Cherry Tomatoes</p>
                    <p class="text-green-600 font-black text-lg">₹49 <span class="text-[10px] text-gray-400">/ 500g</span></p>
                  </div>
                  <a href="#/browse" class="bg-green-600 text-white w-12 h-12 rounded-xl flex items-center justify-center shadow-lg shadow-green-600/20 no-underline" aria-label="Shop produce">${icons.cart}</a>
               </div>
            </div>
          </div>
          <!-- Decorative bits -->
          <div class="absolute -top-10 -right-10 w-32 h-32 bg-yellow-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse"></div>
          <div class="absolute -bottom-10 -left-10 w-32 h-32 bg-green-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse"></div>
        </div>
      </div>
    </section>

    <!-- Value Props -->
    <section class="py-24 px-6 md:px-12 bg-gray-50">
      <div class="max-w-7xl mx-auto">
        <div class="grid grid-cols-1 md:grid-cols-3 gap-12">
          <div class="group">
            <div class="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-green-600 shadow-xl border border-gray-50 mb-8 group-hover:-translate-y-2 transition-transform duration-500">${icons.shieldCheck}</div>
            <h3 class="text-xl font-black text-gray-900 mb-4 tracking-tight">Verified Quality</h3>
            <p class="text-gray-400 font-bold text-xs uppercase tracking-widest leading-relaxed">Every farmer is personally verified to ensure high standards and ethical growing practices.</p>
          </div>
          <div class="group">
            <div class="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-green-600 shadow-xl border border-gray-50 mb-8 group-hover:-translate-y-2 transition-transform duration-500">${icons.box}</div>
            <h3 class="text-xl font-black text-gray-900 mb-4 tracking-tight">Express Delivery</h3>
            <p class="text-gray-400 font-bold text-xs uppercase tracking-widest leading-relaxed">Direct logistics network ensuring fresh produce reaches you within minutes of harvest arrival.</p>
          </div>
          <div class="group">
            <div class="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-green-600 shadow-xl border border-gray-50 mb-8 group-hover:-translate-y-2 transition-transform duration-500">${icons.user}</div>
            <h3 class="text-xl font-black text-gray-900 mb-4 tracking-tight">Direct Support</h3>
            <p class="text-gray-400 font-bold text-xs uppercase tracking-widest leading-relaxed">100% of your payment goes directly to the farmer, helping rural communities thrive.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Categories -->
    <section class="py-24 px-6 md:px-12 bg-white">
      <div class="max-w-7xl mx-auto">
        <div class="flex justify-between items-end mb-12">
          <div>
            <h2 class="text-4xl font-black text-gray-900 tracking-tighter">Market Segments</h2>
            <p class="text-gray-400 font-bold text-xs uppercase tracking-widest mt-2">Explore the freshest produce from local growers.</p>
          </div>
          <button onclick="window.location.hash='#/browse'" class="text-xs font-black text-green-600 uppercase tracking-widest hover:underline">View All Produce</button>
        </div>
        <div class="grid grid-cols-2 md:grid-cols-5 gap-6">
          ${['Vegetables', 'Fruits', 'Dairy', 'Organic', 'Spices'].map(cat => `
            <button onclick="window.location.hash='#/browse?q=${cat}'" class="aspect-square bg-gray-50 rounded-[2.5rem] flex flex-col items-center justify-center gap-4 hover:bg-green-600 hover:text-white hover:-translate-y-2 transition-all duration-500 group border border-gray-100 shadow-sm">
              <span class="w-10 h-10 group-hover:scale-110 transition-transform">${icons.box}</span>
              <span class="font-black text-[10px] uppercase tracking-widest text-gray-400 group-hover:text-white">${cat}</span>
            </button>
          `).join('')}
        </div>
      </div>
    </section>

    <!-- Footer -->
    <footer class="bg-gray-900 text-white py-24 px-6 md:px-12">
      <div class="max-w-7xl mx-auto">
        <div class="flex flex-col md:flex-row justify-between items-start gap-12">
          <div class="max-w-xs">
            <h4 class="text-2xl font-black tracking-tighter mb-4">Kisan<span class="text-green-500">Bazaar</span></h4>
            <p class="text-gray-500 text-xs font-bold leading-relaxed uppercase tracking-widest">Empowering Indian farmers through direct commerce and professional logistics.</p>
          </div>
          <div class="flex gap-20">
             <div>
               <h5 class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-6">Marketplace</h5>
               <nav class="flex flex-col gap-4 text-xs font-bold uppercase tracking-widest">
                 <a href="#/browse" class="text-gray-500 hover:text-white transition-colors">Browse</a>
                 <a href="#/login" class="text-gray-500 hover:text-white transition-colors">Join</a>
               </nav>
             </div>
             <div>
               <h5 class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-6">Support</h5>
               <nav class="flex flex-col gap-4 text-xs font-bold uppercase tracking-widest">
                 <a href="/api-docs" target="_blank" class="text-gray-500 hover:text-white transition-colors">API Docs</a>
                 <a href="#" class="text-gray-500 hover:text-white transition-colors">Help</a>
               </nav>
             </div>
          </div>
        </div>
        <div class="mt-20 pt-8 border-t border-gray-800 flex justify-center">
          <p class="text-[10px] font-black text-gray-600 uppercase tracking-widest">© 2026 KisanBazaar. All rights reserved.</p>
        </div>
      </div>
    </footer>

    <style>
      @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
      .animate-fade-in { animation: fadeIn 0.8s ease-out; }
    </style>
  `;
}

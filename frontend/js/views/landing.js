import { navigateTo } from '../router.js';

export function renderLanding(container, ctx) {
  container.innerHTML = `
    <section class="hero-bg min-h-[85vh] flex items-center pt-24 pb-16 px-6 md:px-16">
      <div class="max-w-2xl relative z-10">
        <div class="inline-flex items-center gap-2 rounded-full border border-[var(--gold)]/40 bg-[var(--gold)]/15 px-4 py-1.5 text-[var(--gold)] text-sm font-semibold mb-6">India's Farm-to-Table Marketplace</div>
        <h1 class="font-display text-4xl md:text-5xl font-bold text-white leading-tight mb-5">
          Fresh from the <em class="not-italic text-[var(--gold)]">Farm</em>, Direct to Your Door
        </h1>
        <p class="text-white/90 text-lg leading-relaxed mb-8">
          KisanBazaar connects farmers directly with consumers — no middlemen, fair prices, fresher produce.
        </p>
        <div class="flex gap-4 flex-wrap">
          <button type="button" data-nav="#/login?tab=register&role=consumer" class="btn-primary bg-[var(--gold)] text-[var(--green-dark)] hover:bg-[#e09a15] py-3 px-8 text-base border-2 border-[var(--gold)] cursor-pointer font-bold">Shop Fresh Produce</button>
          <button type="button" data-nav="#/login?tab=register&role=farmer" class="rounded-xl border-2 border-white text-white py-3 px-8 font-bold bg-transparent cursor-pointer hover:bg-white/15 hover:border-white">Sell Your Harvest</button>
        </div>
        <div class="flex gap-10 mt-14 text-white/60">
          <div><div class="font-display text-2xl font-black text-[var(--gold)]">2,400+</div><div class="text-sm">Farmers</div></div>
          <div><div class="font-display text-2xl font-black text-[var(--gold)]">18K+</div><div class="text-sm">Consumers</div></div>
          <div><div class="font-display text-2xl font-black text-[var(--gold)]">40%</div><div class="text-sm">Avg. Savings</div></div>
        </div>
      </div>
    </section>
    <section id="how-it-works" class="py-20 px-6 md:px-16 bg-white">
      <p class="text-center text-xs font-bold uppercase tracking-wider text-[var(--green-mid)] mb-3">Simple Process</p>
      <h2 class="font-display text-3xl md:text-4xl text-center text-[var(--green-dark)] mb-14">How <span class="text-[var(--green-mid)]">KisanBazaar</span> Works</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-5xl mx-auto">
        <div class="card text-center relative pt-8">
          <span class="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-[var(--green-mid)] text-white flex items-center justify-center text-sm font-bold">1</span>
          <h3 class="text-lg font-bold text-[var(--green-dark)] mb-2">Farmer Registers</h3>
          <p class="text-sm text-[var(--text-muted)]">List produce with prices and availability.</p>
        </div>
        <div class="card text-center relative pt-8">
          <span class="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-[var(--green-mid)] text-white flex items-center justify-center text-sm font-bold">2</span>
          <h3 class="text-lg font-bold text-[var(--green-dark)] mb-2">Consumer Discovers</h3>
          <p class="text-sm text-[var(--text-muted)]">Browse by location or category.</p>
        </div>
        <div class="card text-center relative pt-8">
          <span class="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-[var(--green-mid)] text-white flex items-center justify-center text-sm font-bold">3</span>
          <h3 class="text-lg font-bold text-[var(--green-dark)] mb-2">Order Placed</h3>
          <p class="text-sm text-[var(--text-muted)]">Direct order — fair price for both.</p>
        </div>
        <div class="card text-center relative pt-8">
          <span class="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-[var(--green-mid)] text-white flex items-center justify-center text-sm font-bold">4</span>
          <h3 class="text-lg font-bold text-[var(--green-dark)] mb-2">Fresh Delivery</h3>
          <p class="text-sm text-[var(--text-muted)]">Farmer dispatches; consumer tracks.</p>
        </div>
      </div>
    </section>
    <section class="py-20 px-6 md:py-24 bg-gradient-to-br from-[var(--green-mid)] to-[var(--green-dark)] text-center">
      <div class="max-w-2xl mx-auto">
        <h2 class="font-display text-3xl md:text-4xl text-white mb-4">Ready to Join?</h2>
        <p class="text-white/90 mb-8 text-lg">Whether you grow it or want to eat it — KisanBazaar has a place for you.</p>
        <div class="flex gap-4 justify-center flex-wrap">
          <button type="button" data-nav="#/login?tab=register&role=farmer" class="btn-primary bg-[var(--gold)] text-[var(--green-dark)] border-2 border-[var(--gold)] cursor-pointer py-3 px-8 font-bold">I'm a Farmer</button>
          <button type="button" data-nav="#/login?tab=register&role=consumer" class="rounded-xl border-2 border-white text-white py-3 px-8 font-semibold bg-transparent cursor-pointer hover:bg-white/15">I'm a Consumer</button>
        </div>
      </div>
    </section>
    <footer class="bg-[var(--nav-bg)] text-[var(--text-on-nav-muted)] py-12 px-6 border-t border-[var(--nav-border)]">
      <div class="max-w-5xl mx-auto text-center text-sm">© 2025 KisanBazaar. Made for Indian Farmers.</div>
    </footer>
  `;
  container.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', () => navigateTo(el.getAttribute('data-nav')));
  });
}

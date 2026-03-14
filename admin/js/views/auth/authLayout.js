export function renderAuthLayout(options = {}) {
  const {
    sideTone = 'partner',
    heading = 'Secure Access',
    subtitle = 'Sign in or onboard to continue.',
    content = '',
    footerCta = '',
  } = options;

  const side = sideTone === 'consumer'
    ? {
        label: 'Consumer Zone',
        title: 'Fresh Produce, Faster Checkout.',
        copy: 'Sign in to track your orders, save addresses, and get faster repeat checkout every day.',
        statA: '18K+',
        statALabel: 'Daily Buyers',
        statB: '16 min',
        statBLabel: 'Avg Delivery',
        badge: 'Trusted by families across cities',
      }
    : {
        label: 'Partner Zone',
        title: 'Grow Revenue With Structured Onboarding.',
        copy: 'Farmer and delivery partner onboarding is step-based so verification, compliance, and activation stay clean.',
        statA: '2,400+',
        statALabel: 'Active Farmers',
        statB: '900+',
        statBLabel: 'Delivery Partners',
        badge: 'Built for operational scale',
      };

  return `
    <section class="auth-stage auth-stage--${sideTone}">
      <aside class="auth-side">
        <a href="#/" class="auth-side__brand">Kisan<span>Bazaar</span></a>
        <p class="auth-side__label">${side.label}</p>
        <h1 class="auth-side__title">${side.title}</h1>
        <p class="auth-side__copy">${side.copy}</p>
        <div class="auth-side__stats">
          <article>
            <h3>${side.statA}</h3>
            <p>${side.statALabel}</p>
          </article>
          <article>
            <h3>${side.statB}</h3>
            <p>${side.statBLabel}</p>
          </article>
        </div>
        <div class="auth-side__badge">${side.badge}</div>
      </aside>

      <div class="auth-center-wrap">
        <article class="auth-card">
          <header class="auth-card__header">
            <h2>${heading}</h2>
            <p>${subtitle}</p>
          </header>

          <div class="auth-card__body">
            ${content}
          </div>

          <footer class="auth-card__footer">${footerCta}</footer>
        </article>
      </div>
    </section>
  `;
}

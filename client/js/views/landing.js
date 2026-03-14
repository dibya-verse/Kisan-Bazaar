import { navigateTo } from '../router.js';
import { AppConfig } from '../config.js';
import { icons } from '../utils/icons.js';

const ADMIN_APP_URL = AppConfig.ADMIN_APP_URL || 'http://localhost:8081';

export function renderLanding(container, ctx) {
  container.innerHTML = `
    <div class="landing-page">
      <section class="landing-hero" data-nav="#/browse">
        <img src="/brain/80330011-e9b4-4656-a32e-bcc5dbec8c9d/blinkit_hero_banner_1773417041743.png" alt="Farm fresh products" />
      </section>

      <section class="landing-section">
        <div class="landing-section-head">
          <h2 class="landing-section-title">Shop by Category</h2>
          <button class="landing-link-btn" type="button" data-nav="#/browse">See All</button>
        </div>
        <div class="landing-categories">
          ${[
            { name: 'Vegetables', icon: '🥦' },
            { name: 'Fruits', icon: '🍎' },
            { name: 'Dairy', icon: '🥛' },
            { name: 'Organic', icon: '🌿' },
            { name: 'Spices', icon: '🌶️' },
            { name: 'Grains', icon: '🌾' },
            { name: 'Meat', icon: '🥩' },
            { name: 'Snacks', icon: '🍪' }
          ].map(cat => `
            <article class="landing-category" data-nav="#/browse?category=${cat.name}">
              <div class="landing-category-icon">${cat.icon}</div>
              <span class="landing-category-name">${cat.name}</span>
            </article>
          `).join('')}
        </div>
      </section>

      <section class="landing-section">
        <div class="landing-pillars">
          <article class="landing-pillar" style="background:#eff6ff;border-color:#dbeafe;">
            <h3 class="landing-pillar-title" style="color:#1e3a8a;">Express Delivery at your doorstep</h3>
            <p class="landing-pillar-copy" style="color:#1d4ed8;">Get fresh harvest in just 15 mins. No more waiting.</p>
            <div class="landing-pillar-icon">🚚</div>
          </article>
          <article class="landing-pillar" style="background:#fff7ed;border-color:#fed7aa;">
            <h3 class="landing-pillar-title" style="color:#9a3412;">Direct from Farm, Supporting Families</h3>
            <p class="landing-pillar-copy" style="color:#c2410c;">Connecting thousands of farmers directly to you.</p>
            <div class="landing-pillar-icon">👩‍🌾</div>
          </article>
          <article class="landing-pillar" style="background:#f0fdf4;border-color:#bbf7d0;">
            <h3 class="landing-pillar-title" style="color:#166534;">Quality Assured, Safe and Checked</h3>
            <p class="landing-pillar-copy" style="color:#15803d;">Every item is checked for freshness before packing.</p>
            <div class="landing-pillar-icon">🛡️</div>
          </article>
        </div>
      </section>

      <section class="landing-cta">
        <h2>Ready to taste the difference?</h2>
        <p>Skip supermarkets. Support local farmers. Get fresh, stay healthy.</p>
        <div class="landing-cta-actions">
          <button type="button" class="landing-btn landing-btn-primary" data-nav="#/browse">Shop Now</button>
          <a href="${ADMIN_APP_URL}#/register-partner" target="_blank" rel="noopener" class="landing-btn landing-btn-secondary">Register as Farmer</a>
        </div>
      </section>

      <footer class="landing-footer">
        <div class="landing-footer-grid">
          <div>
            <h4 class="landing-section-title" style="font-size:1.7rem;">Kisan<span style="color:var(--kb-green);">Bazaar</span></h4>
            <p style="font-size:11px;font-weight:800;color:#6b7280;line-height:1.7;text-transform:uppercase;letter-spacing:.08em;">The quick commerce platform for farmers and consumers.</p>
          </div>
          <div>
            <h5 class="landing-footer-title">Useful Links</h5>
            <a class="landing-footer-link" href="#/browse">About Us</a>
            <a class="landing-footer-link" href="#/browse">Careers</a>
            <a class="landing-footer-link" href="#/browse">Blog</a>
          </div>
          <div>
            <h5 class="landing-footer-title">Categories</h5>
            <a class="landing-footer-link" href="#/browse?c=Vegetables">Vegetables</a>
            <a class="landing-footer-link" href="#/browse?c=Fruits">Fruits</a>
            <a class="landing-footer-link" href="#/browse?c=Dairy">Dairy</a>
          </div>
          <div>
            <h5 class="landing-footer-title">Support</h5>
            <a class="landing-footer-link" href="#/orders">Tracking</a>
            <a class="landing-footer-link" href="#/browse">Contact</a>
            <a class="landing-footer-link" href="#/browse">FAQ</a>
          </div>
        </div>
        <div class="landing-footer-copy">© 2026 KisanBazaar Infrastructure. All rights reserved.</div>
      </footer>
    </div>
  `;

  // Attach nav handlers
  container.querySelectorAll('[data-nav]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const target = btn.getAttribute('data-nav');
      if (ctx?.navigateTo) ctx.navigateTo(target);
      else navigateTo(target);
    });
  });
}

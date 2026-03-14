import { navigateTo } from '../router.js';

export function renderNotFound(container, ctx) {
  container.innerHTML = `
    <div class="max-w-md mx-auto py-16 px-4 text-center">
      <h1 class="font-display text-4xl md:text-5xl font-bold text-[var(--green-dark)] mb-2">404</h1>
      <p class="text-[var(--text-muted)] mb-6">This page doesn't exist or you don't have access to it.</p>
      <div class="flex flex-wrap gap-3 justify-center">
        <button type="button" data-nav="#/" class="btn-primary py-2.5 px-5">Home</button>
        <button type="button" data-nav="#/browse" class="btn-outline py-2.5 px-5">Browse products</button>
      </div>
    </div>
  `;
  container.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const target = btn.getAttribute('data-nav');
      if (ctx?.navigateTo) ctx.navigateTo(target);
      else navigateTo(target);
    });
  });
}

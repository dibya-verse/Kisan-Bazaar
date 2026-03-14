/**
 * Use on img elements: onerror="window.__imgFallback(this)"
 * Sets a placeholder so broken images don't show the broken icon.
 */
const FALLBACK_SVG = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect fill="%23f0fdf4" width="120" height="120"/><text x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" font-size="48">🌾</text></svg>'
);

export function imgFallback(img) {
  if (!img || !img.tagName || img.tagName !== 'IMG') return;
  if (img.dataset.fallbackDone === '1') return;
  img.dataset.fallbackDone = '1';
  img.src = FALLBACK_SVG;
  img.alt = 'Product image';
}

if (typeof window !== 'undefined') {
  window.__imgFallback = imgFallback;
}

export default imgFallback;

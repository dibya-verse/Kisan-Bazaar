const WISHLIST_KEY = 'kisanbazaar_wishlist';

export function getWishlist() {
  try {
    const s = localStorage.getItem(WISHLIST_KEY);
    const arr = s ? JSON.parse(s) : [];
    return Array.isArray(arr) ? arr : [];
  } catch (_) {
    return [];
  }
}

export function setWishlist(ids) {
  localStorage.setItem(WISHLIST_KEY, JSON.stringify(Array.from(new Set(ids))));
}

export function toggleWishlist(productId) {
  const ids = getWishlist();
  const i = ids.indexOf(productId);
  if (i >= 0) ids.splice(i, 1);
  else ids.push(productId);
  setWishlist(ids);
  return ids.includes(productId);
}

export function isInWishlist(productId) {
  return getWishlist().includes(productId);
}

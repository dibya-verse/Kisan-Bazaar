const GUEST_CART_KEY = 'kisanbazaar_guest_cart';

function readRaw() {
  try {
    const data = JSON.parse(localStorage.getItem(GUEST_CART_KEY) || '{"items":[]}');
    return Array.isArray(data.items) ? data : { items: [] };
  } catch (_) {
    return { items: [] };
  }
}

function writeRaw(raw) {
  localStorage.setItem(GUEST_CART_KEY, JSON.stringify(raw));
}

function toKey(productId, variantId = null) {
  return `${productId}::${variantId || 'base'}`;
}

/**
 * Platform fees from admin config. If not provided, uses defaults.
 * @param {{ handlingCharge?: number, deliveryCharge?: number, deliveryFreeAboveAmount?: number }|null} fees
 */
function computeBill(items, fees = null) {
  let mrpTotal = 0;
  let itemTotal = 0;

  items.forEach((item) => {
    const price = Number(item.variant?.price ?? item.product?.price ?? 0);
    const mrp = Number(item.variant?.mrp ?? item.product?.mrp ?? price);
    const qty = Number(item.quantity || 0);
    mrpTotal += mrp * qty;
    itemTotal += price * qty;
  });

  const productDiscount = Math.max(0, mrpTotal - itemTotal);
  const handling = fees && Number.isFinite(fees.handlingCharge) ? fees.handlingCharge : 5;
  const deliveryRate = fees && Number.isFinite(fees.deliveryCharge) ? fees.deliveryCharge : 15;
  const freeAbove = fees && Number.isFinite(fees.deliveryFreeAboveAmount) ? fees.deliveryFreeAboveAmount : 500;
  const handlingCharge = items.length > 0 ? handling : 0;
  const deliveryCharge =
    itemTotal > 0 && (freeAbove == null || itemTotal < freeAbove) ? deliveryRate : 0;
  const billTotal = itemTotal + handlingCharge + deliveryCharge;

  return {
    mrpTotal: Math.round(mrpTotal * 100) / 100,
    itemTotal: Math.round(itemTotal * 100) / 100,
    productDiscount: Math.round(productDiscount * 100) / 100,
    handlingCharge,
    deliveryCharge,
    couponDiscount: 0,
    billTotal: Math.round(billTotal * 100) / 100,
  };
}

function normalizeCart(raw, fees = null) {
  const items = (raw.items || []).filter((item) => item.quantity > 0);
  const billDetails = computeBill(items, fees);
  return {
    id: 'guest-cart',
    isGuest: true,
    couponCode: null,
    totalAmount: billDetails.itemTotal,
    billDetails,
    items,
  };
}

function findVariant(product, variantId) {
  if (!variantId) return null;
  return (product.variants || []).find((v) => v.id === variantId) || null;
}

/**
 * @param {{ handlingCharge?: number, deliveryCharge?: number, deliveryFreeAboveAmount?: number }|null} fees - from api.config.getFees(); if null, uses defaults
 */
export function getGuestCart(fees = null) {
  return normalizeCart(readRaw(), fees);
}

export function getGuestCartSummary() {
  const cart = getGuestCart();
  const count = cart.items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  return { count, total: cart.billDetails.itemTotal };
}

export function hasGuestItems() {
  return getGuestCart().items.length > 0;
}

export function clearGuestCart() {
  writeRaw({ items: [] });
}

export function addGuestItem(product, variantId = null, delta = 1) {
  if (!product?.id) return getGuestCart();

  const raw = readRaw();
  const key = toKey(product.id, variantId);
  const idx = raw.items.findIndex((item) => item.id === key);
  const selectedVariant = findVariant(product, variantId);

  if (idx === -1) {
    if (delta <= 0) return normalizeCart(raw);
    raw.items.push({
      id: key,
      productId: product.id,
      variantId: variantId || null,
      quantity: delta,
      product: {
        id: product.id,
        name: product.name,
        imageUrl: product.imageUrl,
        price: product.price,
        mrp: product.mrp,
        unit: product.unit,
      },
      variant: selectedVariant
        ? {
            id: selectedVariant.id,
            unit: selectedVariant.unit,
            price: selectedVariant.price,
            mrp: selectedVariant.mrp,
          }
        : null,
    });
  } else {
    raw.items[idx].quantity += delta;
    if (raw.items[idx].quantity <= 0) {
      raw.items.splice(idx, 1);
    }
  }

  writeRaw(raw);
  return normalizeCart(raw);
}

export function updateGuestItemQuantity(itemId, quantity) {
  const raw = readRaw();
  const idx = raw.items.findIndex((item) => item.id === itemId);
  if (idx === -1) return normalizeCart(raw);

  const nextQty = Number(quantity || 0);
  if (nextQty <= 0) raw.items.splice(idx, 1);
  else raw.items[idx].quantity = nextQty;

  writeRaw(raw);
  return normalizeCart(raw);
}

export function removeGuestItem(itemId) {
  return updateGuestItemQuantity(itemId, 0);
}

export async function syncGuestCartToServer(api) {
  const cart = getGuestCart();
  if (!api?.isLoggedIn?.() || cart.items.length === 0) {
    return { synced: 0, skipped: cart.items.length };
  }

  let synced = 0;
  for (const item of cart.items) {
    try {
      await api.cart.addItem(item.productId, item.quantity, item.variantId);
      synced += 1;
    } catch (_) {
      // Keep syncing other items even if one fails.
    }
  }

  clearGuestCart();
  return { synced, skipped: cart.items.length - synced };
}

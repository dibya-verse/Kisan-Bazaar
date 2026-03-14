const { prisma } = require('../lib/prisma');

const DEFAULT_FEES = {
  handlingCharge: 5,
  deliveryCharge: 15,
  deliveryFreeAboveAmount: 500,
};

/**
 * Get platform fee config from SiteConfig. Used by cart and orders.
 * @returns { Promise<{ handlingCharge: number, deliveryCharge: number, deliveryFreeAboveAmount: number }> }
 */
async function getPlatformFees() {
  const row = await prisma.siteConfig.findUnique({
    where: { key: 'platformFees' },
  });
  if (!row || !row.value) {
    return DEFAULT_FEES;
  }
  try {
    const parsed = JSON.parse(row.value);
    const n = (v, def) => {
      const x = Number(v);
      return Number.isFinite(x) ? x : def;
    };
    return {
      handlingCharge: n(parsed.handlingCharge, DEFAULT_FEES.handlingCharge),
      deliveryCharge: n(parsed.deliveryCharge, DEFAULT_FEES.deliveryCharge),
      deliveryFreeAboveAmount: n(parsed.deliveryFreeAboveAmount, DEFAULT_FEES.deliveryFreeAboveAmount),
    };
  } catch {
    return DEFAULT_FEES;
  }
}

/**
 * Compute handling and delivery for cart/order from platform config.
 * @param { number } itemTotal - Cart/order item subtotal
 * @param { number } itemCount - Number of line items
 * @param { 'delivery' | 'pickup' } orderType - Order type (delivery charge only for delivery)
 * @returns { Promise<{ handlingCharge: number, deliveryCharge: number }> }
 */
async function computeCharges(itemTotal, itemCount, orderType = 'delivery') {
  const fees = await getPlatformFees();
  const handlingCharge = itemCount > 0 ? (fees.handlingCharge || 0) : 0;
  const deliveryCharge =
    orderType === 'delivery' &&
    itemTotal > 0 &&
    (fees.deliveryFreeAboveAmount == null || itemTotal < fees.deliveryFreeAboveAmount)
      ? (fees.deliveryCharge || 0)
      : 0;
  return { handlingCharge, deliveryCharge };
}

module.exports = { getPlatformFees, computeCharges, DEFAULT_FEES };

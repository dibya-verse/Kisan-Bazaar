const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { prisma } = require('../lib/prisma');
const { asyncHandler, notFound, validationError } = require('../utils/http');
const { computeCharges } = require('../utils/platformFees');

const router = express.Router();

router.get('/', authMiddleware, asyncHandler(async (req, res) => {
    let cart = await prisma.cart.findUnique({
      where: { clientId: req.user.id },
      include: {
        items: { include: { product: { include: { category: true, variants: true } }, variant: true } },
      },
    });
    if (!cart) {
      cart = await prisma.cart.create({
        data: { clientId: req.user.id },
        include: {
          items: { include: { product: { include: { category: true, variants: true } }, variant: true } },
        },
      });
    }

    // --- Billing Logic ---
    let mrpTotal = 0;
    let itemTotal = 0;
    
    cart.items.forEach(item => {
      const price = item.variant ? item.variant.price : item.product.price;
      const mrp = item.variant ? (item.variant.mrp || item.variant.price) : (item.product.mrp || item.product.price);
      mrpTotal += mrp * item.quantity;
      itemTotal += price * item.quantity;
    });

    const productDiscount = mrpTotal - itemTotal;
    const { handlingCharge, deliveryCharge } = await computeCharges(itemTotal, cart.items.length, 'delivery');

    // Coupon: global (farmerId null) applies to full cart; farmer-level applies only if cart has that farmer's products
    let couponDiscount = 0;
    if (cart.couponCode) {
      const coupon = await prisma.coupon.findUnique({
        where: { code: cart.couponCode.toUpperCase(), isActive: true }
      });
      if (coupon) {
        const now = new Date();
        const validPeriod = now >= coupon.validFrom && now <= coupon.validTo;
        const minOk = !coupon.minOrderAmount || itemTotal >= coupon.minOrderAmount;
        const cartHasFarmerProduct = !coupon.farmerId || cart.items.some((i) => i.product && i.product.farmerId === coupon.farmerId);
        if (validPeriod && minOk && cartHasFarmerProduct) {
          if (coupon.type === 'percentage') {
            couponDiscount = Math.min((itemTotal * coupon.value) / 100, itemTotal);
          } else {
            couponDiscount = Math.min(coupon.value, itemTotal);
          }
        }
      }
    }

    const billTotal = itemTotal + handlingCharge + deliveryCharge - couponDiscount;

    res.json({ 
      success: true, 
      data: {
        ...cart,
        billDetails: {
          mrpTotal,
          itemTotal,
          productDiscount,
          handlingCharge,
          deliveryCharge,
          couponDiscount: Math.round(couponDiscount * 100) / 100,
          billTotal: Math.round(billTotal * 100) / 100
        }
      } 
    });
}));

router.patch('/', authMiddleware, asyncHandler(async (req, res) => {
    const { couponCode } = req.body;
    let cart = await prisma.cart.findUnique({ where: { clientId: req.user.id } });
    if (!cart) {
      cart = await prisma.cart.create({ data: { clientId: req.user.id, couponCode: couponCode || null } });
    } else {
      cart = await prisma.cart.update({
        where: { id: cart.id },
        data: { couponCode: couponCode !== undefined ? (couponCode || null) : undefined },
        include: { items: { include: { product: true } } },
      });
    }
    res.json({ success: true, data: cart });
}));

router.post('/items', authMiddleware, asyncHandler(async (req, res) => {
    const { productId, variantId, quantity = 1 } = req.body;
    if (!productId) {
      return validationError(res, 'productId required');
    }
    let cart = await prisma.cart.findUnique({ where: { clientId: req.user.id } });
    if (!cart) cart = await prisma.cart.create({ data: { clientId: req.user.id } });

    const product = await prisma.product.findUnique({ where: { id: productId }, include: { variants: true } });
    if (!product || !product.isActive) {
      return notFound(res, 'Product not found');
    }
    
    if (variantId) {
      const variant = product.variants.find(v => v.id === variantId);
      if (!variant || !variant.isActive) {
        return notFound(res, 'Variant not found');
      }
    }

    const qty = Math.max(1, parseInt(quantity) || 1);

    const existing = await prisma.cartItem.findFirst({
      where: {
        cartId: cart.id,
        productId,
        variantId: variantId || null,
      },
    });

    if (existing) {
      const updated = await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: existing.quantity + qty },
        include: { product: { include: { category: true, variants: true } }, variant: true },
      });
      return res.json({ success: true, data: updated });
    }

    const item = await prisma.cartItem.create({
      data: {
        cartId: cart.id,
        productId,
        variantId: variantId || null,
        quantity: qty,
      },
      include: { product: { include: { category: true, variants: true } }, variant: true },
    });
    res.status(201).json({ success: true, data: item });
}));

router.patch('/items/:id', authMiddleware, asyncHandler(async (req, res) => {
    const cart = await prisma.cart.findUnique({ where: { clientId: req.user.id } });
    if (!cart) return notFound(res, 'Cart not found');
    const item = await prisma.cartItem.findFirst({ where: { id: req.params.id, cartId: cart.id } });
    if (!item) return notFound(res, 'Cart item not found');
    const quantity = parseInt(req.body.quantity);
    if (quantity < 1) {
      await prisma.cartItem.delete({ where: { id: item.id } });
      return res.status(204).send();
    }
    const updated = await prisma.cartItem.update({
      where: { id: item.id },
      data: { quantity },
      include: { product: { include: { category: true } } },
    });
    res.json({ success: true, data: updated });
}));

router.delete('/items/:id', authMiddleware, asyncHandler(async (req, res) => {
    const cart = await prisma.cart.findUnique({ where: { clientId: req.user.id } });
    if (!cart) return notFound(res, 'Cart not found');
    const item = await prisma.cartItem.findFirst({ where: { id: req.params.id, cartId: cart.id } });
    if (!item) return notFound(res, 'Cart item not found');
    await prisma.cartItem.delete({ where: { id: item.id } });
    res.status(204).send();
}));

module.exports = router;

const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { prisma } = require('../lib/prisma');

const router = express.Router();

router.get('/', authMiddleware, async (req, res, next) => {
  try {
    let cart = await prisma.cart.findUnique({
      where: { userId: req.user.id },
      include: {
        items: { include: { product: { include: { category: true, variants: true } }, variant: true } },
      },
    });
    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId: req.user.id },
        include: {
          items: { include: { product: { include: { category: true, variants: true } }, variant: true } },
        },
      });
    }

    res.json({ success: true, data: cart });
  } catch (e) {
    next(e);
  }
});

router.patch('/', authMiddleware, async (req, res, next) => {
  try {
    const { couponCode } = req.body;
    let cart = await prisma.cart.findUnique({ where: { userId: req.user.id } });
    if (!cart) {
      cart = await prisma.cart.create({ data: { userId: req.user.id, couponCode: couponCode || null } });
    } else {
      cart = await prisma.cart.update({
        where: { id: cart.id },
        data: { couponCode: couponCode !== undefined ? (couponCode || null) : undefined },
        include: { items: { include: { product: true } } },
      });
    }
    res.json({ success: true, data: cart });
  } catch (e) {
    next(e);
  }
});

router.post('/items', authMiddleware, async (req, res, next) => {
  try {
    const { productId, variantId, quantity = 1 } = req.body;
    if (!productId) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'productId required', details: [] },
      });
    }
    let cart = await prisma.cart.findUnique({ where: { userId: req.user.id } });
    if (!cart) cart = await prisma.cart.create({ data: { userId: req.user.id } });

    const product = await prisma.product.findUnique({ where: { id: productId }, include: { variants: true } });
    if (!product || !product.isActive) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Product not found', details: [] } });
    }
    
    if (variantId) {
      const variant = product.variants.find(v => v.id === variantId);
      if (!variant || !variant.isActive) {
        return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Variant not found', details: [] } });
      }
    }

    const qty = Math.max(1, parseInt(quantity) || 1);

    const existing = await prisma.cartItem.findUnique({
      where: { cartId_productId_variantId: { cartId: cart.id, productId, variantId: variantId || null } },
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
      data: { cartId: cart.id, productId, variantId: variantId || null, quantity: qty },
      include: { product: { include: { category: true, variants: true } }, variant: true },
    });
    res.status(201).json({ success: true, data: item });

  } catch (e) {
    next(e);
  }
});

router.patch('/items/:id', authMiddleware, async (req, res, next) => {
  try {
    const cart = await prisma.cart.findUnique({ where: { userId: req.user.id } });
    if (!cart) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Cart not found', details: [] } });
    const item = await prisma.cartItem.findFirst({ where: { id: req.params.id, cartId: cart.id } });
    if (!item) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Cart item not found', details: [] } });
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
  } catch (e) {
    next(e);
  }
});

router.delete('/items/:id', authMiddleware, async (req, res, next) => {
  try {
    const cart = await prisma.cart.findUnique({ where: { userId: req.user.id } });
    if (!cart) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Cart not found', details: [] } });
    const item = await prisma.cartItem.findFirst({ where: { id: req.params.id, cartId: cart.id } });
    if (!item) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Cart item not found', details: [] } });
    await prisma.cartItem.delete({ where: { id: item.id } });
    res.status(204).send();
  } catch (e) {
    next(e);
  }
});

module.exports = router;

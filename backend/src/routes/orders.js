const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authMiddleware } = require('../middleware/auth');
const { requireRole } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

const defaultLimit = 20;

function getOrderWhere(req) {
  if (req.user.role === 'farmer') {
    return {
      items: {
        some: {
          product: { farmerId: req.user.id },
        },
      },
    };
  }
  return { userId: req.user.id };
}

router.get('/', authMiddleware, async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || defaultLimit));
    const status = req.query.status;
    const where = getOrderWhere(req);
    if (status) where.status = status;

    const [list, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          items: { include: { product: { include: { category: true } } } },
          appliedCoupon: true,
          user: { select: { id: true, firstName: true, lastName: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.order.count({ where }),
    ]);
    res.json({ success: true, data: list, meta: { total, page, limit } });
  } catch (e) {
    next(e);
  }
});

router.get('/:id', authMiddleware, async (req, res, next) => {
  try {
    const order = await prisma.order.findFirst({
      where: { id: req.params.id, ...getOrderWhere(req) },
      include: {
        items: { include: { product: { include: { category: true, farmer: { select: { id: true, firstName: true, lastName: true, location: true } } } } } },
        appliedCoupon: true,
        user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, location: true } },
      },
    });
    if (!order) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Order not found', details: [] } });
    res.json({ success: true, data: order });
  } catch (e) {
    next(e);
  }
});

router.post('/', authMiddleware, requireRole('consumer'), async (req, res, next) => {
  try {
    const { couponCode } = req.body || {};
    const cart = await prisma.cart.findUnique({
      where: { userId: req.user.id },
      include: { items: { include: { product: true } } },
    });
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Cart is empty', details: [] },
      });
    }

    let discountAmount = 0;
    let appliedCouponId = null;
    if (couponCode) {
      const coupon = await prisma.coupon.findUnique({
        where: { code: String(couponCode).trim().toUpperCase(), isActive: true },
      });
      const now = new Date();
      if (coupon && now >= coupon.validFrom && now <= coupon.validTo && (coupon.maxUses == null || coupon.usedCount < coupon.maxUses)) {
        let subtotal = 0;
        for (const item of cart.items) {
          subtotal += item.product.price * item.quantity;
        }
        if (coupon.minOrderAmount == null || subtotal >= coupon.minOrderAmount) {
          if (coupon.type === 'percentage') {
            discountAmount = Math.min((subtotal * coupon.value) / 100, subtotal);
          } else {
            discountAmount = Math.min(coupon.value, subtotal);
          }
          appliedCouponId = coupon.id;
          await prisma.coupon.update({
            where: { id: coupon.id },
            data: { usedCount: coupon.usedCount + 1 },
          });
        }
      }
    }

    let total = 0;
    for (const item of cart.items) {
      total += item.product.price * item.quantity;
    }
    total -= discountAmount;
    if (total < 0) total = 0;

    const order = await prisma.$transaction(async (tx) => {
      const o = await tx.order.create({
        data: {
          userId: req.user.id,
          status: 'pending',
          total,
          discountAmount,
          appliedCouponId,
          items: {
            create: cart.items.map((i) => ({
              productId: i.productId,
              quantity: i.quantity,
              price: i.product.price,
            })),
          },
        },
        include: {
          items: { include: { product: { include: { category: true } } } },
          appliedCoupon: true,
        },
      });
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      await tx.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
      return o;
    });

    res.status(201).json({ success: true, data: order });
  } catch (e) {
    next(e);
  }
});

router.patch('/:id', authMiddleware, async (req, res, next) => {
  try {
    const order = await prisma.order.findFirst({
      where: { id: req.params.id, ...getOrderWhere(req) },
    });
    if (!order) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Order not found', details: [] } });

    const { status } = req.body;
    const allowed = ['pending', 'accepted', 'dispatched', 'delivered', 'cancelled'];
    if (!status || !allowed.includes(status)) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'status must be one of: ' + allowed.join(', '), details: [] },
      });
    }
    if (req.user.role === 'consumer' && order.userId === req.user.id) {
      if (order.status !== 'pending' && status === 'cancelled') {
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'Can only cancel pending orders', details: [] },
        });
      }
      if (status !== 'cancelled') {
        return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Consumers can only cancel', details: [] } });
      }
    }

    const updated = await prisma.order.update({
      where: { id: req.params.id },
      data: { status },
      include: {
        items: { include: { product: { include: { category: true } } } },
        appliedCoupon: true,
      },
    });
    res.json({ success: true, data: updated });
  } catch (e) {
    next(e);
  }
});

module.exports = router;

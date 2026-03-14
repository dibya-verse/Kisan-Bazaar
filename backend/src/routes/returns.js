const express = require('express');
const { authMiddleware, requireRole } = require('../middleware/auth');
const { prisma } = require('../lib/prisma');
const { asyncHandler, validationError, notFound, forbidden } = require('../utils/http');

const router = express.Router();

function getReturnsWhere(req) {
  if (req.user.role === 'admin') {
    return {};
  }
  if (req.user.role === 'farmer') {
    return {
      order: {
        items: {
          some: {
            product: { farmerId: req.user.id },
          },
        },
      },
    };
  }
  return { clientId: req.user.id };
}

router.get('/', authMiddleware, asyncHandler(async (req, res) => {
  const status = req.query.status;
  const where = getReturnsWhere(req);
  if (status) where.status = status;

  const returns = await prisma.returnRequest.findMany({
    where,
    include: {
      client: { select: { id: true, firstName: true, lastName: true, phone: true } },
      order: {
        select: {
          id: true,
          status: true,
          createdAt: true,
          clientId: true,
        },
      },
      orderItem: {
        select: {
          id: true,
          quantity: true,
          price: true,
          product: { select: { id: true, name: true, farmerId: true } },
          variant: { select: { id: true, unit: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({ success: true, data: returns });
}));

router.post('/', authMiddleware, requireRole('consumer'), asyncHandler(async (req, res) => {
  const { orderId, orderItemId, reason, details } = req.body || {};
  if (!orderId || !reason) {
    return validationError(res, 'orderId and reason are required');
  }

  const order = await prisma.order.findFirst({
    where: { id: orderId, clientId: req.user.id },
    include: { items: { include: { product: { select: { id: true, name: true } }, variant: { select: { id: true, unit: true } } } } },
  });
  if (!order) {
    return notFound(res, 'Order not found');
  }

  // Only delivered orders are eligible for returns
  if (order.status !== 'delivered') {
    return validationError(res, 'Returns can only be requested for delivered orders');
  }

  // 48-hour return window from deliveryDate
  if (order.deliveryDate) {
    const windowMs = 48 * 60 * 60 * 1000;
    if (Date.now() - new Date(order.deliveryDate).getTime() > windowMs) {
      return validationError(res, 'Return window has expired. Returns must be requested within 48 hours of delivery.');
    }
  }

  // Prevent duplicate return requests on the same order
  const existing = await prisma.returnRequest.findFirst({
    where: { orderId, clientId: req.user.id, status: { notIn: ['rejected'] } },
  });
  if (existing) {
    return validationError(res, 'A return request already exists for this order');
  }

  // Validate per-item if provided
  let validatedItemId = null;
  if (orderItemId) {
    const item = order.items.find((i) => i.id === orderItemId);
    if (!item) {
      return validationError(res, 'orderItemId does not belong to this order');
    }
    validatedItemId = item.id;
  }

  const created = await prisma.returnRequest.create({
    data: {
      orderId,
      orderItemId: validatedItemId,
      clientId: req.user.id,
      reason: String(reason).trim(),
      details: details ? String(details).trim() : null,
    },
    include: {
      order: { select: { id: true, status: true, createdAt: true } },
      orderItem: {
        select: {
          id: true,
          quantity: true,
          price: true,
          product: { select: { id: true, name: true } },
          variant: { select: { id: true, unit: true } },
        },
      },
    },
  });

  res.status(201).json({ success: true, data: created });
}));

router.patch('/:id', authMiddleware, requireRole('admin', 'farmer'), asyncHandler(async (req, res) => {
  const { status } = req.body || {};
  const allowed = ['approved', 'rejected', 'completed'];
  if (!status || !allowed.includes(status)) {
    return validationError(res, 'status must be one of: ' + allowed.join(', '));
  }

  const existing = await prisma.returnRequest.findUnique({
    where: { id: req.params.id },
    include: {
      order: {
        include: {
          items: { include: { product: true } },
        },
      },
      orderItem: { include: { product: true } },
    },
  });

  if (!existing) {
    return notFound(res, 'Return request not found');
  }

  if (req.user.role === 'farmer') {
    const ownsItem = existing.order.items.some((item) => item.product.farmerId === req.user.id);
    if (!ownsItem) {
      return forbidden(res, 'You cannot update this return request');
    }
    if (status === 'completed') {
      return forbidden(res, 'Only admin can mark a return as completed');
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    const updatedReturn = await tx.returnRequest.update({
      where: { id: req.params.id },
      data: { status },
      include: {
        client: { select: { id: true, firstName: true, lastName: true, phone: true } },
        order: { select: { id: true, status: true } },
        orderItem: {
          select: {
            id: true,
            quantity: true,
            price: true,
            productId: true,
            variantId: true,
            product: { select: { id: true, name: true } },
            variant: { select: { id: true, unit: true } },
          },
        },
      },
    });

    if (status === 'completed') {
      const itemsToRestore = existing.orderItemId
        ? [existing.order.items.find((i) => i.id === existing.orderItemId)].filter(Boolean)
        : existing.order.items;
      for (const item of itemsToRestore) {
        if (!item) continue;
        if (item.variantId) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stock: { increment: item.quantity } },
          });
        } else {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }
    }

    return updatedReturn;
  });

  res.json({ success: true, data: updated });
}));

module.exports = router;

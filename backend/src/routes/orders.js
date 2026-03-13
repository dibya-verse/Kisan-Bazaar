const express = require('express');
const PDFDocument = require('pdfkit');
const { authMiddleware, requireRole } = require('../middleware/auth');
const { logAction } = require('../utils/audit');
const { prisma } = require('../lib/prisma');

const router = express.Router();

const defaultLimit = 20;

function getOrderWhere(req) {
  if (req.user.role === 'admin' || req.user.role === 'delivery') {
    return {};
  }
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

    const orderListInclude = {
      items: { include: { product: { include: { category: true } }, variant: true } },
      appliedCoupon: true,
      shippingAddress: true,
      paymentMethod: true,
      user: { select: { id: true, firstName: true, lastName: true, phone: true, location: true } },
    };
    const [list, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: orderListInclude,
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
        items: { include: { product: { include: { category: true, farmer: { select: { id: true, firstName: true, lastName: true, location: true } } } }, variant: true } },
        appliedCoupon: true,
        shippingAddress: true,
        paymentMethod: true,
        user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, location: true } },
      },
    });
    if (!order) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Order not found', details: [] } });
    res.json({ success: true, data: order });
  } catch (e) {
    next(e);
  }
});

function getItemPrice(item) {
  return item.variant ? item.variant.price : item.product.price;
}

function getItemStock(item) {
  return item.variant ? item.variant.stock : item.product.stock;
}

router.post('/', authMiddleware, requireRole('consumer'), async (req, res, next) => {
  try {
    const { couponCode, addressId, paymentMethodId } = req.body || {};
    let shippingAddressId = null;
    let orderPaymentMethodId = null;
    if (addressId) {
      const addr = await prisma.address.findFirst({ where: { id: addressId, userId: req.user.id } });
      if (!addr) {
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'Invalid or unauthorized delivery address', details: [] },
        });
      }
      shippingAddressId = addr.id;
    }
    if (paymentMethodId) {
      const pm = await prisma.paymentMethod.findFirst({ where: { id: paymentMethodId, userId: req.user.id } });
      if (!pm) {
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'Invalid or unauthorized payment method', details: [] },
        });
      }
      orderPaymentMethodId = pm.id;
    }

    const cart = await prisma.cart.findUnique({
      where: { userId: req.user.id },
      include: { items: { include: { product: true, variant: true } } },
    });
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Cart is empty', details: [] },
      });
    }

    let discountAmount = 0;
    let appliedCouponId = null;
    const subtotalForCoupon = cart.items.reduce((sum, item) => sum + getItemPrice(item) * item.quantity, 0);
    if (couponCode) {
      const coupon = await prisma.coupon.findUnique({
        where: { code: String(couponCode).trim().toUpperCase(), isActive: true },
      });
      const now = new Date();
      if (coupon && now >= coupon.validFrom && now <= coupon.validTo && (coupon.maxUses == null || coupon.usedCount < coupon.maxUses)) {
        if (coupon.minOrderAmount == null || subtotalForCoupon >= coupon.minOrderAmount) {
          if (coupon.type === 'percentage') {
            discountAmount = Math.min((subtotalForCoupon * coupon.value) / 100, subtotalForCoupon);
          } else {
            discountAmount = Math.min(coupon.value, subtotalForCoupon);
          }
          appliedCouponId = coupon.id;
          await prisma.coupon.update({
            where: { id: coupon.id },
            data: { usedCount: coupon.usedCount + 1 },
          });
        }
      }
    }

    let total = subtotalForCoupon - discountAmount;
    if (total < 0) total = 0;

    const order = await prisma.$transaction(async (tx) => {
      for (const i of cart.items) {
        const product = await tx.product.findUnique({ where: { id: i.productId }, include: { variants: true } });
        if (!product || !product.isActive) {
          throw new Error(`Product ${product?.name || i.productId} is no longer available.`);
        }
        if (i.variantId) {
          const variant = product.variants?.find((v) => v.id === i.variantId);
          if (!variant || !variant.isActive) {
            throw new Error(`Variant for ${product.name} is no longer available.`);
          }
          if (variant.stock < i.quantity) {
            throw new Error(`Not enough stock for ${product.name} (${variant.unit}). Requested ${i.quantity}, available ${variant.stock}.`);
          }
          await tx.productVariant.update({
            where: { id: i.variantId },
            data: { stock: { decrement: i.quantity } },
          });
        } else {
          if (product.stock < i.quantity) {
            throw new Error(`Not enough stock for ${product.name}. Requested ${i.quantity}, available ${product.stock}.`);
          }
          await tx.product.update({
            where: { id: i.productId },
            data: { stock: { decrement: i.quantity } },
          });
        }
      }

      const o = await tx.order.create({
        data: {
          userId: req.user.id,
          status: 'pending',
          total,
          discountAmount,
          appliedCouponId,
          shippingAddressId: shippingAddressId || undefined,
          paymentMethodId: orderPaymentMethodId || undefined,
          items: {
            create: cart.items.map((i) => ({
              productId: i.productId,
              variantId: i.variantId || null,
              quantity: i.quantity,
              price: getItemPrice(i),
            })),
          },
        },
        include: {
          items: { include: { product: { include: { category: true } }, variant: true } },
          appliedCoupon: true,
        },
      });
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      await tx.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
      return o;
    });

    // Audit Log
    await logAction({
      userId: req.user.id,
      action: 'CREATE_ORDER',
      resource: `Order:${order.id}`,
      details: { total, itemCount: cart.items.length },
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: order });
  } catch (e) {
    next(e);
  }
});

const orderIncludeForPatch = {
  items: { include: { product: true, variant: true } },
};

router.patch('/:id', authMiddleware, async (req, res, next) => {
  try {
    const order = await prisma.order.findFirst({
      where: { id: req.params.id, ...getOrderWhere(req) },
      include: orderIncludeForPatch,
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

    // Role-Based State Machine Validation
    if (status === 'delivered') {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Use the /verify-otp endpoint to mark an order as delivered', details: [] },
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
    } else if (req.user.role === 'farmer') {
      const isOwner = order.items.some(i => i.product.farmerId === req.user.id);
      if (!isOwner && req.user.role !== 'admin') {
         return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'You do not own this order', details: [] } });
      }

      // Valid Farmer Transitions
      const validTransitions = {
        'pending': ['accepted', 'cancelled'],
        'accepted': ['dispatched', 'cancelled'],
        'dispatched': ['cancelled'],
      };
      const allowedNext = validTransitions[order.status] || [];
      if (!allowedNext.includes(status)) {
         return res.status(400).json({
           success: false,
           error: { code: 'VALIDATION_ERROR', message: `Cannot transition order from ${order.status} to ${status}`, details: [] },
         });
      }
    }

    const data = { status };
    if (status === 'dispatched') {
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      data.otp = otp;
      data.otpExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
      data.dispatchDate = new Date();
      console.log(`[SYSTEM] OTP GENERATED for Order ${order.id}: ${otp}`); // Log OTP based on instruction
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (status === 'cancelled' && order.status !== 'cancelled') {
        for (const item of order.items) {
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
      return await tx.order.update({
        where: { id: req.params.id },
        data,
        include: {
          items: { include: { product: { include: { category: true } } } },
          appliedCoupon: true,
        },
      });
    });
    
    // Audit Log
    await logAction({
      userId: req.user.id,
      action: 'UPDATE_ORDER_STATUS',
      resource: `Order:${order.id}`,
      details: { from: order.status, to: status },
      ipAddress: req.ip,
    });

    res.json({ success: true, data: updated });
  } catch (e) {
    next(e);
  }
});

router.post('/:id/verify-otp', authMiddleware, requireRole('delivery', 'admin'), async (req, res, next) => {
  try {
    const { otp, proofOfDeliveryUrl } = req.body;
    if (!otp) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'OTP required', details: [] } });
    if (!proofOfDeliveryUrl) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Proof of Delivery photo is required', details: [] } });

    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
    });

    if (!order) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Order not found', details: [] } });
    if (order.status !== 'dispatched') return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Order is not in dispatched state', details: [] } });
    
    if (order.otp !== otp) {
      return res.status(400).json({ success: false, error: { code: 'INVALID_OTP', message: 'The OTP entered is incorrect', details: [] } });
    }

    if (order.otpExpiresAt && new Date() > order.otpExpiresAt) {
      return res.status(400).json({ success: false, error: { code: 'EXPIRED_OTP', message: 'The OTP has expired', details: [] } });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const o = await tx.order.update({
        where: { id: req.params.id },
        data: {
          status: 'delivered',
          deliveryDate: new Date(),
          proofOfDeliveryUrl,
          otp: null,
        },
        include: {
          items: { include: { product: { include: { category: true } } } },
          appliedCoupon: true,
        },
      });

      // Audit Log inside transaction
      await tx.auditLog.create({
        data: {
          userId: req.user.id,
          action: 'VERIFY_DELIVERY_OTP',
          resource: `Order:${order.id}`,
          details: JSON.stringify({ proofOfDeliveryUrl }),
          ipAddress: req.ip,
        }
      });

      return o;
    });

    // Audit Log
    await logAction({
      userId: req.user.id,
      action: 'VERIFY_DELIVERY_OTP',
      resource: `Order:${order.id}`,
      ipAddress: req.ip,
    });

    res.json({ success: true, data: updated });
  } catch (e) {
    next(e);
  }
});

/**
 * GET /orders/:id/invoice
 * Generates an itemized PDF invoice for the order
 */
router.get('/:id/invoice', authMiddleware, async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: {
        user: true,
        shippingAddress: true,
        items: {
          include: {
            product: { include: { farmer: true } },
            variant: true,
          },
        },
      },
    });

    if (!order) {
      return res.status(404).json({ success: false, error: { message: 'Order not found' } });
    }

    // Security check: Only consumer (owner), farmer (seller), or delivery/admin can see invoice
    const isOwner = order.userId === req.user.id;
    const isFarmerForOrder = order.items.some(item => item.product.farmerId === req.user.id);
    const hasPrivilege = ['admin', 'delivery'].includes(req.user.role);

    if (!isOwner && !isFarmerForOrder && !hasPrivilege) {
      return res.status(403).json({ success: false, error: { message: 'Unauthorized access to invoice' } });
    }

    const doc = new PDFDocument({ margin: 50 });
    const filename = `Invoice-${order.id.slice(-6).toUpperCase()}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    doc.pipe(res);

    // Header
    doc.fillColor('#16a34a').fontSize(20).text('KISAN BAZAAR', { align: 'right' });
    doc.fillColor('#444444').fontSize(10).text('Direct from Farm to Table', { align: 'right' });
    doc.moveDown();

    // Divider
    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke('#eeeeee');
    doc.moveDown();

    // Invoice Info
    const startY = doc.y;
    doc.fillColor('#000000').fontSize(12).font('Helvetica-Bold').text('INVOICE', 50, startY);
    doc.fontSize(10).font('Helvetica').text(`ID: #${order.id.toUpperCase()}`, 50, doc.y + 2);
    doc.text(`Date: ${new Date(order.createdAt).toLocaleDateString()}`, 50, doc.y + 2);
    doc.text(`Status: ${order.status.toUpperCase()}`, 50, doc.y + 2);

    // Bill To (use shipping address if stored, else user)
    const billTo = order.shippingAddress
      ? {
          name: order.shippingAddress.fullName,
          email: order.user.email,
          phone: order.shippingAddress.phoneNumber,
          line1: order.shippingAddress.addressLine,
          line2: `${order.shippingAddress.city}, ${order.shippingAddress.state} - ${order.shippingAddress.pincode}`,
        }
      : {
          name: `${order.user.firstName} ${order.user.lastName}`,
          email: order.user.email,
          phone: order.user.phone || '',
          line1: order.user.location || '',
        };
    doc.fontSize(12).font('Helvetica-Bold').text('BILL TO', 350, startY);
    doc.fontSize(10).font('Helvetica').text(billTo.name, 350, doc.y + 2);
    doc.text(billTo.email, 350, doc.y + 2);
    doc.text(billTo.phone || '', 350, doc.y + 2);
    if (billTo.line1) doc.text(billTo.line1, 350, doc.y + 2, { width: 200 });
    if (billTo.line2) doc.text(billTo.line2, 350, doc.y + 2, { width: 200 });

    doc.moveDown(4);

    // Items Table Header
    const tableTop = doc.y;
    doc.font('Helvetica-Bold');
    doc.text('Item', 50, tableTop);
    doc.text('Unit', 250, tableTop);
    doc.text('Price', 350, tableTop, { width: 90, align: 'right' });
    doc.text('Qty', 440, tableTop, { width: 50, align: 'right' });
    doc.text('Total', 500, tableTop, { width: 50, align: 'right' });

    doc.moveTo(50, doc.y + 12).lineTo(550, doc.y + 12).stroke('#eeeeee');
    doc.moveDown();

    // Items
    doc.font('Helvetica');
    let currentY = doc.y + 10;
    order.items.forEach(item => {
      const itemTitle = item.product.name;
      const itemUnit = item.variant ? item.variant.unit : item.product.unit;
      
      doc.text(itemTitle, 50, currentY, { width: 190 });
      doc.text(itemUnit, 250, currentY);
      doc.text(`₹${item.price.toFixed(2)}`, 350, currentY, { width: 90, align: 'right' });
      doc.text(item.quantity.toString(), 440, currentY, { width: 50, align: 'right' });
      doc.text(`₹${(item.price * item.quantity).toFixed(2)}`, 500, currentY, { width: 50, align: 'right' });
      
      currentY += 25;
    });

    doc.moveTo(50, currentY).lineTo(550, currentY).stroke('#eeeeee');
    currentY += 20;

    // Totals
    doc.font('Helvetica-Bold');
    doc.fontSize(12).text('TOTAL AMOUNT', 350, currentY);
    doc.fontSize(16).fillColor('#16a34a').text(`₹${order.total.toFixed(2)}`, 500, currentY - 4, { align: 'right' });

    // Footer
    doc.fillColor('#aaaaaa').fontSize(8).text('Thank you for supporting your local farmers!', 50, 700, { align: 'center' });
    doc.text('This is a computer generated invoice and requires no signature.', 50, 715, { align: 'center' });

    doc.end();

    // Audit Log for Invoice Download
    await logAction({
      userId: req.user.id,
      action: 'DOWNLOAD_INVOICE',
      resource: `Order:${order.id}`,
      ipAddress: req.ip,
    });

  } catch (err) {
    next(err);
  }
});

module.exports = router;

const express = require('express');
const PDFDocument = require('pdfkit');
const { authMiddleware, requireRole } = require('../middleware/auth');
const { logAction } = require('../utils/audit');
const { prisma } = require('../lib/prisma');
const { asyncHandler, errorResponse, validationError, notFound, forbidden } = require('../utils/http');

const router = express.Router();

const defaultLimit = 20;

function getOrderWhere(req) {
  if (req.user.role === 'admin') {
    return {};
  }
  if (req.user.role === 'delivery') {
    return {
      assignment: {
        deliveryPartnerId: req.user.id,
      },
    };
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

router.get('/', authMiddleware, asyncHandler(async (req, res) => {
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
      deliverySlot: true,
      assignment: { include: { deliveryPartner: { select: { id: true, firstName: true, lastName: true, phone: true } } } },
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
}));

router.get('/slots', authMiddleware, requireRole('consumer', 'admin'), asyncHandler(async (req, res) => {
    const dateQuery = req.query.date;
    const baseDate = dateQuery ? new Date(dateQuery) : new Date();
    if (Number.isNaN(baseDate.getTime())) {
      return validationError(res, 'Invalid date format. Use YYYY-MM-DD');
    }

    const start = new Date(baseDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(baseDate);
    end.setHours(23, 59, 59, 999);

    const slots = await prisma.deliverySlot.findMany({
      where: {
        isActive: true,
        slotDate: {
          gte: start,
          lte: end,
        },
      },
      orderBy: [{ slotDate: 'asc' }, { startTime: 'asc' }],
    });

    const availableSlots = slots.map((slot) => ({
      ...slot,
      availableOrders: Math.max(0, slot.maxOrders - slot.currentOrders),
      isAvailable: slot.currentOrders < slot.maxOrders,
    }));

    res.json({ success: true, data: availableSlots });
}));

router.get('/:id', authMiddleware, asyncHandler(async (req, res) => {
    const order = await prisma.order.findFirst({
      where: { id: req.params.id, ...getOrderWhere(req) },
      include: {
        items: { include: { product: { include: { category: true, farmer: { select: { id: true, firstName: true, lastName: true, location: true } } } }, variant: true } },
        appliedCoupon: true,
        shippingAddress: true,
        paymentMethod: true,
        deliverySlot: true,
        assignment: { include: { deliveryPartner: { select: { id: true, firstName: true, lastName: true, phone: true } } } },
        user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, location: true } },
      },
    });
    if (!order) return notFound(res, 'Order not found');
    res.json({ success: true, data: order });
}));

function getItemPrice(item) {
  return item.variant ? item.variant.price : item.product.price;
}

function getItemStock(item) {
  return item.variant ? item.variant.stock : item.product.stock;
}

router.post('/', authMiddleware, requireRole('consumer'), asyncHandler(async (req, res) => {
    const { couponCode, addressId, paymentMethodId, deliverySlotId, orderType: rawOrderType } = req.body || {};
    const orderType = ['delivery', 'pickup', 'pos'].includes(rawOrderType) ? rawOrderType : 'delivery';

    let shippingAddressId = null;
    let orderPaymentMethodId = null;
    if (orderType === 'delivery' && addressId) {
      const addr = await prisma.address.findFirst({ where: { id: addressId, userId: req.user.id } });
      if (!addr) {
        return validationError(res, 'Invalid or unauthorized delivery address');
      }
      shippingAddressId = addr.id;
    }
    if (paymentMethodId) {
      const pm = await prisma.paymentMethod.findFirst({ where: { id: paymentMethodId, userId: req.user.id } });
      if (!pm) {
        return validationError(res, 'Invalid or unauthorized payment method');
      }
      orderPaymentMethodId = pm.id;
    }

    let orderDeliverySlotId = null;
    if (orderType === 'delivery' && deliverySlotId) {
      const slot = await prisma.deliverySlot.findUnique({ where: { id: deliverySlotId } });
      if (!slot || !slot.isActive) {
        return validationError(res, 'Invalid delivery slot');
      }
      if (slot.currentOrders >= slot.maxOrders) {
        return validationError(res, 'Selected delivery slot is full');
      }
      orderDeliverySlotId = slot.id;
    }
    if (orderType === 'delivery' && !shippingAddressId) {
      return validationError(res, 'Delivery address is required for delivery orders');
    }

    const cart = await prisma.cart.findUnique({
      where: { userId: req.user.id },
      include: { items: { include: { product: true, variant: true } } },
    });
    if (!cart || cart.items.length === 0) {
      return validationError(res, 'Cart is empty');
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
          const cartHasFarmerProduct = !coupon.farmerId || cart.items.some((i) => i.product && i.product.farmerId === coupon.farmerId);
          if (cartHasFarmerProduct) {
            if (coupon.type === 'percentage') {
              discountAmount = Math.min((subtotalForCoupon * coupon.value) / 100, subtotalForCoupon);
            } else {
              discountAmount = Math.min(coupon.value, subtotalForCoupon);
            }
            appliedCouponId = coupon.id;
          }
        }
      }
    }

    const handlingCharge = cart.items.length > 0 ? 5 : 0;
    const deliveryCharge = orderType === 'delivery' && subtotalForCoupon > 0 && subtotalForCoupon < 500 ? 15 : 0;
    let total = subtotalForCoupon - discountAmount + handlingCharge + deliveryCharge;
    if (total < 0) total = 0;

    const mrpTotal = cart.items.reduce((sum, item) => {
      const mrp = item.variant ? (item.variant.mrp || item.variant.price) : (item.product.mrp || item.product.price);
      return sum + mrp * item.quantity;
    }, 0);

    let order = await prisma.$transaction(async (tx) => {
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
          orderType,
          total,
          mrpTotal,
          handlingCharge,
          deliveryCharge,
          discountAmount,
          appliedCouponId,
          shippingAddressId: shippingAddressId || undefined,
          paymentMethodId: orderPaymentMethodId || undefined,
          deliverySlotId: orderDeliverySlotId || undefined,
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
          deliverySlot: true,
        },
      });
      if (orderDeliverySlotId) {
        await tx.deliverySlot.update({
          where: { id: orderDeliverySlotId },
          data: { currentOrders: { increment: 1 } },
        });
      }
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      await tx.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
      if (appliedCouponId) {
        await tx.coupon.update({
          where: { id: appliedCouponId },
          data: { usedCount: { increment: 1 } },
        });
      }
      return o;
    });

    // Auto-assign to an available delivery agent (delivery orders only)
    if (orderType === 'delivery') {
      const deliveryPartners = await prisma.user.findMany({
        where: { role: 'delivery', isVerified: true },
        select: { id: true },
      });
      const assignmentCounts = await Promise.all(
        deliveryPartners.map((u) =>
          prisma.orderAssignment.count({ where: { deliveryPartnerId: u.id, status: { in: ['assigned', 'accepted', 'picked_up', 'out_for_delivery'] } } })
        )
      );
      const withCounts = deliveryPartners.map((u, i) => ({ id: u.id, count: assignmentCounts[i] }));
      withCounts.sort((a, b) => a.count - b.count);
      const chosen = withCounts[0];
      if (chosen) {
        await prisma.orderAssignment.upsert({
          where: { orderId: order.id },
          create: { orderId: order.id, deliveryPartnerId: chosen.id, status: 'assigned' },
          update: { deliveryPartnerId: chosen.id, status: 'assigned' },
        });
        const orderWithAssignment = await prisma.order.findUnique({
          where: { id: order.id },
          include: {
            items: { include: { product: { include: { category: true } }, variant: true } },
            appliedCoupon: true,
            deliverySlot: true,
            assignment: { include: { deliveryPartner: { select: { id: true, firstName: true, lastName: true, phone: true } } } },
          },
        });
        order = orderWithAssignment;
      }
    }

    // Audit Log
    await logAction({
      userId: req.user.id,
      action: 'CREATE_ORDER',
      resource: `Order:${order.id}`,
      details: { total, itemCount: cart.items.length },
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: order });
}));

const orderIncludeForPatch = {
  items: { include: { product: true, variant: true } },
  assignment: true,
};

router.post('/:id/assign', authMiddleware, requireRole('farmer', 'admin'), asyncHandler(async (req, res) => {
    const { deliveryPartnerId, notes } = req.body || {};
    if (!deliveryPartnerId) {
      return validationError(res, 'deliveryPartnerId is required');
    }

    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { items: { include: { product: true } }, assignment: true },
    });
    if (!order) {
      return notFound(res, 'Order not found');
    }

    if (req.user.role === 'farmer') {
      const isOwner = order.items.some((i) => i.product.farmerId === req.user.id);
      if (!isOwner) {
        return forbidden(res, 'You do not own this order');
      }
    }

    if (!['pending', 'accepted', 'dispatched'].includes(order.status)) {
      return validationError(res, 'Order must be pending, accepted or dispatched before assignment');
    }

    const deliveryPartner = await prisma.user.findFirst({
      where: { id: deliveryPartnerId, role: 'delivery', isVerified: true },
      select: { id: true },
    });
    if (!deliveryPartner) {
      return validationError(res, 'Delivery partner is invalid or not verified');
    }

    const assignment = await prisma.orderAssignment.upsert({
      where: { orderId: order.id },
      update: {
        deliveryPartnerId,
        status: 'assigned',
        acceptedAt: null,
        pickedUpAt: null,
        deliveredAt: null,
        notes: notes || null,
      },
      create: {
        orderId: order.id,
        deliveryPartnerId,
        status: 'assigned',
        notes: notes || null,
      },
      include: {
        deliveryPartner: { select: { id: true, firstName: true, lastName: true, phone: true } },
      },
    });

    await logAction({
      userId: req.user.id,
      action: 'ASSIGN_ORDER_DELIVERY',
      resource: `Order:${order.id}`,
      details: { deliveryPartnerId },
      ipAddress: req.ip,
    });

    res.json({ success: true, data: assignment });
}));

router.patch('/:id/assignment', authMiddleware, requireRole('delivery', 'admin'), asyncHandler(async (req, res) => {
    const { status, notes } = req.body || {};
    const allowed = ['accepted', 'picked_up', 'out_for_delivery', 'failed'];
    if (!status || !allowed.includes(status)) {
      return validationError(res, 'status must be one of: ' + allowed.join(', '));
    }

    const assignment = await prisma.orderAssignment.findUnique({
      where: { orderId: req.params.id },
      include: { order: true },
    });

    if (!assignment) {
      return notFound(res, 'Order assignment not found');
    }

    if (req.user.role === 'delivery' && assignment.deliveryPartnerId !== req.user.id) {
      return forbidden(res, 'This assignment is not assigned to you');
    }

    const updateData = { status, notes: notes || assignment.notes };
    if (status === 'accepted') updateData.acceptedAt = new Date();
    if (status === 'picked_up') updateData.pickedUpAt = new Date();

    const updated = await prisma.orderAssignment.update({
      where: { orderId: req.params.id },
      data: updateData,
      include: {
        deliveryPartner: { select: { id: true, firstName: true, lastName: true, phone: true } },
      },
    });

    res.json({ success: true, data: updated });
}));

router.patch('/:id', authMiddleware, asyncHandler(async (req, res) => {
    const order = await prisma.order.findFirst({
      where: { id: req.params.id, ...getOrderWhere(req) },
      include: orderIncludeForPatch,
    });
    if (!order) return notFound(res, 'Order not found');

    const { status } = req.body;
    const allowed = ['pending', 'accepted', 'dispatched', 'delivered', 'cancelled'];
    if (!status || !allowed.includes(status)) {
      return validationError(res, 'status must be one of: ' + allowed.join(', '));
    }

    // Role-Based State Machine Validation
    if (status === 'delivered') {
      return forbidden(res, 'Use the /verify-otp endpoint to mark an order as delivered');
    }

    if (req.user.role === 'consumer' && order.userId === req.user.id) {
      if (order.status !== 'pending' && status === 'cancelled') {
        return validationError(res, 'Can only cancel pending orders');
      }
      if (status !== 'cancelled') {
        return forbidden(res, 'Consumers can only cancel');
      }
    } else if (req.user.role === 'farmer') {
      const isOwner = order.items.some(i => i.product.farmerId === req.user.id);
      if (!isOwner && req.user.role !== 'admin') {
         return forbidden(res, 'You do not own this order');
      }

      // Valid Farmer Transitions
      const validTransitions = {
        'pending': ['accepted', 'cancelled'],
        'accepted': ['dispatched', 'cancelled'],
        'dispatched': ['cancelled'],
      };
      const allowedNext = validTransitions[order.status] || [];
      if (!allowedNext.includes(status)) {
         return validationError(res, `Cannot transition order from ${order.status} to ${status}`);
      }
    }

    const data = { status };
    if (status === 'dispatched') {
      if (!order.assignment) {
        return validationError(res, 'Assign a delivery partner before dispatch');
      }
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      data.otp = otp;
      data.otpExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
      data.dispatchDate = new Date();
      console.log(`[SYSTEM] Delivery OTP generated for Order ${order.id}`);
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
          assignment: { include: { deliveryPartner: { select: { id: true, firstName: true, lastName: true, phone: true } } } },
          deliverySlot: true,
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
}));

router.post('/:id/verify-otp', authMiddleware, requireRole('delivery', 'admin'), asyncHandler(async (req, res) => {
    const { otp, proofOfDeliveryUrl } = req.body;
    if (!otp) return validationError(res, 'OTP required');
    if (!proofOfDeliveryUrl) return validationError(res, 'Proof of Delivery photo is required');

    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { assignment: true },
    });

    if (!order) return notFound(res, 'Order not found');
    if (order.status !== 'dispatched') return validationError(res, 'Order is not in dispatched state');
    
    if (order.assignment && req.user.role === 'delivery' && order.assignment.deliveryPartnerId !== req.user.id) {
      return forbidden(res, 'This order is assigned to another delivery partner');
    }

    if (order.otp !== otp) {
      return errorResponse(res, 400, 'INVALID_OTP', 'The OTP entered is incorrect');
    }

    if (order.otpExpiresAt && new Date() > order.otpExpiresAt) {
      return errorResponse(res, 400, 'EXPIRED_OTP', 'The OTP has expired');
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
          assignment: { include: { deliveryPartner: { select: { id: true, firstName: true, lastName: true, phone: true } } } },
          deliverySlot: true,
        },
      });

      if (order.assignment) {
        await tx.orderAssignment.update({
          where: { orderId: req.params.id },
          data: { status: 'delivered', deliveredAt: new Date() },
        });
      }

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
}));

/**
 * GET /orders/:id/invoice
 * Generates an itemized PDF invoice for the order
 */
router.get('/:id/invoice', authMiddleware, asyncHandler(async (req, res) => {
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
      return notFound(res, 'Order not found');
    }

    // Security check: Only consumer (owner), farmer (seller), or delivery/admin can see invoice
    const isOwner = order.userId === req.user.id;
    const isFarmerForOrder = order.items.some(item => item.product.farmerId === req.user.id);
    const hasPrivilege = ['admin', 'delivery'].includes(req.user.role);

    if (!isOwner && !isFarmerForOrder && !hasPrivilege) {
      return forbidden(res, 'Unauthorized access to invoice');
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
}));

module.exports = router;

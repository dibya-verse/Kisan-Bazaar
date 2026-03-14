const express = require('express');
const { authMiddleware, requireRole } = require('../middleware/auth');
const { prisma } = require('../lib/prisma');

const router = express.Router();

const defaultLimit = 20;

router.get('/', authMiddleware, requireRole('admin', 'farmer'), async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || defaultLimit));
    const activeOnly = req.query.active === 'true';
    const where = {};
    if (activeOnly) where.isActive = true;
    if (req.user.role === 'farmer') where.farmerId = req.user.id;

    const [list, total] = await Promise.all([
      prisma.coupon.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.coupon.count({ where }),
    ]);
    res.json({ success: true, data: list, meta: { total, page, limit } });
  } catch (e) {
    next(e);
  }
});

router.get('/:id', authMiddleware, requireRole('admin', 'farmer'), async (req, res, next) => {
  try {
    const coupon = await prisma.coupon.findUnique({ where: { id: req.params.id } });
    if (!coupon) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Coupon not found', details: [] } });
    if (req.user.role === 'farmer' && coupon.farmerId !== req.user.id) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Not allowed to view this coupon', details: [] } });
    }
    res.json({ success: true, data: coupon });
  } catch (e) {
    next(e);
  }
});

router.post('/validate', async (req, res, next) => {
  try {
    const { code, cartTotal } = req.body;
    if (!code || cartTotal == null) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'code and cartTotal required', details: [] },
      });
    }
    const coupon = await prisma.coupon.findUnique({ where: { code: String(code).trim().toUpperCase() } });
    const now = new Date();
    if (!coupon || !coupon.isActive || now < coupon.validFrom || now > coupon.validTo) {
      return res.json({
        success: true,
        data: { valid: false, message: 'Invalid or expired coupon', discount: 0 },
      });
    }
    if (coupon.maxUses != null && coupon.usedCount >= coupon.maxUses) {
      return res.json({
        success: true,
        data: { valid: false, message: 'Coupon usage limit reached', discount: 0 },
      });
    }
    const total = parseFloat(cartTotal);
    if (coupon.minOrderAmount != null && total < coupon.minOrderAmount) {
      return res.json({
        success: true,
        data: {
          valid: false,
          message: `Minimum order amount is ₹${coupon.minOrderAmount}`,
          discount: 0,
        },
      });
    }
    // Farmer-level coupon: if client sends cartHasFarmerProduct === false, voucher does not apply
    if (coupon.farmerId && req.body.cartHasFarmerProduct === false) {
      return res.json({
        success: true,
        data: { valid: false, message: 'This voucher applies only to products from the issuing farmer', discount: 0 },
      });
    }
    let discount = 0;
    if (coupon.type === 'percentage') {
      discount = Math.min((total * coupon.value) / 100, total);
    } else {
      discount = Math.min(coupon.value, total);
    }
    res.json({
      success: true,
      data: {
        valid: true,
        discount,
        type: coupon.type,
        message: coupon.type === 'percentage' ? `${coupon.value}% off` : `₹${coupon.value} off`,
      },
    });
  } catch (e) {
    next(e);
  }
});

router.post('/', authMiddleware, requireRole('admin', 'farmer'), async (req, res, next) => {
  try {
    const { code, type, value, minOrderAmount, maxUses, validFrom, validTo } = req.body;
    if (!code || !type || value == null) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'code, type, value required', details: [] },
      });
    }
    if (!['percentage', 'fixed_amount'].includes(type)) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'type must be percentage or fixed_amount', details: [] },
      });
    }
    const normalizedCode = String(code).trim().toUpperCase();
    const existing = await prisma.coupon.findUnique({ where: { code: normalizedCode } });
    if (existing) {
      return res.status(409).json({
        success: false,
        error: { code: 'CONFLICT', message: 'Coupon code already exists', details: [] },
      });
    }
    const from = validFrom ? new Date(validFrom) : new Date();
    const to = validTo ? new Date(validTo) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const farmerId = req.user.role === 'admin' ? (req.body.farmerId || null) : req.user.id;
    const coupon = await prisma.coupon.create({
      data: {
        code: normalizedCode,
        type,
        value: parseFloat(value),
        minOrderAmount: minOrderAmount != null ? parseFloat(minOrderAmount) : null,
        maxUses: maxUses != null ? parseInt(maxUses) : null,
        validFrom: from,
        validTo: to,
        farmerId: farmerId || undefined,
      },
    });
    res.status(201).json({ success: true, data: coupon });
  } catch (e) {
    next(e);
  }
});

router.patch('/:id', authMiddleware, requireRole('admin', 'farmer'), async (req, res, next) => {
  try {
    const coupon = await prisma.coupon.findUnique({ where: { id: req.params.id } });
    if (!coupon) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Coupon not found', details: [] } });
    if (req.user.role === 'farmer' && coupon.farmerId !== req.user.id) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Not allowed to update this coupon', details: [] } });
    }
    const { type, value, minOrderAmount, maxUses, validFrom, validTo, isActive } = req.body;
    const updated = await prisma.coupon.update({
      where: { id: req.params.id },
      data: {
        ...(type != null && { type }),
        ...(value != null && { value: parseFloat(value) }),
        ...(minOrderAmount !== undefined && { minOrderAmount: minOrderAmount != null ? parseFloat(minOrderAmount) : null }),
        ...(maxUses !== undefined && { maxUses: maxUses != null ? parseInt(maxUses) : null }),
        ...(validFrom != null && { validFrom: new Date(validFrom) }),
        ...(validTo != null && { validTo: new Date(validTo) }),
        ...(isActive !== undefined && { isActive }),
      },
    });
    res.json({ success: true, data: updated });
  } catch (e) {
    next(e);
  }
});

router.delete('/:id', authMiddleware, requireRole('admin', 'farmer'), async (req, res, next) => {
  try {
    const coupon = await prisma.coupon.findUnique({ where: { id: req.params.id } });
    if (!coupon) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Coupon not found', details: [] } });
    if (req.user.role === 'farmer' && coupon.farmerId !== req.user.id) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Not allowed to delete this coupon', details: [] } });
    }
    await prisma.coupon.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (e) {
    if (e.code === 'P2025') return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Coupon not found', details: [] } });
    next(e);
  }
});

module.exports = router;

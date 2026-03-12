const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authMiddleware } = require('../middleware/auth');
const { requireRole } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

const defaultLimit = 20;
const maxLimit = 100;

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(maxLimit, Math.max(1, parseInt(req.query.limit) || defaultLimit));
    const category = req.query.category;
    const location = req.query.location;
    const sort = req.query.sort || 'createdAt_desc';
    const myProducts = req.query.my === 'true' && req.headers.authorization;

    const where = {};
    if (myProducts && req.headers.authorization) {
      const jwt = require('jsonwebtoken');
      try {
        const decoded = jwt.verify(req.headers.authorization.replace('Bearer ', ''), req.app.get('jwtSecret'));
        where.farmerId = decoded.userId;
      } catch (_) {}
    }
    if (!where.farmerId) where.isActive = true;
    if (category) {
      const cat = await prisma.category.findFirst({ where: { OR: [{ id: category }, { slug: category }] } });
      if (cat) where.categoryId = cat.id;
    }
    if (location) where.location = { contains: location };

    const [list, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { category: true, farmer: { select: { id: true, firstName: true, lastName: true, location: true } } },
        orderBy: sort === 'price_asc' ? { price: 'asc' } : sort === 'price_desc' ? { price: 'desc' } : { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.product.count({ where }),
    ]);

    res.json({
      success: true,
      data: list,
      meta: { total, page, limit },
    });
  } catch (e) {
    next(e);
  }
});

router.get('/:id/price-history', async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!product) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Product not found', details: [] } });
    const limit = Math.min(90, Math.max(1, parseInt(req.query.limit) || 30));
    const history = await prisma.priceHistory.findMany({
      where: { productId: req.params.id },
      orderBy: { recordedAt: 'desc' },
      take: limit,
    });
    res.json({ success: true, data: history.reverse() });
  } catch (e) {
    next(e);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: { category: true, farmer: { select: { id: true, firstName: true, lastName: true, location: true } } },
    });
    if (!product) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Product not found', details: [] } });
    res.json({ success: true, data: product });
  } catch (e) {
    next(e);
  }
});

router.post('/', authMiddleware, requireRole('farmer', 'admin'), async (req, res, next) => {
  try {
    const { name, description, categoryId, price, unit, stock, location, imageUrl } = req.body;
    if (!name || !categoryId || price == null || !unit) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Name, categoryId, price, unit required', details: [] },
      });
    }
    const product = await prisma.product.create({
      data: {
        name,
        description: description || null,
        categoryId,
        farmerId: req.user.role === 'admin' ? (req.body.farmerId || req.user.id) : req.user.id,
        price: parseFloat(price),
        unit,
        stock: Math.max(0, parseInt(stock) || 0),
        location: location || null,
        imageUrl: imageUrl || null,
      },
      include: { category: true },
    });
    await prisma.priceHistory.create({ data: { productId: product.id, price: product.price } });
    res.status(201).json({ success: true, data: product });
  } catch (e) {
    next(e);
  }
});

router.patch('/:id', authMiddleware, requireRole('farmer', 'admin'), async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!product) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Product not found', details: [] } });
    if (req.user.role !== 'admin' && product.farmerId !== req.user.id) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Not your product', details: [] } });
    }
    const { name, description, categoryId, price, unit, stock, location, imageUrl, isActive } = req.body;
    const updated = await prisma.product.update({
      where: { id: req.params.id },
      data: {
        ...(name != null && { name }),
        ...(description !== undefined && { description }),
        ...(categoryId != null && { categoryId }),
        ...(price != null && { price: parseFloat(price) }),
        ...(unit != null && { unit }),
        ...(stock != null && { stock: Math.max(0, parseInt(stock)) }),
        ...(location !== undefined && { location }),
        ...(imageUrl !== undefined && { imageUrl }),
        ...(isActive !== undefined && { isActive }),
      },
      include: { category: true },
    });
    if (price != null && price !== product.price) {
      await prisma.priceHistory.create({ data: { productId: updated.id, price: updated.price } });
    }
    res.json({ success: true, data: updated });
  } catch (e) {
    next(e);
  }
});

router.delete('/:id', authMiddleware, requireRole('farmer', 'admin'), async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!product) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Product not found', details: [] } });
    if (req.user.role !== 'admin' && product.farmerId !== req.user.id) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Not your product', details: [] } });
    }
    await prisma.product.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (e) {
    next(e);
  }
});

module.exports = router;

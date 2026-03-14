const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { prisma } = require('../lib/prisma');

const router = express.Router();

const defaultLimit = 20;

router.get('/', async (req, res, next) => {
  try {
    const productId = req.query.productId;
    const clientId = req.query.clientId || req.query.userId;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || defaultLimit));
    const where = {};
    if (productId) where.productId = productId;
    if (clientId) where.clientId = clientId;

    const [list, total] = await Promise.all([
      prisma.review.findMany({
        where,
        include: { client: { select: { id: true, firstName: true, lastName: true } }, product: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.review.count({ where }),
    ]);
    res.json({ success: true, data: list, meta: { total, page, limit } });
  } catch (e) {
    next(e);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const review = await prisma.review.findUnique({
      where: { id: req.params.id },
      include: { client: { select: { id: true, firstName: true, lastName: true } }, product: { select: { id: true, name: true } } },
    });
    if (!review) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Review not found', details: [] } });
    res.json({ success: true, data: review });
  } catch (e) {
    next(e);
  }
});

router.post('/', authMiddleware, async (req, res, next) => {
  try {
    const { productId, rating, comment } = req.body;
    if (!productId || rating == null) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'productId and rating required', details: [] },
      });
    }
    const r = Math.max(1, Math.min(5, parseInt(rating)));
    const existing = await prisma.review.findUnique({
      where: { productId_clientId: { productId, clientId: req.user.id } },
    });
    if (existing) {
      const updated = await prisma.review.update({
        where: { id: existing.id },
        data: { rating: r, comment: comment || null },
        include: { client: { select: { id: true, firstName: true, lastName: true } }, product: { select: { id: true, name: true } } },
      });
      return res.json({ success: true, data: updated });
    }
    const review = await prisma.review.create({
      data: { productId, clientId: req.user.id, rating: r, comment: comment || null },
      include: { client: { select: { id: true, firstName: true, lastName: true } }, product: { select: { id: true, name: true } } },
    });
    res.status(201).json({ success: true, data: review });
  } catch (e) {
    next(e);
  }
});

router.patch('/:id', authMiddleware, async (req, res, next) => {
  try {
    const review = await prisma.review.findUnique({ where: { id: req.params.id } });
    if (!review) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Review not found', details: [] } });
    if (review.clientId !== req.user.id) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Not your review', details: [] } });
    }
    const { rating, comment } = req.body;
    const updated = await prisma.review.update({
      where: { id: req.params.id },
      data: {
        ...(rating != null && { rating: Math.max(1, Math.min(5, parseInt(rating))) }),
        ...(comment !== undefined && { comment }),
      },
      include: { client: { select: { id: true, firstName: true, lastName: true } }, product: { select: { id: true, name: true } } },
    });
    res.json({ success: true, data: updated });
  } catch (e) {
    next(e);
  }
});

router.delete('/:id', authMiddleware, async (req, res, next) => {
  try {
    const review = await prisma.review.findUnique({ where: { id: req.params.id } });
    if (!review) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Review not found', details: [] } });
    if (review.clientId !== req.user.id) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Not your review', details: [] } });
    }
    await prisma.review.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (e) {
    next(e);
  }
});

module.exports = router;

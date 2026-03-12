const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authMiddleware } = require('../middleware/auth');
const { requireRole } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

router.get('/', async (req, res, next) => {
  try {
    const list = await prisma.category.findMany({ orderBy: { name: 'asc' } });
    res.json({ success: true, data: list });
  } catch (e) {
    next(e);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const cat = await prisma.category.findUnique({ where: { id: req.params.id } });
    if (!cat) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Category not found', details: [] } });
    res.json({ success: true, data: cat });
  } catch (e) {
    next(e);
  }
});

router.post('/', authMiddleware, requireRole('admin'), async (req, res, next) => {
  try {
    const { name, slug, description } = req.body;
    if (!name || !slug) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Name and slug required', details: [] },
      });
    }
    const category = await prisma.category.create({
      data: { name, slug, description: description || null },
    });
    res.status(201).json({ success: true, data: category });
  } catch (e) {
    if (e.code === 'P2002') {
      return res.status(409).json({ success: false, error: { code: 'CONFLICT', message: 'Category slug already exists', details: [] } });
    }
    next(e);
  }
});

router.patch('/:id', authMiddleware, requireRole('admin'), async (req, res, next) => {
  try {
    const cat = await prisma.category.findUnique({ where: { id: req.params.id } });
    if (!cat) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Category not found', details: [] } });
    const { name, slug, description } = req.body;
    const updated = await prisma.category.update({
      where: { id: req.params.id },
      data: {
        ...(name != null && { name }),
        ...(slug != null && { slug }),
        ...(description !== undefined && { description }),
      },
    });
    res.json({ success: true, data: updated });
  } catch (e) {
    next(e);
  }
});

router.delete('/:id', authMiddleware, requireRole('admin'), async (req, res, next) => {
  try {
    await prisma.category.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (e) {
    if (e.code === 'P2025') return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Category not found', details: [] } });
    next(e);
  }
});

module.exports = router;

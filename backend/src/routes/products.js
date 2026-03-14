const express = require('express');
const { authMiddleware, requireRole } = require('../middleware/auth');
const { logAction } = require('../utils/audit');
const { prisma } = require('../lib/prisma');

const router = express.Router();

const defaultLimit = 20;
const maxLimit = 100;

// When ?my=true, require auth so we can filter by req.user.id
router.get('/', (req, res, next) => {
  if (req.query.my === 'true') return authMiddleware(req, res, next);
  next();
}, async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(maxLimit, Math.max(1, parseInt(req.query.limit) || defaultLimit));
    const category = req.query.category;
    const location = req.query.location;
    const sort = req.query.sort || 'createdAt_desc';
    const myProducts = req.query.my === 'true';
    const search = (req.query.q || req.query.search || '').trim();

    const where = {};
    if (myProducts && req.user) {
      where.farmerId = req.user.id;
    }
    if (!where.farmerId) where.isActive = true;
    if (category) {
      const cat = await prisma.category.findFirst({ where: { OR: [{ id: category }, { slug: category }] } });
      if (cat) where.categoryId = cat.id;
    }
    if (location) where.location = { contains: location };
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { description: { contains: search } },
      ];
    }

    const [list, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { 
          category: true, 
          farmer: { select: { id: true, firstName: true, lastName: true, location: true } },
          variants: true
        },
        orderBy: [
          { stock: 'desc' }, // items with 0 stock will be at bottom
          sort === 'price_asc' ? { price: 'asc' } : sort === 'price_desc' ? { price: 'desc' } : { createdAt: 'desc' }
        ],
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
      include: { 
        category: true, 
        farmer: { select: { id: true, firstName: true, lastName: true, location: true } },
        variants: true
      },
    });
    if (!product) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Product not found', details: [] } });
    res.json({ success: true, data: product });

  } catch (e) {
    next(e);
  }
});

router.post('/', authMiddleware, requireRole('farmer', 'admin'), async (req, res, next) => {
  try {
    const { name, description, categoryId, price, unit, stock, location, imageUrl, imageUrls, variants, isReturnable } = req.body;
    if (!name || !categoryId || price == null || !unit) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Name, categoryId, price, unit required', details: [] },
      });
    }
    const urls = Array.isArray(imageUrls) && imageUrls.length > 0 ? imageUrls : (imageUrl ? [imageUrl] : []);
    const product = await prisma.product.create({
      data: {
        name,
        description: description || null,
        categoryId,
        farmerId: req.user.role === 'admin' ? (req.body.farmerId || req.user.id) : req.user.id,
        price: parseFloat(price),
        mrp: req.body.mrp != null ? parseFloat(req.body.mrp) : parseFloat(price),
        unit,
        stock: Math.max(0, parseInt(stock) || 0),
        location: location || null,
        imageUrl: urls[0] || imageUrl || null,
        imageUrls: urls.length > 0 ? JSON.stringify(urls) : null,
        isReturnable: isReturnable !== false,
        variants: variants && variants.length > 0 ? {
          create: variants.map(v => ({
            unit: v.unit,
            price: parseFloat(v.price),
            mrp: v.mrp != null ? parseFloat(v.mrp) : parseFloat(v.price),
            stock: parseInt(v.stock) || 0
          }))
        } : undefined
      },
      include: { category: true, variants: true },
    });
    await prisma.priceHistory.create({ data: { productId: product.id, price: product.price } });
    
    // Audit Log
    await logAction({
      userId: req.user.id,
      action: 'CREATE_PRODUCT',
      resource: `Product:${product.id}`,
      details: { name: product.name, price: product.price },
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: product });
  } catch (e) {
    next(e);
  }
});


router.patch('/:id', authMiddleware, requireRole('farmer', 'admin'), async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({ where: { id: req.params.id }, include: { variants: true } });
    if (!product) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Product not found', details: [] } });
    if (req.user.role !== 'admin' && product.farmerId !== req.user.id) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Not your product', details: [] } });
    }
    const { name, description, categoryId, price, unit, stock, location, imageUrl, imageUrls, isActive, isReturnable, mrp, variants: variantsBody } = req.body;
    const data = {
      ...(name != null && { name }),
      ...(description !== undefined && { description }),
      ...(categoryId != null && { categoryId }),
      ...(price != null && { price: parseFloat(price) }),
      ...(mrp != null && { mrp: parseFloat(mrp) }),
      ...(unit != null && { unit }),
      ...(stock != null && { stock: Math.max(0, parseInt(stock)) }),
      ...(location !== undefined && { location }),
      ...(imageUrl !== undefined && { imageUrl }),
      ...(isActive !== undefined && { isActive }),
      ...(isReturnable !== undefined && { isReturnable: !!isReturnable }),
    };
    if (Array.isArray(imageUrls)) {
      const urls = imageUrls.filter(Boolean);
      data.imageUrls = urls.length > 0 ? JSON.stringify(urls) : null;
      data.imageUrl = urls[0] || null;
    }
    let updated = await prisma.product.update({
      where: { id: req.params.id },
      data,
      include: { category: true, variants: true },
    });
    if (price != null && price !== product.price) {
      await prisma.priceHistory.create({ data: { productId: updated.id, price: updated.price } });
    }
    if (Array.isArray(variantsBody) && variantsBody.length >= 0) {
      await prisma.productVariant.deleteMany({ where: { productId: req.params.id } });
      if (variantsBody.length > 0) {
        await prisma.productVariant.createMany({
          data: variantsBody.map((v) => ({
            productId: req.params.id,
            unit: String(v.unit || '').trim() || 'kg',
            price: Number(v.price) || 0,
            mrp: v.mrp != null ? Number(v.mrp) : null,
            stock: Math.max(0, parseInt(v.stock) || 0),
          })),
        });
      }
      updated = await prisma.product.findUnique({
        where: { id: req.params.id },
        include: { category: true, variants: true },
      });
    }

    await logAction({
      userId: req.user.id,
      action: 'UPDATE_PRODUCT',
      resource: `Product:${updated.id}`,
      details: { name: updated.name, changes: req.body },
      ipAddress: req.ip,
    });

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

    // Audit Log
    await logAction({
      userId: req.user.id,
      action: 'DELETE_PRODUCT',
      resource: `Product:${req.params.id}`,
      details: { name: product.name },
      ipAddress: req.ip,
    });

    res.status(204).send();
  } catch (e) {
    next(e);
  }
});

module.exports = router;

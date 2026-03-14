const express = require('express');
const { authMiddleware, requireRole } = require('../middleware/auth');
const { prisma } = require('../lib/prisma');
const { asyncHandler } = require('../utils/http');

const router = express.Router();

// Admin Stats
router.get('/admin/stats', authMiddleware, requireRole('admin'), asyncHandler(async (req, res) => {
  const [userCount, clientCount, orderCount, productCount, totalSales] = await Promise.all([
    prisma.user.count(),
    prisma.client.count(),
    prisma.order.count(),
    prisma.product.count(),
    prisma.order.aggregate({
      where: { status: 'delivered' },
      _sum: { total: true }
    })
  ]);

  const recentOrders = await prisma.order.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    include: { client: { select: { firstName: true, lastName: true, phone: true } } }
  });

  res.json({
    success: true,
    data: {
      users: userCount,
      clients: clientCount,
      orders: orderCount,
      products: productCount,
      totalSales: totalSales._sum.total || 0,
      recentOrders
    }
  });
}));

// Farmer Stats
router.get('/farmer/stats', authMiddleware, requireRole('farmer'), asyncHandler(async (req, res) => {
  const farmerId = req.user.id;

  // Find orders containing this farmer's products
  const orders = await prisma.order.findMany({
    where: {
      items: {
        some: { product: { farmerId } }
      }
    },
    include: {
      items: {
        where: { product: { farmerId } }
      }
    }
  });

  const totalSales = orders
    .filter(o => o.status === 'delivered')
    .reduce((sum, o) => sum + o.items.reduce((iSum, i) => iSum + (i.price * i.quantity), 0), 0);

  const pendingOrders = orders.filter(o => o.status === 'pending').length;

  const productCount = await prisma.product.count({
    where: { farmerId }
  });

  res.json({
    success: true,
    data: {
      totalSales,
      pendingOrders,
      products: productCount,
      orderCount: orders.length
    }
  });
}));

module.exports = router;

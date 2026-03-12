const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

const defaultLimit = 50;

router.get('/', authMiddleware, async (req, res, next) => {
  try {
    const withUserId = req.query.withUserId;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || defaultLimit));

    if (!withUserId) {
      const sent = await prisma.message.findMany({
        where: { senderId: req.user.id },
        select: { receiverId: true },
        distinct: ['receiverId'],
      });
      const received = await prisma.message.findMany({
        where: { receiverId: req.user.id },
        select: { senderId: true },
        distinct: ['senderId'],
      });
      const ids = [...new Set([...sent.map((m) => m.receiverId), ...received.map((m) => m.senderId)])];
      const users = await prisma.user.findMany({
        where: { id: { in: ids } },
        select: { id: true, firstName: true, lastName: true, role: true },
      });
      return res.json({ success: true, data: users });
    }

    const where = {
      OR: [
        { senderId: req.user.id, receiverId: withUserId },
        { senderId: withUserId, receiverId: req.user.id },
      ],
    };
    const [list, total] = await Promise.all([
      prisma.message.findMany({
        where,
        include: {
          sender: { select: { id: true, firstName: true, lastName: true } },
          receiver: { select: { id: true, firstName: true, lastName: true } },
        },
        orderBy: { createdAt: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.message.count({ where }),
    ]);
    res.json({ success: true, data: list, meta: { total, page, limit } });
  } catch (e) {
    next(e);
  }
});

router.post('/', authMiddleware, async (req, res, next) => {
  try {
    const { receiverId, text } = req.body;
    if (!receiverId || !text || !text.trim()) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'receiverId and text required', details: [] },
      });
    }
    const receiver = await prisma.user.findUnique({ where: { id: receiverId } });
    if (!receiver) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found', details: [] } });
    }
    const message = await prisma.message.create({
      data: { senderId: req.user.id, receiverId, text: text.trim() },
      include: {
        sender: { select: { id: true, firstName: true, lastName: true } },
        receiver: { select: { id: true, firstName: true, lastName: true } },
      },
    });
    res.status(201).json({ success: true, data: message });
  } catch (e) {
    next(e);
  }
});

module.exports = router;

const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { prisma } = require('../lib/prisma');
const { asyncHandler, validationError, notFound } = require('../utils/http');

const router = express.Router();

const defaultLimit = 50;

router.get('/', authMiddleware, asyncHandler(async (req, res) => {
    const { withId, withType, page: rawPage, limit: rawLimit } = req.query;
    const page = Math.max(1, parseInt(rawPage) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(rawLimit) || defaultLimit));
    const isConsumer = req.user.role === 'consumer';

    // 1. List conversations if no withId provided
    if (!withId) {
      // Find all unique participants the user has chatted with
      const sent = await prisma.message.findMany({
        where: isConsumer ? { senderClientId: req.user.id } : { senderId: req.user.id },
        select: { receiverId: true, receiverClientId: true },
      });
      const received = await prisma.message.findMany({
        where: isConsumer ? { receiverClientId: req.user.id } : { receiverId: req.user.id },
        select: { senderId: true, senderClientId: true },
      });

      const userIds = new Set();
      const clientIds = new Set();

      sent.forEach(m => {
        if (m.receiverId) userIds.add(m.receiverId);
        if (m.receiverClientId) clientIds.add(m.receiverClientId);
      });
      received.forEach(m => {
        if (m.senderId) userIds.add(m.senderId);
        if (m.senderClientId) clientIds.add(m.senderClientId);
      });

      // Fetch details of participants
      const [users, clients] = await Promise.all([
        prisma.user.findMany({
          where: { id: { in: Array.from(userIds) } },
          select: { id: true, firstName: true, lastName: true, role: true }
        }),
        prisma.client.findMany({
          where: { id: { in: Array.from(clientIds) } },
          select: { id: true, firstName: true, lastName: true, phone: true }
        })
      ]);

      const participants = [
        ...users.map(u => ({ ...u, type: 'user' })),
        ...clients.map(c => ({ ...c, type: 'client', role: 'consumer' }))
      ];

      return res.json({ success: true, data: participants });
    }

    // 2. Fetch messages for a specific conversation
    const isTargetClient = withType === 'client' || withType === 'consumer';
    const where = {
      OR: [
        {
          // Me -> Them
          [isConsumer ? 'senderClientId' : 'senderId']: req.user.id,
          [isTargetClient ? 'receiverClientId' : 'receiverId']: withId
        },
        {
          // Them -> Me
          [isTargetClient ? 'senderClientId' : 'senderId']: withId,
          [isConsumer ? 'receiverClientId' : 'receiverId']: req.user.id
        }
      ]
    };

    const [list, total] = await Promise.all([
      prisma.message.findMany({
        where,
        include: {
          sender: { select: { id: true, firstName: true, lastName: true } },
          senderClient: { select: { id: true, firstName: true, lastName: true } },
          receiver: { select: { id: true, firstName: true, lastName: true } },
          receiverClient: { select: { id: true, firstName: true, lastName: true } },
        },
        orderBy: { createdAt: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.message.count({ where }),
    ]);

    res.json({ success: true, data: list, meta: { total, page, limit } });
}));

router.post('/', authMiddleware, asyncHandler(async (req, res) => {
    const { receiverId, receiverType, text } = req.body;
    if (!receiverId || !text || !text.trim()) {
      return validationError(res, 'receiverId and text are required');
    }

    const isConsumer = req.user.role === 'consumer';
    const isTargetClient = receiverType === 'client' || receiverType === 'consumer';

    // Verify receiver exists
    const receiver = isTargetClient 
        ? await prisma.client.findUnique({ where: { id: receiverId } })
        : await prisma.user.findUnique({ where: { id: receiverId } });

    if (!receiver) {
      return notFound(res, (isTargetClient ? 'Client' : 'User') + ' not found');
    }

    const message = await prisma.message.create({
      data: {
        text: text.trim(),
        [isConsumer ? 'senderClientId' : 'senderId']: req.user.id,
        [isTargetClient ? 'receiverClientId' : 'receiverId']: receiverId,
      },
      include: {
        sender: { select: { id: true, firstName: true, lastName: true } },
        senderClient: { select: { id: true, firstName: true, lastName: true } },
        receiver: { select: { id: true, firstName: true, lastName: true } },
        receiverClient: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    res.status(201).json({ success: true, data: message });
}));

module.exports = router;

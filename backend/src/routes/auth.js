const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

router.post('/register', async (req, res, next) => {
  try {
    const { email, password, role, firstName, lastName, phone, location } = req.body;
    if (!email || !password || !role || !firstName || !lastName) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Email, password, role, firstName, and lastName are required',
          details: [],
        },
      });
    }
    if (!['farmer', 'consumer'].includes(role)) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Role must be farmer or consumer', details: [] },
      });
    }
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({
        success: false,
        error: { code: 'CONFLICT', message: 'Email already registered', details: [] },
      });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        role,
        firstName,
        lastName,
        phone: phone || null,
        location: location || null,
      },
    });
    const token = jwt.sign({ userId: user.id }, req.app.get('jwtSecret'), { expiresIn: '7d' });
    const { password: _, ...safeUser } = user;
    res.status(201).json({ success: true, data: { user: safeUser, token } });
  } catch (e) {
    next(e);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Email and password required', details: [] },
      });
    }
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Invalid email or password', details: [] },
      });
    }
    const token = jwt.sign({ userId: user.id }, req.app.get('jwtSecret'), { expiresIn: '7d' });
    const { password: _, ...safeUser } = user;
    res.json({ success: true, data: { user: safeUser, token } });
  } catch (e) {
    next(e);
  }
});

router.get('/me', authMiddleware, async (req, res, next) => {
  try {
    const { password: _, ...safeUser } = req.user;
    res.json({ success: true, data: safeUser });
  } catch (e) {
    next(e);
  }
});

module.exports = router;

const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { authMiddleware } = require('../middleware/auth');
const { prisma } = require('../lib/prisma');

const router = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

function isOtpExpired(otpExpiresAt) {
  return !otpExpiresAt || otpExpiresAt < new Date();
}

router.post('/check-user', async (req, res, next) => {
  try {
    const identifier = (req.body.email || req.body.phone || req.body.identifier || '').toString().trim();
    if (!identifier) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Identifier required' } });

    const user = await findUserByIdentifier(identifier);
    if (!user) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found' } });

    res.json({
      success: true,
      data: {
        firstName: user.firstName,
        role: user.role,
        isVerified: user.isVerified,
        email: user.email,
        phone: user.phone
      }
    });
  } catch (e) {
    next(e);
  }
});

router.post('/register', async (req, res, next) => {
  try {
    const { email, password, role, firstName, lastName, phone, location, farmName, crops, vehicleType, licenseNo } = req.body;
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
    if (!EMAIL_REGEX.test(String(email).trim())) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid email format', details: [] },
      });
    }
    if (String(password).length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters`, details: [] },
      });
    }
    if (!['farmer', 'consumer', 'delivery'].includes(role)) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Role must be farmer, consumer, or delivery', details: [] },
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
    
    // Create unverified user
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        role,
        firstName,
        lastName,
        phone: phone || null,
        location: location || null,
        farmName: farmName || null,
        crops: crops || null,
        vehicleType: vehicleType || null,
        licenseNo: licenseNo || null,
        isVerified: false,
      },
    });

    // Generate and send OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 mins

    await prisma.user.update({
      where: { id: user.id },
      data: { otp, otpExpiresAt },
    });

    res.status(201).json({ 
      success: true, 
      message: 'Registration successful. Please verify your email with the OTP sent.',
      data: { email } 
    });
  } catch (e) {
    next(e);
  }
});

async function findUserByIdentifier(identifier) {
  const isEmail = EMAIL_REGEX.test(identifier);
  if (isEmail) return prisma.user.findUnique({ where: { email: identifier } });

  // For Staff phone lookup (if needed)
  const digits = identifier.replace(/\D/g, '');
  if (digits.length === 0) return null;
  return prisma.user.findFirst({ where: { phone: identifier } });
}

async function findClientByPhone(phone) {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10) return null;
  
  // Try direct match and variants
  const candidates = [phone, digits];
  if (digits.length === 10) {
    candidates.push(`+91${digits}`, `91${digits}`, `0${digits}`);
  }

  for (const p of candidates) {
    const client = await prisma.client.findUnique({ where: { phone: p } });
    if (client) return client;
  }
  return null;
}

router.post('/send-otp', async (req, res, next) => {
  try {
    const identifier = (req.body.phone || req.body.email || req.body.identifier || '').toString().trim();
    if (!identifier) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Phone or Email required' } });

    const isEmail = EMAIL_REGEX.test(identifier);
    let entity = null;
    let isClient = false;

    if (!isEmail) {
      // Consumer Quick Onboarding
      entity = await findClientByPhone(identifier);
      isClient = true;
      if (!entity) {
        // Auto-register new Client
        const digits = identifier.replace(/\D/g, '');
        if (digits.length < 10) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid phone number' } });
        
        entity = await prisma.client.create({
          data: {
            phone: identifier,
            firstName: 'Customer',
            lastName: digits.slice(-4),
            isVerified: false
          }
        });
      }
    } else {
      // Staff OTP (for forgot password or re-verify) - Staff must already exist
      entity = await findUserByIdentifier(identifier);
    }

    if (!entity) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found' } });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000);

    if (isClient) {
      await prisma.client.update({ where: { id: entity.id }, data: { otp, otpExpiresAt } });
    } else {
      await prisma.user.update({ where: { id: entity.id }, data: { otp, otpExpiresAt } });
    }

    if (process.env.NODE_ENV !== 'production' && typeof console !== 'undefined') {
      const masked = identifier.includes('@')
        ? identifier.split('@').map((p, i) => (i === 0 ? p.charAt(0) + '***' : p)).join('@')
        : identifier.slice(0, 2) + '****' + identifier.slice(-2);
      console.log('[OTP] Sent to', masked, '(dev only)');
    }
    res.json({ success: true, message: 'OTP sent' });
  } catch (e) {
    next(e);
  }
});

router.post('/login-otp', async (req, res, next) => {
  try {
    const identifier = (req.body.phone || req.body.email || req.body.identifier || '').toString().trim();
    const otp = req.body.otp != null ? String(req.body.otp).trim() : '';
    if (!identifier || !otp) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Identifier and OTP required' } });

    const isEmail = EMAIL_REGEX.test(identifier);
    let entity = isEmail ? await findUserByIdentifier(identifier) : await findClientByPhone(identifier);

    if (!entity || entity.otp !== otp || isOtpExpired(entity.otpExpiresAt)) {
      return res.status(401).json({ success: false, error: { code: 'INVALID_OTP', message: 'Invalid or expired OTP' } });
    }

    // Mark as verified and clear OTP
    const data = { isVerified: true, otp: null, otpExpiresAt: null };
    const updated = isEmail 
      ? await prisma.user.update({ where: { id: entity.id }, data })
      : await prisma.client.update({ where: { id: entity.id }, data });

    const token = jwt.sign({ userId: updated.id }, req.app.get('jwtSecret'), { expiresIn: '7d' });
    const { password: _, ...safeEntity } = updated;
    if (!isEmail) safeEntity.role = 'consumer';

    res.json({ success: true, data: { user: safeEntity, token } });
  } catch (e) {
    next(e);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Email and password required' } });

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Invalid email or password' } });
    }
    
    // Consumers must use OTP. Staff can use password.
    if (user.role === 'consumer') {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Consumers must login via OTP' } });
    }

    const token = jwt.sign({ userId: user.id }, req.app.get('jwtSecret'), { expiresIn: '7d' });
    const { password: _, ...safeUser } = user;
    res.json({ success: true, data: { user: safeUser, token } });
  } catch (e) {
    next(e);
  }
});

router.post('/forgot-password', async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Email required' } });
    
    const user = await prisma.user.findUnique({ where: { email } });
    // In a real app, send email with token. Here we simulate.
    res.json({ success: true, message: 'If an account exists with this email, a reset link has been sent.' });
  } catch (e) {
    next(e);
  }
});

router.post('/reset-password', async (req, res, next) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(400).json({
        success: false,
        error: { code: 'NOT_AVAILABLE', message: 'Password reset is disabled in production. Use Change Password when logged in.', details: [] },
      });
    }
    const { email, token, newPassword } = req.body;
    if (!email || !newPassword) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Email and new password required' } });
    if (String(newPassword).length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: `New password must be at least ${MIN_PASSWORD_LENGTH} characters`, details: [] },
      });
    }

    // Demo only: no token verification. In production, use a stored reset token with expiry.
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { email },
      data: { password: hashedPassword }
    });
    res.json({ success: true, message: 'Password reset successfully' });
  } catch (e) {
    next(e);
  }
});

router.post('/change-password', authMiddleware, async (req, res, next) => {
  try {
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Old and new password required' } });
    if (String(newPassword).length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: `New password must be at least ${MIN_PASSWORD_LENGTH} characters`, details: [] },
      });
    }

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user || !(await bcrypt.compare(oldPassword, user.password))) {
      return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Incorrect old password' } });
    }
    
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: req.user.id },
      data: { password: hashedPassword }
    });
    res.json({ success: true, message: 'Password changed successfully' });
  } catch (e) {
    next(e);
  }
});

router.get('/me', authMiddleware, async (req, res, next) => {
  try {
    if (req.user.role === 'consumer') {
      const client = await prisma.client.findUnique({ where: { id: req.user.id } });
      if (!client) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found' } });
      const { otp: _o, otpExpiresAt: _e, ...safeClient } = client;
      res.json({ success: true, data: { ...safeClient, role: 'consumer' } });
      return;
    }
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found' } });
    const { password: _, otp: _o, otpExpiresAt: _e, ...safeUser } = user;
    res.json({ success: true, data: safeUser });
  } catch (e) {
    next(e);
  }
});

module.exports = router;

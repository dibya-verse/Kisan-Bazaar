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

    console.log(`[AUTH] OTP generated for ${email}`);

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
  const digits = identifier.replace(/\D/g, '');
  if (digits.length === 0) return null;
  const candidates = [identifier];
  if (digits.length === 10 && digits.startsWith('9')) candidates.push('+91' + digits);
  if (digits.length === 9) candidates.push('+91' + digits + '0');
  for (const p of candidates) {
    const user = await prisma.user.findFirst({ where: { phone: p } });
    if (user) return user;
  }
  return null;
}

router.post('/send-otp', async (req, res, next) => {
  try {
    const identifier = (req.body.email || req.body.phone || req.body.identifier || '').toString().trim();
    if (!identifier) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Email or phone required', details: [] } });

    const user = await findUserByIdentifier(identifier);
    if (!user) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found', details: [] } });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: { otp, otpExpiresAt },
    });

    console.log(`[AUTH] OTP generated for ${identifier} → ${otp}`);

    res.json({ success: true, message: 'OTP sent successfully' });
  } catch (e) {
    next(e);
  }
});

router.post('/verify-otp', async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Email and OTP required' } });

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found' } });

    if (user.otp !== otp || isOtpExpired(user.otpExpiresAt)) {
      return res.status(400).json({ success: false, error: { code: 'INVALID_OTP', message: 'Invalid or expired OTP' } });
    }

    // Mark as verified and clear OTP
    const updatedUser = await prisma.user.update({
      where: { email },
      data: { isVerified: true, otp: null, otpExpiresAt: null },
    });

    const token = jwt.sign({ userId: updatedUser.id }, req.app.get('jwtSecret'), { expiresIn: '7d' });
    const { password: _, ...safeUser } = updatedUser;

    res.json({ success: true, message: 'Verified successfully', data: { user: safeUser, token } });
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

    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        error: { 
          code: 'REVERIFICATION_REQUIRED', 
          message: 'Please verify your account first.',
          data: { email }
        },
      });
    }
    const token = jwt.sign({ userId: user.id }, req.app.get('jwtSecret'), { expiresIn: '7d' });
    const { password: _, ...safeUser } = user;
    res.json({ success: true, data: { user: safeUser, token } });
  } catch (e) {
    next(e);
  }
});

router.post('/login-otp', async (req, res, next) => {
  try {
    const identifier = (req.body.email || req.body.phone || req.body.identifier || '').toString().trim();
    const otp = req.body.otp != null ? String(req.body.otp).trim() : '';
    if (!identifier || !otp) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Identifier and OTP required', details: [] },
      });
    }

    const user = await findUserByIdentifier(identifier);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'User not found', details: [] },
      });
    }

    if (user.otp !== otp || isOtpExpired(user.otpExpiresAt)) {
      return res.status(401).json({
        success: false,
        error: { code: 'INVALID_OTP', message: 'Invalid or expired OTP. Request a new code with Resend OTP.', details: [] },
      });
    }

    // Mark as verified if not already, and clear OTP
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { isVerified: true, otp: null, otpExpiresAt: null },
    });

    const token = jwt.sign({ userId: updatedUser.id }, req.app.get('jwtSecret'), { expiresIn: '7d' });
    const { password: _, ...safeUser } = updatedUser;

    res.json({ success: true, message: 'Logged in successfully', data: { user: safeUser, token } });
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
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found' } });
    const { password: _, ...safeUser } = user;
    res.json({ success: true, data: safeUser });
  } catch (e) {
    next(e);
  }
});

module.exports = router;

const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { prisma } = require('../lib/prisma');

const router = express.Router();

// --- Addresses ---

// Get all addresses for the current user
router.get('/addresses', authMiddleware, async (req, res, next) => {
  try {
    const addresses = await prisma.address.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: addresses });
  } catch (e) {
    next(e);
  }
});

// Add a new address
router.post('/addresses', authMiddleware, async (req, res, next) => {
  try {
    const { label, fullName, phoneNumber, addressLine, city, state, pincode, isDefault } = req.body;
    
    // Audit: Basic validation
    if (!fullName || !phoneNumber || !addressLine || !city || !state || !pincode) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'All address fields (Name, Phone, Line, City, State, PIN) are required for audit compliance.' }
      });
    }

    // Audit: Prevent duplicate address labels for same location to avoid confusion
    const existingLabel = await prisma.address.findFirst({
      where: { userId: req.user.id, label: label || 'Home', addressLine }
    });

    if (existingLabel) {
      return res.status(409).json({
        success: false,
        error: { code: 'CONFLICT', message: 'An address with this label and location already exists.' }
      });
    }

    // If this is the first address, make it default regardless
    const count = await prisma.address.count({ where: { userId: req.user.id } });
    const effectiveIsDefault = count === 0 ? true : isDefault;

    // If new address is default, unset other defaults
    if (effectiveIsDefault) {
      await prisma.address.updateMany({
        where: { userId: req.user.id, isDefault: true },
        data: { isDefault: false },
      });
    }

    const address = await prisma.address.create({
      data: {
        userId: req.user.id,
        label: label || 'Home',
        fullName,
        phoneNumber,
        addressLine,
        city,
        state,
        pincode,
        isDefault: !!effectiveIsDefault,
      },
    });

    res.status(201).json({ success: true, data: address });
  } catch (e) {
    next(e);
  }
});

const ADDRESS_UPDATE_KEYS = ['label', 'fullName', 'phoneNumber', 'addressLine', 'city', 'state', 'pincode', 'isDefault'];

// Update an address
router.patch('/addresses/:id', authMiddleware, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isDefault, ...rest } = req.body;
    const updates = {};
    for (const key of ADDRESS_UPDATE_KEYS) {
      if (key === 'isDefault') continue;
      if (rest[key] !== undefined) updates[key] = rest[key];
    }
    if (typeof isDefault === 'boolean') updates.isDefault = isDefault;

    const existing = await prisma.address.findFirst({
      where: { id, userId: req.user.id }
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Address not found' }
      });
    }

    if (updates.isDefault) {
      await prisma.address.updateMany({
        where: { userId: req.user.id, isDefault: true },
        data: { isDefault: false },
      });
    }

    const updated = await prisma.address.update({
      where: { id },
      data: updates,
    });

    res.json({ success: true, data: updated });
  } catch (e) {
    next(e);
  }
});

// Delete an address
router.delete('/addresses/:id', authMiddleware, async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await prisma.address.findFirst({
      where: { id, userId: req.user.id }
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Address not found' }
      });
    }

    await prisma.address.delete({ where: { id } });
    
    // If we deleted the default, set the newest one as default
    if (existing.isDefault) {
      const newest = await prisma.address.findFirst({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' }
      });
      if (newest) {
        await prisma.address.update({
          where: { id: newest.id },
          data: { isDefault: true }
        });
      }
    }

    res.json({ success: true, data: { message: 'Address deleted' } });
  } catch (e) {
    next(e);
  }
});

// --- Payment Methods ---

// Get all payment methods
router.get('/payments', authMiddleware, async (req, res, next) => {
  try {
    const payments = await prisma.paymentMethod.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' }
    });
    res.json({ success: true, data: payments });
  } catch (e) {
    next(e);
  }
});

// Add a payment method
router.post('/payments', authMiddleware, async (req, res, next) => {
  try {
    const { type, provider, last4, upiId, isDefault } = req.body;

    if (!type || !['card', 'upi'].includes(String(type))) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'type must be card or upi' }
      });
    }
    if (type === 'card') {
      const last4Str = last4 != null ? String(last4).trim() : '';
      if (last4Str.length !== 4 || !/^\d{4}$/.test(last4Str)) {
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'Card must have last4 (exactly 4 digits)' }
        });
      }
    }
    if (type === 'upi') {
      const upiStr = upiId != null ? String(upiId).trim() : '';
      if (!upiStr) {
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'UPI must have upiId' }
        });
      }
    }

    if (isDefault) {
      await prisma.paymentMethod.updateMany({
        where: { userId: req.user.id, isDefault: true },
        data: { isDefault: false }
      });
    }

    const payment = await prisma.paymentMethod.create({
      data: {
        userId: req.user.id,
        type: String(type),
        provider: provider != null ? String(provider) : null,
        last4: type === 'card' ? String(last4).trim() : null,
        upiId: type === 'upi' && upiId != null ? String(upiId).trim() : null,
        isDefault: !!isDefault
      }
    });

    res.status(201).json({ success: true, data: payment });
  } catch (e) {
    next(e);
  }
});

// Delete a payment method
router.delete('/payments/:id', authMiddleware, async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await prisma.paymentMethod.findFirst({
      where: { id, userId: req.user.id }
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Payment method not found' }
      });
    }

    await prisma.paymentMethod.delete({ where: { id } });
    res.json({ success: true, data: { message: 'Payment method deleted' } });
  } catch (e) {
    next(e);
  }
});

module.exports = router;

const express = require('express');
const { authMiddleware, requireRole } = require('../middleware/auth');
const { prisma } = require('../lib/prisma');
const { getPlatformFees, DEFAULT_FEES } = require('../utils/platformFees');
const { asyncHandler } = require('../utils/http');

const router = express.Router();
const CONFIG_KEY = 'platformFees';
const RETURN_POLICY_KEY = 'returnPolicy';

const DEFAULT_RETURN_POLICY = {
  returnWindowHours: 48,
  defaultReturnable: true,
};

// Public read for client/guest cart so delivery charges match admin config
router.get('/fees', asyncHandler(async (req, res) => {
  const fees = await getPlatformFees();
  res.json({ success: true, data: fees });
}));

// Public read for return policy (returnable vs non-returnable is per product; this is platform default/window)
router.get('/return-policy', asyncHandler(async (req, res) => {
  const row = await prisma.siteConfig.findUnique({ where: { key: RETURN_POLICY_KEY } });
  let data = { ...DEFAULT_RETURN_POLICY };
  if (row?.value) {
    try {
      data = { ...data, ...JSON.parse(row.value) };
    } catch (_) { /* use defaults */ }
  }
  res.json({ success: true, data });
}));

router.patch('/fees', authMiddleware, requireRole('admin'), asyncHandler(async (req, res) => {
  const { handlingCharge, deliveryCharge, deliveryFreeAboveAmount } = req.body || {};
  const value = JSON.stringify({
    handlingCharge: handlingCharge != null ? Number(handlingCharge) : DEFAULT_FEES.handlingCharge,
    deliveryCharge: deliveryCharge != null ? Number(deliveryCharge) : DEFAULT_FEES.deliveryCharge,
    deliveryFreeAboveAmount:
      deliveryFreeAboveAmount != null ? Number(deliveryFreeAboveAmount) : DEFAULT_FEES.deliveryFreeAboveAmount,
  });
  await prisma.siteConfig.upsert({
    where: { key: CONFIG_KEY },
    create: { key: CONFIG_KEY, value },
    update: { value },
  });
  const fees = await getPlatformFees();
  res.json({ success: true, data: fees });
}));

module.exports = router;

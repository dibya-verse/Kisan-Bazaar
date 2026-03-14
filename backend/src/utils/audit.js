const { prisma } = require('../lib/prisma');

/**
 * Log an action to the AuditLog table
 * @param {Object} params
 * @param {string} params.userId - ID of the user performing the action
 * @param {string} params.action - Action name (e.g. 'UPDATE_ORDER_STATUS')
 * @param {string} params.resource - Identification of the affected resource (e.g. 'Order:clp123')
 * @param {Object} params.details - Additional context/data
 * @param {string} params.ipAddress - IP address of the request
 */
async function logAction({ userId, clientId, action, resource, details, ipAddress }) {
  try {
    await prisma.auditLog.create({
      data: {
        userId,
        clientId,
        action,
        resource,
        details: details ? JSON.stringify(details) : null,
        ipAddress,
      },
    });
  } catch (err) {
    console.error('[AUDIT_ERROR] Failed to save audit log:', err);
  }
}

module.exports = { logAction };

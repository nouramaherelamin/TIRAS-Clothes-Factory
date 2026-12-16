import { prisma } from '../config/prisma.js';

export async function logAudit({
  userId = null,
  action,
  entityType,
  entityId = null,
  details = null,
  ipAddress = null,
  tx = null,
}) {
  const client = tx || prisma;
  try {
    await client.auditLog.create({
      data: {
        userId,
        action,
        entityType,
        entityId: entityId !== null && entityId !== undefined ? String(entityId) : null,
        details: details || undefined,
        ipAddress,
      },
    });
  } catch (err) {
    console.error('[Z7 AuditLog Error]', err.message);
  }
}

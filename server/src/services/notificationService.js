import { prisma } from '../config/prisma.js';

/**
 * Create a system notification with deduplication for unresolved events.
 * If dedupKey is provided and an unresolved notification with the same dedupKey exists,
 * it will not create a duplicate.
 */
export async function createNotification({
  type,
  severity = 'INFO',
  title,
  message,
  entityType = null,
  entityId = null,
  dedupKey = null,
  recipientId = null,
  targetRole = null,
  tx = null,
}) {
  const client = tx || prisma;

  if (dedupKey) {
    const existing = await client.notification.findFirst({
      where: { dedupKey, isResolved: false },
    });
    if (existing) {
      return existing;
    }
  }

  return client.notification.create({
    data: {
      type,
      severity,
      title,
      message,
      entityType,
      entityId: entityId !== null && entityId !== undefined ? String(entityId) : null,
      dedupKey,
      recipientId,
      targetRole,
    },
  });
}

export async function resolveNotificationByKey(dedupKey, tx = null) {
  const client = tx || prisma;
  await client.notification.updateMany({
    where: { dedupKey, isResolved: false },
    data: { isResolved: true, resolvedAt: new Date() },
  });
}

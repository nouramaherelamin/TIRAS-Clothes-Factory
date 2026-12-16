import express from 'express';
import { prisma } from '../config/prisma.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { STAFF_ROLES } from '../config/roles.js';

const router = express.Router();

// GET /api/notifications
router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const isStaff = STAFF_ROLES.includes(req.user.role.code);
    const unresolvedOnly = req.query.unresolved === 'true';

    const where = isStaff
      ? {
          OR: [
            { recipientId: req.user.id },
            { recipientId: null },
            { targetRole: req.user.role.code },
          ],
          ...(unresolvedOnly ? { isResolved: false } : {}),
        }
      : {
          recipientId: req.user.id,
          ...(unresolvedOnly ? { isResolved: false } : {}),
        };

    const notifications = await prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    const unreadCount = notifications.filter((n) => !n.isRead).length;
    res.json({ notifications, unreadCount });
  })
);

// PATCH /api/notifications/:id/read
router.patch(
  '/:id/read',
  authenticate,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const updated = await prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });
    res.json({ notification: updated });
  })
);

// PATCH /api/notifications/:id/resolve
router.patch(
  '/:id/resolve',
  authenticate,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const updated = await prisma.notification.update({
      where: { id },
      data: { isRead: true, isResolved: true, resolvedAt: new Date() },
    });
    res.json({ notification: updated });
  })
);

// POST /api/notifications/read-all
router.post(
  '/read-all',
  authenticate,
  asyncHandler(async (req, res) => {
    const isStaff = STAFF_ROLES.includes(req.user.role.code);
    await prisma.notification.updateMany({
      where: isStaff
        ? { OR: [{ recipientId: req.user.id }, { recipientId: null }] }
        : { recipientId: req.user.id },
      data: { isRead: true },
    });
    res.json({ success: true });
  })
);

export default router;

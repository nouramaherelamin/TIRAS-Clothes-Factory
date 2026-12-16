import express from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { hashPassword } from '../utils/password.js';
import { authenticate, requireRole, requirePermission } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { logAudit } from '../services/auditService.js';

const router = express.Router();

const createUserSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
  phone: z.string().trim().max(40).optional().nullable(),
  roleCode: z.enum([
    'SUPER_ADMIN',
    'INVENTORY_MANAGER',
    'SALES_MANAGER',
    'PRODUCTION_MANAGER',
    'QUALITY_INSPECTOR',
    'DELIVERY_MANAGER',
    'CUSTOMER',
  ]),
});

const updateUserSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(40).optional().nullable(),
  roleCode: z
    .enum([
      'SUPER_ADMIN',
      'INVENTORY_MANAGER',
      'SALES_MANAGER',
      'PRODUCTION_MANAGER',
      'QUALITY_INSPECTOR',
      'DELIVERY_MANAGER',
      'CUSTOMER',
    ])
    .optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(8).max(128).optional(),
});

// GET /api/users/roles
router.get(
  '/roles',
  authenticate,
  requireRole('SUPER_ADMIN'),
  asyncHandler(async (_req, res) => {
    const roles = await prisma.role.findMany({
      include: { _count: { select: { users: true } } },
      orderBy: { id: 'asc' },
    });
    res.json({ roles });
  })
);

// GET /api/users/customers
router.get(
  '/customers',
  authenticate,
  requirePermission('customers:read'),
  asyncHandler(async (req, res) => {
    const search = String(req.query.search || '').trim();
    const customers = await prisma.user.findMany({
      where: {
        role: { code: 'CUSTOMER' },
        ...(search
          ? {
              OR: [
                { fullName: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
                { phone: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        customerProfile: true,
        _count: {
          select: {
            orders: true,
            manufacturingRequests: true,
          },
        },
        orders: {
          where: { status: { notIn: ['CANCELLED', 'RETURNED'] } },
          select: { totalAmount: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const enriched = customers.map((c) => {
      const totalSpent = c.orders.reduce((sum, o) => sum + Number(o.totalAmount), 0);
      const { orders: _orders, ...rest } = c;
      return { ...rest, totalSpent };
    });

    res.json({ customers: enriched });
  })
);

// GET /api/users (All staff & users — Super Admin)
router.get(
  '/',
  authenticate,
  requireRole('SUPER_ADMIN'),
  asyncHandler(async (req, res) => {
    const role = req.query.role ? String(req.query.role) : undefined;
    const users = await prisma.user.findMany({
      where: role ? { role: { code: role } } : undefined,
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        role: { select: { id: true, code: true, name: true } },
        customerProfile: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ users });
  })
);

// POST /api/users (Create staff or customer account — Super Admin)
router.post(
  '/',
  authenticate,
  requireRole('SUPER_ADMIN'),
  asyncHandler(async (req, res) => {
    const data = createUserSchema.parse(req.body);
    const role = await prisma.role.findUnique({ where: { code: data.roleCode } });
    if (!role) throw new AppError('Role not found.', 404);

    const passwordHash = await hashPassword(data.password);
    const user = await prisma.user.create({
      data: {
        fullName: data.fullName,
        email: data.email,
        passwordHash,
        phone: data.phone || null,
        roleId: role.id,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        isActive: true,
        createdAt: true,
        role: { select: { id: true, code: true, name: true } },
      },
    });

    await logAudit({
      userId: req.user.id,
      action: 'USER_CREATE',
      entityType: 'User',
      entityId: user.id,
      details: { email: user.email, roleCode: data.roleCode },
      ipAddress: req.ip,
    });

    res.status(201).json({ user });
  })
);

// PATCH /api/users/:id
router.patch(
  '/:id',
  authenticate,
  requireRole('SUPER_ADMIN'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const data = updateUserSchema.parse(req.body);

    const updateData = {};
    if (data.fullName !== undefined) updateData.fullName = data.fullName;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.isActive !== undefined) {
      if (id === req.user.id && data.isActive === false) {
        throw new AppError('You cannot deactivate your own account.', 400);
      }
      updateData.isActive = data.isActive;
    }
    if (data.roleCode !== undefined) {
      const role = await prisma.role.findUnique({ where: { code: data.roleCode } });
      if (!role) throw new AppError('Role not found.', 404);
      updateData.roleId = role.id;
    }
    if (data.password) {
      updateData.passwordHash = await hashPassword(data.password);
    }

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        isActive: true,
        createdAt: true,
        role: { select: { id: true, code: true, name: true } },
      },
    });

    await logAudit({
      userId: req.user.id,
      action: 'USER_UPDATE',
      entityType: 'User',
      entityId: user.id,
      details: { ...data, password: data.password ? '[REDACTED]' : undefined },
      ipAddress: req.ip,
    });

    res.json({ user });
  })
);

export default router;

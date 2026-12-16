import express from 'express';
import { z } from 'zod';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { prisma } from '../config/prisma.js';
import { STAFF_ROLES } from '../config/roles.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import {
  authenticate,
  optionalAuth,
  signAuthToken,
  setAuthCookie,
  clearAuthCookie,
} from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { logAudit } from '../services/auditService.js';

const router = express.Router();

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: { error: 'Too many authentication attempts. Please try again later.' },
});

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  company: z.string().trim().max(120).optional().or(z.literal('')),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(40).optional().nullable(),
  company: z.string().trim().max(120).optional().nullable(),
  shippingAddress: z.string().trim().max(300).optional().nullable(),
  city: z.string().trim().max(100).optional().nullable(),
  country: z.string().trim().max(100).optional().nullable(),
  postalCode: z.string().trim().max(30).optional().nullable(),
});

const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
});

function sanitizeUser(user) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    isActive: user.isActive,
    role: user.role.code,
    roleName: user.role.name,
    permissions: user.role.permissions,
    isStaff: STAFF_ROLES.includes(user.role.code),
    customerProfile: user.customerProfile || null,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
  };
}

// POST /api/auth/register (Customer registration)
router.post(
  '/register',
  authLimiter,
  asyncHandler(async (req, res) => {
    const data = registerSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const customerRole = await prisma.role.findUnique({ where: { code: 'CUSTOMER' } });
    if (!customerRole) {
      throw new AppError('System roles are not initialized. Please run database seed.', 500);
    }

    const passwordHash = await hashPassword(data.password);

    const user = await prisma.user.create({
      data: {
        email: data.email,
        passwordHash,
        fullName: data.fullName,
        phone: data.phone || null,
        roleId: customerRole.id,
        lastLoginAt: new Date(),
        customerProfile: {
          create: {
            company: data.company || null,
          },
        },
      },
      include: { role: true, customerProfile: true },
    });

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    await logAudit({
      userId: user.id,
      action: 'CUSTOMER_REGISTER',
      entityType: 'User',
      entityId: user.id,
      ipAddress: req.ip,
    });

    res.status(201).json({ user: sanitizeUser(user), token });
  })
);

// POST /api/auth/login (Customer or general login)
router.post(
  '/login',
  authLimiter,
  asyncHandler(async (req, res) => {
    const data = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { email: data.email },
      include: { role: true, customerProfile: true },
    });

    if (!user || !user.isActive) {
      throw new AppError('Invalid email or password.', 401);
    }

    const valid = await verifyPassword(data.password, user.passwordHash);
    if (!valid) {
      throw new AppError('Invalid email or password.', 401);
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    await logAudit({
      userId: user.id,
      action: 'LOGIN',
      entityType: 'User',
      entityId: user.id,
      ipAddress: req.ip,
    });

    res.json({ user: sanitizeUser(user), token });
  })
);

// POST /api/auth/admin/login (Staff-only login)
router.post(
  '/admin/login',
  authLimiter,
  asyncHandler(async (req, res) => {
    const data = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { email: data.email },
      include: { role: true, customerProfile: true },
    });

    if (!user || !user.isActive) {
      throw new AppError('Invalid email or password.', 401);
    }

    const valid = await verifyPassword(data.password, user.passwordHash);
    if (!valid) {
      throw new AppError('Invalid email or password.', 401);
    }

    if (!STAFF_ROLES.includes(user.role.code)) {
      throw new AppError('This portal is restricted to authorized factory staff.', 403);
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    await logAudit({
      userId: user.id,
      action: 'ADMIN_LOGIN',
      entityType: 'User',
      entityId: user.id,
      ipAddress: req.ip,
    });

    res.json({ user: sanitizeUser(user), token });
  })
);

// POST /api/auth/logout
router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ success: true });
});

// GET /api/auth/session (Silent session check — returns 200 { user: null } when signed out)
router.get(
  '/session',
  optionalAuth,
  asyncHandler(async (req, res) => {
    res.json({ user: req.user ? sanitizeUser(req.user) : null });
  })
);

// GET /api/auth/me (Strictly protected endpoint)
router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    res.json({ user: sanitizeUser(req.user) });
  })
);

// PATCH /api/auth/profile
router.patch(
  '/profile',
  authenticate,
  asyncHandler(async (req, res) => {
    const data = profileUpdateSchema.parse(req.body);

    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
        customerProfile: {
          upsert: {
            create: {
              company: data.company ?? null,
              shippingAddress: data.shippingAddress ?? null,
              city: data.city ?? null,
              country: data.country ?? null,
              postalCode: data.postalCode ?? null,
            },
            update: {
              ...(data.company !== undefined ? { company: data.company } : {}),
              ...(data.shippingAddress !== undefined ? { shippingAddress: data.shippingAddress } : {}),
              ...(data.city !== undefined ? { city: data.city } : {}),
              ...(data.country !== undefined ? { country: data.country } : {}),
              ...(data.postalCode !== undefined ? { postalCode: data.postalCode } : {}),
            },
          },
        },
      },
      include: { role: true, customerProfile: true },
    });

    res.json({ user: sanitizeUser(updated) });
  })
);

// PATCH /api/auth/password
router.patch(
  '/password',
  authenticate,
  asyncHandler(async (req, res) => {
    const data = passwordChangeSchema.parse(req.body);
    const valid = await verifyPassword(data.currentPassword, req.user.passwordHash);
    if (!valid) {
      throw new AppError('Current password is incorrect.', 400);
    }
    const passwordHash = await hashPassword(data.newPassword);
    await prisma.user.update({
      where: { id: req.user.id },
      data: { passwordHash },
    });
    await logAudit({
      userId: req.user.id,
      action: 'PASSWORD_CHANGE',
      entityType: 'User',
      entityId: req.user.id,
      ipAddress: req.ip,
    });
    res.json({ success: true, message: 'Password updated successfully.' });
  })
);

export default router;

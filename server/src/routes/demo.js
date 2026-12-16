import express from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { getConfig } from '../config/runtime.js';
import { signAuthToken, setAuthCookie } from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { hashPassword } from '../utils/password.js';
import { generateCode } from '../utils/codes.js';
import { STAFF_ROLES } from '../config/roles.js';

const router = express.Router();

const DEMO_CUSTOMER_EMAIL = 'demo.customer@z7factory.com';
const DEMO_STAFF_EMAIL = 'demo.staff@z7factory.com';

const demoLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { error: 'Too many demo session requests. Please wait a moment.' },
});

function isDemoEnabled() {
  const flag = getConfig('ENABLE_DEMO_MODE', '');
  if (flag === 'true') return true;
  if (flag === 'false') return false;
  // Safe by default: disabled in production unless explicitly opted in
  return !env.isProd;
}

async function ensureDemoUser(persona) {
  const isStaff = persona === 'staff';
  const email = isStaff ? DEMO_STAFF_EMAIL : DEMO_CUSTOMER_EMAIL;
  // Strictly limited staff role (INVENTORY_MANAGER) — NEVER SUPER_ADMIN
  const roleCode = isStaff ? 'INVENTORY_MANAGER' : 'CUSTOMER';

  const existing = await prisma.user.findUnique({
    where: { email },
    include: { role: true, customerProfile: true },
  });
  if (existing) return existing;

  const role = await prisma.role.findUnique({ where: { code: roleCode } });
  if (!role) throw new AppError('System roles not initialized.', 500);

  // Random unguessable password — demo login only happens via this server endpoint
  const randomSecret = crypto.randomBytes(24).toString('hex');
  const passwordHash = await hashPassword(randomSecret);

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      fullName: isStaff ? 'Demo Warehouse Manager' : 'Demo Retail Buyer',
      phone: '+20 100 555 0199',
      roleId: role.id,
      ...(isStaff
        ? {}
        : {
            customerProfile: {
              create: {
                company: 'Portfolio Demo Boutique',
                shippingAddress: '14 Textile Avenue, Zamalek',
                city: 'Cairo',
                country: 'Egypt',
              },
            },
          }),
    },
    include: { role: true, customerProfile: true },
  });

  if (!isStaff) {
    // Seed one isolated sample manufacturing request for immediate portfolio exploration
    await prisma.manufacturingRequest.create({
      data: {
        requestNumber: generateCode('Z7-MFG'),
        customerId: user.id,
        productType: 'Demo Heavyweight French Terry Hoodie',
        designDescription: 'Demonstration custom manufacturing brief: 420gsm olive cotton hoodie with woven neck label.',
        fabricPreference: '420gsm Organic French Terry',
        sizes: 'S, M, L, XL',
        colors: 'Olive, Charcoal',
        requestedQuantity: 150,
        status: 'UNDER_REVIEW',
        adminNotes: 'Demonstration record — production planning review in progress.',
      },
    });
  }

  return user;
}

// GET /api/demo/status
router.get('/status', (_req, res) => {
  res.json({
    enabled: isDemoEnabled(),
    notice: 'Portfolio Demo Mode uses isolated demo accounts and never exposes Super Admin credentials.',
    personas: [
      {
        id: 'customer',
        label: 'Demo Customer',
        role: 'CUSTOMER',
        description: 'Browse live inventory, place orders, track shipments, and submit custom manufacturing briefs.',
      },
      {
        id: 'staff',
        label: 'Demo Factory Staff (Limited)',
        role: 'INVENTORY_MANAGER',
        description: 'Inspect real-time warehouse inventory, products, low-stock alerts, and reports (Super Admin settings & user management restricted).',
      },
    ],
  });
});

// POST /api/demo/login
router.post(
  '/login',
  demoLimiter,
  asyncHandler(async (req, res) => {
    if (!isDemoEnabled()) {
      throw new AppError('Demo mode is disabled in this environment.', 403);
    }
    const { persona } = z.object({ persona: z.enum(['customer', 'staff']) }).parse(req.body);
    const user = await ensureDemoUser(persona);

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    res.json({
      demo: true,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        role: user.role.code,
        roleName: user.role.name,
        permissions: user.role.permissions,
        isStaff: STAFF_ROLES.includes(user.role.code),
        isDemo: true,
        customerProfile: user.customerProfile || null,
      },
    });
  })
);

// POST /api/demo/reset (Safely resets ONLY isolated demo customer orders & requests)
router.post(
  '/reset',
  demoLimiter,
  asyncHandler(async (_req, res) => {
    if (!isDemoEnabled()) {
      throw new AppError('Demo mode is disabled in this environment.', 403);
    }

    const demoCustomer = await prisma.user.findUnique({ where: { email: DEMO_CUSTOMER_EMAIL } });
    if (demoCustomer) {
      await prisma.$transaction(async (tx) => {
        const orders = await tx.order.findMany({
          where: { customerId: demoCustomer.id },
          include: { items: true },
        });
        for (const o of orders) {
          if (!['CANCELLED', 'RETURNED', 'SHIPPED', 'DELIVERED'].includes(o.status)) {
            for (const it of o.items) {
              await tx.inventory.updateMany({
                where: { variantId: it.variantId, reservedStock: { gte: it.quantity } },
                data: { reservedStock: { decrement: it.quantity } },
              });
            }
          }
        }
        await tx.delivery.deleteMany({ where: { order: { customerId: demoCustomer.id } } });
        await tx.qualityInspection.deleteMany({ where: { order: { customerId: demoCustomer.id } } });
        await tx.order.deleteMany({ where: { customerId: demoCustomer.id } });
        await tx.manufacturingRequest.deleteMany({ where: { customerId: demoCustomer.id } });
      });
    }

    res.json({ success: true, message: 'Isolated demo customer data has been safely reset.' });
  })
);

export default router;

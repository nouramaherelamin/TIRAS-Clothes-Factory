import express from 'express';
import { z } from 'zod';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { prisma } from '../config/prisma.js';
import { authenticate, requireRole, requirePermission } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { createNotification } from '../services/notificationService.js';
import { slugify } from '../utils/codes.js';

const router = express.Router();

const contactLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: { error: 'Too many messages sent. Please wait before submitting again.' },
});

// ======================== MESSAGES ========================

router.post(
  '/messages',
  contactLimiter,
  asyncHandler(async (req, res) => {
    const schema = z.object({
      name: z.string().trim().min(2).max(120),
      email: z.string().trim().email(),
      phone: z.string().trim().max(40).optional().nullable(),
      company: z.string().trim().max(120).optional().nullable(),
      service: z.string().trim().max(120).optional().nullable(),
      message: z.string().trim().min(10).max(4000),
      type: z.enum(['CONTACT', 'ORDER', 'MANUFACTURING']).default('CONTACT'),
    });
    const data = schema.parse(req.body);
    const created = await prisma.message.create({ data });

    await createNotification({
      type: 'NEW_MESSAGE',
      severity: 'INFO',
      title: `New Inquiry from ${data.name}`,
      message: `${data.service ? `[${data.service}] ` : ''}${data.message.slice(0, 120)}`,
      entityType: 'Message',
      entityId: created.id,
      targetRole: 'SALES_MANAGER',
    });

    res.status(201).json({ message: created });
  })
);

router.get(
  '/messages',
  authenticate,
  requirePermission('messages:read'),
  asyncHandler(async (_req, res) => {
    const messages = await prisma.message.findMany({ orderBy: { createdAt: 'desc' } });
    res.json({ messages });
  })
);

router.patch(
  '/messages/:id',
  authenticate,
  requirePermission('messages:write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const schema = z.object({
      isRead: z.boolean().optional(),
      adminReply: z.string().trim().max(2000).optional(),
    });
    const data = schema.parse(req.body);
    const updated = await prisma.message.update({
      where: { id },
      data: {
        ...(data.isRead !== undefined ? { isRead: data.isRead } : {}),
        ...(data.adminReply !== undefined ? { adminReply: data.adminReply, repliedAt: new Date(), isRead: true } : {}),
      },
    });
    res.json({ message: updated });
  })
);

router.delete(
  '/messages/:id',
  authenticate,
  requirePermission('messages:write'),
  asyncHandler(async (req, res) => {
    await prisma.message.delete({ where: { id: Number(req.params.id) } });
    res.json({ success: true });
  })
);

// ======================== SERVICES ========================

router.get(
  '/services',
  asyncHandler(async (_req, res) => {
    const services = await prisma.serviceItem.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    });
    res.json({ services });
  })
);

router.post(
  '/services',
  authenticate,
  requireRole('SUPER_ADMIN'),
  asyncHandler(async (req, res) => {
    const schema = z.object({
      title: z.string().trim().min(2).max(120),
      description: z.string().trim().min(5).max(1000),
      iconKey: z.string().trim().max(40).default('industry'),
      sortOrder: z.coerce.number().int().default(0),
    });
    const data = schema.parse(req.body);
    const service = await prisma.serviceItem.create({ data });
    res.status(201).json({ service });
  })
);

router.patch(
  '/services/:id',
  authenticate,
  requireRole('SUPER_ADMIN'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const schema = z.object({
      title: z.string().trim().min(2).max(120).optional(),
      description: z.string().trim().min(5).max(1000).optional(),
      iconKey: z.string().trim().max(40).optional(),
      sortOrder: z.coerce.number().int().optional(),
      isActive: z.boolean().optional(),
    });
    const data = schema.parse(req.body);
    const service = await prisma.serviceItem.update({ where: { id }, data });
    res.json({ service });
  })
);

router.delete(
  '/services/:id',
  authenticate,
  requireRole('SUPER_ADMIN'),
  asyncHandler(async (req, res) => {
    await prisma.serviceItem.delete({ where: { id: Number(req.params.id) } });
    res.json({ success: true });
  })
);

// ======================== BLOG ========================

router.get(
  '/blog',
  asyncHandler(async (req, res) => {
    const includeDrafts = req.query.all === 'true';
    const posts = await prisma.blogPost.findMany({
      where: includeDrafts ? undefined : { published: true },
      orderBy: { publishedAt: 'desc' },
    });
    res.json({ posts });
  })
);

router.get(
  '/blog/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const post = await prisma.blogPost.findUnique({ where: { id } });
    if (!post) return res.status(404).json({ error: 'Blog post not found.' });
    res.json({ post });
  })
);

router.post(
  '/blog',
  authenticate,
  requireRole('SUPER_ADMIN'),
  asyncHandler(async (req, res) => {
    const schema = z.object({
      title: z.string().trim().min(3).max(200),
      category: z.string().trim().min(2).max(80),
      excerpt: z.string().trim().min(5).max(500),
      content: z.string().trim().min(10).max(20000),
      imageUrl: z.string().trim().max(500).optional().nullable(),
      authorName: z.string().trim().max(120).optional(),
      published: z.boolean().default(true),
    });
    const data = schema.parse(req.body);
    const slug = `${slugify(data.title)}-${Date.now().toString(36)}`;
    const post = await prisma.blogPost.create({
      data: { ...data, slug },
    });
    res.status(201).json({ post });
  })
);

router.patch(
  '/blog/:id',
  authenticate,
  requireRole('SUPER_ADMIN'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const schema = z.object({
      title: z.string().trim().min(3).max(200).optional(),
      category: z.string().trim().min(2).max(80).optional(),
      excerpt: z.string().trim().min(5).max(500).optional(),
      content: z.string().trim().min(10).max(20000).optional(),
      imageUrl: z.string().trim().max(500).optional().nullable(),
      published: z.boolean().optional(),
    });
    const data = schema.parse(req.body);
    const post = await prisma.blogPost.update({ where: { id }, data });
    res.json({ post });
  })
);

router.delete(
  '/blog/:id',
  authenticate,
  requireRole('SUPER_ADMIN'),
  asyncHandler(async (req, res) => {
    await prisma.blogPost.delete({ where: { id: Number(req.params.id) } });
    res.json({ success: true });
  })
);

// ======================== SETTINGS & AUDIT ========================

router.get(
  '/settings',
  asyncHandler(async (_req, res) => {
    const rows = await prisma.websiteSetting.findMany({ orderBy: { key: 'asc' } });
    const settings = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    res.json({ settings, items: rows });
  })
);

router.put(
  '/settings',
  authenticate,
  requireRole('SUPER_ADMIN'),
  asyncHandler(async (req, res) => {
    const schema = z.record(z.string(), z.string().max(2000));
    const entries = Object.entries(schema.parse(req.body));
    await prisma.$transaction(
      entries.map(([key, value]) =>
        prisma.websiteSetting.upsert({
          where: { key },
          update: { value },
          create: { key, value },
        })
      )
    );
    const rows = await prisma.websiteSetting.findMany({ orderBy: { key: 'asc' } });
    res.json({ settings: Object.fromEntries(rows.map((r) => [r.key, r.value])) });
  })
);

router.get(
  '/audit-logs',
  authenticate,
  requireRole('SUPER_ADMIN'),
  asyncHandler(async (_req, res) => {
    const logs = await prisma.auditLog.findMany({
      include: { user: { select: { id: true, fullName: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 150,
    });
    res.json({ logs });
  })
);

export default router;

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { createRateLimiter } from './middleware/rateLimit.js';
import fs from 'fs';
import { env } from './config/env.js';
import { isWorkersRuntime } from './config/runtime.js';
import { errorHandler } from './middleware/errorHandler.js';
import { readUploadedImage } from './services/storageService.js';

import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import productRoutes from './routes/products.js';
import inventoryRoutes from './routes/inventory.js';
import orderRoutes from './routes/orders.js';
import manufacturingRoutes from './routes/manufacturing.js';
import productionRoutes from './routes/production.js';
import qualityRoutes from './routes/quality.js';
import deliveryRoutes from './routes/deliveries.js';
import reportRoutes from './routes/reports.js';
import notificationRoutes from './routes/notifications.js';
import contentRoutes from './routes/content.js';
import demoRoutes from './routes/demo.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  // Security headers (allow cross-origin image display for uploaded media)
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  // Strict CORS configuration (allows local Vite dev ports in development)
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (env.CORS_ORIGIN.includes(origin)) return callback(null, true);
        if (!env.isProd && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );

  // Global API rate limit (strict auth/contact limits are enforced separately per route)
  app.use(
    '/api',
    createRateLimiter({
      windowMs: 15 * 60 * 1000,
      max: env.isProd ? 1000 : 3000,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser());

  // Static / R2 uploaded media
  app.get('/uploads/:folder/:filename', async (req, res, next) => {
    try {
      const obj = await readUploadedImage(req.params.folder, req.params.filename);
      if (obj) {
        res.setHeader('Content-Type', obj.contentType);
        res.setHeader('Cache-Control', 'public, max-age=604800');
        return res.send(obj.body);
      }
      return next();
    } catch (err) {
      return next(err);
    }
  });

  if (!isWorkersRuntime()) {
    fs.mkdirSync(env.UPLOAD_DIR, { recursive: true });
    app.use('/uploads', express.static(env.UPLOAD_DIR, { maxAge: '7d' }));
  }

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'Z7 Clothes Factory API',
      timestamp: new Date().toISOString(),
    });
  });

  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/inventory', inventoryRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/manufacturing', manufacturingRoutes);
  app.use('/api/production', productionRoutes);
  app.use('/api/quality', qualityRoutes);
  app.use('/api/deliveries', deliveryRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/content', contentRoutes);
  app.use('/api/demo', demoRoutes);

  // 404 for unknown API routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Centralized error handler
  app.use(errorHandler);

  return app;
}

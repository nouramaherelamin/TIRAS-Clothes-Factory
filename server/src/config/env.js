import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { getConfig, isWorkersRuntime } from './runtime.js';

if (!isWorkersRuntime()) {
  try {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    dotenv.config({ path: path.resolve(__dirname, '../../.env') });
  } catch {
    // Ignore in bundled edge runtimes
  }
}

export const env = {
  get NODE_ENV() {
    return getConfig('NODE_ENV', 'development');
  },
  get isProd() {
    return this.NODE_ENV === 'production';
  },
  get PORT() {
    return Number(getConfig('PORT', '4000'));
  },
  get DATABASE_URL() {
    return getConfig('DATABASE_URL', '');
  },
  get JWT_SECRET() {
    const secret = getConfig('JWT_SECRET', '');
    if (this.isProd && !secret) {
      throw new Error('JWT_SECRET secret is required in production.');
    }
    return secret || 'z7-dev-only-jwt-secret-change-in-production';
  },
  get JWT_EXPIRES_IN() {
    return getConfig('JWT_EXPIRES_IN', '8h');
  },
  get CORS_ORIGIN() {
    return getConfig('CORS_ORIGIN', 'http://localhost:5173,http://127.0.0.1:5173')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  },
  get UPLOAD_DIR() {
    if (isWorkersRuntime()) return '/tmp/uploads';
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    return path.resolve(__dirname, '../../', getConfig('UPLOAD_DIR', 'uploads'));
  },
  get COOKIE_SECURE() {
    return getConfig('COOKIE_SECURE', '') === 'true' || this.isProd;
  },
};

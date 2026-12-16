import { PrismaClient } from '@prisma/client';
import { PrismaNeon } from '@prisma/adapter-neon';
import { env } from './env.js';
import { isWorkersRuntime, getConfig } from './runtime.js';

const globalForPrisma = globalThis;

function shouldUseNeonAdapter(connectionString) {
  if (isWorkersRuntime()) return true;
  if (getConfig('USE_NEON_ADAPTER', '') === 'true') return true;
  return Boolean(connectionString && connectionString.includes('.neon.tech'));
}

export function getPrisma() {
  const connectionString = env.DATABASE_URL;

  // In Cloudflare Workers, create a lightweight per-request/cached Neon adapter client
  if (shouldUseNeonAdapter(connectionString)) {
    if (!connectionString) {
      throw new Error('DATABASE_URL is not configured.');
    }
    const adapter = new PrismaNeon({ connectionString });
    return new PrismaClient({
      adapter,
      log: env.isProd ? ['error'] : ['error', 'warn'],
    });
  }

  // Standard Node.js local PostgreSQL singleton
  if (!globalForPrisma.__z7Prisma) {
    globalForPrisma.__z7Prisma = new PrismaClient({
      log: env.isProd ? ['error'] : ['error', 'warn'],
    });
  }
  return globalForPrisma.__z7Prisma;
}

export const prisma = new Proxy(
  {},
  {
    get(_target, prop) {
      const client = getPrisma();
      const value = client[prop];
      return typeof value === 'function' ? value.bind(client) : value;
    },
  }
);

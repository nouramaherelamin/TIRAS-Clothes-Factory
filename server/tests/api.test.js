import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { computeAvailableStock, enrichInventory } from '../src/services/inventoryService.js';
import { hasPermission, ROLE_DEFINITIONS, STAFF_ROLES } from '../src/config/roles.js';
import { generateCode, slugify } from '../src/utils/codes.js';
import { hashPassword, verifyPassword } from '../src/utils/password.js';
import { isValidOrderTransition, isValidManufacturingTransition } from '../src/shared/workflows.js';
import bcrypt from 'bcryptjs';

const app = createApp();

test('GET /api/health returns 200 OK with service metadata', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
  assert.equal(res.body.service, 'Z7 Clothes Factory API');
});

test('Unknown API route returns 404 JSON', async () => {
  const res = await request(app).get('/api/does-not-exist');
  assert.equal(res.status, 404);
  assert.equal(res.body.error, 'API endpoint not found.');
});

test('Protected admin & customer endpoints reject unauthenticated requests with 401', async () => {
  const protectedEndpoints = [
    ['get', '/api/auth/me'],
    ['get', '/api/inventory'],
    ['get', '/api/orders'],
    ['get', '/api/orders/my'],
    ['get', '/api/manufacturing'],
    ['get', '/api/production'],
    ['get', '/api/quality'],
    ['get', '/api/deliveries'],
    ['get', '/api/reports/dashboard'],
    ['get', '/api/users'],
    ['get', '/api/notifications'],
  ];

  for (const [method, path] of protectedEndpoints) {
    const res = await request(app)[method](path);
    assert.equal(res.status, 401, `Expected 401 for ${method.toUpperCase()} ${path}, got ${res.status}`);
  }
});

test('POST /api/auth/register rejects weak password and invalid email with 400', async () => {
  const res = await request(app).post('/api/auth/register').send({
    fullName: 'A',
    email: 'not-an-email',
    password: '123',
  });
  assert.equal(res.status, 400);
  assert.equal(res.body.error, 'Validation failed');
  assert.ok(Array.isArray(res.body.details));
});

test('POST /api/content/messages rejects short message with 400', async () => {
  const res = await request(app).post('/api/content/messages').send({
    name: 'Test User',
    email: 'test@example.com',
    message: 'Too short',
  });
  assert.equal(res.status, 400);
});

test('GET /api/products/:id rejects non-integer ID with 400', async () => {
  const res = await request(app).get('/api/products/not-a-number');
  assert.equal(res.status, 400);
});

test('Inventory calculations enforce availableStock = currentStock - reservedStock and accurate status', () => {
  assert.equal(computeAvailableStock({ currentStock: 50, reservedStock: 12 }), 38);
  assert.equal(computeAvailableStock({ currentStock: 10, reservedStock: 10 }), 0);
  assert.equal(computeAvailableStock({ currentStock: 5, reservedStock: 8 }), 0);

  const inStock = enrichInventory({ currentStock: 60, reservedStock: 10, minStockLevel: 10, maxStockLevel: 200 });
  assert.equal(inStock.availableStock, 50);
  assert.equal(inStock.stockStatus, 'IN_STOCK');

  const lowStock = enrichInventory({ currentStock: 15, reservedStock: 8, minStockLevel: 10, maxStockLevel: 200 });
  assert.equal(lowStock.availableStock, 7);
  assert.equal(lowStock.stockStatus, 'LOW_STOCK');

  const outOfStock = enrichInventory({ currentStock: 10, reservedStock: 10, minStockLevel: 10, maxStockLevel: 200 });
  assert.equal(outOfStock.availableStock, 0);
  assert.equal(outOfStock.stockStatus, 'OUT_OF_STOCK');

  const overstock = enrichInventory({ currentStock: 250, reservedStock: 5, minStockLevel: 10, maxStockLevel: 200 });
  assert.equal(overstock.availableStock, 245);
  assert.equal(overstock.stockStatus, 'OVERSTOCK');
});

test('RBAC role permission matrix enforces least privilege across all 7 roles', () => {
  assert.equal(STAFF_ROLES.length, 6);
  assert.equal(hasPermission('SUPER_ADMIN', null, 'anything:write'), true);
  assert.equal(hasPermission('INVENTORY_MANAGER', ROLE_DEFINITIONS.INVENTORY_MANAGER.permissions, 'inventory:write'), true);
  assert.equal(hasPermission('INVENTORY_MANAGER', ROLE_DEFINITIONS.INVENTORY_MANAGER.permissions, 'orders:write'), false);
  assert.equal(hasPermission('SALES_MANAGER', ROLE_DEFINITIONS.SALES_MANAGER.permissions, 'orders:write'), true);
  assert.equal(hasPermission('QUALITY_INSPECTOR', ROLE_DEFINITIONS.QUALITY_INSPECTOR.permissions, 'quality:write'), true);
  assert.equal(hasPermission('DELIVERY_MANAGER', ROLE_DEFINITIONS.DELIVERY_MANAGER.permissions, 'deliveries:write'), true);
  assert.equal(hasPermission('CUSTOMER', ROLE_DEFINITIONS.CUSTOMER.permissions, 'inventory:read'), false);
});

test('Code generator and slugifier produce deterministic formats', () => {
  const code = generateCode('Z7-ORD');
  assert.match(code, /^Z7-ORD-\d{4}-[A-F0-9]{6}$/);
  assert.equal(slugify('Classic Denim Jeans!'), 'classic-denim-jeans');
});

test('Web Crypto PBKDF2 password hashing works and remains compatible with legacy bcrypt hashes', async () => {
  const pbkdf2Hash = await hashPassword('WorkersSecret123!');
  assert.ok(pbkdf2Hash.startsWith('pbkdf2$sha256$100000$'));
  assert.equal(await verifyPassword('WorkersSecret123!', pbkdf2Hash), true);
  assert.equal(await verifyPassword('WrongPassword', pbkdf2Hash), false);

  const legacyBcrypt = await bcrypt.hash('LegacyPass123!', 10);
  assert.equal(await verifyPassword('LegacyPass123!', legacyBcrypt), true);
  assert.equal(await verifyPassword('WrongPass', legacyBcrypt), false);
});

test('Workflow transition guards allow valid transitions and reject illegal jumps', () => {
  assert.equal(isValidOrderTransition('PENDING', 'CONFIRMED'), true);
  assert.equal(isValidOrderTransition('SHIPPED', 'DELIVERED'), true);
  assert.equal(isValidOrderTransition('CANCELLED', 'DELIVERED'), false);
  assert.equal(isValidOrderTransition('RETURNED', 'PENDING'), false);
  assert.equal(isValidOrderTransition('PENDING', 'DELIVERED'), false);

  assert.equal(isValidManufacturingTransition('SUBMITTED', 'UNDER_REVIEW'), true);
  assert.equal(isValidManufacturingTransition('APPROVED', 'IN_PRODUCTION'), true);
  assert.equal(isValidManufacturingTransition('REJECTED', 'IN_PRODUCTION'), false);
});

test('GET /api/demo/status exposes safe demo personas without exposing credentials', async () => {
  const res = await request(app).get('/api/demo/status');
  assert.equal(res.status, 200);
  assert.equal(res.body.enabled, true);
  assert.equal(res.body.personas.length, 2);
  assert.equal(res.body.personas.some((p) => p.role === 'SUPER_ADMIN'), false);
  assert.equal(JSON.stringify(res.body).includes('password'), false);
});

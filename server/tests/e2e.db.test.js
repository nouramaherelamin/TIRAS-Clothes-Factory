import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

const app = createApp();
const runId = Date.now().toString(36);

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin@z7factory.com';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Z7Admin@2026!';

let adminCookie = '';
let cust1Cookie = '';
let cust2Cookie = '';
let invMgrCookie = '';

let createdVariantId = null;
let createdInventoryId = null;
let order1Id = null;
let order1Number = '';
let order2Id = null;
let mfgReqId = null;
let quotationId = null;
let prodOrderId = null;

after(async () => {
  await prisma.$disconnect();
});

test('E2E 1: Admin login, customer registration, RBAC enforcement & password update', async () => {
  // Admin login
  const adminRes = await request(app)
    .post('/api/auth/admin/login')
    .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  assert.equal(adminRes.status, 200, `Admin login failed: ${JSON.stringify(adminRes.body)}`);
  assert.equal(adminRes.body.user.role, 'SUPER_ADMIN');
  assert.ok(adminRes.headers['set-cookie'], 'Expected HttpOnly auth cookie');
  assert.ok(adminRes.headers['set-cookie'][0].includes('HttpOnly'));
  adminCookie = adminRes.headers['set-cookie'][0];

  // Register Customer 1
  const c1Email = `cust1_${runId}@example.com`;
  const c1Res = await request(app).post('/api/auth/register').send({
    fullName: 'Customer One',
    email: c1Email,
    password: 'Password123!',
    phone: '+201001112222',
    company: 'Alpha Boutique',
  });
  assert.equal(c1Res.status, 201);
  assert.equal(c1Res.body.user.role, 'CUSTOMER');
  assert.equal(c1Res.body.user.passwordHash, undefined, 'passwordHash must never be leaked');
  cust1Cookie = c1Res.headers['set-cookie'][0];

  // Register Customer 2
  const c2Email = `cust2_${runId}@example.com`;
  const c2Res = await request(app).post('/api/auth/register').send({
    fullName: 'Customer Two',
    email: c2Email,
    password: 'Password123!',
  });
  assert.equal(c2Res.status, 201);
  cust2Cookie = c2Res.headers['set-cookie'][0];

  // Customer cannot log into admin portal
  const badAdmin = await request(app)
    .post('/api/auth/admin/login')
    .send({ email: c1Email, password: 'Password123!' });
  assert.equal(badAdmin.status, 403);

  // Customer cannot access staff endpoints
  const forbiddenInv = await request(app).get('/api/inventory').set('Cookie', cust1Cookie);
  assert.equal(forbiddenInv.status, 403);

  // Customer profile update & password update
  const profRes = await request(app)
    .patch('/api/auth/profile')
    .set('Cookie', cust1Cookie)
    .send({ shippingAddress: '123 Nile Street', city: 'Cairo', country: 'Egypt' });
  assert.equal(profRes.status, 200);
  assert.equal(profRes.body.user.customerProfile.city, 'Cairo');

  const pwRes = await request(app)
    .patch('/api/auth/password')
    .set('Cookie', cust1Cookie)
    .send({ currentPassword: 'Password123!', newPassword: 'NewPassword456!' });
  assert.equal(pwRes.status, 200);

  const relogin = await request(app)
    .post('/api/auth/login')
    .send({ email: c1Email, password: 'NewPassword456!' });
  assert.equal(relogin.status, 200);
  cust1Cookie = relogin.headers['set-cookie'][0];

  // Create INVENTORY_MANAGER staff user and verify RBAC isolation
  const imEmail = `invmgr_${runId}@z7factory.com`;
  const createIm = await request(app)
    .post('/api/users')
    .set('Cookie', adminCookie)
    .send({
      fullName: 'Warehouse Lead',
      email: imEmail,
      password: 'StaffPassword123!',
      roleCode: 'INVENTORY_MANAGER',
    });
  assert.equal(createIm.status, 201);

  const imLogin = await request(app)
    .post('/api/auth/admin/login')
    .send({ email: imEmail, password: 'StaffPassword123!' });
  assert.equal(imLogin.status, 200);
  invMgrCookie = imLogin.headers['set-cookie'][0];

  const imCanInv = await request(app).get('/api/inventory').set('Cookie', invMgrCookie);
  assert.equal(imCanInv.status, 200);

  const imCannotUsers = await request(app).get('/api/users').set('Cookie', invMgrCookie);
  assert.equal(imCannotUsers.status, 403);
});

test('E2E 2: Finished-product lifecycle, stock movements, concurrent checkout protection, cancel & return', async () => {
  // Fetch categories
  const catRes = await request(app).get('/api/products/categories');
  assert.equal(catRes.status, 200);
  const categoryId = catRes.body.categories[0].id;

  // Admin creates product with variant (initialStock = 10)
  const skuPrefix = `Z7T-${runId.slice(-4).toUpperCase()}`;
  const prodRes = await request(app)
    .post('/api/products')
    .set('Cookie', adminCookie)
    .send({
      name: `E2E Test Jacket ${runId}`,
      skuPrefix,
      description: 'Heavyweight cotton twill test jacket for E2E verification.',
      categoryId,
      material: '100% Cotton Twill',
      baseCostPrice: 30,
      baseSellingPrice: 80,
      variants: [
        {
          sku: `${skuPrefix}-L-BLK`,
          size: 'L',
          color: 'Black',
          costPrice: 30,
          sellingPrice: 80,
          initialStock: 10,
          minStockLevel: 5,
          maxStockLevel: 100,
        },
      ],
    });
  assert.equal(prodRes.status, 201, JSON.stringify(prodRes.body));
  assert.ok(prodRes.body.product.id);
  createdVariantId = prodRes.body.product.variants[0].id;
  createdInventoryId = prodRes.body.product.variants[0].inventory.id;

  // STOCK_IN +5 -> current=15, reserved=0, available=15
  const moveRes = await request(app)
    .post(`/api/inventory/${createdInventoryId}/movements`)
    .set('Cookie', invMgrCookie)
    .send({ type: 'STOCK_IN', quantity: 5, reason: 'E2E batch received' });
  assert.equal(moveRes.status, 201);
  assert.equal(moveRes.body.inventory.currentStock, 15);
  assert.equal(moveRes.body.inventory.availableStock, 15);

  // Customer 1 places order for 6 units -> reserved=6, available=9
  const ord1Res = await request(app)
    .post('/api/orders')
    .set('Cookie', cust1Cookie)
    .send({
      items: [{ variantId: createdVariantId, quantity: 6 }],
      shippingName: 'Customer One',
      shippingEmail: `cust1_${runId}@example.com`,
      shippingPhone: '+201001112222',
      shippingAddress: '123 Nile Street, Cairo',
      paymentMethod: 'CASH_ON_DELIVERY',
    });
  assert.equal(ord1Res.status, 201);
  order1Id = ord1Res.body.order.id;
  order1Number = ord1Res.body.order.orderNumber;

  // Customer 2 isolation: cannot view or track Customer 1's order
  const iso1 = await request(app).get(`/api/orders/${order1Id}`).set('Cookie', cust2Cookie);
  assert.equal(iso1.status, 403);
  const iso2 = await request(app).get(`/api/orders/track/${order1Number}`).set('Cookie', cust2Cookie);
  assert.equal(iso2.status, 403);

  // Concurrent race test: 2 simultaneous orders each asking for 6 units (only 9 available!)
  const concurrentPayload = {
    items: [{ variantId: createdVariantId, quantity: 6 }],
    shippingName: 'Customer Two',
    shippingEmail: `cust2_${runId}@example.com`,
    shippingPhone: '+201009998888',
    shippingAddress: '45 Zamalek Ave, Cairo',
    paymentMethod: 'BANK_TRANSFER',
  };
  const [rA, rB] = await Promise.all([
    request(app).post('/api/orders').set('Cookie', cust2Cookie).send(concurrentPayload),
    request(app).post('/api/orders').set('Cookie', cust2Cookie).send(concurrentPayload),
  ]);
  const statuses = [rA.status, rB.status].sort();
  assert.deepEqual(statuses, [201, 409], `Expected [201, 409] under concurrent oversell, got ${JSON.stringify(statuses)}`);
  order2Id = rA.status === 201 ? rA.body.order.id : rB.body.order.id;

  // Verify stock: current=15, reserved=12, available=3 (no oversell!)
  const invAfterConcurrent = await prisma.inventory.findUnique({ where: { id: createdInventoryId } });
  assert.equal(invAfterConcurrent.currentStock, 15);
  assert.equal(invAfterConcurrent.reservedStock, 12);

  // Customer 2 cancels order2 -> reserved=6, available=9
  const cancelRes = await request(app)
    .post(`/api/orders/${order2Id}/cancel`)
    .set('Cookie', cust2Cookie)
    .send({ reason: 'Changed mind' });
  assert.equal(cancelRes.status, 200);
  assert.equal(cancelRes.body.order.status, 'CANCELLED');

  const invAfterCancel = await prisma.inventory.findUnique({ where: { id: createdInventoryId } });
  assert.equal(invAfterCancel.currentStock, 15);
  assert.equal(invAfterCancel.reservedStock, 6);

  // Admin advances Order 1: CONFIRMED -> PROCESSING -> QUALITY_CHECK
  for (const st of ['CONFIRMED', 'PROCESSING', 'QUALITY_CHECK']) {
    const stRes = await request(app)
      .patch(`/api/orders/${order1Id}/status`)
      .set('Cookie', adminCookie)
      .send({ status: st });
    assert.equal(stRes.status, 200);
  }

  // Record PASSED QC for Order 1 -> auto-advances order to READY_FOR_DELIVERY
  const qcRes = await request(app)
    .post('/api/quality')
    .set('Cookie', adminCookie)
    .send({
      orderId: order1Id,
      batchCode: `ORD-QC-${runId}`,
      productName: `E2E Test Jacket ${runId}`,
      inspectedQuantity: 6,
      passedQuantity: 6,
      defectQuantity: 0,
      outcome: 'PASSED',
    });
  assert.equal(qcRes.status, 201);

  const ordAfterQc = await request(app).get(`/api/orders/${order1Id}`).set('Cookie', adminCookie);
  assert.equal(ordAfterQc.body.order.status, 'READY_FOR_DELIVERY');

  // Create Delivery -> DISPATCHED (deducts currentStock & reservedStock once) -> DELIVERED (must NOT double-deduct)
  const dlvRes = await request(app)
    .post('/api/deliveries')
    .set('Cookie', adminCookie)
    .send({
      orderId: order1Id,
      recipientName: 'Customer One',
      recipientPhone: '+201001112222',
      shippingAddress: '123 Nile Street, Cairo',
      deliveryMethod: 'Factory Fleet',
      trackingNumber: `TRK-${runId}`,
    });
  assert.equal(dlvRes.status, 201);
  const deliveryId = dlvRes.body.delivery.id;

  const dispRes = await request(app)
    .patch(`/api/deliveries/${deliveryId}`)
    .set('Cookie', adminCookie)
    .send({ status: 'DISPATCHED' });
  assert.equal(dispRes.status, 200);

  const invAfterDispatch = await prisma.inventory.findUnique({ where: { id: createdInventoryId } });
  assert.equal(invAfterDispatch.currentStock, 9);
  assert.equal(invAfterDispatch.reservedStock, 0);

  const delivRes = await request(app)
    .patch(`/api/deliveries/${deliveryId}`)
    .set('Cookie', adminCookie)
    .send({ status: 'DELIVERED' });
  assert.equal(delivRes.status, 200);

  const invAfterDelivered = await prisma.inventory.findUnique({ where: { id: createdInventoryId } });
  assert.equal(invAfterDelivered.currentStock, 9, 'Stock must not be double-deducted on DELIVERED');
  assert.equal(invAfterDelivered.reservedStock, 0);

  // Return workflow -> restocks +6 back to 15
  const retRes = await request(app)
    .patch(`/api/orders/${order1Id}/status`)
    .set('Cookie', adminCookie)
    .send({ status: 'RETURNED', note: 'Size exchange return' });
  assert.equal(retRes.status, 200);

  const invAfterReturn = await prisma.inventory.findUnique({ where: { id: createdInventoryId } });
  assert.equal(invAfterReturn.currentStock, 15);
  assert.equal(invAfterReturn.reservedStock, 0);
});

test('E2E 3: Custom manufacturing -> quotation -> approval -> production -> QC gate -> delivery', async () => {
  // Customer submits custom request
  const reqRes = await request(app)
    .post('/api/manufacturing')
    .set('Cookie', cust1Cookie)
    .send({
      productType: 'Custom Selvedge Work Jacket',
      designDescription: 'Boxy cropped fit with brass hardware and custom embroidered chest emblem.',
      fabricPreference: '14oz Indigo Selvedge Denim',
      sizes: 'S, M, L, XL',
      colors: 'Raw Indigo',
      requestedQuantity: 120,
    });
  assert.equal(reqRes.status, 201);
  mfgReqId = reqRes.body.request.id;

  // Admin sends quotation
  const qRes = await request(app)
    .post(`/api/manufacturing/${mfgReqId}/quotations`)
    .set('Cookie', adminCookie)
    .send({
      unitCost: 35,
      estimatedDays: 18,
      breakdownNotes: 'Includes fabric sourcing, pattern grading, and AQL 1.5 inspection.',
    });
  assert.equal(qRes.status, 201);
  quotationId = qRes.body.quotation.id;
  assert.equal(Number(qRes.body.quotation.totalEstimatedCost), 4200);

  // Customer approves quotation
  const approveRes = await request(app)
    .post(`/api/manufacturing/${mfgReqId}/quotations/${quotationId}/respond`)
    .set('Cookie', cust1Cookie)
    .send({ action: 'ACCEPT', comment: 'Approved!' });
  assert.equal(approveRes.status, 200);
  assert.equal(approveRes.body.request.status, 'APPROVED');

  // Admin converts approved request into Production Order
  const prodRes = await request(app)
    .post(`/api/manufacturing/${mfgReqId}/convert-to-production`)
    .set('Cookie', adminCookie)
    .send({ priority: 'HIGH' });
  assert.equal(prodRes.status, 201);
  prodOrderId = prodRes.body.productionOrder.id;

  // Add material record
  const matRes = await request(app)
    .post(`/api/production/${prodOrderId}/materials`)
    .set('Cookie', adminCookie)
    .send({ materialName: '14oz Selvedge Denim', unit: 'meters', requiredQty: 260, consumedQty: 255, unitCost: 8.5 });
  assert.equal(matRes.status, 201);

  // Attempt to mark COMPLETED without PASSED QC -> MUST fail with 400
  const blockedComplete = await request(app)
    .patch(`/api/production/${prodOrderId}`)
    .set('Cookie', adminCookie)
    .send({ currentStage: 'COMPLETED', completedQuantity: 120 });
  assert.equal(blockedComplete.status, 400);

  // Record PASSED QC inspection for production order
  const prodQc = await request(app)
    .post('/api/quality')
    .set('Cookie', adminCookie)
    .send({
      productionOrderId: prodOrderId,
      batchCode: `MFG-BATCH-${runId}`,
      productName: 'Custom Selvedge Work Jacket',
      inspectedQuantity: 120,
      passedQuantity: 120,
      defectQuantity: 0,
      outcome: 'PASSED',
    });
  assert.equal(prodQc.status, 201);

  // Now COMPLETED succeeds
  const doneProd = await request(app)
    .patch(`/api/production/${prodOrderId}`)
    .set('Cookie', adminCookie)
    .send({ currentStage: 'COMPLETED', completedQuantity: 120 });
  assert.equal(doneProd.status, 200);
  assert.equal(doneProd.body.productionOrder.status, 'COMPLETED');

  // Deliver custom production order -> manufacturing request moves to DELIVERED
  const mfgDlv = await request(app)
    .post('/api/deliveries')
    .set('Cookie', adminCookie)
    .send({
      productionOrderId: prodOrderId,
      recipientName: 'Customer One',
      recipientPhone: '+201001112222',
      shippingAddress: '123 Nile Street, Cairo',
    });
  assert.equal(mfgDlv.status, 201);

  const mfgDelivered = await request(app)
    .patch(`/api/deliveries/${mfgDlv.body.delivery.id}`)
    .set('Cookie', adminCookie)
    .send({ status: 'DELIVERED' });
  assert.equal(mfgDelivered.status, 200);

  const finalMfg = await prisma.manufacturingRequest.findUnique({ where: { id: mfgReqId } });
  assert.equal(finalMfg.status, 'DELIVERED');
});

test('E2E 4: Dashboard KPIs, Analytics, CSV Export, Messages, Content & Notifications', async () => {
  const dash = await request(app).get('/api/reports/dashboard').set('Cookie', adminCookie);
  assert.equal(dash.status, 200);
  assert.ok(dash.body.metrics.totalProducts >= 29);
  assert.ok(dash.body.metrics.totalInventoryUnits > 0);

  const analytics = await request(app).get('/api/reports/analytics').set('Cookie', adminCookie);
  assert.equal(analytics.status, 200);
  assert.ok(analytics.body.formulas.availableStock);

  const csvRes = await request(app).get('/api/reports/export?type=inventory').set('Cookie', adminCookie);
  assert.equal(csvRes.status, 200);
  assert.ok(csvRes.headers['content-type'].includes('text/csv'));
  assert.ok(csvRes.text.includes('SKU,Product,Category'));

  const msgCreate = await request(app).post('/api/content/messages').send({
    name: 'Brand Buyer',
    email: 'buyer@brand.com',
    service: 'Custom Production',
    message: 'Interested in 500 denim jackets for Q4 collection.',
  });
  assert.equal(msgCreate.status, 201);

  const servicesRes = await request(app).get('/api/content/services');
  assert.equal(servicesRes.status, 200);
  assert.ok(servicesRes.body.services.length >= 6);

  const blogRes = await request(app).get('/api/content/blog');
  assert.equal(blogRes.status, 200);
  assert.ok(blogRes.body.posts.length >= 6);

  const notifRes = await request(app).get('/api/notifications').set('Cookie', adminCookie);
  assert.equal(notifRes.status, 200);
  assert.ok(notifRes.body.notifications.length > 0);
});

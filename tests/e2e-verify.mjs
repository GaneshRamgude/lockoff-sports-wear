import assert from 'node:assert/strict';

const BASE = process.env.TEST_BASE_URL || 'http://127.0.0.1:3055';

function extractCookies(res) {
  const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  return raw.map((c) => c.split(';')[0]).join('; ');
}

function mergeCookies(existing, next) {
  const map = new Map();
  for (const part of `${existing}; ${next}`.split(';')) {
    const trimmed = part.trim();
    if (!trimmed || !trimmed.includes('=')) continue;
    const idx = trimmed.indexOf('=');
    map.set(trimmed.slice(0, idx), trimmed.slice(idx + 1));
  }
  return Array.from(map.entries()).map(([k, v]) => `${k}=${v}`).join('; ');
}

async function run() {
  // 1. Homepage & Health
  const homeRes = await fetch(`${BASE}/`);
  assert.equal(homeRes.status, 200);
  const homeHtml = await homeRes.text();
  assert.ok(homeHtml.includes('LOCK IN. STAND OUT.'), 'Homepage missing tagline');
  assert.ok(homeHtml.includes('/assets/lockoff-logo.png'), 'Homepage missing original presentation logo');

  const healthRes = await fetch(`${BASE}/api/health`);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.ok, true);

  // 2. Seeded 6 Products & 0 Stock Rule
  const prodRes = await fetch(`${BASE}/api/products`);
  assert.equal(prodRes.status, 200);
  const { products } = await prodRes.json();
  assert.equal(products.length, 6, 'Expected 6 illustrative products from presentation p.9');
  for (const p of products) {
    assert.equal(p.totalStock, 0, `${p.name} should start with 0 unknown stock`);
    assert.equal(p.specsVerified, false, `${p.name} unverified specs should start in draft`);
  }

  // 3. Unauthorized Admin Rejection
  const unauthAdmin = await fetch(`${BASE}/api/admin/overview`);
  assert.equal(unauthAdmin.status, 403);

  // 4. Stock Oversell Prevention on 0-stock variant
  const firstVariantId = products[0].variants[0].id;
  const zeroCartRes = await fetch(`${BASE}/api/cart`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ variantId: firstVariantId, quantity: 1 }),
  });
  assert.equal(zeroCartRes.status, 409);

  // 5. Indian PIN lookup
  const pinRes = await fetch(`${BASE}/api/pin-lookup?pin=400053`);
  assert.equal(pinRes.status, 200);
  const pinData = await pinRes.json();
  assert.equal(pinData.city, 'Mumbai');
  assert.equal(pinData.stateUt, 'Maharashtra');

  // 6. Customer Registration + Persistence
  const uniqueEmail = `e2e_${Date.now()}@lockoff.in`;
  const uniqueMobile = `9820${Math.floor(100000 + Math.random() * 899999)}`;
  const regRes = await fetch(`${BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Riya Sharma',
      email: uniqueEmail,
      mobile: uniqueMobile,
      password: 'TestPassword@123',
      confirmPassword: 'TestPassword@123',
      termsAccepted: true,
      privacyAccepted: true,
      skipAddress: true,
    }),
  });
  assert.equal(regRes.status, 201);
  let custCookie = extractCookies(regRes);

  const meRes = await fetch(`${BASE}/api/auth/me`, { headers: { Cookie: custCookie } });
  const meData = await meRes.json();
  assert.equal(meData.user.email, uniqueEmail);

  // 7. Admin Login + Mandatory MFA Enforcement
  const admLoginRes = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: 'password', email: 'admin@lockoff.in', password: 'LockoffAdmin@2026' }),
  });
  assert.equal(admLoginRes.status, 200);
  const admLoginJson = await admLoginRes.json();
  assert.equal(admLoginJson.mfaRequired, true);
  let admCookie = extractCookies(admLoginRes);

  // Before MFA, admin endpoints must still reject
  const preMfaOverview = await fetch(`${BASE}/api/admin/overview`, { headers: { Cookie: admCookie } });
  assert.equal(preMfaOverview.status, 403);

  const mfaRes = await fetch(`${BASE}/api/auth/mfa`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: admCookie },
    body: JSON.stringify({ code: '123456' }),
  });
  assert.equal(mfaRes.status, 200);

  const postMfaOverview = await fetch(`${BASE}/api/admin/overview`, { headers: { Cookie: admCookie } });
  assert.equal(postMfaOverview.status, 200);

  // 8. Admin restocks 2 units -> Customer buys 2 -> Idempotency & No Oversell
  const invRes = await fetch(`${BASE}/api/admin/inventory`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: admCookie },
    body: JSON.stringify({ variantId: firstVariantId, delta: 2, reason: 'RESTOCK', note: 'E2E test stock' }),
  });
  assert.equal(invRes.status, 200);

  const addRes = await fetch(`${BASE}/api/cart`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: custCookie },
    body: JSON.stringify({ variantId: firstVariantId, quantity: 2 }),
  });
  assert.equal(addRes.status, 200);
  custCookie = mergeCookies(custCookie, extractCookies(addRes));

  // Oversell attempt (+1 more when only 2 exist) -> 409
  const oversellRes = await fetch(`${BASE}/api/cart`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: custCookie },
    body: JSON.stringify({ variantId: firstVariantId, quantity: 1 }),
  });
  assert.equal(oversellRes.status, 409);

  // Checkout with idempotency key
  const idemKey = `e2e_idem_${Date.now()}`;
  const orderPayload = {
    idempotencyKey: idemKey,
    paymentMethod: 'RAZORPAY',
    shippingAddress: {
      recipientName: 'Riya Sharma',
      deliveryContact: uniqueMobile,
      flatHouse: '12A',
      streetRoad: 'Link Road',
      locality: 'Andheri West',
      city: 'Mumbai',
      stateUt: 'Maharashtra',
      pinCode: '400053',
      addressType: 'HOME',
    },
    sameAsShipping: true,
  };

  const ord1 = await fetch(`${BASE}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: custCookie },
    body: JSON.stringify(orderPayload),
  });
  assert.equal(ord1.status, 201);
  const ord1Json = await ord1.json();

  // Duplicate submission with same idempotencyKey must NOT create a second order
  const ord2 = await fetch(`${BASE}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: custCookie },
    body: JSON.stringify(orderPayload),
  });
  assert.equal(ord2.status, 200);
  const ord2Json = await ord2.json();
  assert.equal(ord2Json.deduplicated, true);
  assert.equal(ord2Json.order.id, ord1Json.order.id);

  // Verify payment
  const payRes = await fetch(`${BASE}/api/payments/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderId: ord1Json.order.id,
      gatewayPaymentId: `pay_e2e_${Date.now()}`,
      simulateOutcome: 'SUCCESS',
    }),
  });
  assert.equal(payRes.status, 200);
  const payJson = await payRes.json();
  assert.equal(payJson.order.status, 'PAYMENT_VERIFIED');

  console.log('ALL E2E CHECKS PASSED:', {
    orderNumber: ord1Json.order.orderNumber,
    totalInr: ord1Json.order.totalInr,
  });
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

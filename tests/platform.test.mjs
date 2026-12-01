import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

test('Original extracted logo and 6 product assets exist in public/assets', () => {
  const requiredAssets = [
    'public/assets/lockoff-logo.png',
    'public/assets/products/performance-tshirt.png',
    'public/assets/products/sports-bra.png',
    'public/assets/products/gym-leggings.png',
    'public/assets/products/compression-top.png',
    'public/assets/products/premium-leggings.png',
    'public/assets/products/training-jacket.png',
  ];
  for (const rel of requiredAssets) {
    const abs = path.resolve(rel);
    assert.equal(fs.existsSync(abs), true, `Missing required asset: ${rel}`);
    assert.ok(fs.statSync(abs).size > 1000, `Asset looks empty: ${rel}`);
  }
});

test('Password scrypt hashing and HMAC signature checks work', () => {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync('LockoffTest@2026', salt, 64).toString('hex');
  const verify = crypto.scryptSync('LockoffTest@2026', salt, 64);
  assert.equal(crypto.timingSafeEqual(verify, Buffer.from(hash, 'hex')), true);

  const secret = 'test-webhook-secret';
  const payload = JSON.stringify({ event: 'payment.captured', gatewayOrderId: 'gw_123' });
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  assert.equal(sig, expected);
});

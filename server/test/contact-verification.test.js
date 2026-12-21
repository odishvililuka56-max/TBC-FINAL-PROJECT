import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createContactVerificationCode,
  hashContactVerificationCode,
  maskContactDestination,
} from '../src/utils/contactVerification.js';

test('verification codes are six-digit numeric values', () => {
  const code = createContactVerificationCode();
  assert.match(code, /^\d{6}$/);
  assert.ok(Number(code) >= 100000 && Number(code) <= 999999);
});

test('verification code hashes are keyed and contact destinations are masked', () => {
  const originalSecret = process.env.JWT_SECRET;
  try {
    process.env.JWT_SECRET = 'test-secret';
    const hash = hashContactVerificationCode('123456');
    assert.equal(hashContactVerificationCode('123456'), hash);
    assert.notEqual(hashContactVerificationCode('654321'), hash);
    assert.equal(maskContactDestination('email', 'luka@example.com'), 'l***@example.com');
    assert.equal(maskContactDestination('phone', '+995555123456'), '**********456');
  } finally {
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  }
});

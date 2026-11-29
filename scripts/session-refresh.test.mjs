// peekClaims / needsRefresh (src/lib/jwt-peek.ts). Run: node --test scripts/session-refresh.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { needsRefresh, peekClaims } from '../src/lib/jwt-peek.ts';

const jwt = (claims) => `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.sig`;
const NOW = Date.UTC(2026, 10, 29, 12);

test('reads the claims without verifying', () => {
  assert.deepEqual(peekClaims(jwt({ exp: 5, role: 'teacher' })), { exp: 5, role: 'teacher' });
  assert.equal(peekClaims(undefined), null);
  assert.equal(peekClaims('12|abc'), null);
  assert.equal(peekClaims('a.%%%.b'), null);
});

test('refreshes a missing, old-style or expiring access token, not a fresh one', () => {
  const at = (s) => jwt({ exp: NOW / 1000 + s });
  assert.equal(needsRefresh(at(600), NOW), false);
  assert.equal(needsRefresh(at(61), NOW), false);
  assert.equal(needsRefresh(at(59), NOW), true); // within a minute of expiry
  assert.equal(needsRefresh(at(-10), NOW), true);
  assert.equal(needsRefresh(undefined, NOW), true);
  assert.equal(needsRefresh('12|old-long-lived-token', NOW), true);
});

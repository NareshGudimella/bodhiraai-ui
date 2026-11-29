// featureMatrix / yearlySavingPct (src/lib/plan-savings.ts). Run: node --test scripts/plan-savings.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { featureMatrix, yearlySavingPct } from '../src/lib/plan-savings.ts';

test('"Everything in Basic" inherits Basic\'s lines and is not a row', () => {
  const m = featureMatrix([
    { name: 'Individual Basic', features: ['Lessons', 'Tests'] },
    { name: 'Individual Premium', features: ['Everything in Basic', 'AI tutor'] },
  ]);
  assert.deepEqual(m, [
    { feature: 'Lessons', has: [true, true] },
    { feature: 'Tests', has: [true, true] },
    { feature: 'AI tutor', has: [false, true] },
  ]);
});

test('unknown parents stay as plain rows; cycles and empty features are safe', () => {
  const m = featureMatrix([
    { name: 'A', features: ['Everything in B'] },
    { name: 'B', features: ['Everything in A', 'x'] },
    { name: 'C', features: null },
    { name: 'D', features: ['Everything in Gold'] },
  ]);
  assert.deepEqual(m.find((r) => r.feature === 'x').has, [true, true, false, false]);
  assert.deepEqual(m.find((r) => r.feature === 'Everything in Gold').has, [false, false, false, true]);
});

test('yearly saving', () => {
  assert.equal(yearlySavingPct({ monthly_price: 299, yearly_price: 2499 }), 30);
  assert.equal(yearlySavingPct({ monthly_price: 0, yearly_price: 0 }), 0);
});

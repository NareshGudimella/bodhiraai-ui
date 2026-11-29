// smoothPath (src/components/charts/scale.ts). Run: node --test scripts/chart-scale.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { niceMax, smoothPath } from '../src/components/charts/scale.ts';

const ys = (d) => [...d.matchAll(/-?\d+(?:\.\d+)?/g)].map(Number).filter((_, i) => i % 2 === 1);

test('a single spike stays within its neighbours (no dip below the baseline, no overshoot)', () => {
  // y grows downwards: baseline 100, spike up to 20
  const pts = [[0, 100], [10, 100], [20, 20], [30, 100], [40, 100]];
  const all = ys(smoothPath(pts));
  assert.ok(Math.max(...all) <= 100, 'never below the baseline');
  assert.ok(Math.min(...all) >= 20, 'never above the peak');
});

test('short and empty series', () => {
  assert.equal(smoothPath([]), '');
  assert.equal(smoothPath([[0, 5], [10, 7]]), 'M0.0 5.0 L10.0 7.0');
});

test('niceMax keeps 100 at 100, uses whole steps, and stays above the data', () => {
  assert.deepEqual(niceMax(100), { max: 100, step: 50 });
  assert.deepEqual(niceMax(2), { max: 2, step: 1 });
  assert.deepEqual(niceMax(0), { max: 1, step: 1 });
  for (const v of [3, 7, 42, 99, 101, 950, 12345]) {
    const { max, step } = niceMax(v);
    assert.ok(max >= v && Number.isInteger(step) && Number.isInteger(max / step), `${v} -> ${max}/${step}`);
  }
});

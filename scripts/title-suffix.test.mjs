// withTitleSuffix (src/lib/title-suffix.ts). Run: node --test scripts/title-suffix.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withTitleSuffix } from '../src/lib/title-suffix.ts';

test('replaces the brand ending', () => {
  assert.equal(withTitleSuffix('FAQ · Bodhira.ai', 'Bodhira.ai', '| Bodhira AI'), 'FAQ | Bodhira AI');
  assert.equal(withTitleSuffix('Blog — Bodhira AI', 'Bodhira AI', '· Learn'), 'Blog · Learn');
  assert.equal(withTitleSuffix('Fees (2026) — A.B (Pvt)', 'A.B (Pvt)', '| X'), 'Fees (2026) | X');
});

test('leaves other titles, and an empty suffix', () => {
  assert.equal(withTitleSuffix('Bodhira.ai — Modern Digital Learning for Schools', 'Bodhira.ai', '| X'), 'Bodhira.ai — Modern Digital Learning for Schools');
  assert.equal(withTitleSuffix('Contact Bodhira.ai · Bring It to Your School', 'Bodhira.ai', '| X'), 'Contact Bodhira.ai · Bring It to Your School');
  assert.equal(withTitleSuffix('FAQ · Bodhira.ai', 'Bodhira.ai', '   '), 'FAQ · Bodhira.ai');
});

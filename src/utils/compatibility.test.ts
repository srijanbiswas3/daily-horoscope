import assert from 'node:assert/strict';
import test from 'node:test';
import { getMulankCompatibility, getSignCompatibility } from './compatibility';

test('getSignCompatibility returns 6 distinct clamped bondScores', () => {
  const result = getSignCompatibility('aries', 'leo', undefined, undefined, 'en');
  assert.equal(result.bondScores.length, 6);
  assert.deepEqual(
    result.bondScores.map((b) => b.key),
    ['lovers', 'friends', 'family', 'boss', 'colleague', 'business']
  );
  for (const bond of result.bondScores) {
    assert.ok(bond.score >= 48 && bond.score <= 99, `out of bounds: ${bond.score}`);
    assert.ok(bond.label.length > 0);
  }
  const uniqueScores = new Set(result.bondScores.map((b) => b.score));
  assert.ok(uniqueScores.size >= 4, 'expected distinct scores across bond types');
});

test('getMulankCompatibility returns localized 6 bondScores', () => {
  const hi = getMulankCompatibility(1, 3, undefined, undefined, 'vedic', 'hi');
  assert.equal(hi.bondScores.length, 6);
  assert.equal(hi.bondScores[0].label, 'पार्टनर / प्रेमी');
  assert.equal(hi.bondScores[1].label, 'दोस्ती');
  assert.equal(hi.bondScores[3].label, 'बॉस / करियर');
  assert.equal(hi.bondScores[4].label, 'सहकर्मी');
});

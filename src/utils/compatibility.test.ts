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
    assert.ok(bond.score >= 20 && bond.score <= 100, `out of bounds: ${bond.score}`);
    assert.ok(bond.label.length > 0);
  }
  const uniqueScores = new Set(result.bondScores.map((b) => b.score));
  assert.ok(uniqueScores.size >= 4, 'expected distinct scores across bond types');
});

test('compatibility spans realistic 20-100 range across aspects and is symmetric', () => {
  const trine = getSignCompatibility('aries', 'leo');
  const opposition = getSignCompatibility('aries', 'libra');
  const square = getSignCompatibility('aries', 'cancer');
  const shadashtaka = getSignCompatibility('aries', 'scorpio');
  const reverse = getSignCompatibility('scorpio', 'aries');

  assert.equal(shadashtaka.score, reverse.score);
  assert.ok(trine.score >= 78 && trine.score <= 100, `expected high trine: ${trine.score}`);
  assert.ok(opposition.score < trine.score, 'opposition should carry more friction than trine');
  assert.ok(square.score < opposition.score, 'square should score lower than opposition');
  assert.ok(shadashtaka.score <= 40, `expected low 6/8 Shadashtaka score: ${shadashtaka.score}`);
  assert.ok(shadashtaka.score >= 20, `score floor is 20: ${shadashtaka.score}`);

  const mulankFriend = getMulankCompatibility(1, 3);
  const mulankEnemy = getMulankCompatibility(1, 8);
  assert.ok(mulankFriend.score >= 78, `expected high Mitra Mulank: ${mulankFriend.score}`);
  assert.ok(mulankEnemy.score <= 40, `expected low Shatru Mulank: ${mulankEnemy.score}`);
  assert.ok(mulankEnemy.score >= 20, `Mulank floor is 20: ${mulankEnemy.score}`);
});

test('getMulankCompatibility returns localized 6 bondScores', () => {
  const hi = getMulankCompatibility(1, 3, undefined, undefined, 'vedic', 'hi');
  assert.equal(hi.bondScores.length, 6);
  assert.equal(hi.bondScores[0].label, 'पार्टनर / प्रेमी');
  assert.equal(hi.bondScores[1].label, 'दोस्ती');
  assert.equal(hi.bondScores[3].label, 'बॉस / करियर');
  assert.equal(hi.bondScores[4].label, 'सहकर्मी');
});

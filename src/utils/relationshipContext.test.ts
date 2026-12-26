import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getContextVerdict,
  getFourDimensions,
  getScoreTier,
} from './relationshipContext';

test('getScoreTier maps scores to all 4 tiers accurately', () => {
  assert.equal(getScoreTier(85, 'en').tone, 'high');
  assert.equal(getScoreTier(68, 'en').tone, 'good');
  assert.equal(getScoreTier(49, 'en').tone, 'mixed');
  assert.equal(getScoreTier(32, 'en').tone, 'low');
});

test('getFourDimensions returns 4 clamped dimensions deterministically', () => {
  const first = getFourDimensions(72, 'aries:libra', 'love', 'en');
  const second = getFourDimensions(72, 'aries:libra', 'love', 'en');
  assert.equal(first.length, 4);
  assert.deepEqual(first, second);
  for (const d of first) {
    assert.ok(d.score >= 38 && d.score <= 99);
  }
});

test('getContextVerdict personalizes Love Ex and Marriage readings across languages', () => {
  const exEn = getContextVerdict({
    relType: 'love',
    loveStatus: 'ex',
    labelA: 'Aries',
    labelB: 'Libra',
    language: 'en',
  });
  assert.match(exEn, /ex dynamic/i);
  assert.match(exEn, /Aries/);
  assert.match(exEn, /Libra/);

  const marriageHi = getContextVerdict({
    relType: 'marriage',
    loveStatus: 'dating',
    labelA: 'Taurus',
    labelB: 'Virgo',
    language: 'hi',
  });
  assert.match(marriageHi, /विवाह/);
});

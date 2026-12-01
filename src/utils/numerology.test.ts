import assert from 'node:assert/strict';
import test from 'node:test';
import { getDestinyNumber, getLifePathNumber, reduceNumerologyNumber } from './numerology';

test('reduceNumerologyNumber preserves Master Numbers 11, 22, 33', () => {
  assert.equal(reduceNumerologyNumber(11), 11);
  assert.equal(reduceNumerologyNumber(22), 22);
  assert.equal(reduceNumerologyNumber(33), 33);
  assert.equal(reduceNumerologyNumber(29), 11);
  assert.equal(reduceNumerologyNumber(48), 3);
});

test('getLifePathNumber computes deterministic result from DOB', () => {
  // 1990-05-14 => year=19->10->1, month=5, day=5 => 1+5+5 = 11 (Master Number)
  const res = getLifePathNumber('1990-05-14');
  assert.equal(res.number, 11);
  assert.equal(res.title, 'The Intuitive');
});

test('getDestinyNumber computes Pythagorean value from name', () => {
  // "ADA" => 1 + 4 + 1 = 6
  const res = getDestinyNumber('Ada');
  assert.equal(res.number, 6);
  assert.equal(res.title, 'The Nurturer');
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildAllDivisionalCharts,
  computeVargaSignIndex,
} from './divisionalCharts';

test('computeVargaSignIndex calculates D1, D4, D7, D9, D10, D12 accurately', () => {
  // 0° Aries
  assert.equal(computeVargaSignIndex(0, 'D1'), 0);
  assert.equal(computeVargaSignIndex(0, 'D4'), 0);
  assert.equal(computeVargaSignIndex(0, 'D7'), 0);
  assert.equal(computeVargaSignIndex(0, 'D9'), 0);
  assert.equal(computeVargaSignIndex(0, 'D10'), 0);
  assert.equal(computeVargaSignIndex(0, 'D12'), 0);

  // D4: 10° Aries (part 1 -> 4th sign = Cancer(3))
  assert.equal(computeVargaSignIndex(10, 'D4'), 3);
  // D4: 25° Aries (part 3 -> 10th sign = Capricorn(9))
  assert.equal(computeVargaSignIndex(25, 'D4'), 9);

  // D9 (Navamsa): 0° Taurus (Earth sign starts Capricorn(9))
  assert.equal(computeVargaSignIndex(30, 'D9'), 9);
  // D9: 0° Gemini (Air sign starts Libra(6))
  assert.equal(computeVargaSignIndex(60, 'D9'), 6);
  // D9: 0° Cancer (Water sign starts Cancer(3))
  assert.equal(computeVargaSignIndex(90, 'D9'), 3);

  // D7: 1° Taurus (even sign starts 7th from Taurus = Scorpio(7))
  assert.equal(computeVargaSignIndex(31, 'D7'), 7);

  // D10: 1° Taurus (even sign starts 9th from Taurus = Capricorn(9))
  assert.equal(computeVargaSignIndex(31, 'D10'), 9);
  // D10: 6° Aries (odd sign part 2 -> Gemini(2))
  assert.equal(computeVargaSignIndex(6, 'D10'), 2);

  // D12: 5° Aries (part 2 -> Gemini(2))
  assert.equal(computeVargaSignIndex(5, 'D12'), 2);
});

test('buildAllDivisionalCharts returns 12 houses for all 6 varga charts with Moon in H1', () => {
  const charts = buildAllDivisionalCharts({
    moon: { longitude: 35 }, // Taurus
    sun: { longitude: 260 }, // Sagittarius
    mars: { longitude: 120, retrograde: true }, // Leo
  });
  for (const id of ['D1', 'D4', 'D7', 'D9', 'D10', 'D12'] as const) {
    assert.equal(charts[id].length, 12);
    assert.ok(charts[id][0].planets.includes('Mo'), `${id} should place Moon in House 1`);
  }
  const marsFound = charts.D1.some((h) => h.planets.includes('Ma(R)'));
  assert.equal(marsFound, true);
});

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

test('buildAllDivisionalCharts anchors D1 to Lagna with Rashi numbers 1-12 (Sneha chart)', () => {
  // Sneha: 3 Jan 1994, 9:54 AM IST, Kolkata -> Lagna Aquarius (11) ~18°59' = 318.98°
  const charts = buildAllDivisionalCharts(
    {
      moon: { longitude: 145.0 }, // Leo (5) 25°
      saturn: { longitude: 303.43 }, // Aquarius (11) 3°26'
      ketu: { longitude: 37.2 }, // Taurus (2) 7°12'
      rahu: { longitude: 217.2 }, // Scorpio (8) 7°12'
      jupiter: { longitude: 196.32 }, // Libra (7) 16°19'
      sun: { longitude: 258.78 }, // Sagittarius (9) 18°47'
    },
    318.98 // Aquarius Lagna
  );
  assert.equal(charts.D1[0].sign, 'Aquarius');
  assert.equal(charts.D1[0].rashiNumber, 11);
  assert.ok(charts.D1[0].planets.includes('Lg'));
  assert.ok(charts.D1[0].planets.includes('Sa'));
  assert.equal(charts.D1[3].sign, 'Taurus'); // H4
  assert.equal(charts.D1[3].rashiNumber, 2);
  assert.ok(charts.D1[3].planets.includes('Ke'));
  assert.equal(charts.D1[6].sign, 'Leo'); // H7
  assert.equal(charts.D1[6].rashiNumber, 5);
  assert.ok(charts.D1[6].planets.includes('Mo'));
  assert.equal(charts.D1[8].sign, 'Libra'); // H9
  assert.ok(charts.D1[8].planets.includes('Ju'));
  assert.equal(charts.D1[9].sign, 'Scorpio'); // H10
  assert.ok(charts.D1[9].planets.includes('Ra'));
  assert.equal(charts.D1[10].sign, 'Sagittarius'); // H11
  assert.ok(charts.D1[10].planets.includes('Su'));
});

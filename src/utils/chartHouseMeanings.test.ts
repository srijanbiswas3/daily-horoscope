import assert from 'node:assert/strict';
import test from 'node:test';
import { getHouseInterpretation, HOUSE_MEANINGS } from './chartHouseMeanings';

test('HOUSE_MEANINGS covers all 12 houses cleanly', () => {
  for (let h = 1; h <= 12; h += 1) {
    const meta = HOUSE_MEANINGS[h];
    assert.ok(meta, `missing house ${h}`);
    assert.ok(meta.title.length > 0);
    assert.ok(meta.sanskrit.length > 0);
    assert.ok(meta.summary.length > 0);
  }
});

test('getHouseInterpretation detects Mercury + Jupiter conjunction and dignity accurately', () => {
  const res = getHouseInterpretation({
    houseNumber: 10,
    sign: 'Capricorn',
    planets: ['Me', 'Ju'],
    chartId: 'D1',
    system: 'vedic',
  });
  assert.equal(res.houseNumber, 10);
  assert.equal(res.sign, 'Capricorn');
  assert.equal(res.signRuler, 'Saturn');
  assert.equal(res.planets.length, 2);
  assert.equal(res.planets[0].name, 'Mercury');
  assert.equal(res.planets[1].name, 'Jupiter');
  assert.equal(res.planets[1].dignity, 'Debilitated');
  assert.equal(res.conjunctions.length, 1);
  assert.equal(res.conjunctions[0].title, 'Guru–Budha Blend');
  assert.equal(res.emptyNote, null);
});

test('getHouseInterpretation detects Exalted, Own Sign, Retrograde, and empty houses', () => {
  const exalted = getHouseInterpretation({
    houseNumber: 4,
    sign: 'Cancer',
    planets: ['Ju(R)'],
    chartId: 'D9',
    system: 'vedic',
  });
  assert.equal(exalted.planets[0].retrograde, true);
  assert.equal(exalted.planets[0].dignity, 'Exalted');
  assert.match(exalted.chartLensNote, /Navamsa/i);

  const own = getHouseInterpretation({
    houseNumber: 1,
    sign: 'Virgo',
    planets: ['Me'],
  });
  assert.equal(own.planets[0].dignity, 'Exalted');

  const saturnOwn = getHouseInterpretation({
    houseNumber: 10,
    sign: 'Capricorn',
    planets: ['Sa'],
  });
  assert.equal(saturnOwn.planets[0].dignity, 'Own Sign');

  const empty = getHouseInterpretation({
    houseNumber: 2,
    sign: 'Taurus',
    planets: [],
  });
  assert.ok(empty.emptyNote && empty.emptyNote.includes('Venus'));
});

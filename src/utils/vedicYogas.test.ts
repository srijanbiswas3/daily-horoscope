import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateAllVedicYogas } from './vedicYogas';

test('evaluateAllVedicYogas detects Sasa and Budhaditya yogas on Sneha chart', () => {
  const { yogas, activeYogaCount } = evaluateAllVedicYogas({
    natal: {
      sun: { sign: 'Sagittarius' },
      moon: { sign: 'Leo' },
      mars: { sign: 'Sagittarius' },
      mercury: { sign: 'Sagittarius' },
      jupiter: { sign: 'Libra' },
      venus: { sign: 'Sagittarius' },
      saturn: { sign: 'Aquarius' },
    },
    lagnaSign: 'Aquarius',
  });

  assert.equal(yogas.length, 10);
  const byId = Object.fromEntries(yogas.map((y) => [y.id, y.present]));
  assert.equal(byId.sasa, true); // Saturn in Aquarius in H1 from Aquarius Lagna
  assert.equal(byId.budhaditya, true); // Sun + Mercury in Sagittarius
  assert.equal(byId.gajakesari, false); // Jupiter in Libra = H3 from Leo Moon
  assert.ok(activeYogaCount >= 2);
  // Active yogas are sorted to the front
  assert.equal(yogas[0].present, true);
});

test('evaluateAllVedicYogas detects Gajakesari, Hamsa, Malavya, and Veshi', () => {
  const { yogas } = evaluateAllVedicYogas({
    natal: {
      sun: { sign: 'Aries' },
      moon: { sign: 'Cancer' },
      mars: { sign: 'Capricorn' },
      mercury: { sign: 'Taurus' },
      jupiter: { sign: 'Cancer' },
      venus: { sign: 'Libra' },
      saturn: { sign: 'Scorpio' },
    },
    lagnaSign: 'Cancer',
  });

  const byId = Object.fromEntries(yogas.map((y) => [y.id, y.present]));
  assert.equal(byId.gajakesari, true);
  assert.equal(byId.hamsa, true);
  assert.equal(byId.malavya, true);
  assert.equal(byId.ruchaka, true);
  assert.equal(byId.veshi, true); // Mercury in Taurus = H2 from Aries Sun
});

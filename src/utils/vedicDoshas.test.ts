import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateAllVedicDoshas } from './vedicDoshas';

test('evaluateAllVedicDoshas returns all 10 classical Vedic dosha checks', () => {
  const { doshas } = evaluateAllVedicDoshas({
    natal: {
      sun: { sign: 'Aries', longitude: 10 },
      moon: { sign: 'Cancer', longitude: 100 },
      mars: { sign: 'Cancer', longitude: 105 },
      mercury: { sign: 'Gemini', longitude: 75 },
      jupiter: { sign: 'Sagittarius', longitude: 250 },
      venus: { sign: 'Taurus', longitude: 45 },
      saturn: { sign: 'Aquarius', longitude: 310 },
      rahu: { sign: 'Aries', longitude: 15 },
      ketu: { sign: 'Libra', longitude: 195 },
    },
    skySaturnSign: 'Gemini', // House 12 from Cancer Moon -> Sade Sati active
  });

  assert.equal(doshas.length, 10);
  const byId = Object.fromEntries(doshas.map((d) => [d.id, d.present]));
  assert.equal(byId.mangal, true); // Mars in H1 from Moon
  assert.equal(byId.sade_sati, true); // Sky Saturn in H12 from Moon
  assert.equal(byId.pitra, true); // Sun + Rahu in Aries
  assert.equal(byId.grahan, true); // Sun + Rahu
  assert.equal(byId.kemadruma, false); // Mercury in Gemini (H12 from Cancer)
  assert.equal(byId.vish, false); // Moon Cancer vs Saturn Aquarius
});

test('evaluateAllVedicDoshas detects Kemadruma, Vish, Guru Chandal, Angarak, and Dhaiya', () => {
  const { doshas, activeDoshaCount } = evaluateAllVedicDoshas({
    natal: {
      sun: { sign: 'Leo', longitude: 130 },
      moon: { sign: 'Capricorn', longitude: 280 },
      mars: { sign: 'Aries', longitude: 12 },
      mercury: { sign: 'Leo', longitude: 135 },
      jupiter: { sign: 'Aries', longitude: 20 },
      venus: { sign: 'Virgo', longitude: 165 },
      saturn: { sign: 'Capricorn', longitude: 290 },
      rahu: { sign: 'Aries', longitude: 5 },
      ketu: { sign: 'Libra', longitude: 185 },
    },
    skySaturnSign: 'Aries', // House 4 from Capricorn Moon -> Dhaiya
  });

  const byId = Object.fromEntries(doshas.map((d) => [d.id, d.present]));
  assert.equal(byId.dhaiya, true);
  assert.equal(byId.vish, true); // Moon + Saturn in Capricorn
  assert.equal(byId.guru_chandal, true); // Jupiter + Rahu in Aries
  assert.equal(byId.angarak, true); // Mars + Rahu in Aries
  assert.equal(byId.kemadruma, true); // No Mars/Me/Ju/Ve/Sa in Sagittarius(H12) or Aquarius(H2)
  assert.ok(activeDoshaCount >= 5);
});

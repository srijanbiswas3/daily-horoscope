import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateRisingSign } from './astronomy';

test('calculateRisingSign returns Aries at Vernal Equinox sunrise on Equator (Western)', () => {
  const res = calculateRisingSign({
    dobIso: '2026-03-21',
    birthTime: '06:15',
    lat: 0,
    lng: 0,
    system: 'western',
    utcOffsetMinutes: 0,
  });
  assert.ok(res);
  assert.equal(res.sign, 'Aries');
});

test('calculateRisingSign returns Libra at Vernal Equinox sunset on Equator (Western)', () => {
  const res = calculateRisingSign({
    dobIso: '2026-03-21',
    birthTime: '18:15',
    lat: 0,
    lng: 0,
    system: 'western',
    utcOffsetMinutes: 0,
  });
  assert.ok(res);
  assert.equal(res.sign, 'Libra');
});

test('calculateRisingSign applies Lahiri ayanamsa in Vedic mode', () => {
  const western = calculateRisingSign({
    dobIso: '2026-03-21',
    birthTime: '06:15',
    lat: 0,
    lng: 0,
    system: 'western',
    utcOffsetMinutes: 0,
  });
  const vedic = calculateRisingSign({
    dobIso: '2026-03-21',
    birthTime: '06:15',
    lat: 0,
    lng: 0,
    system: 'vedic',
    utcOffsetMinutes: 0,
  });
  assert.ok(western && vedic);
  // 0° Aries minus ~24.2° Lahiri ayanamsa wraps into Pisces
  assert.equal(vedic.sign, 'Pisces');
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { getZodiacDateRange, getZodiacSignFromDob } from './zodiac';

test('getZodiacSignFromDob handles Capricorn year boundary accurately', () => {
  assert.equal(getZodiacSignFromDob('1995-12-22').id, 'capricorn');
  assert.equal(getZodiacSignFromDob('1995-12-31').id, 'capricorn');
  assert.equal(getZodiacSignFromDob('1996-01-01').id, 'capricorn');
  assert.equal(getZodiacSignFromDob('1996-01-19').id, 'capricorn');
  assert.equal(getZodiacSignFromDob('1996-01-20').id, 'aquarius');
});

test('getZodiacSignFromDob handles sign cusp transitions', () => {
  assert.equal(getZodiacSignFromDob('2000-02-18').id, 'aquarius');
  assert.equal(getZodiacSignFromDob('2000-02-19').id, 'pisces');
  assert.equal(getZodiacSignFromDob('2000-03-20').id, 'pisces');
  assert.equal(getZodiacSignFromDob('2000-03-21').id, 'aries');
  assert.equal(getZodiacSignFromDob('2000-04-19').id, 'aries');
  assert.equal(getZodiacSignFromDob('2000-04-20').id, 'taurus');
  assert.equal(getZodiacSignFromDob('2000-10-23').id, 'scorpio');
  assert.equal(getZodiacSignFromDob('2000-11-22').id, 'sagittarius');
});

test('getZodiacDateRange returns Tropical vs Sidereal Vedic ranges', () => {
  assert.equal(getZodiacDateRange('aquarius', 'western'), 'Jan 20 – Feb 18');
  assert.equal(getZodiacDateRange('aquarius', 'vedic'), 'Feb 13 – Mar 14');
  assert.equal(getZodiacDateRange('capricorn', 'western'), 'Dec 22 – Jan 19');
  assert.equal(getZodiacDateRange('capricorn', 'vedic'), 'Jan 14 – Feb 12');
});

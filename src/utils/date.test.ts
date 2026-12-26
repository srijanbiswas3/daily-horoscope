import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatHumanPeriodLabel,
  getBirthdayStats,
  isAtLeastAge,
  parseLocalIsoDate,
  toLocalIsoDate,
} from './date';

test('toLocalIsoDate and parseLocalIsoDate round-trip local dates', () => {
  const iso = '1998-06-15';
  const parsed = parseLocalIsoDate(iso);
  assert.equal(toLocalIsoDate(parsed), iso);
});

test('parseLocalIsoDate rejects invalid calendar dates', () => {
  assert.throws(() => parseLocalIsoDate('2025-02-30'));
});

test('getBirthdayStats detects birthday today and upcoming days', () => {
  const ref = new Date(2026, 10, 29); // Nov 29, 2026
  const todayStats = getBirthdayStats('1996-11-29', ref);
  assert.equal(todayStats.isBirthdayToday, true);
  assert.equal(todayStats.age, 30);
  assert.equal(todayStats.daysUntilBirthday, 0);

  const tomorrowStats = getBirthdayStats('1996-11-30', ref);
  assert.equal(tomorrowStats.isBirthdayToday, false);
  assert.equal(tomorrowStats.age, 29);
  assert.equal(tomorrowStats.daysUntilBirthday, 1);
});

test('isAtLeastAge enforces 13+ age gate accurately across exact birthday boundary', () => {
  const ref = new Date(2026, 11, 10); // Dec 10, 2026
  assert.equal(isAtLeastAge('2013-12-10', 13, ref), true);
  assert.equal(isAtLeastAge('2013-12-11', 13, ref), false);
  assert.equal(isAtLeastAge('2000-01-01', 13, ref), true);
});

test('formatHumanPeriodLabel renders distinct labels for daily, weekly, and monthly dates', () => {
  assert.equal(formatHumanPeriodLabel('2026-12-23', 'daily'), 'Wed, Dec 23');
  assert.equal(formatHumanPeriodLabel('2026-12-21', 'weekly'), 'Week of Dec 21 – Dec 27');
  assert.equal(formatHumanPeriodLabel('2026-12-01', 'monthly'), 'December 2026');
  assert.equal(formatHumanPeriodLabel('2026-12', 'monthly'), 'December 2026');
});

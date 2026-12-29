import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateKundliMatch, getKundliPersonMoon } from './kundliMatch';

test('getKundliPersonMoon returns valid sidereal Rashi, Nakshatra, and Pada', () => {
  const moon = getKundliPersonMoon('1998-05-15');
  assert.ok(moon);
  assert.ok(moon.rashiIdx >= 0 && moon.rashiIdx <= 11);
  assert.ok(moon.nakshatraIdx >= 0 && moon.nakshatraIdx <= 26);
  assert.ok(moon.pada >= 1 && moon.pada <= 4);
});

test('calculateKundliMatch sums all 8 Kootas out of 36 and detects Nadi Dosha on identical DOB', () => {
  const same = calculateKundliMatch({ dobA: '1998-05-15', dobB: '1998-05-15' });
  assert.ok(same);
  assert.equal(same.maxScore, 36);
  assert.equal(same.kootas.length, 8);
  const maxSum = same.kootas.reduce((acc, k) => acc + k.max, 0);
  assert.equal(maxSum, 36);
  const scoreSum = Number(same.kootas.reduce((acc, k) => acc + k.score, 0).toFixed(1));
  assert.equal(same.totalScore, scoreSum);
  const nadi = same.kootas.find((k) => k.key === 'nadi');
  assert.equal(nadi?.score, 0);
  assert.ok(same.doshas.some((d) => d.includes('Nadi Dosha')));
});

test('calculateKundliMatch returns valid score and percentage for distinct birthdates', () => {
  const diff = calculateKundliMatch({ dobA: '1996-02-14', dobB: '1999-08-24' });
  assert.ok(diff);
  assert.ok(diff.totalScore >= 0 && diff.totalScore <= 36);
  assert.ok(diff.percentage >= 20 && diff.percentage <= 94);
  assert.ok(diff.verdict.length > 0);
});

test('calculateKundliMatch maps Female-first + Male-second to Groom->Bride order', () => {
  const mf = calculateKundliMatch({
    dobA: '1996-02-14',
    dobB: '1999-08-24',
    genderA: 'male',
    genderB: 'female',
  });
  const fm = calculateKundliMatch({
    dobA: '1999-08-24',
    dobB: '1996-02-14',
    genderA: 'female',
    genderB: 'male',
  });
  assert.ok(mf && fm);
  assert.equal(mf.totalScore, fm.totalScore);
  assert.equal(mf.percentage, fm.percentage);
  assert.equal(fm.personA.rashi, mf.personB.rashi);
  assert.equal(fm.personB.rashi, mf.personA.rashi);
});

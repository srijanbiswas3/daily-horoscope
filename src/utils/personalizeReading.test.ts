import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractFirstName,
  getPersonalReadingLeadIn,
  personalizeReadingText,
} from './personalizeReading';

test('extractFirstName returns trimmed first name', () => {
  assert.equal(extractFirstName('  Srijan Biswas  '), 'Srijan');
  assert.equal(extractFirstName(''), '');
  assert.equal(extractFirstName(null), '');
});

test('personalizeReadingText replaces mid-sentence vocative sign with user name', () => {
  const raw =
    'With the Sun in Capricorn lighting up your 9th house, Sagittarius, today’s focus is on turning big ideas into concrete plans.';
  assert.equal(
    personalizeReadingText(raw, { userName: 'Srijan Biswas', signName: 'Sagittarius' }),
    'With the Sun in Capricorn lighting up your 9th house, Srijan, today’s focus is on turning big ideas into concrete plans.'
  );
});

test('personalizeReadingText replaces end-of-sentence vocative sign', () => {
  const raw = 'Your natural authority and drive are fully activated today, Capricorn.';
  assert.equal(
    personalizeReadingText(raw, { userName: 'Srijan', signName: 'Capricorn' }),
    'Your natural authority and drive are fully activated today, Srijan.'
  );
});

test('personalizeReadingText rewrites third-person rashi feels and weaves name into Today opener', () => {
  const raw = 'Today the Pisces rashi feels the gentle pull of Moon in your 12th house.';
  assert.equal(
    personalizeReadingText(raw, { userName: 'Sneha', signName: 'Pisces', period: 'daily' }),
    'Today, Sneha, you feel the gentle pull of Moon in your 12th house.'
  );
});

test('personalizeReadingText handles real cached Aquarius/Kumbha daily, weekly, and monthly readings consistently', () => {
  assert.equal(
    personalizeReadingText(
      'Today Aquarius, the cool Rashi energy of Kumbha aligns with Mercury’s gentle shift.',
      { userName: 'Srijan', signName: 'Aquarius', period: 'daily' }
    ),
    'Today, Srijan, the cool Rashi energy of Aquarius aligns with Mercury’s gentle shift.'
  );

  assert.equal(
    personalizeReadingText(
      'This week Aquarius, the Moon transiting your 11th house lights up friendship circles.',
      { userName: 'Srijan', signName: 'Aquarius', period: 'weekly' }
    ),
    'This week, Srijan, the Moon transiting your 11th house lights up friendship circles.'
  );

  assert.equal(
    personalizeReadingText(
      'This month the Kumbha Rashi feels a gentle push from Saturn, urging you to streamline daily routines.',
      { userName: 'Srijan', signName: 'Aquarius', period: 'monthly' }
    ),
    'This month, Srijan, you feel a gentle push from Saturn, urging you to streamline daily routines.'
  );

  assert.equal(
    personalizeReadingText(
      'Today Kumbha Rashi feels the gentle lift of Mercury’s trine.',
      { userName: 'Srijan', signName: 'Aquarius', period: 'daily' }
    ),
    'Today, Srijan, you feel the gentle lift of Mercury’s trine.'
  );
});

test('personalizeReadingText weaves name into leading Today opener when no vocative sign', () => {
  const raw = 'Today, focus on one clear conversation before evening.';
  assert.equal(
    personalizeReadingText(raw, { userName: 'Srijan', signName: 'Aries', period: 'daily' }),
    'Today, Srijan, focus on one clear conversation before evening.'
  );
});

test('personalizeReadingText preserves astrological placement phrases', () => {
  const raw = 'With the Sun now in Capricorn opposite your Gemini Sun, today feels like a reality check.';
  assert.equal(
    personalizeReadingText(raw, { userName: 'Srijan', signName: 'Gemini' }),
    raw
  );
});

test('personalizeReadingText avoids duplicating the user name', () => {
  const raw = 'Today, Srijan, trust your pacing, Aries, and finish one task.';
  assert.equal(
    personalizeReadingText(raw, { userName: 'Srijan', signName: 'Aries' }),
    'Today, Srijan, trust your pacing, and finish one task.'
  );
});

test('getPersonalReadingLeadIn localizes across supported languages', () => {
  assert.equal(getPersonalReadingLeadIn('Srijan Biswas', 'daily', 'en'), 'Today for Srijan');
  assert.equal(getPersonalReadingLeadIn('Srijan', 'weekly', 'hi'), 'इस सप्ताह आपके लिए, Srijan');
  assert.equal(getPersonalReadingLeadIn('Srijan', 'monthly', 'bn'), 'এই মাসে আপনার জন্য, Srijan');
  assert.equal(getPersonalReadingLeadIn('', 'daily', 'en'), null);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyReadingBullet, splitReadingIntoBullets } from './readingFormat';

test('splitReadingIntoBullets splits English multi-sentence readings cleanly', () => {
  const input =
    'You are buzzing with confidence today. Around lunch, a coworker pings you for a quick take. Keep your reply short and sharp!';
  assert.deepEqual(splitReadingIntoBullets(input), [
    'You are buzzing with confidence today.',
    'Around lunch, a coworker pings you for a quick take.',
    'Keep your reply short and sharp!',
  ]);
});

test('splitReadingIntoBullets avoids splitting abbreviations and decimals', () => {
  const input =
    'Mars sits at 18.5° today, e.g. bold energy around work. Stay calm vs. rushing replies.';
  assert.deepEqual(splitReadingIntoBullets(input), [
    'Mars sits at 18.5° today, e.g. bold energy around work.',
    'Stay calm vs. rushing replies.',
  ]);
});

test('splitReadingIntoBullets handles Indic danda and newline bullets', () => {
  const hindi = 'आज का दिन सकारात्मक है। काम में नई ऊर्जा मिलेगी। शाम को आराम करें।';
  assert.deepEqual(splitReadingIntoBullets(hindi), [
    'आज का दिन सकारात्मक है।',
    'काम में नई ऊर्जा मिलेगी।',
    'शाम को आराम करें।',
  ]);

  const lines = '• Focus on clarity\n• Protect your peace';
  assert.deepEqual(splitReadingIntoBullets(lines), [
    'Focus on clarity',
    'Protect your peace',
  ]);
});

test('classifyReadingBullet assigns color-coded tones and emojis across languages', () => {
  assert.equal(classifyReadingBullet('Be careful with impulsive replies today.').tone, 'caution');
  assert.equal(classifyReadingBullet('Caution: avoid rushing decisions.').emoji, '⚠️');
  assert.equal(classifyReadingBullet('Romance sparkles with your partner tonight.').tone, 'love');
  assert.equal(classifyReadingBullet('A coworker pings you about a project.').tone, 'career');
  assert.equal(classifyReadingBullet('Keep your budget steady this week.').tone, 'money');
  assert.equal(classifyReadingBullet('Protect your sleep and recharge your energy.').tone, 'wellness');
  assert.equal(classifyReadingBullet('Text a friend back for dinner plans.').tone, 'social');
  assert.equal(classifyReadingBullet('आज सावधान रहें और जल्दबाजी न करें।').tone, 'caution');
  assert.equal(classifyReadingBullet('आज प्रेम और रिश्तों में मधुरता रहेगी।').tone, 'love');
  assert.equal(classifyReadingBullet('Step into your moment today.', 1).tone, 'general');
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { splitReadingIntoBullets } from './readingFormat';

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

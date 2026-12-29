import assert from 'node:assert/strict';
import test from 'node:test';
import {
  classifyReadingBullet,
  getDailyLuckyInfo,
  getReadingMoodBadge,
  getSentenceMoodStyle,
  parseDailyPoints,
  previewSentences,
  splitReadingIntoBullets,
  withInlineEmojis,
} from './readingFormat';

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

test('getSentenceMoodStyle and getReadingMoodBadge classify good, caution, and tricky vibes', () => {
  assert.equal(getSentenceMoodStyle('Things feel smooth and effortless today.', true).mood, 'good');
  assert.equal(getSentenceMoodStyle('Watch out for delayed replies this afternoon.', false).mood, 'caution');
  assert.equal(getSentenceMoodStyle('Conversations may feel slightly awkward or tense.', true).mood, 'tricky');
  assert.equal(getSentenceMoodStyle('A quiet Tuesday afternoon passes by.', false).mood, 'neutral');

  const mixed = getReadingMoodBadge(
    'Conversations feel smooth today. Watch out for rushing big texts.',
    false,
    true
  );
  assert.equal(mixed.mood, 'mixed');
  assert.equal(mixed.label, 'Mixed vibe');

  const good = getReadingMoodBadge('Momentum feels bright and lucky today.', false, true);
  assert.equal(good.mood, 'good');
  assert.equal(good.label, 'Smooth vibe');

  const cautionOnly = getReadingMoodBadge('A calm morning unfolds.', true, false);
  assert.equal(cautionOnly.mood, 'caution');
  assert.equal(cautionOnly.label, 'Slight caution');
});

test('previewSentences collapses after 1-2 sentences and leaves short text intact', () => {
  const shortText = 'Warm energy today. Keep it light.';
  assert.deepEqual(previewSentences(shortText, 2, 165), {
    preview: shortText,
    truncated: false,
  });

  const three = 'First sentence here. Second sentence follows. Third sentence hides behind see more.';
  assert.deepEqual(previewSentences(three, 2, 200), {
    preview: 'First sentence here. Second sentence follows.',
    truncated: true,
  });

  const longPair =
    'Your emotional rhythm feels steady and grounded with clear instincts across conversations today. '.repeat(2);
  const res = previewSentences(longPair, 2, 140);
  assert.equal(res.truncated, true);
  assert.ok(res.preview.length < longPair.trim().length);
});

test('parseDailyPoints parses new labeled lines and legacy paragraphs cleanly', () => {
  const labeled = [
    '👀 Look out for: A sudden message from work before lunch.',
    '💬 Love & People: A friend checks in with warm news.',
    '✅ Good to do: Reply simply and keep plans flexible.',
    '🚫 Avoid: Arguing over tiny details in group chats.',
    '🧠 Emotion check: Pause once if you feel impatient.',
    '⚠️ Caution: Do not overspend on late-night cravings.',
  ].join('\n');
  const parsed = parseDailyPoints(labeled, 'en', true);
  assert.deepEqual(
    parsed.map((p) => p.key),
    ['lookout', 'love', 'todo', 'avoid', 'emotion', 'caution']
  );
  assert.equal(parsed[1].label, 'Love & People');
  assert.equal(parsed[3].label, 'Avoid');
  assert.equal(parsed[4].label, 'Emotion check');

  // 2026-12-27 is Sunday (Sun = friend of Mars -> Gold, 1)
  const ariesSun = getDailyLuckyInfo('aries', '2026-12-27');
  assert.deepEqual(ariesSun, getDailyLuckyInfo('aries', '2026-12-27'));
  assert.equal(ariesSun.colorName, 'Gold');
  assert.equal(ariesSun.number, 1);
  assert.equal(ariesSun.contextValue, 'Mars · Sun');
  assert.equal(ariesSun.dayLabel, 'Ruler & Day');

  // 2026-12-29 is Tuesday (Mars = ruler of Aries -> Crimson, 9)
  const ariesTue = getDailyLuckyInfo('aries', '2026-12-29');
  assert.equal(ariesTue.colorName, 'Crimson');
  assert.equal(ariesTue.number, 9);
  assert.equal(ariesTue.contextValue, 'Mars · Tue');

  // 2026-12-30 is Wednesday (Mercury = enemy of Mars -> anchored to Mars 9, Crimson)
  const ariesWed = getDailyLuckyInfo('aries', '2026-12-30');
  assert.equal(ariesWed.colorName, 'Crimson');
  assert.equal(ariesWed.number, 9);
  assert.equal(ariesWed.contextValue, 'Mars · Wed');

  // 2026-12-28 is Monday (Moon = enemy of Mercury/Virgo -> anchored to Mercury 5, Emerald)
  const virgoMon = getDailyLuckyInfo('virgo', '2026-12-28');
  assert.equal(virgoMon.colorName, 'Emerald');
  assert.equal(virgoMon.number, 5);
  assert.equal(virgoMon.contextValue, 'Mercury · Mon');

  // 2026-12-27 is Sunday (Sun = enemy of Saturn/Aquarius -> anchored to Saturn 8, Indigo)
  const aquariusSun = getDailyLuckyInfo('aquarius', '2026-12-27');
  assert.equal(aquariusSun.colorName, 'Indigo');
  assert.equal(aquariusSun.number, 8);
  assert.equal(aquariusSun.contextValue, 'Saturn · Sun');

  // Weekly / monthly non-daily keys show fixed sign ruler only
  const weekly = getDailyLuckyInfo('taurus', 'weekly:Dec 28 – Jan 3');
  assert.equal(weekly.colorName, 'Ivory');
  assert.equal(weekly.number, 6);
  assert.equal(weekly.dayLabel, 'Ruling Planet');
  assert.equal(weekly.contextValue, 'Venus');
  assert.equal(weekly.dayLordName, null);

  assert.equal(
    withInlineEmojis('Protect your budget and keep your work calm.', 3),
    'Protect your budget 💸 and keep your work 💼 calm 🧘.'
  );
  assert.equal(
    withInlineEmojis('Already has an emoji ✨ so leave work alone.', 2),
    'Already has an emoji ✨ so leave work alone.'
  );
  const career = withInlineEmojis(
    'Sun drives your ambition, while Mercury sharpens focus, study, and lights up creative work. Enters Capricorn in ~14 days.',
    10
  );
  assert.match(career, /ambition 🔥/);
  assert.match(career, /focus 🎯/);
  assert.match(career, /study 📚/);
  assert.match(career, /lights up ✨/);
  assert.match(career, /creative work 🚀/);
  assert.match(career, /Mercury ☿️/);
  assert.match(career, /Capricorn ♑/);
  assert.match(career, /14 days ⏳/);

  const legacy =
    'A coworker pings you unexpectedly today. Keep your reply calm and brief. Avoid jumping into arguments.\n⚠️ Caution: Rushing decisions before dinner.';
  const legacyParsed = parseDailyPoints(legacy, 'en', false);
  assert.deepEqual(legacyParsed, []);
});

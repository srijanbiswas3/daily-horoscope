import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_STATUS_BY_TYPE,
  getContextVerdict,
  getFourDimensions,
  getScoreTier,
  RELATIONSHIP_SUBOPTIONS,
} from './relationshipContext';
import { getContextDetails, getContextScore } from './relationshipDetails';

test('getScoreTier maps scores to all 4 tiers accurately', () => {
  assert.equal(getScoreTier(85, 'en').tone, 'high');
  assert.equal(getScoreTier(68, 'en').tone, 'good');
  assert.equal(getScoreTier(49, 'en').tone, 'mixed');
  assert.equal(getScoreTier(32, 'en').tone, 'low');
});

test('getFourDimensions returns 4 clamped dimensions deterministically', () => {
  const first = getFourDimensions(72, 'aries:libra', 'love', 'en');
  const second = getFourDimensions(72, 'aries:libra', 'love', 'en');
  assert.equal(first.length, 4);
  assert.deepEqual(first, second);
  for (const d of first) {
    assert.ok(d.score >= 20 && d.score <= 100);
  }
  const uniqueScores = new Set(first.map((d) => d.score));
  assert.ok(uniqueScores.size >= 3, 'Dimensions should show meaningful variation');
});

test('getFourDimensions never returns all 100% and computes planetary values for Mulank 7 x 6', () => {
  const dims = getFourDimensions(94, 'mulank:7|6', 'love', 'en', {
    mode: 'mulank',
    mulankA: 7,
    mulankB: 6,
  });
  assert.equal(dims.length, 4);
  for (const d of dims) {
    assert.ok(d.score <= 94, `expected realistic cap <= 94, got ${d.score}`);
    assert.ok(d.score >= 20, `expected floor >= 20, got ${d.score}`);
  }
  assert.equal(new Set(dims.map((d) => d.score)).size, 4, 'all 4 dimensions should be distinct');
});

test('every relationship type has distinct non-generic sub-options and verdicts', () => {
  assert.deepEqual(RELATIONSHIP_SUBOPTIONS.love, ['dating', 'crush', 'complicated', 'ex']);
  assert.deepEqual(RELATIONSHIP_SUBOPTIONS.marriage, ['planning', 'married']);
  assert.deepEqual(RELATIONSHIP_SUBOPTIONS.work, ['cofounders', 'boss_team', 'colleagues', 'client_vendor']);
  assert.deepEqual(RELATIONSHIP_SUBOPTIONS.friendship, ['new', 'close', 'drifting']);
  assert.deepEqual(RELATIONSHIP_SUBOPTIONS.family, ['parent_child', 'siblings', 'relatives']);

  const marriageMarried = getContextVerdict({
    relType: 'marriage',
    status: 'married',
    labelA: 'Taurus',
    labelB: 'Virgo',
    language: 'en',
  });
  const workCofounders = getContextVerdict({
    relType: 'work',
    status: 'cofounders',
    labelA: 'Aries',
    labelB: 'Capricorn',
    language: 'en',
  });
  const friendDrifting = getContextVerdict({
    relType: 'friendship',
    status: 'drifting',
    labelA: 'Gemini',
    labelB: 'Pisces',
    language: 'en',
  });

  assert.match(marriageMarried, /ongoing marriage/i);
  assert.match(workCofounders, /co-founders/i);
  assert.match(friendDrifting, /drifting friendship/i);
  assert.equal(DEFAULT_STATUS_BY_TYPE.marriage, 'planning');
});

test('getContextScore and getContextDetails produce distinct scores and content per relationship', () => {
  const loveScore = getContextScore({
    baseScore: 76,
    relType: 'love',
    status: 'crush',
    pairSeed: 'aries|leo',
  });
  const exScore = getContextScore({
    baseScore: 76,
    relType: 'love',
    status: 'ex',
    pairSeed: 'aries|leo',
  });
  const workScore = getContextScore({
    baseScore: 76,
    relType: 'work',
    status: 'boss_team',
    pairSeed: 'aries|leo',
  });
  assert.notEqual(loveScore, exScore);
  assert.notEqual(loveScore, workScore);

  const loveDetails = getContextDetails({ relType: 'love', status: 'dating', language: 'en' });
  const workDetails = getContextDetails({ relType: 'work', status: 'cofounders', language: 'en' });
  const familyDetails = getContextDetails({ relType: 'family', status: 'siblings', language: 'en' });

  assert.match(loveDetails.tipLabel, /date/i);
  assert.doesNotMatch(workDetails.tipLabel, /date/i);
  assert.doesNotMatch(familyDetails.tipLabel, /date/i);
  assert.notDeepEqual(loveDetails.greenFlags, workDetails.greenFlags);
  assert.notDeepEqual(workDetails.redFlags, familyDetails.redFlags);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { isSafeMemePost } from './memeSafety';

test('isSafeMemePost blocks NSFW flags, spoilers, and sexual titles/subreddits', () => {
  assert.equal(isSafeMemePost({ title: 'Funny astrology meme', nsfw: true }), false);
  assert.equal(isSafeMemePost({ title: 'Funny astrology meme', spoiler: true }), false);
  assert.equal(isSafeMemePost({ title: 'When Scorpio gets horny at 2am' }), false);
  assert.equal(isSafeMemePost({ title: 'Sex compatibility chart be like' }), false);
  assert.equal(isSafeMemePost({ title: 'Sending nudes during Mercury retrograde' }), false);
  assert.equal(isSafeMemePost({ title: 'Best positions in bed' }), false);
  assert.equal(isSafeMemePost({ title: 'Cute meme', subreddit: 'astrologynsfw' }), false);
  assert.equal(isSafeMemePost({ title: 'Relatable meme', subreddit: 'r/dirtymemes' }), false);
});

test('isSafeMemePost allows wholesome astrology & everyday words without false positives', () => {
  assert.equal(isSafeMemePost({ title: 'Classic Virgo organizing their desk', subreddit: 'astrologymemes' }), true);
  assert.equal(isSafeMemePost({ title: 'When Mercury hits your passion projects' }), true);
  assert.equal(isSafeMemePost({ title: 'Taurus ordering strawberry desserts & cocktails' }), true);
  assert.equal(isSafeMemePost({ title: 'Assuming Capricorn replied to my text' }), true);
  assert.equal(isSafeMemePost({ title: 'Gemini doing deep chart analysis at 3am' }), true);
  assert.equal(isSafeMemePost({ title: 'Coworkers pushing my buttons on Monday', subreddit: 'workmemes' }), true);
  assert.equal(isSafeMemePost({ title: 'Taurus staying in bed all Sunday with snacks' }), true);
});

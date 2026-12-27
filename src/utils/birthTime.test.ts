import assert from 'node:assert/strict';
import test from 'node:test';
import { parseBirthTime, toBirthUtcIso } from './birthTime';

test('parseBirthTime handles 12h AM/PM and 24h formats', () => {
  assert.deepEqual(parseBirthTime('08:30 AM'), { hours: 8, minutes: 30 });
  assert.deepEqual(parseBirthTime('12:00 am'), { hours: 0, minutes: 0 });
  assert.deepEqual(parseBirthTime('12:45 PM'), { hours: 12, minutes: 45 });
  assert.deepEqual(parseBirthTime('9:05 pm'), { hours: 21, minutes: 5 });
  assert.deepEqual(parseBirthTime('18:20'), { hours: 18, minutes: 20 });
  assert.equal(parseBirthTime(''), null);
  assert.equal(parseBirthTime('25:00'), null);
});

test('toBirthUtcIso marks timeKnown=false when time is omitted or unknown', () => {
  const res = toBirthUtcIso('1998-06-15');
  assert.equal(res.timeKnown, false);
  assert.equal(res.isoUtc, '1998-06-15T12:00:00Z');
  assert.equal(res.displayTime, 'Noon est.');

  assert.equal(parseBirthTime('Unknown'), null);
  const unknown = toBirthUtcIso('1998-06-15', 'Unknown');
  assert.equal(unknown.timeKnown, false);
  assert.equal(unknown.displayTime, 'Noon est.');
});

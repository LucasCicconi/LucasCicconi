import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calendarStats, languageShares, levelThresholds, levelFor, toWeeks } from '../scripts/stats/compute.mjs';

const days = (counts, start = '2026-01-04') => {
  const d0 = new Date(`${start}T00:00:00Z`);
  return counts.map((count, i) => ({ date: new Date(d0.getTime() + i * 864e5).toISOString().slice(0, 10), count }));
};

test('calendarStats counts active days, total, max and the longest streak ending on the last day', () => {
  const s = calendarStats(days([0, 2, 3, 0, 1, 1, 1]));
  assert.deepEqual(s, { total: 8, activeDays: 5, longestStreak: 3, avgPerActive: 1.6, max: 3 });
});

test('calendarStats with no activity returns zeros, never NaN', () => {
  assert.deepEqual(calendarStats(days([0, 0, 0])), { total: 0, activeDays: 0, longestStreak: 0, avgPerActive: 0, max: 0 });
});

test('languageShares sorts by size, keeps the top N and folds the rest into other', () => {
  const shares = languageShares([
    { name: 'TypeScript', size: 600 }, { name: 'Java', size: 120 }, { name: 'HTML', size: 80 },
    { name: 'C', size: 100 }, { name: 'PHP', size: 60 }, { name: 'Shell', size: 40 },
  ], 3);
  assert.deepEqual(shares.map((s) => s.name), ['TypeScript', 'Java', 'C', null]);
  assert.equal(shares.at(-1).pct, 18);
  assert.equal(shares[0].pct, 60);
});

test('languageShares percentages always add up to 100', () => {
  const shares = languageShares([{ name: 'A', size: 1 }, { name: 'B', size: 1 }, { name: 'C', size: 1 }], 6);
  assert.equal(Math.round(shares.reduce((a, s) => a + s.pct, 0) * 10) / 10, 100);
});

test('languageShares with no data returns an empty list', () => {
  assert.deepEqual(languageShares([], 6), []);
});

test('levelThresholds splits non-zero counts into quartiles and levelFor maps counts to 0..4', () => {
  const th = levelThresholds([0, 1, 2, 3, 4, 5, 6, 7, 8, 0]);
  assert.equal(levelFor(0, th), 0);
  assert.equal(levelFor(1, th), 1);
  assert.equal(levelFor(8, th), 4);
  assert.ok(levelFor(5, th) >= 2 && levelFor(5, th) <= 3);
});

test('levelFor with a single active day puts it at the top level', () => {
  const th = levelThresholds([0, 0, 9]);
  assert.equal(levelFor(9, th), 4);
});

test('toWeeks places each day in its weekday row, starting on Sunday', () => {
  // 2026-01-07 is a Wednesday
  const weeks = toWeeks(days([1, 2, 3, 4, 5], '2026-01-07'));
  assert.equal(weeks.length, 2);
  assert.deepEqual(weeks[0].map((d) => d && d.count), [null, null, null, 1, 2, 3, 4]);
  assert.deepEqual(weeks[1].map((d) => d && d.count), [5, null, null, null, null, null, null]);
});

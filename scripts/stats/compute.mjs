const round1 = (v) => Math.round(v * 10) / 10;

export function calendarStats(days) {
  let total = 0, activeDays = 0, longestStreak = 0, run = 0, max = 0;
  for (const { count } of days) {
    total += count;
    max = Math.max(max, count);
    if (count > 0) {
      activeDays++;
      run++;
      longestStreak = Math.max(longestStreak, run);
    } else {
      run = 0;
    }
  }
  return { total, activeDays, longestStreak, avgPerActive: activeDays ? round1(total / activeDays) : 0, max };
}

// langs: [{ name, size }] already summed across repos. The folded remainder has name null.
export function languageShares(langs, top = 6) {
  const sorted = [...langs].filter((l) => l.size > 0).sort((a, b) => b.size - a.size);
  const total = sorted.reduce((a, l) => a + l.size, 0);
  if (!total) return [];
  const head = sorted.slice(0, top).map((l) => ({ name: l.name, pct: round1((l.size / total) * 100) }));
  const headSum = head.reduce((a, l) => a + l.pct, 0);
  if (sorted.length > top) {
    head.push({ name: null, pct: round1(100 - headSum) });
  } else {
    head.at(-1).pct = round1(head.at(-1).pct + 100 - headSum);
  }
  return head;
}

export function levelThresholds(counts) {
  const nz = counts.filter((c) => c > 0).sort((a, b) => a - b);
  if (!nz.length) return { q: [0, 0, 0], max: 0 };
  const q = (p) => nz[Math.floor(p * (nz.length - 1))];
  return { q: [q(0.25), q(0.5), q(0.75)], max: nz.at(-1) };
}

export function levelFor(count, th) {
  if (count <= 0) return 0;
  if (count >= th.max) return 4;
  if (count <= th.q[0]) return 1;
  if (count <= th.q[1]) return 2;
  if (count <= th.q[2]) return 3;
  return 4;
}

// Columns of 7 (Sunday first), like GitHub's calendar. Missing slots are null.
export function toWeeks(days) {
  if (!days.length) return [];
  const first = new Date(`${days[0].date}T00:00:00Z`).getUTCDay();
  const weeks = [];
  days.forEach((d, i) => {
    const idx = i + first;
    const w = Math.floor(idx / 7);
    weeks[w] ??= Array(7).fill(null);
    weeks[w][idx % 7] = d;
  });
  return weeks;
}

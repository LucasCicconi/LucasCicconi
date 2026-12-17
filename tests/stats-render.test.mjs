import { test } from 'node:test';
import assert from 'node:assert/strict';
import config from '../profile.config.mjs';
import { renderStats } from '../scripts/render/stats.mjs';
import { shapeStats, mergeStats } from '../scripts/stats/fetch.mjs';

function fixture({ start = '2025-12-14', privateIncluded = true } = {}) {
  const d0 = new Date(`${start}T00:00:00Z`).getTime();
  const days = Array.from({ length: 371 }, (_, i) => ({
    date: new Date(d0 + i * 864e5).toISOString().slice(0, 10),
    count: i > 260 && i % 3 === 0 ? (i % 7) + 1 : 0,
  }));
  return {
    login: 'LucasCicconi', generatedAt: '2026-12-17T00:00:00Z', firstYear: 2019, totalAllTime: 1234,
    repoCount: 15, privateIncluded, days,
    languages: [{ name: 'TypeScript', size: 600 }, { name: 'Java', size: 120 }, { name: 'HTML', size: 85 }, { name: 'SCSS', size: 49 }, { name: 'C#', size: 32 }, { name: 'VHDL', size: 27 }, { name: 'HCL', size: 18 }, { name: 'C', size: 69 }],
  };
}

for (const lang of ['en', 'pt']) {
  for (const theme of ['dark', 'light']) {
    test(`renderStats ${lang}/${theme} produces the four complete stats SVGs`, () => {
      const files = renderStats(fixture(), config, lang, theme);
      assert.deepEqual(files.map((f) => f.name), ['metrics', 'languages', 'heatmap', 'contrib-3d']);
      for (const { name, svg } of files) {
        assert.ok(svg.startsWith('<svg ') && svg.trimEnd().endsWith('</svg>'), name);
        assert.doesNotMatch(svg, /undefined|NaN|Infinity|null/, name);
      }
    });
  }
}

test('heatmap draws one cell per day', () => {
  const st = fixture();
  const heat = renderStats(st, config, 'en', 'dark').find((f) => f.name === 'heatmap').svg;
  assert.equal(heat.match(/class="day"/g).length, st.days.length);
});

test('the Anaplan gap is labeled while it is inside the window and not after it leaves', () => {
  const inside = renderStats(fixture(), config, 'pt', 'dark').map((f) => f.svg).join('');
  assert.match(inside, /Ambev · Anaplan CoE \(fora do GitHub\)/);
  const later = renderStats(fixture({ start: '2027-09-01' }), config, 'pt', 'dark').map((f) => f.svg).join('');
  assert.doesNotMatch(later, /Anaplan CoE/);
});

test('numbers follow the language: thousands and decimals', () => {
  const en = renderStats(fixture(), config, 'en', 'dark');
  const pt = renderStats(fixture(), config, 'pt', 'dark');
  assert.match(en.find((f) => f.name === 'metrics').svg, />1,234</);
  assert.match(pt.find((f) => f.name === 'metrics').svg, />1\.234</);
  assert.match(pt.find((f) => f.name === 'languages').svg, />60,0%</);
});

test('without private repos the labels say public only', () => {
  const svgs = renderStats(fixture({ privateIncluded: false }), config, 'en', 'dark').map((f) => f.svg).join('');
  assert.match(svgs, /public repos only/);
  assert.doesNotMatch(svgs, /includes private/);
});

test('mergeStats keeps private-repo languages from the cache when the new token only sees public repos', () => {
  const cached = fixture();
  const fresh = { ...fixture({ start: '2025-12-15', privateIncluded: false }), repoCount: 5, languages: [{ name: 'Java', size: 9 }] };
  const merged = mergeStats(fresh, cached);
  assert.equal(merged.privateIncluded, true);
  assert.equal(merged.repoCount, 15);
  assert.deepEqual(merged.languages, cached.languages);
  assert.equal(merged.days[0].date, '2025-12-15', 'the calendar still comes from the fresh fetch');
});

test('mergeStats uses the fresh data as is when it includes private repos or there is no cache', () => {
  const fresh = fixture({ privateIncluded: true });
  assert.equal(mergeStats(fresh, fixture()), fresh);
  const publicOnly = fixture({ privateIncluded: false });
  assert.equal(mergeStats(publicOnly, null), publicOnly);
});

test('shapeStats turns the GraphQL answer into the cached stats format without repo names', () => {
  const user = {
    contributionsCollection: {
      contributionYears: [2026, 2019],
      contributionCalendar: { weeks: [{ contributionDays: [{ date: '2026-01-01', contributionCount: 2 }, { date: '2026-01-02', contributionCount: 0 }] }] },
    },
    repositories: {
      totalCount: 3,
      nodes: [
        { name: 'secret-app', isPrivate: true, languages: { edges: [{ size: 10, node: { name: 'TypeScript' } }] } },
        { name: 'site', isPrivate: false, languages: { edges: [{ size: 5, node: { name: 'TypeScript' } }, { size: 4, node: { name: 'HTML' } }] } },
      ],
    },
  };
  const st = shapeStats('LucasCicconi', user, [100, 23]);
  assert.equal(st.firstYear, 2019);
  assert.equal(st.totalAllTime, 123);
  assert.equal(st.repoCount, 3);
  assert.equal(st.privateIncluded, true);
  assert.deepEqual(st.days, [{ date: '2026-01-01', count: 2 }, { date: '2026-01-02', count: 0 }]);
  assert.deepEqual(st.languages, [{ name: 'TypeScript', size: 15 }, { name: 'HTML', size: 4 }]);
  assert.doesNotMatch(JSON.stringify(st), /secret-app/);
});

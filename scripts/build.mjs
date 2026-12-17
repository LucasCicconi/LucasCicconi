// node scripts/build.mjs
// Writes assets/{en,pt}/{dark,light}/*.svg, README.md and README.pt-BR.md.
// With GH_TOKEN (or GITHUB_TOKEN) it refreshes data/stats.json from GitHub first;
// without it, it draws the stats from that cached file.
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import config from '../profile.config.mjs';
import { renderStatic } from './render/static.mjs';
import { renderStats } from './render/stats.mjs';
import { renderReadme } from './readme.mjs';
import { fetchStats, mergeStats } from './stats/fetch.mjs';

const root = new URL('..', import.meta.url);
const at = (p) => new URL(p, root);

async function readCache() {
  try {
    return JSON.parse(await readFile(at('data/stats.json'), 'utf8'));
  } catch {
    return null;
  }
}

async function loadStats() {
  const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
  if (token) {
    try {
      const fresh = await fetchStats(config.login, token);
      const st = mergeStats(fresh, await readCache());
      if (st !== fresh) console.warn('stats: token sees public repos only; kept languages and repo count from the cache (add the GH_STATS_TOKEN secret to refresh them)');
      await mkdir(at('data/'), { recursive: true });
      await writeFile(at('data/stats.json'), JSON.stringify(st, null, 2) + '\n');
      console.log(`stats: fetched (${st.days.length} days, ${st.repoCount} repos, private included: ${st.privateIncluded})`);
      return st;
    } catch (e) {
      console.warn(`stats: fetch failed, drawing from the cache. ${e.message}`);
      if (process.env.CI) process.exitCode = 1;
    }
  }
  const cached = await readCache();
  if (!cached) throw new Error('No GH_TOKEN and no data/stats.json yet. Run once with a token, e.g. GH_TOKEN=$(gh auth token) node scripts/build.mjs');
  return cached;
}

const stats = await loadStats();
let count = 0;
for (const lang of ['en', 'pt']) {
  for (const theme of ['dark', 'light']) {
    const dir = `assets/${lang}/${theme}/`;
    await mkdir(at(dir), { recursive: true });
    for (const { name, svg } of [...renderStatic(config, lang, theme), ...renderStats(stats, config, lang, theme)]) {
      await writeFile(at(`${dir}${name}.svg`), svg);
      count++;
    }
  }
  await writeFile(at(config.readme[lang]), renderReadme(config, lang));
}
console.log(`build: ${count} SVGs, ${config.readme.en}, ${config.readme.pt}`);

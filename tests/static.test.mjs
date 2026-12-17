import { test } from 'node:test';
import assert from 'node:assert/strict';
import config from '../profile.config.mjs';
import { renderStatic } from '../scripts/render/static.mjs';
import { THEMES } from '../scripts/lib/theme.mjs';

const EXPECTED = [
  'banner', 'lang-toggle',
  'button-linkedin', 'button-portfolio', 'button-store', 'button-email',
  'section-about', 'section-highlights', 'section-career', 'section-projects',
  'section-stack', 'section-activity', 'section-contact',
  'about', 'highlight-1', 'highlight-2', 'highlight-3', 'career',
  'project-bee-favorites', 'project-advantage', 'project-livestream-library',
  'project-r8-mpu', 'project-shell', 'project-game-2048',
  'stack-groups', 'contact',
];

for (const lang of ['en', 'pt']) {
  for (const theme of ['dark', 'light']) {
    test(`renderStatic ${lang}/${theme} produces every expected SVG`, () => {
      const files = renderStatic(config, lang, theme);
      assert.deepEqual(files.map((f) => f.name).sort(), [...EXPECTED].sort());
    });

    test(`renderStatic ${lang}/${theme} SVGs are complete and have no missing values`, () => {
      for (const { name, svg } of renderStatic(config, lang, theme)) {
        assert.ok(svg.startsWith('<svg '), `${name} does not start with <svg`);
        assert.ok(svg.trimEnd().endsWith('</svg>'), `${name} does not end with </svg>`);
        assert.doesNotMatch(svg, /undefined|NaN|\[object Object\]/, `${name} has a missing value`);
      }
    });

    test(`renderStatic ${lang}/${theme} uses the ${theme} theme colors`, () => {
      const banner = renderStatic(config, lang, theme).find((f) => f.name === 'banner').svg;
      assert.ok(banner.includes(THEMES[theme].bg));
      assert.ok(banner.includes(THEMES[theme].accent));
    });
  }
}

test('Portuguese banner carries the Portuguese headline and the English one does not', () => {
  const pt = renderStatic(config, 'pt', 'dark').find((f) => f.name === 'banner').svg;
  const en = renderStatic(config, 'en', 'dark').find((f) => f.name === 'banner').svg;
  assert.match(pt, /Desenvolvo software de ponta a ponta/);
  assert.doesNotMatch(en, /Desenvolvo/);
});

test('no text line in a project card is wider than the card', async () => {
  const { textWidth } = await import('../scripts/lib/svg.mjs');
  for (const lang of ['en', 'pt']) {
    for (const { name, svg } of renderStatic(config, lang, 'dark').filter((f) => f.name.startsWith('project-'))) {
      const width = Number(svg.match(/viewBox="0 0 (\d+)/)[1]);
      for (const m of svg.matchAll(/<text x="([\d.]+)"[^>]*font-size="([\d.]+)"(?:[^>]*font-weight="(\d+)")?[^>]*>([^<]*)<\/text>/g)) {
        const [, x, size, weight, str] = m;
        if (/text-anchor="(middle|end)"/.test(m[0])) continue;
        const isMono = m[0].includes('class="m');
        const right = Number(x) + textWidth(str.replace(/&amp;/g, '&').replace(/&#39;/g, "'"), Number(size), isMono, Number(weight || 400));
        assert.ok(right <= width - 16, `${lang}/${name}: "${str}" ends at ${right.toFixed(0)} of ${width}`);
      }
    }
  }
});

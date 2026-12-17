import { test } from 'node:test';
import assert from 'node:assert/strict';
import config from '../profile.config.mjs';
import { renderReadme } from '../scripts/readme.mjs';
import { renderStatic } from '../scripts/render/static.mjs';

const STATS = ['metrics', 'languages', 'heatmap', 'contrib-3d'];

test('English README switches to the Portuguese file and uses English assets', () => {
  const md = renderReadme(config, 'en');
  assert.match(md, /<a href="README\.pt-BR\.md"/);
  assert.match(md, /assets\/en\/dark\/banner\.svg/);
  assert.doesNotMatch(md, /assets\/pt\//);
});

test('Portuguese README switches back to the profile and uses Portuguese assets', () => {
  const md = renderReadme(config, 'pt');
  assert.match(md, /<a href="https:\/\/github\.com\/LucasCicconi"/);
  assert.match(md, /assets\/pt\/light\/banner\.svg/);
  assert.doesNotMatch(md, /assets\/en\//);
});

for (const lang of ['en', 'pt']) {
  test(`${lang} README only references SVGs the build produces, in both themes`, () => {
    const md = renderReadme(config, lang);
    const produced = new Set([...renderStatic(config, lang, 'dark').map((f) => f.name), ...STATS]);
    const refs = [...md.matchAll(/assets\/(\w+)\/(dark|light)\/([\w-]+)\.svg/g)];
    assert.ok(refs.length > 30);
    for (const [, l, , name] of refs) {
      assert.equal(l, lang);
      assert.ok(produced.has(name), `README references missing asset ${name}`);
    }
    const dark = refs.filter((r) => r[2] === 'dark').length;
    const light = refs.filter((r) => r[2] === 'light').length;
    assert.ok(light > 0 && dark >= light, 'every picture has a light and a dark source');
  });

  test(`${lang} README srcset URLs have no raw commas (a comma splits srcset candidates)`, () => {
    const md = renderReadme(config, lang);
    for (const [, url] of md.matchAll(/srcset="([^"]*)"/g)) assert.ok(!url.includes(','), `comma in srcset: ${url}`);
    assert.match(md, /skillicons\.dev\/icons\?i=angular%2Cts%2C/);
  });

  test(`${lang} README uses only HTML that GitHub keeps and no phone number`, () => {
    const md = renderReadme(config, lang);
    assert.doesNotMatch(md, /style=|<script|<div class=/);
    assert.doesNotMatch(md, /\(19\)|99766|9766-4920/);
    for (const p of config.projects.filter((x) => x.href)) assert.ok(md.includes(`href="${p.href}"`), p.id);
  });
}

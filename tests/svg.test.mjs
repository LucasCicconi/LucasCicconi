import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escapeXml, textWidth, wrapText, svgDoc, t, chip, monoWidth } from '../scripts/lib/svg.mjs';
import { THEMES } from '../scripts/lib/theme.mjs';

test('escapeXml escapes the five XML specials', () => {
  assert.equal(escapeXml(`a & <b> "c" 'd'`), 'a &amp; &lt;b&gt; &quot;c&quot; &#39;d&#39;');
});

test('escapeXml keeps accents and turns null into empty text', () => {
  assert.equal(escapeXml('Produção · São Paulo'), 'Produção · São Paulo');
  assert.equal(escapeXml(undefined), '');
});

test('textWidth grows with font size and mono is wider than sans for the same text', () => {
  const s = 'Fullstack developer';
  assert.ok(textWidth(s, 20) > textWidth(s, 10));
  assert.ok(textWidth(s, 14, true) > textWidth(s, 14));
});

test('wrapText keeps every line within maxWidth and every word in order', () => {
  const s = 'Builder Owner of 3 critical Global Supply Chain models in a Center of Excellence with 18 models and more than 5,000 users';
  const lines = wrapText(s, 260, 14);
  assert.ok(lines.length > 1);
  for (const l of lines) assert.ok(textWidth(l, 14) <= 260, `line too wide: ${l}`);
  assert.equal(lines.join(' '), s);
});

test('wrapText puts a word longer than maxWidth on its own line instead of dropping it', () => {
  const lines = wrapText('a Supercalifragilisticexpialidocious b', 60, 14);
  assert.deepEqual(lines, ['a', 'Supercalifragilisticexpialidocious', 'b']);
});

test('wrapText returns no lines for empty text', () => {
  assert.deepEqual(wrapText('', 100, 14), []);
});

test('svgDoc wraps the body with size, title and the theme fonts', () => {
  const out = svgDoc({ width: 300, height: 100, theme: THEMES.dark, title: 'Hi & bye', body: '<rect/>' });
  assert.match(out, /^<svg [^>]*viewBox="0 0 300 100"/);
  assert.match(out, /<title>Hi &amp; bye<\/title>/);
  assert.match(out, /<rect\/>/);
  assert.match(out, /prefers-reduced-motion/);
  assert.ok(out.endsWith('</svg>\n'));
});

test('t renders escaped text with the font class, size and fill', () => {
  const out = t(10, 20, 'R&D', { size: 13, fill: '#fff', mono: true, weight: 600 });
  assert.equal(out, '<text x="10" y="20" class="m" font-size="13" font-weight="600" fill="#fff">R&amp;D</text>');
});

test('t can force an exact text length for alignment', () => {
  assert.match(t(0, 0, 'abc', { textLength: 42 }), /textLength="42" lengthAdjust="spacing"/);
});

test('monoWidth uses a fixed 0.6em advance per character', () => {
  assert.equal(monoWidth('abcde', 10), 30);
});

test('chip returns its width and draws a pill wider than its label', () => {
  const c = chip(5, 5, 'Angular', { size: 11, fill: '#000', stroke: '#111', color: '#eee' });
  assert.ok(c.width > textWidth('Angular', 11, true));
  assert.match(c.svg, /<rect x="5" y="5" width="[\d.]+" height="[\d.]+" rx="[\d.]+" fill="#000" stroke="#111"\/>/);
  assert.match(c.svg, />Angular<\/text>/);
});

test('both themes define the same tokens', () => {
  assert.deepEqual(Object.keys(THEMES.dark).sort(), Object.keys(THEMES.light).sort());
  assert.equal(THEMES.dark.accent, '#8ea3ff');
  assert.equal(THEMES.light.accent, '#3150d8');
});

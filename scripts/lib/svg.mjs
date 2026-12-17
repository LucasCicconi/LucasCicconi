import { FONT, MONO } from './theme.mjs';

export const r1 = (v) => Math.round(v * 10) / 10;

export function escapeXml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Width estimate in px. The visitor's font is unknown (Geist, Segoe UI, SF, Roboto...),
// so the factors lean wide: text may end a little early, but never overflows.
const NARROW = new Set([...'iljtfr.,:;\'!|()[]{} ·-']);
const WIDE = new Set([...'mwMW@%']);
export function textWidth(s, size, mono = false, weight = 400) {
  const str = String(s ?? '');
  if (mono) return str.length * size * 0.61;
  let em = 0;
  for (const ch of str) {
    if (NARROW.has(ch)) em += 0.3;
    else if (WIDE.has(ch)) em += 0.86;
    else if (ch >= 'A' && ch <= 'Z') em += 0.66;
    else if (ch >= '0' && ch <= '9') em += 0.58;
    else em += 0.54;
  }
  return em * size * (weight >= 600 ? 1.06 : 1);
}

// Exact advance used with textLength, so a cursor drawn after the text lands right after it.
export const monoWidth = (s, size) => String(s ?? '').length * size * 0.6;

export function wrapText(s, maxWidth, size, mono = false, weight = 400) {
  const words = String(s ?? '').split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && textWidth(next, size, mono, weight) > maxWidth) {
      lines.push(cur);
      cur = w;
    } else {
      cur = next;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

export function t(x, y, str, o = {}) {
  const a = [`x="${r1(x)}"`, `y="${r1(y)}"`, `class="${o.mono ? 'm' : 's'}${o.cls ? ' ' + o.cls : ''}"`];
  if (o.size) a.push(`font-size="${o.size}"`);
  if (o.weight) a.push(`font-weight="${o.weight}"`);
  if (o.fill) a.push(`fill="${o.fill}"`);
  if (o.anchor) a.push(`text-anchor="${o.anchor}"`);
  if (o.ls) a.push(`letter-spacing="${o.ls}"`);
  if (o.opacity != null) a.push(`opacity="${o.opacity}"`);
  if (o.textLength) a.push(`textLength="${r1(o.textLength)}" lengthAdjust="spacing"`);
  if (o.attrs) a.push(o.attrs);
  const inner = o.raw ? str : escapeXml(str);
  return `<text ${a.join(' ')}>${inner}</text>`;
}

// Multi-line paragraph; returns the svg and the y right after the last line.
export function para(x, y, str, maxWidth, o = {}) {
  const lh = o.lineHeight ?? o.size * 1.5;
  const lines = wrapText(str, maxWidth, o.size, o.mono, o.weight);
  const svg = lines.map((l, i) => t(x, y + i * lh, l, o)).join('');
  return { svg, lines: lines.length, bottom: y + (lines.length - 1) * lh };
}

export function chip(x, y, label, o = {}) {
  const size = o.size ?? 11;
  const padX = o.padX ?? size * 0.9;
  const h = o.height ?? size * 2.1;
  const width = r1(textWidth(label, size, true) + padX * 2);
  const svg =
    `<rect x="${r1(x)}" y="${r1(y)}" width="${width}" height="${r1(h)}" rx="${o.rx ?? 6}" fill="${o.fill}" stroke="${o.stroke}"/>` +
    t(x + width / 2, y + h / 2 + size * 0.36, label, { size, fill: o.color, mono: true, anchor: 'middle' });
  return { svg, width, height: h };
}

// Lays chips left to right and wraps to a new row when maxWidth is reached.
export function chipRow(x, y, labels, maxWidth, o = {}) {
  let cx = x, cy = y, out = '';
  const gap = o.gap ?? 8;
  for (const label of labels) {
    const probe = chip(0, 0, label, o);
    if (cx > x && cx + probe.width > x + maxWidth) {
      cx = x;
      cy += probe.height + gap;
    }
    const c = chip(cx, cy, label, o);
    out += c.svg;
    cx += c.width + gap;
  }
  const h = chip(0, 0, 'x', o).height;
  return { svg: out, bottom: cy + h };
}

export function svgDoc({ width, height, theme, title, body, extraCss = '' }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">
<title>${escapeXml(title)}</title>
<style>
.s{font-family:${FONT}}
.m{font-family:${MONO}}
@keyframes blink{0%,49%{opacity:1}50%,100%{opacity:0}}
.cursor{animation:blink 1.1s infinite}
@keyframes pulse{0%{opacity:.55;transform:scale(1)}70%,100%{opacity:0;transform:scale(2.4)}}
.pulse{transform-box:fill-box;transform-origin:center;animation:pulse 2s ease-out infinite}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}
${extraCss}
</style>
${body}
</svg>
`;
}

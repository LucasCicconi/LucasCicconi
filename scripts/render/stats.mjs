import { THEMES } from '../lib/theme.mjs';
import { t, svgDoc, textWidth, escapeXml, r1 } from '../lib/svg.mjs';
import { frame } from './static.mjs';
import { calendarStats, languageShares, levelThresholds, levelFor, toWeeks } from '../stats/compute.mjs';

const fmt = (lang, digits = 0) =>
  new Intl.NumberFormat(lang === 'pt' ? 'pt-BR' : 'en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });

function hexToRgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toHex = (rgb) => '#' + rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, k) => { const A = hexToRgb(a), B = hexToRgb(b); return toHex(A.map((v, i) => v + (B[i] - v) * k)); };
const shade = (c, k) => toHex(hexToRgb(c).map((v) => v * k));

// Sequential ramp: one hue (the site's accent), from the empty-cell surface to full accent.
export const ramp = (T) => [T.surface2, mix(T.surface2, T.accent, 0.3), mix(T.surface2, T.accent, 0.52), mix(T.surface2, T.accent, 0.76), T.accent];

const header = (x, y, str, T, anchor) => t(x, y, str, { size: 11, mono: true, weight: 600, fill: T.accent, ls: 2, anchor });
const span = (fill, s, extra = '') => `<tspan fill="${fill}"${extra}>${escapeXml(s)}</tspan>`;

function gapWeeks(weeks, gap) {
  if (!gap) return null;
  let ws = -1, we = -1;
  weeks.forEach((wk, w) => {
    if (wk.some((d) => d && d.date >= gap.from && d.date <= gap.to)) {
      if (ws < 0) ws = w;
      we = w;
    }
  });
  return ws < 0 ? null : [ws, we];
}

function legend(xRight, y, L, T) {
  const colors = ramp(T);
  const moreW = textWidth(L.stats.more, 10.5, true);
  const sqEnd = xRight - moreW - 8;
  const sqStart = sqEnd - colors.length * 15 + 4;
  let s = t(xRight, y, L.stats.more, { size: 10.5, mono: true, fill: T.muted, anchor: 'end' });
  colors.forEach((c, i) => { s += `<rect x="${sqStart + i * 15}" y="${y - 9.5}" width="11" height="11" rx="2.5" fill="${c}"/>`; });
  s += t(sqStart - 8, y, L.stats.less, { size: 10.5, mono: true, fill: T.muted, anchor: 'end' });
  return s;
}

// ---------- metric tiles ----------
function metrics(st, L, T, lang) {
  const W = 1000, H = 150, n = fmt(lang);
  const s0 = L.stats;
  const cal = calendarStats(st.days);
  const tiles = [
    [n.format(st.totalAllTime), s0.total[0], s0.total[1].replace('{year}', st.firstYear), T.accent],
    [n.format(cal.total), s0.lastYear[0], s0.lastYear[1], T.live],
    [n.format(st.repoCount), s0.repos[0], st.privateIncluded ? s0.repos[1] : s0.reposPublic, T.accent],
    [n.format(st.languages.length), s0.languages[0], s0.languages[1], T.live],
  ];
  let s = '';
  tiles.forEach(([val, label, sub, c], i) => {
    const x = i * 255;
    s += `<rect x="${x + 0.5}" y="0.5" width="234" height="${H - 1}" rx="14" fill="${T.surface}" stroke="${T.line}"/>`;
    s += `<rect x="${x + 24}" y="24" width="22" height="3" rx="1.5" fill="${c}"/>`;
    s += t(x + 22, 84, val, { size: 42, weight: 600, fill: T.ink, ls: -1.5 });
    s += t(x + 24, 110, label, { size: 11, mono: true, weight: 600, fill: T.ink2, ls: 2 });
    s += t(x + 24, 129, sub, { size: 11, mono: true, fill: T.muted });
  });
  return { name: 'metrics', svg: svgDoc({ width: W, height: H, theme: T, title: L.alt.metrics, body: s }) };
}

// ---------- languages: labeled bar list, one hue ----------
function languages(st, L, T, lang) {
  const W = 1000, shares = languageShares(st.languages, 6), pct = fmt(lang, 1);
  const rows = Math.ceil(shares.length / 2) || 1;
  const H = 92 + (rows - 1) * 34 + 30;
  let s = frame(W, H, T);
  s += header(36, 44, L.stats.langTitle, T);
  s += t(W - 36, 44, st.privateIncluded ? L.stats.langNote : L.stats.langNotePublic, { size: 11, mono: true, fill: T.muted, anchor: 'end' });
  const trackW = 220;
  shares.forEach((sh, i) => {
    const col = i < rows ? 0 : 1, row = i < rows ? i : i - rows;
    const x0 = 36 + col * 488, y = 92 + row * 34;
    const other = sh.name === null;
    s += t(x0, y, other ? L.stats.langOther : sh.name, { size: 14.5, fill: other ? T.muted : T.ink });
    s += `<rect x="${x0 + 130}" y="${y - 9}" width="${trackW}" height="8" rx="4" fill="${T.surface2}"/>`;
    s += `<rect x="${x0 + 130}" y="${y - 9}" width="${r1(Math.max(4, (trackW * sh.pct) / 100))}" height="8" rx="4" fill="${other ? T.muted : T.accent}"/>`;
    s += t(x0 + 440, y, `${pct.format(sh.pct)}%`, { size: 12.5, mono: true, fill: T.ink2, anchor: 'end' });
  });
  return { name: 'languages', svg: svgDoc({ width: W, height: H, theme: T, title: L.alt.languages, body: s }) };
}

// ---------- 2D calendar ----------
function heatmap(st, cfg, L, T, lang) {
  const W = 1000, weeks = toWeeks(st.days), colors = ramp(T);
  const th = levelThresholds(st.days.map((d) => d.count));
  const gx = 76, gy = 86, step = 16, cell = 13;
  const total = calendarStats(st.days).total;
  let s = header(36, 44, L.stats.heatTitle, T);
  s += t(W - 36, 44, span(T.ink, fmt(lang).format(total), ' font-weight="600"') + span(T.muted, ` ${L.stats.contributions}`), { size: 12, mono: true, raw: true, anchor: 'end' });

  let lastMonth = -1, lastX = -99;
  weeks.forEach((wk, w) => {
    const first = wk.find(Boolean);
    const m = new Date(`${first.date}T00:00:00Z`).getUTCMonth();
    const x = gx + w * step;
    if (m !== lastMonth) {
      if (x - lastX >= 30) { s += t(x, gy - 12, L.stats.months[m], { size: 11, mono: true, fill: T.muted }); lastX = x; }
      lastMonth = m;
    }
    wk.forEach((d, r) => {
      if (!d) return;
      const fill = colors[levelFor(d.count, th)];
      s += `<rect class="day" x="${x}" y="${gy + r * step}" width="${cell}" height="${cell}" rx="2.5" fill="${fill}"><title>${d.date}: ${d.count} ${escapeXml(L.stats.contributions)}</title></rect>`;
    });
  });
  [1, 3, 5].forEach((r, i) => { s += t(gx - 12, gy + r * step + 10, L.stats.days[i], { size: 10.5, mono: true, fill: T.muted, anchor: 'end' }); });

  const fy = gy + 7 * step + 12;
  const gw = gapWeeks(weeks, cfg.gap);
  if (gw) {
    const x1 = gx + gw[0] * step, x2 = gx + gw[1] * step + cell;
    const label = cfg.gap.label[lang];
    const cx = Math.max(36 + textWidth(label, 11, true) / 2, (x1 + x2) / 2);
    s += `<path d="M${x1} ${fy}V${fy + 6}H${x2}V${fy}" fill="none" stroke="${T.lineStrong}" stroke-width="1.5"/>`;
    s += t(cx, fy + 24, label, { size: 11, mono: true, fill: T.muted, anchor: 'middle' });
  }
  s += legend(W - 36, fy + 24, L, T);
  const H = fy + 46;
  return { name: 'heatmap', svg: svgDoc({ width: W, height: H, theme: T, title: L.alt.heatmap, body: frame(W, H, T) + s }) };
}

// ---------- 3D isometric ----------
function iso3d(st, cfg, L, T, lang) {
  const W = 1000, H = 462, weeks = toWeeks(st.days), colors = ramp(T);
  const th = levelThresholds(st.days.map((d) => d.count));
  const cal = calendarStats(st.days);
  const u = { x: 14, y: 2.6 }, v = { x: -7.5, y: 5.2 };
  const nW = weeks.length;
  const O = { x: Math.round((W - (nW * u.x - 7 * v.x)) / 2 - 7 * v.x), y: 250 };
  const P = (w, d, h = 0) => ({ x: O.x + w * u.x + d * v.x, y: O.y + w * u.y + d * v.y - h });
  const pts = (arr) => arr.map((p) => `${r1(p.x)},${r1(p.y)}`).join(' ');
  const maxH = 92;

  let s = header(36, 44, L.stats.isoTitle, T);
  s += t(W - 36, 44, span(T.ink, fmt(lang).format(cal.total), ' font-weight="600"') + span(T.muted, ` ${L.stats.contributions}`), { size: 12, mono: true, raw: true, anchor: 'end' });
  const figs = [
    [fmt(lang).format(cal.activeDays), '', L.stats.activeDays, T.accent],
    [fmt(lang).format(cal.longestStreak), ` ${L.stats.streakUnit}`, L.stats.streak, T.live],
    [fmt(lang, 1).format(cal.avgPerActive), '', L.stats.avg, T.accent],
  ];
  figs.forEach(([num, unit, label, c], i) => {
    const x = 36 + i * 190;
    s += `<rect x="${x}" y="66" width="22" height="3" rx="1.5" fill="${c}"/>`;
    s += t(x - 1, 104, span(T.ink, num) + (unit ? span(T.muted, unit, ' font-size="16" font-weight="500"') : ''), { size: 30, weight: 600, raw: true, ls: -0.8 });
    s += t(x, 126, label, { size: 11, mono: true, fill: T.muted });
  });
  s += legend(W - 36, 104, L, T);
  s += t(W - 36, 126, L.stats.heightNote, { size: 10.5, mono: true, fill: T.muted, anchor: 'end' });

  // floor
  const k = 0.41; // each bar covers 82% of its cell, leaving a gap between bars
  const corners = (w, d, h) => {
    const c = { w: w + 0.5, d: d + 0.5 };
    return [P(c.w - k, c.d - k, h), P(c.w + k, c.d - k, h), P(c.w + k, c.d + k, h), P(c.w - k, c.d + k, h)];
  };
  let floor = '', bars = [];
  weeks.forEach((wk, w) => wk.forEach((d, r) => {
    if (!d) return;
    floor += `<polygon points="${pts(corners(w, r, 0))}" fill="${T.surface2}"/>`;
    if (d.count > 0) bars.push({ w, r, d });
  }));
  s += floor;

  const gw = gapWeeks(weeks, cfg.gap);
  if (gw) {
    const a = P(gw[0], 0), b = P(gw[1] + 1, 0), c = P(gw[1] + 1, 7), e = P(gw[0], 7);
    s += `<polygon points="${pts([a, b, c, e])}" fill="none" stroke="${T.muted}" stroke-opacity="0.55" stroke-dasharray="4 4"/>`;
    const mid = P((gw[0] + gw[1] + 1) / 2, 3.5);
    s += t(mid.x, mid.y - 30, cfg.gap.label[lang], { size: 11, mono: true, fill: T.muted, anchor: 'middle' });
  }

  bars.sort((a, b) => (a.w * u.y + a.r * v.y) - (b.w * u.y + b.r * v.y) || a.w - b.w);
  for (const { w, r, d } of bars) {
    const h = 4 + (maxH - 4) * Math.sqrt(d.count / Math.max(1, cal.max));
    const top = colors[levelFor(d.count, th)];
    const [A, B, C, D] = corners(w, r, 0);
    const [A2, B2, C2, D2] = corners(w, r, h);
    s += `<g><title>${d.date}: ${d.count} ${escapeXml(L.stats.contributions)}</title>` +
      `<polygon points="${pts([D, C, C2, D2])}" fill="${shade(top, 0.78)}"/>` +
      `<polygon points="${pts([B, C, C2, B2])}" fill="${shade(top, 0.6)}"/>` +
      `<polygon points="${pts([A2, B2, C2, D2])}" fill="${top}"/></g>`;
  }

  [1, 3, 5].forEach((r, i) => {
    const p = P(0, r + 0.5);
    s += t(p.x - 12, p.y + 4, L.stats.days[i], { size: 10.5, mono: true, fill: T.muted, anchor: 'end' });
  });
  let lastMonth = -1, lastX = -99;
  weeks.forEach((wk, w) => {
    const m = new Date(`${wk.find(Boolean).date}T00:00:00Z`).getUTCMonth();
    if (m === lastMonth) return;
    lastMonth = m;
    const p = P(w, 7);
    if (p.x - lastX < 34) return;
    lastX = p.x;
    s += t(p.x, p.y + 20, L.stats.months[m], { size: 10.5, mono: true, fill: T.muted });
  });
  return { name: 'contrib-3d', svg: svgDoc({ width: W, height: H, theme: T, title: L.alt.iso, body: frame(W, H, T) + s }) };
}

export function renderStats(st, cfg, lang, themeName) {
  const T = THEMES[themeName];
  const L = cfg.i18n[lang];
  return [metrics(st, L, T, lang), languages(st, L, T, lang), heatmap(st, cfg, L, T, lang), iso3d(st, cfg, L, T, lang)];
}

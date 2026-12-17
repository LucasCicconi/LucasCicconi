import { createHash } from 'node:crypto';
import { THEMES } from '../lib/theme.mjs';
import { t, para, chip, chipRow, svgDoc, textWidth, monoWidth, escapeXml, r1 } from '../lib/svg.mjs';

const hash7 = (s) => createHash('sha1').update(s).digest('hex').slice(0, 7);
export const toneColor = (T, k) => ({ accent: T.accent, live: T.live, ink: T.ink2, muted: T.muted })[k] ?? T.accent;

export function frame(w, h, T, { fill = T.surface, rx = 14 } = {}) {
  return `<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="${rx}" fill="${fill}" stroke="${T.line}"/>`;
}
export function diamond(cx, cy, s, fill) {
  return `<rect x="${r1(cx - s / 2)}" y="${r1(cy - s / 2)}" width="${s}" height="${s}" fill="${fill}" transform="rotate(45 ${r1(cx)} ${r1(cy)})"/>`;
}
export function liveDot(cx, cy, r, color) {
  return `<circle class="pulse" cx="${r1(cx)}" cy="${r1(cy)}" r="${r}" fill="${color}"/><circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r}" fill="${color}"/>`;
}
const span = (fill, s, extra = '') => `<tspan fill="${fill}"${extra}>${escapeXml(s)}</tspan>`;

// ---------- banner ----------
function banner(cfg, L, T) {
  const W = 1000, H = 330, b = L.banner;
  const typeSize = 14, tx = 58, ty = 284;
  const tw = monoWidth(b.typing, typeSize);
  const n = b.typing.length;
  const steps = Array.from({ length: n + 1 }, (_, i) => i);
  const keyTimes = steps.map((i) => (i / n).toFixed(4)).join(';');
  const widths = steps.map((i) => r1((i * tw) / n)).join(';');
  const cursorXs = steps.map((i) => r1(tx + (i * tw) / n + 5)).join(';');
  const anim = (attr, values) =>
    `<animate attributeName="${attr}" values="${values}" keyTimes="${keyTimes}" calcMode="discrete" begin="0.8s" dur="${(n * 0.055).toFixed(2)}s" fill="freeze"/>`;

  let s = `<defs>
<pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="${T.line}" stroke-width="1"/></pattern>
<radialGradient id="fadeG" cx="0.28" cy="0.15" r="0.95"><stop offset="0" stop-color="#fff" stop-opacity="0.95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<mask id="fade"><rect width="${W}" height="${H}" fill="url(#fadeG)"/></mask>
<radialGradient id="glow" cx="0.78" cy="0.42" r="0.42"><stop offset="0" stop-color="${T.accent}" stop-opacity="0.14"/><stop offset="1" stop-color="${T.accent}" stop-opacity="0"/></radialGradient>
<clipPath id="card"><rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="16"/></clipPath>
<clipPath id="typing"><rect x="${tx - 2}" y="${ty - 18}" width="0" height="26">${anim('width', widths)}</rect></clipPath>
</defs>`;
  s += frame(W, H, T, { fill: T.bg, rx: 16 });
  s += `<g clip-path="url(#card)"><rect width="${W}" height="${H}" fill="url(#grid)" mask="url(#fade)" opacity="0.7"/><rect width="${W}" height="${H}" fill="url(#glow)"/></g>`;

  // status pill + place
  const st = 12.5;
  const pillW = textWidth(b.status, st, true) + 46;
  s += `<rect x="40" y="34" width="${r1(pillW)}" height="30" rx="15" fill="${T.surface}" stroke="${T.line}"/>`;
  s += liveDot(57, 49, 4, T.live);
  s += t(70, 53.5, b.status, { size: st, mono: true, fill: T.ink2 });
  s += t(40 + pillW + 14, 53.5, '/', { size: st, mono: true, fill: T.lineStrong });
  s += t(40 + pillW + 32, 53.5, b.place, { size: st, mono: true, fill: T.muted });

  // name, bars, role, headline
  s += t(38, 132, b.name, { size: 60, weight: 600, fill: T.ink, ls: -2 });
  s += `<rect x="40" y="150" width="30" height="3" rx="1.5" fill="${T.accent}"/><rect x="76" y="150" width="12" height="3" rx="1.5" fill="${T.live}"/>`;
  s += t(40, 180, b.role, { size: 12, mono: true, fill: T.accent, ls: 2.2, weight: 500 });
  s += t(40, 220, b.headline[0], { size: 23, weight: 500, fill: T.ink, ls: -0.4 });
  s += t(40, 249, b.headline[1], { size: 23, weight: 500, fill: T.muted, ls: -0.4 });

  // typing line
  s += t(40, ty, '›', { size: 16, mono: true, fill: T.accent, weight: 700 });
  s += t(tx, ty, b.typing, { size: typeSize, mono: true, fill: T.ink2, textLength: tw, attrs: 'clip-path="url(#typing)"' });
  s += `<rect class="cursor" x="${tx + 5}" y="${ty - 13}" width="8" height="17" fill="${T.accent}">${anim('x', cursorXs)}</rect>`;
  s += t(40, 314, b.tags, { size: 10.5, mono: true, fill: T.muted, ls: 2.4 });

  // code window
  const wx = 582, wy = 40, ww = 380, wh = 256, cs = 11.5;
  s += `<rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" rx="12" fill="${T.surface}" stroke="${T.line}"/>`;
  s += `<path d="M${wx} ${wy + 34}H${wx + ww}" stroke="${T.line}"/>`;
  s += [0, 1, 2].map((i) => `<circle cx="${wx + 20 + i * 16}" cy="${wy + 17}" r="5" fill="${T.lineStrong}"/>`).join('');
  s += t(wx + ww / 2, wy + 21.5, 'lucas.ts', { size: 11.5, mono: true, fill: T.muted, anchor: 'middle' });
  const P = (str) => span(T.muted, str);
  const S = (str) => span(T.live, `"${str}"`);
  const value = (v) => (Array.isArray(v) ? P('[') + v.map(S).join(P(', ')) + P(']') : S(v));
  const lines = [
    span(T.accent, 'const') + span(T.ink, ' lucas') + P(' = {'),
    ...b.code.map(([k, v]) => span(T.ink2, `  ${k}`) + P(': ') + value(v) + P(',')),
    P('};'),
  ];
  lines.forEach((ln, i) => {
    const y = wy + 62 + i * 24;
    s += t(wx + 30, y, String(i + 1), { size: cs, mono: true, fill: T.muted, anchor: 'end', opacity: 0.55 });
    s += `<text x="${wx + 44}" y="${y}" class="m" font-size="${cs}" xml:space="preserve">${ln}</text>`;
  });
  return { name: 'banner', svg: svgDoc({ width: W, height: H, theme: T, title: L.alt.banner, body: s }) };
}

// ---------- language toggle ----------
function langToggle(L, T) {
  const W = 112, H = 36;
  const activeIdx = L.toggle.active === 'EN' ? 0 : 1;
  let s = `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="18" fill="${T.surface}" stroke="${T.lineStrong}"/>`;
  s += `<rect x="${4 + activeIdx * 52}" y="4" width="52" height="28" rx="14" fill="${T.accentSoft}" stroke="${T.accent}" stroke-opacity="0.45"/>`;
  ['EN', 'PT'].forEach((lab, i) => {
    s += t(30 + i * 52, 22.5, lab, { size: 12, mono: true, weight: 600, anchor: 'middle', fill: i === activeIdx ? T.accent : T.muted, ls: 1 });
  });
  return { name: 'lang-toggle', svg: svgDoc({ width: W, height: H, theme: T, title: L.toggle.alt, body: s }) };
}

// ---------- buttons ----------
function icon(id, x, y, color, T) {
  switch (id) {
    case 'linkedin':
      return `<rect x="${x + 0.75}" y="${y + 0.75}" width="14.5" height="14.5" rx="3.5" fill="none" stroke="${color}" stroke-width="1.5"/>` +
        t(x + 8, y + 11.6, 'in', { size: 9, weight: 700, fill: color, anchor: 'middle' });
    case 'portfolio':
      return `<g fill="none" stroke="${color}" stroke-width="1.4"><circle cx="${x + 8}" cy="${y + 8}" r="7"/><ellipse cx="${x + 8}" cy="${y + 8}" rx="3.2" ry="7"/><path d="M${x + 1} ${y + 8}H${x + 15}"/></g>`;
    case 'store':
      return liveDot(x + 8, y + 8, 4, T.live);
    case 'email':
      return `<g fill="none" stroke="${color}" stroke-width="1.4" stroke-linejoin="round"><rect x="${x + 0.7}" y="${y + 2.2}" width="14.6" height="11.6" rx="2"/><path d="M${x + 1.5} ${y + 3.5}L${x + 8} ${y + 8.8}L${x + 14.5} ${y + 3.5}"/></g>`;
    default:
      return '';
  }
}
function button(btn, lang, T) {
  const label = btn.label[lang], size = 12.5, H = 40, ls = 1.2;
  const W = Math.ceil(16 + 16 + 10 + monoWidth(label, size) + label.length * ls + 18);
  const fill = btn.primary ? T.accent : T.surface;
  const stroke = btn.primary ? T.accent : T.lineStrong;
  const color = btn.primary ? T.accentInk : T.ink;
  let s = `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="9" fill="${fill}" stroke="${stroke}"/>`;
  s += icon(btn.id, 16, 12, color, T);
  s += t(42, 24.6, label, { size, mono: true, weight: 600, fill: color, ls });
  return { name: `button-${btn.id}`, svg: svgDoc({ width: W, height: H, theme: T, title: label, body: s }) };
}

// ---------- section headers ----------
function section(key, L, T) {
  const [n, cmd, label] = L.sections[key];
  const W = 1000, H = 58, size = 14, x = 66;
  const prompt = `lucas@github:~$ ${cmd}`;
  const pw = monoWidth(prompt, size);
  let s = frame(W, H, T, { rx: 12 });
  s += `<rect x="16" y="17" width="3" height="24" rx="1.5" fill="${T.accent}"/>`;
  s += t(32, 33.8, n, { size: 13, mono: true, weight: 600, fill: T.accent });
  s += t(x, 33.8, span(T.live, 'lucas@github') + span(T.muted, ':~$') + span(T.ink, ` ${cmd}`, ' font-weight="600"'), { size, mono: true, raw: true, textLength: pw });
  s += `<rect class="cursor" x="${r1(x + pw + 6)}" y="21" width="8.5" height="17" fill="${T.accent}"/>`;
  s += t(W - 24, 33, label, { size: 11, mono: true, fill: T.muted, ls: 2.5, anchor: 'end' });
  return { name: `section-${key}`, svg: svgDoc({ width: W, height: H, theme: T, title: `${n} ${label}`, body: s }) };
}

// ---------- about ----------
function about(L, T) {
  const W = 1000, a = L.about;
  const p = para(36, 58, a.intro, 928, { size: 18, fill: T.ink2, lineHeight: 29 });
  let s = p.svg;
  let y = p.bottom + 30;
  s += `<rect x="36" y="${y}" width="48" height="3" rx="1.5" fill="${T.accent}"/>`;
  y += 44;
  a.rows.forEach(([label, val], i) => {
    const c = i === 0 ? T.live : T.accent;
    s += diamond(41, y - 4.5, 7, c);
    s += t(58, y, label, { size: 11.5, mono: true, weight: 600, fill: c, ls: 2 });
    s += t(230, y, val, { size: 15.5, fill: T.ink2 });
    y += 34;
  });
  const H = y + 2;
  return { name: 'about', svg: svgDoc({ width: W, height: H, theme: T, title: L.alt.about, body: frame(W, H, T) + s }) };
}

// ---------- highlights ----------
function highlight(h, i, T) {
  const W = 330, H = 196, c = toneColor(T, h.tone);
  let s = `<defs><clipPath id="c"><rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="14"/></clipPath></defs>`;
  s += frame(W, H, T);
  s += `<rect x="0" y="0" width="${W}" height="3" fill="${c}" clip-path="url(#c)"/>`;
  s += `<circle cx="52" cy="64" r="27" fill="${c}" fill-opacity="0.12" stroke="${c}" stroke-width="1.5"/>`;
  if (h.badge === 'live') s += liveDot(52, 64, 6.5, c);
  else s += t(52, h.badge.length > 2 ? 69 : 70, h.badge, { size: h.badge.length > 2 ? 14 : 17, weight: 700, fill: c, anchor: 'middle' });
  s += t(96, 57, h.label, { size: 10.5, mono: true, weight: 600, fill: c, ls: 1.8 });
  s += t(96, 82, h.title, { size: 19, weight: 600, fill: T.ink, ls: -0.3 });
  s += t(24, 126, h.meta, { size: 11, mono: true, fill: T.muted });
  s += para(24, 152, h.desc, W - 48, { size: 14, fill: T.ink2, lineHeight: 21 }).svg;
  return { name: `highlight-${i + 1}`, svg: svgDoc({ width: W, height: H, theme: T, title: `${h.title}: ${h.desc}`, body: s }) };
}

// ---------- career ----------
function career(L, T) {
  const W = 1000, mainX = 320, mainW = W - mainX - 40;
  let y = 54, body = '';
  const dots = [];
  for (const e of L.career) {
    dots.push({ y: y - 5, e });
    body += t(64, y, hash7(e.org + e.when), { size: 12, mono: true, fill: T.accent });
    if (e.head) body += chip(124, y - 15, `${e.head} → main`, { size: 10, fill: T.accentSoft, stroke: T.accent, color: T.accent }).svg;
    body += t(64, y + 23, e.when, { size: 12, mono: true, fill: T.muted });
    body += t(mainX, y, e.org, { size: 17, weight: 600, fill: T.ink, ls: -0.2 });
    body += t(mainX, y + 24, e.role, { size: 14, fill: T.accent });
    const p = para(mainX, y + 51, e.desc, mainW, { size: 14.5, fill: T.ink2, lineHeight: 22 });
    body += p.svg;
    y = p.bottom + 50;
  }
  const H = y - 50 + 34;
  let s = frame(W, H, T);
  s += `<path d="M40 ${dots[0].y}V${dots.at(-1).y}" stroke="${T.lineStrong}" stroke-width="2"/>`;
  for (const { y: dy, e } of dots) {
    if (e.head) s += `<circle cx="40" cy="${dy}" r="11" fill="none" stroke="${T.accent}" stroke-opacity="0.35"/><circle cx="40" cy="${dy}" r="6.5" fill="${T.accent}"/>`;
    else s += `<circle cx="40" cy="${dy}" r="5.5" fill="${T.surface}" stroke="${e.tail ? T.muted : T.accent}" stroke-width="2"/>`;
  }
  return { name: 'career', svg: svgDoc({ width: W, height: H, theme: T, title: L.alt.career, body: s + body }) };
}

// ---------- projects ----------
function project(p, lang, T) {
  const W = 490, H = 250, x = p[lang], c = toneColor(T, p.tone);
  let s = `<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c}" stop-opacity="0.10"/><stop offset="0.65" stop-color="${c}" stop-opacity="0"/></linearGradient>
<linearGradient id="top" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset="0.5" stop-color="${c}" stop-opacity="0.9"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>
</defs>`;
  s += frame(W, H, T);
  s += `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="14" fill="url(#bg)"/>`;
  s += `<rect x="${W * 0.2}" y="0" width="${W * 0.6}" height="2" fill="url(#top)"/>`;
  // Private repos get a lock before the label (fixed spot: title widths depend on the visitor's font).
  if (p.private) {
    s += `<g fill="none" stroke="${c}" stroke-width="1.5"><rect x="24.5" y="33" width="10" height="8" rx="1.8"/><path d="M27 33V30.6a2.5 2.5 0 0 1 5 0V33"/></g>`;
  }
  s += t(p.private ? 42 : 24, 42, x.label, { size: 10.5, mono: true, weight: 600, fill: c, ls: 1.6 });

  const sw = monoWidth(x.status, 10) + x.status.length * 0.8 + 32;
  const sx = W - 24 - sw;
  s += `<rect x="${r1(sx)}" y="24" width="${r1(sw)}" height="25" rx="12.5" fill="${c}" fill-opacity="0.1" stroke="${c}" stroke-opacity="0.45"/>`;
  s += p.tone === 'live' ? liveDot(sx + 13, 36.5, 3.2, c) : `<circle cx="${r1(sx + 13)}" cy="36.5" r="3.2" fill="${c}"/>`;
  s += t(sx + 22, 40.4, x.status, { size: 10, mono: true, weight: 600, fill: c, ls: 0.8 });

  s += t(24, 86, x.name, { size: 26, weight: 600, fill: T.ink, ls: -0.6 });
  const d = para(24, 120, x.desc, W - 48, { size: 14.5, fill: T.muted, lineHeight: 22 });
  if (d.lines > 4) throw new Error(`Project "${x.name}" (${lang}): description needs ${d.lines} lines, max 4. Shorten it in profile.config.mjs.`);
  s += d.svg;
  const tags = chipRow(24, H - 46, p.tags, W - 48 - 34, { size: 10.5, padX: 8, gap: 6, fill: T.surface2, stroke: T.line, color: T.ink2 });
  if (tags.bottom > H - 18) throw new Error(`Project "${x.name}": too many tags for one row. Remove some in profile.config.mjs.`);
  s += tags.svg;
  if (p.href) s += t(W - 24, H - 28, '↗', { size: 16, mono: true, fill: T.muted, anchor: 'end' });
  return { name: `project-${p.id}`, svg: svgDoc({ width: W, height: H, theme: T, title: `${x.name}: ${x.desc}`, body: s }) };
}

// ---------- stack groups ----------
function stackGroups(L, T) {
  const W = 1000;
  let y = 46, s = '';
  for (const [label, items] of L.stack) {
    s += diamond(39, y - 4, 7, T.accent);
    s += t(54, y, label, { size: 11.5, mono: true, weight: 600, fill: T.accent, ls: 2 });
    const row = chipRow(210, y - 16.5, items, W - 210 - 30, { size: 11.5, fill: T.surface2, stroke: T.line, color: T.ink2 });
    s += row.svg;
    y = row.bottom + 36;
  }
  const H = y - 36 + 26;
  return { name: 'stack-groups', svg: svgDoc({ width: W, height: H, theme: T, title: L.alt.stackGroups, body: frame(W, H, T) + s }) };
}

// ---------- contact ----------
function contact(L, T) {
  const W = 1000, H = 140, c = L.contact;
  let s = frame(W, H, T);
  s += t(W / 2, 54, c.line, { size: 19, weight: 500, fill: T.ink, anchor: 'middle', ls: -0.2 });
  s += t(W / 2, 84, c.sub, { size: 14.5, fill: T.muted, anchor: 'middle' });
  const footer = `✓ ${c.footer}`;
  const fw = monoWidth(footer, 12);
  s += t(W / 2, 118, span(T.live, '✓') + span(T.muted, ` ${c.footer}`), { size: 12, mono: true, raw: true, anchor: 'middle', textLength: fw });
  s += `<rect class="cursor" x="${r1(W / 2 + fw / 2 + 6)}" y="107" width="7.5" height="14" fill="${T.accent}"/>`;
  return { name: 'contact', svg: svgDoc({ width: W, height: H, theme: T, title: L.alt.contact, body: s }) };
}

export function renderStatic(cfg, lang, themeName) {
  const T = THEMES[themeName];
  const L = cfg.i18n[lang];
  return [
    banner(cfg, L, T),
    langToggle(L, T),
    ...cfg.buttons.map((b) => button(b, lang, T)),
    ...Object.keys(L.sections).map((k) => section(k, L, T)),
    about(L, T),
    ...L.highlights.map((h, i) => highlight(h, i, T)),
    career(L, T),
    ...cfg.projects.map((p) => project(p, lang, T)),
    stackGroups(L, T),
    contact(L, T),
  ];
}

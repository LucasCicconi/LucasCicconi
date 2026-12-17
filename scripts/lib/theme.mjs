// Tokens copied from lucascicconi.github.io (:root and :root[data-theme="dark"]).
export const THEMES = {
  dark: {
    name: 'dark',
    bg: '#0b0c0f',
    surface: '#13151a',
    surface2: '#1a1d23',
    ink: '#eceef2',
    ink2: '#c9ccd3',
    muted: '#979ca8',
    line: '#23262e',
    lineStrong: '#30343e',
    accent: '#8ea3ff',
    accentInk: '#0b0c0f',
    accentSoft: '#1a2042',
    live: '#3ccf7f',
  },
  light: {
    name: 'light',
    bg: '#f6f6f3',
    surface: '#ffffff',
    surface2: '#efefeb',
    ink: '#111318',
    ink2: '#2b2f37',
    muted: '#5d626d',
    line: '#e1e1dc',
    lineStrong: '#cfcfc8',
    accent: '#3150d8',
    accentInk: '#ffffff',
    accentSoft: '#e8ecfd',
    live: '#1f9d55',
  },
};

// A GitHub README shows SVGs as <img>, which cannot load web fonts:
// Geist is used when the visitor has it installed, otherwise the system font.
export const FONT =
  'Geist, "Geist Sans", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
export const MONO =
  '"Geist Mono", ui-monospace, SFMono-Regular, "SF Mono", "Cascadia Mono", Menlo, Consolas, "Liberation Mono", monospace';

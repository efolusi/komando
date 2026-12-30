// The parts every page of the site shares: the head, the header, the footer, the page frame, and the small pieces the
// pages are built from (icons, the drawings in art/, the logos in glyphs/, the mark). The markup is the markup of design
// round 4 (approved 2026-12-22), class for class; assets/site.css styles it on Meridian's tokens.
// build.mjs (the home, the docs home, not-found and the shell) and pages.mjs (pricing, security, compare, download) use them.
//
// In a partial, {{root}} is the way from the page up to web/site/ ("../" or "../../"), data-nav="ID" marks a nav
// link the builder sets aria-current="page" on, and {{switch}} is the address of the page in the other language.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SVGS } from '@efolusi/meridian/icons/_svg.js';
import { LABELS as THEME_LABELS } from '@efolusi/meridian/theme';

export const HERE = dirname(fileURLToPath(import.meta.url));
export const SITE_URL = 'https://komando.efolusi.com/';
// the folder a language lives in, under the site's root
export const BASE = { en: '', id: 'id/' };
export const GITHUB = 'https://github.com/sgnd/komando';
export const INSTALL = "curl --proto '=https' --tlsv1.2 -fsSL https://raw.githubusercontent.com/sgnd/komando/main/install.sh | sh";

// Platform terms, Privacy notice and Status are efolusi.com's pages. They are in the footer only once the draft pages
// are switched on (content/drafts/config.json, README "Draft pages").
export const DRAFTS_ON = JSON.parse(readFileSync(join(HERE, 'content', 'drafts', 'config.json'), 'utf8')).switchedOn === true;

// The year in the footer is worked out at build time; the pages are committed, so rebuild in January.
const YEAR = new Date().getFullYear();

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Text that names its sources: each [words, link] makes the first place the words stand a link, through to(). */
export const linked = (text, links = [], to = (l) => l) =>
  links.reduce((h, [w, l]) => h.replace(esc(w), () => `<a href="${esc(to(l))}">${esc(w)}</a>`), esc(text));
// codeText is the HTML inside a <code> element: a command, flag or address wraps only at a space,
// after a / or |, or after a , = & or : (not a :/) that has two characters before it, never
// inside a word or a flag such as --dry-run. In a word of more than 20 characters a "." may end a line too, when it ends
// a host label: at least 3 label characters before it, a label of at least 2 that starts with a letter after it, and a
// "." or "/" after that label, so a version (v0.33.1, vX.Y.Z) and a file ending (install.sh) never split. Each piece
// between those points that holds more than ASCII letters, digits and "_" and has at most 24 characters is one
// unbreakable span (class nb, white-space: nowrap in assets/site.css); a longer one is cut into spans of at most 24
// (after its last "-" or "_" that fits, else at 24), joined by <wbr>, so it breaks only at those joins. A <wbr> marks each break point.
// The same rule as codeHTML in scripts/docsgen and code_html in docs/build_apps.py.
export const CODE_PIECE_MAX = 24; // the longest nb span: 24 characters of code fit a 320 px screen
const isPlain = (c) => /^[A-Za-z0-9_]$/.test(c);
// whether a line may end after w[i]; it holds its own helpers, so test/code-wrap.test.mjs can run its source in a page
export function breakAfter(w, i) {
  const plain = (c) => /^[A-Za-z0-9_]$/.test(c);
  const letter = (c) => /^[A-Za-z]$/.test(c);
  if (i + 1 >= w.length || w[i + 1] === w[i]) return false;
  const c = w[i], n = w[i + 1];
  if ('/|'.includes(c)) return true;
  if (',=&'.includes(c)) return i >= 2;
  if (c === ':') return i >= 2 && n !== '/';
  if (c !== '.' || w.length <= 20 || !letter(n)) return false;
  const label = (x) => plain(x) || x === '-';
  let before = 0; while (i - 1 - before >= 0 && label(w[i - 1 - before])) before++;
  let after = 0; while (i + 1 + after < w.length && label(w[i + 1 + after])) after++;
  const end = i + 1 + after;
  return before >= 3 && after >= 2 && end < w.length && './'.includes(w[end]);
}
function piece(p) {
  if ([...p].every(isPlain)) return esc(p);
  const spans = [];
  for (let k = 0; k < p.length;) {
    let end = Math.min(k + CODE_PIECE_MAX, p.length);
    if (end < p.length) for (let j = end; j > k; j--) if ('-_'.includes(p[j - 1])) { end = j; break; }
    spans.push(`<span class="nb">${esc(p.slice(k, end))}</span>`);
    k = end;
  }
  return spans.join('<wbr>');
}
function codeWord(w) {
  const out = []; let start = 0;
  for (let i = 0; i < w.length; i++) if (breakAfter(w, i)) { out.push(piece(w.slice(start, i + 1)), '<wbr>'); start = i + 1; }
  if (start < w.length) out.push(piece(w.slice(start)));
  return out.join('');
}
export const codeText = (s) => String(s).split(/(\s+)/).map((part) => !part || /^\s+$/.test(part) ? part : codeWord(part)).join('');
// The <code> elements of a copy string that holds markup: their text goes through codeText.
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
export const codeTags = (html) => String(html).replace(/<code>([^<]*)<\/code>/g, (_, t) => `<code>${codeText(unesc(t))}</code>`);
/** The site's section header with an icon: the disc, the title (h2) and one line under it. */
export const sectionHead = (glyph, title, line) => `<div class="sec-head sec-head-icon" data-reveal><div class="disc">${icon(glyph, 22)}</div><h2 class="t-h2">${esc(title)}</h2><p class="t-lead">${line}</p></div>`;
// `code` in a plain string becomes <code>
export const inline = (s) => String(s).split(/`([^`]+)`/).map((part, i) => i % 2 ? `<code>${codeText(part)}</code>` : esc(part)).join('');

// Three glyphs the design draws itself on Meridian's 24 px grid and 2 px stroke (listed for the design system).
const EXTRA = {
  layers: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  pointer: '<path d="M4 3l7 18 2.6-7.4L21 11z" fill="var(--surface-card)"/>',
  fingerprint: '<path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"/><path d="M14 13.12c0 2.38 0 6.38-1 8.88"/><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"/><path d="M2 12a10 10 0 0 1 18-6"/><path d="M2 16h.01"/><path d="M21.8 16c.2-2 .131-5.354 0-6"/><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"/><path d="M8.65 22c.21-.66.45-1.32.57-2"/><path d="M9 6.8a6 6 0 0 1 9 5.2v2"/>',
};

/** A Meridian glyph drawn the design's way (2 px stroke), hidden from screen readers: the words beside it carry the meaning. */
export function icon(name, size = 20, cls = '') {
  let inner = EXTRA[name];
  if (!inner) {
    const svg = SVGS[name];
    if (!svg) throw new Error(`no Meridian icon ${name}`);
    inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/\s*\n\s*/g, '').replace(/><\/(path|circle|rect|line|polyline|polygon|ellipse)>/g, '/>');
  }
  return `<svg class="i${cls ? ` ${cls}` : ''}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}

// The official mark, three chevrons on a 64 by 64 artboard, in the forms of efolusi/efolusi brand/logos/, copied into
// brand/ as they are: komando.svg (one colour), komando-light.svg and komando-dark.svg (copper, without a box: the
// footer), komando-box-light.svg and komando-box-dark.svg (with the box: the header). The tab icons are that folder's
// favicons/komando/, at the root of the site.
const brand = (name) => readFileSync(join(HERE, 'brand', name), 'utf8');
export const MARK_PATH = brand('komando.svg').match(/ d="([^"]+)"/)[1];
/** The mark without a box, in the text colour; site.css gives the footer's the copper of komando-light/-dark.svg. */
export const mark = (size) => `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><path fill="currentColor" d="${MARK_PATH}"/></svg>`;
const boxPaths = (name) => [...brand(name).matchAll(/<path fill="(#[0-9A-Fa-f]{6})" d="([^"]+)"\/>/g)].map((m) => `<path fill="${m[1]}" d="${m[2]}"/>`).join('');
const BOX = boxPaths('komando-box-light.svg');
// Komando's box is one picture on a light and a dark page; if the two files ever differ, the header must draw both
if (!BOX || BOX !== boxPaths('komando-box-dark.svg')) throw new Error('brand/komando-box-light.svg and -dark.svg differ: draw both forms in header()');
/** The mark with its box, in the box form's own colours. */
export const markBox = (size) => `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">${BOX}</svg>`;
// the version of the tab icons in their addresses, so that a browser fetches new ones: the day the logo files were taken
export const ICONS_V = '2026-12-24';

/** A product logo with its name written beside it; spec is a glyphs/ name, name:Label to show another name, or
 * :Label for a name with no mark (no icon set we may use has one). */
export function named(spec, size = 20) {
  const [name, label] = spec.split(':');
  if (!name) return `<span class="named">${esc(label)}</span>`;
  const s = readFileSync(join(HERE, 'glyphs', `${name}.svg`), 'utf8');
  const d = s.match(/ d="([^"]+)"/)[1];
  return `<span class="named"><svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>${esc(label || s.match(/<title>([^<]+)<\/title>/)[1])}</span>`;
}

/**
 * A drawing of art/, with one sentence that says what it shows, or hidden when the words beside it say it all. Its lines
 * carry a kind (k-fine, k-flow, k-bar, k-shackle; an edge has none) and site.css gives each kind one width in screen
 * pixels, so a line is as wide on a small page picture as on the hero stage.
 */
export const art = (name, label) => readFileSync(join(HERE, 'art', `${name}.svg`), 'utf8').trim()
  .replace('<svg ', label ? `<svg class="art" role="img" aria-label="${esc(label)}" focusable="false" width="100%" height="100%" ` : '<svg class="art" aria-hidden="true" focusable="false" width="100%" height="100%" ');

/** Where a link goes from a page: a site page ('' is the home page, 'pricing/', 'docs/#guides') or an outside address. */
export function href(link, root, lang) {
  if (/^(https?:|#|mailto:)/.test(link)) return link;
  // the home page from itself: an empty address reloads it, so it is ./
  return `${root}${BASE[lang]}${link}` || './';
}

/**
 * The header every product site shares (Meridian's header standard, form A, 2026-12-26): the skip link, the mark and
 * name, the four page links (Product, Pricing, Compare, Docs), then the tools in this order: the language (a globe and
 * the code of the language it switches to), the theme, GitHub as an icon alone, and the filled Download. Every tool is
 * 44 px and carries a tooltip (data-tip) that shows on hover and on keyboard focus. Below the fold width the bar keeps
 * the mark and the menu button; the panel holds the four links, Download full width, then language, theme and GitHub
 * in one row.
 */
export function header(c, root, switchHref, current = null) {
  const lang = c.meta.lang;
  const s = c.shell.switch;
  const nav = () => c.shell.nav.map((l) => `<a href="${href(l.page, root, lang)}" data-nav="${l.id}"${l.id === current ? ' aria-current="page"' : ''}>${esc(l.label)}</a>`).join('');
  const dl = href('download/', root, lang);
  const tools = (cls) => `<a class="head-lang${cls}" href="${switchHref}" hreflang="${s.hrefLang}" lang="${s.hrefLang}" aria-label="${esc(`${s.label} (${s.code})`)}" data-tip="${esc(s.label)}">${icon('globe', 20)}<span>${esc(s.code)}</span></a>${themeButton(lang, cls)}<a class="head-gh${cls}" href="${GITHUB}" aria-label="GitHub" data-tip="GitHub">${icon('github', 20)}</a>`;
  return `<a class="skip" href="#top">${esc(c.shell.skip)}</a>
<header class="site-header"><div class="wrap">
<a class="logo" href="${href('', root, lang)}" aria-label="${esc(c.shell.brandLabel)}"><span class="mark">${markBox(32)}</span>Komando</a>
<nav class="nav" aria-label="${esc(c.shell.navLabel)}">${nav()}</nav>
<div class="head-actions">${tools(' hide-s')}<a class="btn btn-m btn-primary head-dl hide-s" href="${dl}">${icon('download', 20)}${esc(c.shell.download)}</a><button class="menu-btn" type="button" aria-label="${esc(c.shell.menu)}" data-label-open="${esc(c.shell.menu)}" data-label-close="${esc(c.shell.menuClose)}" aria-expanded="false" aria-controls="mnav">${icon('menu', 20, 'i-menu')}${icon('x', 20, 'i-close')}</button></div>
</div>
<div class="mnav" id="mnav" hidden><div class="wrap"><nav aria-label="${esc(c.shell.navLabel)}">${nav()}</nav><a class="btn btn-primary head-dl mnav-dl" href="${dl}">${icon('download', 20)}${esc(c.shell.download)}</a><div class="mnav-tools">${tools('')}</div></div></div>
</header>`;
}

// Meridian's plain theme button (guidelines/theming.md, Plain HTML sites): two choices, light and dark; marketing.js wires
// it and the CSS shows the icon of data-theme-shown. Its name and tooltip say what a click does, with a capital first
// letter ("Switch to dark theme"); site.js keeps both so after Meridian's script renames it.
export const themeLabel = (lang, to) => {
  const t = THEME_LABELS[lang];
  const s = `${t.next} ${t[to].toLowerCase()}`;
  return s[0].toUpperCase() + s.slice(1);
};

// Both names are in the markup, each beside its icon: the sun with "Switch to light theme", the moon with "Switch to
// dark theme". The CSS that picks the icon from data-theme (set before the first paint, or the system scheme) hides the
// other pair with display:none, so the button's name, from its content, is the visible pair's text in the first frame
// and without script; screen readers get exactly one name. The tooltip takes the same text (data-tip-dark and
// data-tip-light, chosen by the same CSS).
function themeButton(lang, cls = '') {
  const toDark = esc(themeLabel(lang, 'dark'));
  const toLight = esc(themeLabel(lang, 'light'));
  return `<button type="button" class="head-theme${cls}" data-slot="theme-toggle" data-theme-shown="light" data-tip="" data-tip-dark="${toDark}" data-tip-light="${toLight}"><span data-theme-icon="light">${icon('sun', 20)}<span class="sr-only">${toLight}</span></span><span data-theme-icon="dark">${icon('moon', 20)}<span class="sr-only">${toDark}</span></span></button>`;
}

/** The footer of the design: the brand, the link columns, the rights line and the GitHub button. */
export function footer(c, root, legalOn = DRAFTS_ON) {
  const lang = c.meta.lang;
  const f = c.shell.footer;
  const cols = f.columns.map((col) => `<div class="foot-col"><b>${esc(col.heading)}</b>${col.links.map((l) => `<a href="${href(l.page, root, lang)}">${esc(l.label)}</a>`).join('')}</div>`).join('\n');
  const legal = legalOn ? f.legal.map((l) => `<a class="foot-lang" href="${l.href}">${esc(l.label)}</a>`).join('') : '';
  return `<footer class="site-footer"><div class="wrap">
<div class="foot-top">
<div class="foot-brand"><a class="logo" href="${href('', root, lang)}" aria-label="${esc(c.shell.brandLabel)}"><span class="mark mark-plain">${mark(28)}</span>Komando</a><p>${esc(f.tagline)}</p></div>
${cols}
</div>
<div class="foot-bottom"><span>${esc(f.rights.replace('{year}', YEAR))}</span><div class="foot-end">${legal}<a class="btn btn-m btn-secondary" href="${GITHUB}" aria-label="${esc(f.starLabel)}">${icon('github', 16)}${esc(f.star)}</a></div></div>
</div></footer>
<script type="module" src="${root}assets/meridian/browser/marketing.js"></script>
<script type="module" src="${root}assets/site.js"></script>`;
}

/**
 * The tab icons: the ICO (16, 32, 48 px) for browsers that read no SVG, the SVG (light or dark box, after the browser's
 * theme), the Apple touch icon, and the manifest with the 192, 512 and maskable icons. sizes="32x32" on the ICO keeps a
 * browser that reads SVG on the SVG.
 */
export function iconLinks(root) {
  return [
    `<link rel="icon" href="${root}favicon.ico?v=${ICONS_V}" sizes="32x32">`,
    `<link rel="icon" href="${root}icon.svg?v=${ICONS_V}" type="image/svg+xml">`,
    `<link rel="apple-touch-icon" href="${root}apple-touch-icon.png?v=${ICONS_V}">`,
    `<link rel="manifest" href="${root}manifest.webmanifest">`,
  ];
}

/** The part of <head> every page shares, after its own title, description and canonical link. */
export function headShared(root) {
  return [
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
    ...iconLinks(root),
    `<meta property="og:image" content="${SITE_URL}share.jpg">`,
    '<meta name="color-scheme" content="light dark">',
    // Meridian's file, before any stylesheet, so the first frame already has the reader's theme; same origin, so
    // script-src 'self' covers it and the CSP holds no hash that a Meridian release could make stale
    `<script src="${root}assets/meridian/browser/theme-init.js"></script>`,
    // the display font first and at high priority: the hero headline, the largest paint of most pages, waits for it
    `<link rel="preload" href="${root}assets/meridian/assets/fonts/BricolageGrotesque-Variable.woff2" as="font" type="font/woff2" crossorigin fetchpriority="high">`,
    `<link rel="preload" href="${root}assets/meridian/assets/fonts/Figtree-Variable.woff2" as="font" type="font/woff2" crossorigin>`,
    `<link rel="stylesheet" href="${root}assets/meridian/styles.css">`,
    `<link rel="stylesheet" href="${root}assets/site.css">`,
  ].join('\n');
}

/** The <link rel="alternate"> lines of a page that has a twin: en, id and x-default (the English page). */
function alternates(slug) {
  return [['en', `${SITE_URL}${slug}`], ['id', `${SITE_URL}${BASE.id}${slug}`], ['x-default', `${SITE_URL}${slug}`]]
    .map(([lang, u]) => `<link rel="alternate" hreflang="${lang}" href="${u}">`).join('\n');
}

/**
 * A whole page: slug is its folder under the language ('' for the home page, 'pricing/' for the pricing page), page its
 * body class (pg-home, pg-pricing ...), current the nav link it marks, body the HTML of its <main>.
 */
export function renderPage(c, { slug, page, title, description, ogDescription = description, current, body }) {
  const lang = c.meta.lang;
  const depth = (lang === 'id' ? 1 : 0) + slug.split('/').filter(Boolean).length;
  const root = '../'.repeat(depth);
  // the same page in the other language
  const twin = (lang === 'en' ? `${root}${BASE.id}${slug}` : `${root}${slug}`) || './';
  return `<!doctype html>
<html lang="${lang}" data-shape="pill">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE_URL}${BASE[lang]}${slug}">
${alternates(slug)}
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(ogDescription)}">
<meta name="twitter:card" content="summary_large_image">
${headShared(root)}
<!-- built by web/site/build.mjs from content/; edit the source, not this file -->
</head>
<body class="pg pg-${page}">
${header(c, root, twin, current)}
<main id="top">
${body(root)}
</main>
<p class="sr-only" role="status" data-copy-status></p>
${footer(c, root)}
</body>
</html>
`;
}

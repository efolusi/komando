// The parts every page of the site shares: the head, the header, the footer, the page frame, and the small pieces the
// pages are built from (icons, the drawings in art/, the logos in glyphs/, buttons, a command line with its Copy button).
// build.mjs (the home, not-found and shell) and pages.mjs (pricing, security, compare, download) render with them.
//
// In a partial, {{root}} is the way from the page up to web/site/ ("../" or "../../"), data-nav="ID" marks a nav
// link the builder sets aria-current="page" on, and {{switch}} is the address of the page in the other language.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SiteHeader } from '@efolusi/meridian/marketing/SiteHeader.js';
import { SiteFooter } from '@efolusi/meridian/marketing/SiteFooter.js';
import { LanguageSwitch } from '@efolusi/meridian/marketing/LanguageSwitch.js';
import { LABELS as THEME_LABELS } from '@efolusi/meridian/theme';
import { Icon } from '@efolusi/meridian/icons/Icon.js';
import { Button } from '@efolusi/meridian/forms/Button.js';
import { Terminal } from '@efolusi/meridian/code/Terminal.js';

export const HERE = dirname(fileURLToPath(import.meta.url));
export const SITE_URL = 'https://komando.efolusi.com/';
export const h = React.createElement;
export const raw = (tag, html, props = {}) => h(tag, { ...props, dangerouslySetInnerHTML: { __html: html } });
export const render = renderToStaticMarkup;
export const frag = (...kids) => h(React.Fragment, null, ...kids);
// the folder a language lives in, under the site's root
export const BASE = { en: '', id: 'id/' };

// The year in the footer is worked out at build time; the pages are committed, so rebuild in January.
const YEAR = new Date().getFullYear();
// Platform terms, Privacy notice and Status are efolusi.com's pages. They are in the footer only once the draft pages
// are switched on (content/drafts/config.json, README "Draft pages").
export const DRAFTS_ON = JSON.parse(readFileSync(join(HERE, 'content', 'drafts', 'config.json'), 'utf8')).switchedOn === true;

// the product mark: the Komando mark on efolusi.com (three chevrons), drawn on the 64 by 64 artboard of brand/komando.svg.
// It takes the page's text colour, so it follows both themes.
export const MARK_PATH = readFileSync(join(HERE, 'brand', 'komando.svg'), 'utf8').match(/ d="([^"]+)"/)[1];
export const LOGO = `<svg class="site-logo" viewBox="0 0 64 64" aria-hidden="true"><path fill="currentColor" d="${MARK_PATH}"/></svg>`;
const brand = h(React.Fragment, null, raw('span', LOGO, { className: 'site-logo-wrap' }), 'Komando');

/** A Meridian icon, hidden from screen readers (the words beside it carry the meaning). */
export const icon = (name, size = 20) => h(Icon, { name, size, 'aria-hidden': 'true' });

/** A drawing of art/ (design round 4, on Meridian's --illustration-* tokens), hidden from screen readers. */
export const art = (name, label) => readFileSync(join(HERE, 'art', `${name}.svg`), 'utf8').trim()
  .replace('<svg ', label ? `<svg role="img" aria-label="${label.replace(/"/g, '&quot;')}" focusable="false" ` : '<svg aria-hidden="true" focusable="false" ');

/** A product logo of glyphs/, in the text colour, named for screen readers. */
export const logo = (name, label, size = 28) => readFileSync(join(HERE, 'glyphs', `${name}.svg`), 'utf8').trim()
  .replace(/<title>[^<]*<\/title>/, '')
  .replace('<svg ', `<svg role="img" aria-label="${label}" width="${size}" height="${size}" focusable="false" `);

/** A link drawn as a Meridian button. */
export const btn = (variant, href, label, iconLeft, size = 'lg') => h(Button, { variant, href, size, iconLeft }, label);

/**
 * A command line with its Copy button: Meridian's quiet terminal (a command on the page, no head), the button
 * site.js wires (data-copy names the element whose text goes on the clipboard) and its status line.
 */
export function copyLine(id, command, c, label) {
  return h('div', { className: 'site-line' },
    h('div', { id, className: 'site-line__cmd' }, h(Terminal, { variant: 'quiet', size: 'display', host: label, lines: [{ type: 'cmd', text: command }] })),
    h(Button, { variant: 'secondary', size: 'md', type: 'button', iconLeft: 'copy', 'data-copy': id, 'aria-describedby': `${id}-status`, 'aria-label': `${c.common.copy}: ${label}` }, c.common.copy),
    h('p', { className: 'site-line__status', id: `${id}-status`, role: 'status' }));
}

// the icons site.js swaps in when a pause button changes state (the Marquee's and the hero picture's); the menu button
// and the theme button hold their own icons (SiteHeader draws the menu and close glyphs both, and the theme button its two)
const SWAP_ICONS = ['play', 'pause'];

// Meridian's plain theme button (guidelines/theming.md, Plain HTML sites): two choices, light and dark. marketing.js wires
// it and the CSS shows the icon of data-theme-shown. The React ThemeToggle marks itself data-ef-react and marketing.js
// would leave that one alone.
const THEME_ICONS = [['light', 'sun'], ['dark', 'moon']];
function themeToggle(lang) {
  const text = THEME_LABELS[lang];
  return h('button', {
    type: 'button', 'data-slot': 'theme-toggle', className: 'ef-theme-toggle', 'data-theme-shown': 'light',
    'aria-label': `${text.next} ${text.dark.toLowerCase()}`, title: text.light,
  }, THEME_ICONS.map(([theme, name]) => h(Icon, { key: theme, name, size: 20, 'data-theme-icon': theme, 'aria-hidden': 'true' })));
}

/** Where a link goes from a page: a home section, a site page (page '' is the home page) or an outside address. */
export function target(link, root, home, lang) {
  const base = BASE[lang];
  if (link.href) return link.href;
  if (link.section) return home ? `#${link.section}` : `${root}${base}index.html#${link.section}`;
  if (link.page === '') return home ? './' : `${root}${base}index.html`;
  return `${root}${base}${link.page}`;
}

// React writes the prop hrefLang as hrefLang; the attribute is hreflang
const lowerHreflang = (html) => html.replaceAll(' hrefLang=', ' hreflang=');

/**
 * The language switch. The header takes Meridian's LanguageSwitch: the codes EN and ID, the page's own
 * language marked and not a link, the other a link (hreflang, lang, its own name in its accessible name). The footer
 * keeps a text link with the full name of the other language, named in the language it goes to.
 */
function languageSwitch(c, switchHref) {
  const s = c.shell.switch;
  const lang = c.meta.lang;
  return h(LanguageSwitch, {
    current: lang, lang,
    languages: [
      { code: lang, label: lang.toUpperCase(), href: '#' },
      { code: s.hrefLang, label: s.short, href: switchHref },
    ].sort((x, y) => (x.code === 'en' ? -1 : y.code === 'en' ? 1 : 0)),
  });
}

/** The header bar (approved 2026-12-03): the mark, the page links, the language switch, the theme button, Install. */
export function header(c, root, home, switchHref, current = null) {
  const lang = c.meta.lang;
  const links = c.shell.nav.map((l) => ({ href: target(l, root, home, lang), label: l.label, 'data-nav': l.id }));
  // the theme button has its own prop (Meridian 2.11.0): the bar shows it, and the phone menu draws it in its Settings group
  const actions = h('a', { className: 'ef-btn ef-btn--primary ef-btn--md', href: target({ page: 'download/' }, root, home, lang) }, c.shell.install);
  let html = render(h(SiteHeader, {
    brand, brandHref: home ? './' : `${root}${BASE[lang]}index.html`, brandLabel: c.shell.brandLabel, links, actions,
    languageSwitch: languageSwitch(c, switchHref), themeToggle: themeToggle(lang), labels: { skip: c.shell.skip },
    lang, skipHref: '#top',
  }));
  // SiteHeader names its menu panel with React's useId; give it a stable name
  const id = /aria-controls="([^"]+)"/.exec(html)[1];
  html = html.replaceAll(`"${id}"`, '"site-menu"');
  // links carry data-nav for the builders; SiteHeader drops unknown props, so put it on by href
  for (const l of links) {
    html = html.replaceAll(`class="ef-site-header__link" href="${l.href}"`, `class="ef-site-header__link" href="${l.href}" data-nav="${l['data-nav']}"`);
  }
  if (current) html = html.replaceAll(`data-nav="${current}"`, `data-nav="${current}" aria-current="page"`);
  return lowerHreflang(html);
}

export function footer(c, root, home, switchHref, legalOn = DRAFTS_ON) {
  const lang = c.meta.lang;
  const columns = c.shell.footer.columns.map((col) => ({
    heading: col.heading,
    links: col.links.map((l) => ({ label: l.label, href: target(l, root, home, lang) })),
  }));
  const s = c.shell.switch;
  const legal = legalOn ? c.shell.footer.legal.map((l) => h('a', { key: l.href, className: 'ef-site-footer__link', href: l.href }, l.label)) : [];
  const bottom = h(React.Fragment, null, h('span', null, c.shell.footer.rights.replace('{year}', YEAR)), h('span', null, c.shell.footer.trademarks), ...legal,
    h('a', { className: 'ef-site-footer__link', href: switchHref, hrefLang: s.hrefLang, lang: s.hrefLang, 'aria-label': s.ariaLabel }, s.label));
  const icons = SWAP_ICONS.map((name) => `<template id="icon-${name}">${render(h(Icon, { name, size: 16, 'aria-hidden': 'true' }))}</template>`).join('');
  return lowerHreflang(render(h(SiteFooter, {
    brand, brandHref: home ? './' : `${root}${BASE[lang]}index.html`, tagline: c.shell.footer.tagline, columns, bottom, lang,
  }))) + `\n${icons}\n<script type="module" src="${root}assets/meridian/browser/marketing.js"></script>\n<script type="module" src="${root}assets/site.js"></script>`;
}

/** The part of <head> every page shares, after its own title, description and canonical link. */
export function headShared(root) {
  return [
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
    `<link rel="icon" href="${root}favicon.svg" type="image/svg+xml">`,
    `<meta property="og:image" content="${SITE_URL}share.jpg">`,
    '<meta name="color-scheme" content="light dark">',
    // Meridian's file, before any stylesheet, so the first frame already has the reader's theme; same origin, so
    // script-src 'self' covers it and the CSP holds no hash that a Meridian release could make stale
    `<script src="${root}assets/meridian/browser/theme-init.js"></script>`,
    `<link rel="preload" href="${root}assets/meridian/assets/fonts/Figtree-Variable.woff2" as="font" type="font/woff2" crossorigin>`,
    `<link rel="stylesheet" href="${root}assets/meridian/styles.css">`,
    `<link rel="stylesheet" href="${root}assets/meridian/landing.css">`,
    `<link rel="stylesheet" href="${root}assets/site.css">`,
  ].join('\n');
}

/** The <link rel="alternate"> lines of a page that has a twin: en, id and x-default (the English page). */
function alternates(slug) {
  return [['en', `${SITE_URL}${slug}`], ['id', `${SITE_URL}${BASE.id}${slug}`], ['x-default', `${SITE_URL}${slug}`]]
    .map(([lang, href]) => `<link rel="alternate" hreflang="${lang}" href="${href}">`).join('\n');
}

/**
 * A whole page: slug is its folder under the language ('' for the home page, 'pricing/' for the pricing page), p its
 * own words (title, description), current the nav link it marks, body the HTML of its <main>.
 */
export function renderPage(c, { slug, title, description, ogDescription = description, current, body }) {
  const lang = c.meta.lang;
  const home = slug === '';
  const depth = (lang === 'id' ? 1 : 0) + slug.split('/').filter(Boolean).length;
  const root = '../'.repeat(depth);
  // the same page in the other language
  const twin = lang === 'en' ? `${root}${BASE.id}${slug}` : `${root}${slug}`;
  return `<!doctype html>
<html lang="${lang}" data-shape="pill">
<head>
<meta charset="utf-8">
<title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${SITE_URL}${BASE[lang]}${slug}">
${alternates(slug)}
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${ogDescription}">
<meta name="twitter:card" content="summary_large_image">
${headShared(root)}
<!-- built by web/site/build.mjs from content/; edit the source, not this file -->
</head>
<body>
${header(c, root, home, twin || './', current)}
${body(root)}
${footer(c, root, home, twin || './')}
</body>
</html>
`;
}

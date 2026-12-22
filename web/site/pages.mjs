// The pricing, security, compare and download pages of design round 4, in English and Indonesian, on Meridian's parts.
// Each page's words are content/<page>.<lang>.mjs; the shell and the shared words (common) are content/home.<lang>.mjs.
// build.mjs writes each to <page>/index.html and id/<page>/index.html.

import { Section, SectionHead } from '@efolusi/meridian/marketing/Section.js';
import { FeatureCard } from '@efolusi/meridian/marketing/FeatureCard.js';
import { Badge } from '@efolusi/meridian/display/Badge.js';
import { Card } from '@efolusi/meridian/display/Card.js';
import * as homeEn from './content/home.en.mjs';
import * as homeId from './content/home.id.mjs';
import * as pricingEn from './content/pricing.en.mjs';
import * as pricingId from './content/pricing.id.mjs';
import * as securityEn from './content/security.en.mjs';
import * as securityId from './content/security.id.mjs';
import * as compareEn from './content/compare.en.mjs';
import * as compareId from './content/compare.id.mjs';
import * as downloadEn from './content/download.en.mjs';
import * as downloadId from './content/download.id.mjs';
import { BASE, MARK_PATH, art, btn, copyLine, h, icon, raw, render, renderPage } from './parts.mjs';

const HOME = { en: homeEn, id: homeId };
const soon = (c) => h(Badge, { variant: 'soon', lang: c.meta.lang });
// `code` in a plain string becomes <code>
const inline = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/`([^`]+)`/g, '<code>$1</code>');

/** The suite drawing: the command line drawn solid works today; the apps, the phone and the sync server are drawn dashed
 * and carry the soon badge on the drawing itself (its sentence for screen readers says the same). */
export const suiteArt = (c) => h('div', { className: 'site-figure' },
  raw('div', art('suite', c.drawings.suite), { className: 'site-art site-flow' }),
  h('span', { className: 'site-figure__soon', 'aria-hidden': 'true' }, h(Badge, { variant: 'soon', lang: c.meta.lang })));

/** The first block of a page: its name, its title (the page's h1), its lede, an extra part, and its drawing. */
function pageHero(c, p, drawing, extra = null) {
  return h(Section, { id: 'hero', className: 'site-page-hero', 'aria-labelledby': 'hero-h' },
    h('div', { className: 'site-page-hero__grid', 'data-enter': '' },
      h('div', { className: 'site-zig__copy' },
        h(SectionHead, { as: 'h1', eyebrow: p.hero.label, title: h('span', { id: 'hero-h' }, p.hero.title), lede: p.hero.lede }),
        extra),
      drawing === 'suite' ? suiteArt(c) : raw('div', art(drawing, c.drawings[drawing]), { className: 'site-art site-flow' })));
}

const head = (id, title, lede, props = {}) => h(SectionHead, { title: h('span', { id: `${id}-h` }, title), lede, ...props });
const main = (...sections) => render(h('main', { id: 'top', tabIndex: -1 }, ...sections));

// a link to another page of the site, from this page (to), or an outside address or an anchor as it is
const link = (to, href) => (/^(https?:|#)/.test(href) ? href : to(href));

function pricing(c, p, to) {
  const cell = (v, i) => {
    const props = { key: i, 'data-h': p.table.head[i + 1], className: v === 'no' ? 'site-muted' : undefined };
    // one span per cell, so on a phone the column name and the value are the row's two parts
    return h('td', props, h('span', null, ...(v === 'yes' ? [icon('check', 16), ` ${p.table.yes}`] : v === 'no' ? [p.table.no] : [soon(c)])));
  };
  return main(
    pageHero(c, p, 'suite', h('div', { className: 'site-note' }, icon('info', 18), raw('p', p.hero.noteHtml))),
    h(Section, { id: 'plans', 'aria-label': p.hero.label },
      h('div', { className: 'site-plans4' }, p.plans.map((plan) => h(Card, { key: plan.name, className: `site-plan${plan.pop ? ' site-plan--pop' : ''}` },
        h('div', { className: 'site-plan__top' }, h('h2', null, plan.name),
          plan.ready === true ? h(Badge, { variant: 'success' }, c.common.ready) : plan.ready === false ? soon(c) : null),
        h('p', { className: /\d/.test(plan.price) ? 'site-price' : 'site-price site-price--words' }, plan.price),
        h('p', { className: 'site-small' }, plan.per),
        btn(plan.ready ? 'primary' : 'secondary', link(to, plan.href), plan.action, plan.icon, 'lg'),
        h('ul', { className: 'site-checks site-checks--small' },
          plan.points.map((t) => h('li', { key: t }, icon('check', 16), t)),
          (plan.soon ?? []).map((t) => h('li', { key: t }, icon('check', 16), h('span', null, `${t} `, soon(c))))))))),
    h(Section, { id: 'compare', className: 'site-sunken', 'aria-labelledby': 'compare-h' },
      head('compare', p.table.title, p.table.lede),
      h('div', { className: 'ef-table-wrap site-table' }, h('table', { className: 'ef-table' },
        h('caption', { className: 'site-sr' }, p.table.caption),
        h('thead', null, h('tr', null, p.table.head.map((t) => h('th', { key: t, scope: 'col' }, t)))),
        p.table.groups.map(([group, rows]) => h('tbody', { key: group },
          h('tr', { className: 'site-table__group' }, h('th', { colSpan: 4, scope: 'colgroup' }, group)),
          rows.map(([name, ...v]) => h('tr', { key: name }, h('th', { scope: 'row' }, name), v.map(cell)))))))),
    h(Section, { id: 'notify', 'aria-labelledby': 'notify-h' },
      head('notify', p.questions.title),
      h('div', { className: 'site-qa' }, p.questions.items.map(([q, a]) => h('div', { key: q }, h('h3', null, q), h('p', { className: 'site-muted' }, a)))),
      h('p', { className: 'site-center' }, btn('secondary', 'https://github.com/sgnd/komando/releases', p.questions.watch, 'github'))));
}

function security(c, p) {
  return main(
    pageHero(c, p, 'safe'),
    h(Section, { id: 'facts', 'aria-label': p.hero.label },
      h('div', { className: 'site-grid3 site-grid3--flush' }, p.facts.map(([i, title, body]) => h(FeatureCard, { key: i, icon: i, title, as: 'h2', body: raw('span', body) })))),
    h(Section, { id: 'checks', className: 'site-sunken', 'aria-labelledby': 'checks-h' },
      head('checks', p.checks.title, p.checks.lede),
      h('div', { className: 'site-split site-split--checks' },
        h('ol', { className: 'site-layers' }, p.checks.items.map(([title, body], n) => h('li', { key: title },
          h('span', { className: 'site-layers__n', 'aria-hidden': 'true' }, n + 1), h('div', null, h('h3', null, title), raw('p', inline(body), { className: 'site-muted' }))))),
        raw('div', art('record', c.drawings.record), { className: 'site-art' }))),
    h(Section, { id: 'limits', 'aria-labelledby': 'limits-h' },
      head('limits', p.limits.title, p.limits.lede),
      h('div', { className: 'site-split site-split--limits' },
        h('ul', { className: 'site-limits' }, p.limits.items.map((t) => h('li', { key: t }, icon('triangle-alert', 20), t))),
        h(FeatureCard, { icon: 'life-buoy', title: p.limits.report.title, body: p.limits.report.body, className: 'site-report' },
          btn('secondary', 'https://github.com/sgnd/komando/blob/main/SECURITY.md', p.limits.report.action, 'file-text', 'md')))));
}

function compare(c, p) {
  const side = (s, mark, kind) => h(Card, { className: `site-versus site-versus--${kind}` },
    h('div', { className: 'site-versus__head' }, mark, h('h2', null, s.title)),
    h('ul', null, s.points.map((t) => h('li', { key: t }, icon(kind === 'with' ? 'check' : 'minus', 20), t))));
  return main(
    pageHero(c, p, 'reach'),
    h(Section, { id: 'versus', 'aria-label': p.hero.label },
      h('div', { className: 'site-versus-grid' },
        side(p.versus.byHand, h('span', { className: 'site-disc site-disc--muted' }, icon('files', 22)), 'hand'),
        side(p.versus.withKomando, raw('span', `<svg viewBox="0 0 64 64" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="${MARK_PATH}"/></svg>`, { className: 'site-disc' }), 'with'))),
    h(Section, { id: 'jobs', className: 'site-sunken', 'aria-labelledby': 'jobs-h' },
      head('jobs', p.jobs.title, p.jobs.lede),
      h('div', { className: 'ef-table-wrap site-table site-table--jobs' }, h('table', { className: 'ef-table' },
        h('caption', { className: 'site-sr' }, p.jobs.caption),
        h('thead', null, h('tr', null, p.jobs.head.map((t) => h('th', { key: t, scope: 'col' }, t)))),
        h('tbody', null, p.jobs.rows.map(([job, hand, ko]) => h('tr', { key: job }, h('th', { scope: 'row' }, job),
          raw('td', `<span>${inline(hand)}</span>`, { 'data-h': p.jobs.head[1] }), raw('td', `<span>${inline(ko)}</span>`, { 'data-h': p.jobs.head[2] }))))))),
    h(Section, { id: 'not-for', 'aria-labelledby': 'not-for-h' },
      head('not-for', p.notFor.title, p.notFor.lede),
      h('div', { className: 'site-grid3' }, p.notFor.items.map(([i, title, body]) => h(FeatureCard, { key: i, icon: i, title, body })))));
}

function download(c, p) {
  const r = c.release;
  return main(
    pageHero(c, p, 'install'),
    h(Section, { id: 'get', 'aria-label': p.hero.label },
      h('div', { className: 'site-dl' },
        h(Card, { className: 'site-dl__card' },
          h('div', { className: 'site-dl__head' }, h('span', { className: 'site-disc' }, icon('terminal', 22)), h('h2', null, p.unix.title),
            h(Badge, { variant: 'success', 'data-release': '' }, r)),
          h('p', null, p.unix.body),
          copyLine('cmd-dl', 'curl --proto \'=https\' --tlsv1.2 -fsSL https://raw.githubusercontent.com/sgnd/komando/main/install.sh | sh', c, p.unix.label),
          raw('p', p.unix.checkHtml, { className: 'site-small' })),
        h(Card, { className: 'site-dl__card' },
          h('div', { className: 'site-dl__head' }, h('span', { className: 'site-disc' }, icon('monitor', 22)), h('h2', null, p.windows.title),
            h(Badge, { variant: 'success', 'data-release': '' }, r)),
          raw('p', p.windows.bodyHtml),
          h('div', { className: 'site-actions' }, btn('primary', `https://github.com/sgnd/komando/releases/tag/${r}`, p.windows.action, 'download')))),
      h('h2', { className: 'site-dl__steps-title', id: 'steps-h' }, p.steps.title),
      h('ol', { className: 'site-steps3', 'aria-labelledby': 'steps-h' }, p.steps.items.map(([title, body], n) => h('li', { key: title },
        h('span', { className: 'site-layers__n', 'aria-hidden': 'true' }, n + 1), h('h3', null, title), raw('p', body, { className: 'site-small' }))))),
    h(Section, { id: 'apps', className: 'site-sunken', 'aria-labelledby': 'apps-h' },
      head('apps', p.apps.title, p.apps.lede),
      h('div', { className: 'site-grid3' }, p.apps.items.map(([i, title, body]) => h(FeatureCard, { key: i, icon: i, title, body, badge: soon(c) }))),
      raw('p', p.apps.watchHtml, { className: 'site-small site-center' })));
}

const BUILD = {
  pricing: { en: pricingEn, id: pricingId, body: pricing, current: 'pricing' },
  security: { en: securityEn, id: securityId, body: security, current: 'security' },
  compare: { en: compareEn, id: compareId, body: compare, current: 'compare' },
  download: { en: downloadEn, id: downloadId, body: download, current: null },
};

/** slug → (lang) → the page's HTML */
export const PAGES = Object.fromEntries(Object.entries(BUILD).map(([slug, b]) => [slug, (lang) => {
  const c = HOME[lang];
  const p = b[lang];
  return renderPage(c, { slug: `${slug}/`, title: p.meta.title, description: p.meta.description, current: b.current, body: (root) => b.body(c, p, (page) => `${root}${BASE[lang]}${page}`) });
}]));

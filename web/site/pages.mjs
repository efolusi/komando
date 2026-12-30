// The pricing, security, compare and download pages of design round 4, in English and Indonesian, built 1:1 to the
// approved design: its markup, class for class (assets/site.css styles it). Each page's words are
// content/<page>.<lang>.mjs; the shell and the shared words (common) are content/home.<lang>.mjs.
// build.mjs writes each to <page>/index.html and id/<page>/index.html.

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
import { GITHUB, INSTALL, art, codeTags, codeText, esc, href, icon, inline, linked, mark, renderPage, sectionHead } from './parts.mjs';

const HOME = { en: homeEn, id: homeId };

/**
 * A Copy button of the design (kind: the class it has there, ib for the hero's icon button). site.js copies the text of
 * data-copy-text, or of the element named by data-copy, cross-fades the copy icon to a check, says "Copied" and tells the
 * page's status region; under a blocked clipboard it selects the command instead.
 */
export function copyButton(c, kind, target, text, glyph, label, copiedStatus = c.common.copiedStatus) {
  const cls = kind === 'ib' ? '' : ` class="${kind}"`;
  const name = label ? '' : ` aria-label="${esc(c.common.copyInstall)}"`;
  const words = label ? `<span class="cl">${esc(c.common.copy)}</span>` : '';
  const size = /width="(\d+)"/.exec(glyph)[1];
  return `<button type="button"${cls}${name} data-copy-text="${esc(text)}" data-label-copy="${esc(c.common.copy)}" data-label-copied="${esc(c.common.copied)}" data-status-copied="${esc(copiedStatus)}" data-status-blocked="${esc(c.common.blockedStatus)}" data-copy="${target}"><span class="ci">${glyph}${icon('check', Number(size), 'ci-ok')}</span>${words}</button>`;
}

/** The first block of an inner page: its name, its title (the page's h1), its lede, an extra part, and its drawing. */
function pageHero(p, drawing, label, extra = '', to) {
  return `<section class="page-hero">
  <div class="wrap"><div class="ph-grid" data-enter><div class="ph-copy">
    <p class="t-label">${esc(p.hero.label)}</p>
    <h1 class="t-display">${esc(p.hero.title)}</h1>
    <p class="t-lead">${linked(p.hero.lede, p.hero.sources, to)}</p>${extra}
  </div><div class="ph-art illo flow">${art(drawing, label)}${drawing === 'suite' ? `<span class="badge badge-soon art-soon" aria-hidden="true">${esc(p.soon)}</span>` : ''}</div></div>
  </div>
</section>`;
}

function pricing(c, p, to) {
  const cell = (v, head) => (v === 'yes' ? `<td class="yes" data-h="${esc(head)}">${esc(p.table.yes)}</td>`
    : `<td data-h="${esc(head)}">${esc(v === 'no' ? p.table.no : c.common.soon)}</td>`);
  return [
    pageHero({ ...p, soon: c.common.soon }, 'suite', c.drawings.suite, `
    <div class="note">${icon('info', 18)}<p class="t-small">${p.hero.noteHtml}</p></div>`),
    `<section class="sec sec-top">
  <div class="wrap">
    <div class="grid plans">
      ${p.plans.map((pl) => `<article class="card plan lift${pl.pop ? ' pop' : ''}"><div class="top"><h2 class="t-h3">${esc(pl.name)}</h2>${pl.ready === null ? '' : `<span class="badge ${pl.ready ? 'badge-ready' : 'badge-soon'}">${esc(pl.ready ? c.common.ready : c.common.soon)}</span>`}</div><div class="price${/\d/.test(pl.price) ? '' : ' words'}">${esc(pl.price)}</div><p class="per">${esc(pl.per)}</p><a class="btn ${pl.ready ? 'btn-primary' : 'btn-secondary'}" href="${to(pl.href)}">${pl.icon ? icon(pl.icon, 18) : ''}${esc(pl.action)}</a>
        <ul>${pl.points.map((t) => `<li>${icon('check', 16)}<span>${esc(t)}</span></li>`).join('')}</ul>${pl.contact ? `<p class="per contact"><a class="tap" href="mailto:${pl.contact}">${esc(pl.contact)}</a></p>` : ''}</article>`).join('\n      ')}
    </div>
  </div>
</section>`,
    `<section class="sec sunken sec-top96" id="compare">
  <div class="wrap">
    <div class="sec-head" data-reveal><h2 class="t-h2">${esc(p.table.title)}</h2><p class="t-lead">${esc(p.table.lede)}</p></div>
    <div class="tablewrap sec-body" data-reveal>
      <table class="table">
        <caption class="sr-only">${esc(p.table.caption)}</caption>
        <thead><tr>${p.table.head.map((t) => `<th scope="col">${esc(t)}</th>`).join('')}</tr></thead>
        <tbody>
          ${p.table.groups.map(([g, rows]) => `<tr class="grp"><th colspan="4" scope="colgroup">${esc(g)}</th></tr>
          ${rows.map(([name, ...v]) => `<tr><th scope="row">${esc(name)}</th>${v.map((x, i) => cell(x, p.table.head[i + 1])).join('')}</tr>`).join('\n          ')}`).join('\n          ')}
        </tbody>
      </table>
    </div>
  </div>
</section>`,
    `<section class="sec" id="notify">
  <div class="wrap">
    <div class="sec-head" data-reveal><h2 class="t-h2">${esc(p.questions.title)}</h2></div>
    <div class="qa sec-body">
      ${p.questions.items.map(([q, a]) => `<div><h3 class="t-h4">${esc(q)}</h3><p class="t-body">${codeTags(a)}</p></div>`).join('\n      ')}
    </div>
  </div>
</section>`,
  ].join('\n');
}

function security(c, p, to) {
  return [
    pageHero(p, 'safe', c.drawings.safe, '', to),
    `<section class="sec sec-top">
  <div class="wrap grid rows24">
    ${p.facts.map(([i, t, b]) => `<article class="card fact lift"><div class="disc">${icon(i, 22)}</div><h2 class="t-h3">${esc(t)}</h2><p class="t-body">${codeTags(b)}</p></article>`).join('\n    ')}
  </div>
</section>`,
    `<section class="sec sunken" id="checks">
  <div class="wrap">
    <div class="sec-head" data-reveal><h2 class="t-h2">${esc(p.checks.title)}</h2><p class="t-lead">${esc(p.checks.lede)}</p></div>
    <div class="grid sec-body rows32">
      <ol class="layers">
        ${p.checks.items.map(([t, b], n) => `<li class="layer"><span class="num">${n + 1}</span><div><h3 class="t-h4">${esc(t)}</h3><p class="t-body">${inline(b)}</p></div></li>`).join('\n        ')}
      </ol>
      <div class="safe-art" data-reveal><div class="illo">${art('record', c.drawings.record)}</div></div>
    </div>
  </div>
</section>`,
    `<section class="sec" id="limits">
  <div class="wrap">
    <div class="sec-head" data-reveal><h2 class="t-h2">${esc(p.limits.title)}</h2><p class="t-lead">${esc(p.limits.lede)}</p></div>
    <ul class="limits sec-body" data-reveal="stagger">
      ${p.limits.items.map((t) => `<li>${icon('triangle-alert', 20)}<span>${esc(t)}</span></li>`).join('\n      ')}
    </ul>
  </div>
</section>`,
    `<section class="sec sec-short sunken" id="report">
  <div class="wrap head-row">
    ${sectionHead('life-buoy', p.report.title, esc(p.report.body))}
    <a class="btn btn-secondary" href="${GITHUB}/blob/main/SECURITY.md">${icon('file-text', 18)}${esc(p.report.action)}</a>
  </div>
</section>`,
  ].join('\n');
}

function compare(c, p, to) {
  const side = (s, disc, kind, glyph) => `<article class="card versus ${kind}"><div class="head">${disc}<h2 class="t-h3">${esc(s.title)}</h2></div>
      <ul>${s.points.map((t) => `<li>${icon(glyph, 20)}<span>${esc(t)}</span></li>`).join('')}</ul></article>`;
  return [
    pageHero(p, 'reach', c.drawings.reach),
    `<section class="sec sec-top">
  <div class="wrap grid rows24">
    ${side(p.versus.byHand, `<div class="disc disc-muted">${icon('files', 22)}</div>`, 'by-hand', 'minus')}
    ${side(p.versus.withKomando, `<div class="disc">${mark(22)}</div>`, 'with', 'check')}
  </div>
</section>`,
    `<section class="sec sunken sec-top96" id="jobs">
  <div class="wrap">
    <div class="sec-head" data-reveal><h2 class="t-h2">${esc(p.jobs.title)}</h2><p class="t-lead">${esc(p.jobs.lede)}</p></div>
    <div class="jobs sec-body" data-reveal>
      <table class="table">
        <caption class="sr-only">${esc(p.jobs.caption)}</caption>
        <thead><tr>${p.jobs.head.map((t) => `<th scope="col">${esc(t)}</th>`).join('')}</tr></thead>
        <tbody>
          ${p.jobs.rows.map(([job, hand, ko]) => `<tr><th scope="row">${esc(job)}</th><td data-h="${esc(p.jobs.head[1])}">${inline(hand)}</td><td data-h="${esc(p.jobs.head[2])}">${inline(ko)}</td></tr>`).join('\n          ')}
        </tbody>
      </table>
    </div>
    <p class="t-body mt24 switch-from">${esc(p.jobs.switchFrom.text)} <a href="${to('docs/cli/switch-from-termius/')}">${esc(p.jobs.switchFrom.link)}</a></p>
  </div>
</section>`,
    `<section class="sec" id="not-for">
  <div class="wrap">
    <div class="sec-head" data-reveal><h2 class="t-h2">${esc(p.notFor.title)}</h2><p class="t-lead">${esc(p.notFor.lede)}</p></div>
    <div class="grid sec-body rows24">
      ${p.notFor.items.map(([i, t, b]) => `<article class="card notfor lift"><div class="disc">${icon(i, 22)}</div><h3 class="t-h3">${esc(t)}</h3><p class="t-body">${esc(b)}</p></article>`).join('\n      ')}
    </div>
  </div>
</section>`,
  ].join('\n');
}

function download(c, p) {
  const r = c.release;
  return [
    pageHero(p, 'install', c.drawings.install),
    `<section class="sec sec-top">
  <div class="wrap grid rows24">
    <article class="card dl"><div class="head"><div><span class="disc">${icon('terminal', 22)}</span><h2 class="t-h3">${esc(p.unix.title)}</h2></div><span class="badge badge-ready" data-release>${r}</span></div>
      <p class="t-body">${esc(p.unix.body)}</p>
      <div class="code cmd"><span><span class="p">$ </span><span id="dl-install">${codeText(INSTALL)}</span></span>${copyButton(c, 'copy', 'dl-install', INSTALL, icon('copy', 14), true)}</div>
      <p class="check">${icon('circle-check', 16)}${p.unix.checkHtml}</p></article>
    <article class="card dl"><div class="head"><div><span class="disc">${icon('monitor', 22)}</span><h2 class="t-h3">${esc(p.windows.title)}</h2></div><span class="badge badge-ready" data-release>${r}</span></div>
      <p class="t-body">${p.windows.bodyHtml}</p>
      <div class="actions mt-auto"><a class="btn btn-primary" href="${GITHUB}/releases/tag/${r}">${icon('download', 18)}${esc(p.windows.action)}</a></div></article>
    <ol class="steps" aria-label="${esc(p.steps.title)}">
      ${p.steps.items.map(([t, b], n) => `<li><span class="n">${n + 1}</span><h3 class="t-h4">${esc(t)}</h3><p class="t-small">${codeTags(b)}</p></li>`).join('\n      ')}
    </ol>
  </div>
</section>`,
    `<section class="sec sunken" id="apps">
  <div class="wrap">
    <div class="sec-head" data-reveal><h2 class="t-h2">${esc(p.apps.title)}</h2><p class="t-lead">${esc(p.apps.lede)}</p></div>
    <div class="grid sec-body rows24">
      ${p.apps.items.map(([i, t, b]) => `<article class="card app lift"><div class="head"><span class="disc">${icon(i, 22)}</span><span class="badge badge-soon">${esc(c.common.soon)}</span></div><h3 class="t-h4">${esc(t)}</h3><p class="t-small">${esc(b)}</p></article>`).join('\n      ')}
    </div>
    <p class="t-small mt24">${p.apps.watchHtml}</p>
  </div>
</section>`,
  ].join('\n');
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
  return renderPage(c, { slug: `${slug}/`, page: slug, title: p.meta.title, description: p.meta.description, current: b.current, body: (root) => b.body(c, p, (page) => href(page, root, lang)) });
}]));

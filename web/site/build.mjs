// Render the site's pages to static HTML, in English and Indonesian: the home page, the docs home, the pricing, security,
// compare and download pages (pages.mjs), the not-found page and the page shell.
//
//   cd web/site && pnpm install && node build.mjs
//
// Writes index.html, 404.html, docs/index.html, <page>/index.html and the same under id/, the shell partials
// _shell/{en,id}/{head,header,footer}.html that docs/build_apps.py and scripts/docsgen read, and copies Meridian's CSS,
// fonts and plain browser scripts (browser/theme-init.js, theme.js and marketing.js) from the pinned package into
// assets/meridian/. Every output is committed, so serving the site needs no build step.
// The look is design round 4 as approved, built 1:1: the markup is the design's, class for class,
// and assets/site.css its CSS on Meridian's tokens.

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import * as en from './content/home.en.mjs';
import * as id from './content/home.id.mjs';
import * as docsEn from './content/docs.en.mjs';
import * as docsId from './content/docs.id.mjs';
import { renderDrafts } from './content/drafts/render.mjs';
import { BASE, GITHUB, HERE, ICONS_V, INSTALL, art, codeTags, codeText, esc, sectionHead, footer, header, headShared, href, icon, iconLinks, inline, linked, named, renderPage } from './parts.mjs';
import { PAGES, copyButton } from './pages.mjs';

export { header, footer };
const LANGS = { en, id };

/** The hero's stage: the drawing, the agent's message, komando's window, the targets and the record. */
function stage(c) {
  const s = c.hero;
  const w = s.window;
  const chip = ([name, kind], i) => kind === 'protected'
    ? `<div class="tchip prot tc${i + 1}">${icon('shield-check', 14)}<b>${name}</b>${kind}</div>`
    : `<div class="tchip tc${i + 1}"><b>${name}</b>${kind}</div>`;
  return `<div class="stage" data-stage>
      <div class="world flow">${art('hero', c.drawings.hero)}</div>
      <div class="bubble"><div class="who"><span>${icon('message-square', 14)}</span>${esc(s.bubble.author)}</div><p>${esc(s.bubble.text)}</p><code>${codeText(s.command)}</code></div>
      <div class="win" role="img" aria-label="${esc(w.label)}"><div class="bar"><i><b></b><b></b><b></b></i><span>${esc(w.panel)}</span></div><div class="in"><p class="wt"><span>${icon('shield-check', 18)}</span>${esc(w.title)}</p><div class="f">${esc(w.askedBy)}<br>${esc(w.status)}</div><code>${codeText(s.command)}</code><div class="bt"><span class="deny">${esc(w.deny)}</span><span class="allow"><span class="fp">${icon('fingerprint', 16)}${icon('circle-check', 16, 'fp-ok')}</span>${esc(w.allow)}<span class="ptr">${icon('pointer', 20)}</span></span></div></div></div>
      ${s.chips.map(chip).join('\n      ')}
      <div class="audit"><span>${icon('file-text', 14)}</span>${esc(s.audit)}</div>
    </div>
    <ul class="stage-key" aria-label="${esc(s.chipsLabel)}">${s.chips.map(([name, kind]) => `<li class="tchip${kind === 'protected' ? ' prot' : ''}">${kind === 'protected' ? icon('shield-check', 14) : ''}<b>${name}</b>${kind}</li>`).join('')}<li class="audit">${'<span>' + icon('file-text', 14) + '</span>'}${esc(s.audit)}</li></ul>`;
}

/** The session terminal: komando's real answers in the order the command line gives them; site.js types it once in view. */
function sessionTerm(c) {
  const ss = c.session;
  const p = '<span class="p">$ </span>';
  const json = `<span class="m">{ "ok": false,
  "error": { "code": <span class="k">"PROTECTED_TARGET"</span>,
    "message": "this changes protected server: web1",
    "hint": "${codeText('check with --dry-run, ask the user; once they agree, run it again with --yes (komando then asks them in a window on their screen)')}" } }</span>`;
  const cmd = (text, id = '') => `<span class="cmd"${id ? ` id="${id}"` : ''}>${codeText(text)}</span>`;
  return `<div class="term"><div class="tb"><div class="dots"><b></b><b></b><b></b></div><div class="tab">${icon('terminal', 14)}${esc(ss.tab)}</div>${copyButton(c, 'cpy', 'session-copy', 'komando host ssh exec web1 --yes -- systemctl restart nginx', icon('copy', 14), true, c.common.commandCopied)}</div>
<pre id="session-cmd" data-type><span class="ln">${p}${cmd('komando host ssh exec web1 -o json -- systemctl restart nginx')}</span>
<span class="ln out">${json}</span>
<span class="ln">${p}${cmd('echo $?')}</span>
<span class="ln out"><span class="p">6</span></span>
<span class="ln div" data-step="2"><i></i>${icon('message-square', 14)}${esc(ss.asks)}<i></i></span><span class="ln">${p}${cmd('komando host ssh exec web1 --yes -- systemctl restart nginx', 'session-copy')}</span>
<span class="ln div" data-step="3"><i></i>${icon('fingerprint', 14)}${esc(ss.screen)}<i></i></span><span class="ln" data-step="4">${p}${cmd('komando host ssh exec web1 -- systemctl is-active nginx')}</span>
<span class="ln out"><span class="ok">active</span></span></pre></div>`;
}

function homeBody(c, root) {
  const to = (page) => href(page, root, c.meta.lang);
  const s = c.suite;
  const ss = c.session;
  const p = c.plans;
  const hero = `<section class="hero" id="hero">
  <div class="wrap">
    <div class="hero-copy" data-enter>
      <h1 class="t-display">${esc(c.hero.title)}</h1>
      <p class="t-lead">${esc(c.hero.sub)}</p>
      <div class="actions"><a class="btn btn-primary" href="${to('download/')}">${icon('download', 18)}${esc(c.hero.primary)}</a><a class="btn btn-secondary" href="#session"><span class="lnk-ic">${icon('terminal', 18)}</span>${esc(c.hero.secondary)}</a></div>
      <div class="install-line"><span class="p">$</span><span id="hero-install" data-copy-text="${esc(INSTALL)}">${esc(c.hero.installShort)}</span>${copyButton(c, 'ib', 'hero-install', INSTALL, icon('copy', 16), false)}</div>
    </div>
    ${stage(c)}
    <div class="facts">${c.hero.factsHtml.map(([i, t]) => `<div>${icon(i, 16)}<span>${t}</span></div>`).join('')}</div>
  </div>
</section>`;

  const works = `<section class="works" aria-label="${esc(c.works.title)}">
  <div class="wrap">
    <p class="t-label">${esc(c.works.title)}</p>
    <div class="logos" data-reveal="stagger">${c.works.logos.map((n) => named(n, 24)).join('')}</div>
    <p class="t-small more">${esc(c.works.more)}</p>
  </div>
</section>`;

  const product = `<section class="sec" id="product">
  <div class="wrap">
    <div class="grid mid"><div class="sec-head half" data-reveal><h2 class="t-h2">${esc(s.title)}</h2><p class="t-lead">${esc(s.lede)}</p></div><div class="illo flow suite-art" data-reveal>${art('suite', c.drawings.suite)}<span class="badge badge-soon art-soon" aria-hidden="true">${esc(c.common.soon)}</span></div></div>
    <div class="grid sec-body">
      <article class="card cli-card">
        <div class="row-sb"><div class="disc">${icon('terminal', 22)}</div><span class="badge badge-ready">${icon('circle-check', 12)}${esc(c.common.ready)}</span></div>
        <div><h3 class="t-h3">${esc(s.cli.title)}</h3><p class="t-body mt8">${esc(s.cli.body)}</p></div>
        <pre class="code">${s.cli.lines.map((l) => `<span class="copper">$ </span>${codeText(l)}`).join('\n')}</pre>
        <ul>${s.cli.points.map((t) => `<li>${icon('check', 18)}<span>${esc(t)}</span></li>`).join('')}</ul>
        <div class="actions mt-auto"><a class="btn btn-primary" href="${to('download/')}">${icon('download', 18)}${esc(s.cli.primary)}</a><a class="btn btn-secondary" href="${to('docs/')}">${esc(s.cli.secondary)}</a></div>
      </article>
      <div class="suite-list">
        ${s.items.map(([i, t, b]) => `<div class="card suite-item lift"><div class="disc">${icon(i, 22)}</div><div><h3 class="t-h4">${esc(t)}</h3><p>${esc(b)}</p></div><span class="badge badge-soon">${esc(c.common.soon)}</span></div>`).join('\n        ')}
      </div>
    </div>
  </div>
</section>`;

  const session = `<section class="sec sunken" id="session">
  <div class="wrap">
    <div class="sec-head" data-reveal><h2 class="t-h2">${esc(ss.title)}</h2><p class="t-lead">${esc(ss.lede)}</p></div>
    <div class="grid sec-body">
      ${sessionTerm(c)}
      <ol class="rail" aria-label="${esc(ss.stepsLabel)}">
        ${ss.steps.map(([i, t, b], n) => `<li class="step${n === 2 ? ' on' : ''}" data-step="${n + 1}"><div class="sd">${icon(i, 20)}</div><div><p class="t-label">${esc(ss.step)} ${n + 1}</p><h3 class="t-h4"><button type="button" class="step-go" aria-controls="session-cmd"${n === 2 ? ' aria-current="step"' : ''}>${esc(t)}</button></h3><p class="t-small">${inline(b)}</p></div></li>`).join('\n        ')}
      </ol>
    </div>
  </div>
</section>`;

  const callers = `<section class="sec" id="callers">
  <div class="wrap">
    <div class="sec-head" data-reveal><h2 class="t-h2">${esc(c.callers.title)}</h2><p class="t-lead">${esc(c.callers.lede)}</p></div>
    <div class="grid sec-body rows24">
      ${c.callers.cards.map(([i, t, b, pre]) => `<article class="card caller lift"><div class="disc">${icon(i, 22)}</div><h3 class="t-h3">${esc(t)}</h3><p class="t-body">${inline(b)}</p><pre${/^ /.test(pre) ? ' class="keep" tabindex="0"' : ''}>${codeText(pre)}</pre></article>`).join('\n      ')}
    </div>
  </div>
</section>`;

  const k = c.kinds;
  const targets = `<section class="sec ruled" id="targets">
  <div class="wrap">
    <div class="sec-head" data-reveal><h2 class="t-h2">${esc(k.title)}</h2><p class="t-lead">${esc(k.lede)}</p></div>
    <div class="grid sec-body mid">
      <div class="reach-art flow" data-reveal>${art('reach', c.drawings.reach)}</div>
      <div class="kinds">
        ${k.rows.map(([i, name, page, names, more, soon]) => `<div class="kind"><span class="ib">${icon(i, 20)}</span><b><a class="tap" href="${to(page)}">${esc(name)}</a></b><span class="who-list">${names.map((n, j) => named(n, 20).replace('<span class="named"', `<span class="named"${j ? ' data-rest' : ''}`)).join('')}${more || names.length > 1 ? `<span class="more${more ? '' : ' phone'}">${esc(k.more)}</span>` : ''}${soon ? `<span class="badge badge-soon">${esc(c.common.soon)}</span>` : ''}</span></div>`).join('\n        ')}
      </div>
    </div>
  </div>
</section>`;

  const v = c.vault;
  const r = c.record;
  const vault = `<section class="sec sunken" id="vault">
  <div class="wrap">
    <div class="grid zig">
      <div class="zcopy" data-reveal><h2 class="t-h2">${esc(v.title)}</h2><p class="t-lead">${esc(v.lede)}</p>
        <ul class="pts">${v.points.map(([i, t, warn]) => `<li${warn ? ' class="warn"' : ''}><span>${icon(i, 16)}</span>${esc(t)}</li>`).join('')}</ul>
        <p class="t-small mt24"><a class="tap more-link" href="${to('security/')}">${esc(v.more)}</a></p></div>
      <div class="zstage" data-reveal><div class="illo">${art('safe', c.drawings.safe)}</div><span class="chip chip-tr">${icon('eye-off', 16)}${esc(v.chip)}</span></div>
      <div class="zstage first" data-reveal><div class="illo">${art('record', c.drawings.record)}</div><span class="chip chip-bl">${icon('link', 16)}${esc(r.chip)}</span></div>
      <div class="zcopy" id="record" data-reveal><h2 class="t-h2">${esc(r.title)}</h2><p class="t-lead">${esc(r.lede)}</p>
<pre class="code rec-code"><span class="copper">$ </span>komando audit check
<span class="copper">AUDIT_TAMPERED  exit 1</span>
<span class="muted">the audit log chain is broken at line …</span></pre></div>
    </div>
  </div>
</section>`;

  const plans = `<section class="sec" id="plans">
  <div class="wrap">
    <div class="sec-head" data-reveal><h2 class="t-h2">${esc(p.title)}</h2><p class="t-lead">${esc(p.lede)}</p></div>
    <div class="grid sec-body rows24">
      ${p.plans.map((pl) => `<article class="card plan lift${pl.pop ? ' pop' : ''}"><div class="row-sb0"><h3 class="t-h3">${esc(pl.name)}</h3><span class="badge ${pl.ready ? 'badge-ready' : 'badge-soon'}">${esc(pl.ready ? c.common.ready : c.common.soon)}</span></div><div class="price">${esc(pl.price)}${pl.per ? `<small>${esc(pl.per)}</small>` : ''}</div><p class="t-small">${esc(pl.note)}</p><ul>${pl.points.map((t) => `<li>${icon('check', 16)}${esc(t)}</li>`).join('')}</ul><a class="btn ${pl.ready ? 'btn-primary' : 'btn-secondary'}" href="${to(pl.page)}">${esc(pl.action)}</a></article>`).join('\n      ')}
    </div>
    <p class="t-small mt24"><a class="tap more-link" href="${to('pricing/')}">${esc(p.compare)}</a></p>
  </div>
</section>`;

  const faq = `<section class="sec sunken" id="faq">
  <div class="wrap">
    <div class="sec-head" data-reveal><h2 class="t-h2">${esc(c.faq.title)}</h2><p class="t-lead">${linked(c.faq.lede, c.faq.sources, to)}</p></div>
    <div class="faq sec-body">
      ${c.faq.items.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(q)}<span>${icon('chevron-down', 16)}</span></summary><div class="ans"><p class="t-body">${codeTags(a)}</p></div></details>`).join('\n      ')}
    </div>
  </div>
</section>`;

  const closing = `<section class="sec" id="start">
  <div class="wrap">
    <div class="band" data-reveal>
      <h2 class="t-h2">${esc(c.closing.title)}</h2>
      <div class="rt"><div class="code"><span id="band-install">${codeText(INSTALL)}</span>${copyButton(c, 'copy', 'band-install', INSTALL, icon('copy', 14), true)}</div>
      <div class="actions"><a class="btn btn-primary" href="${to('download/')}">${icon('download', 18)}${esc(c.closing.primary)}</a><a class="btn btn-secondary" href="${to('docs/')}">${esc(c.closing.secondary)}</a></div></div>
    </div>
  </div>
</section>`;

  return [hero, works, product, session, callers, targets, vault, plans, faq, closing].join('\n\n');
}

export function renderHome(c = en) {
  return renderPage(c, { slug: '', page: 'home', title: c.meta.title, description: c.meta.description, ogDescription: c.meta.ogDescription, current: 'product', body: (root) => homeBody(c, root) });
}

/** The docs home: the first five minutes (four step cards), the section for AI agents and the feature guide. */
function docsBody(c, d, root) {
  const to = (page) => href(page, root, c.meta.lang);
  return `<section class="page-hero">
  <div class="wrap"><div class="ph-grid" data-enter><div class="ph-copy">
    <p class="t-label">${esc(d.hero.label)}</p>
    <h1 class="t-display">${esc(d.hero.title)}</h1>
    <p class="t-lead">${esc(d.hero.lede)}</p>
    ${docsSearch(c, d, root)}
  </div><div class="ph-art illo flow">${art('hero')}</div></div>
  </div>
</section>
<section class="sec sec-top" id="start">
  <div class="wrap">
    <div class="sec-head"><h2 class="t-h2">${esc(d.start.title)}</h2></div>
    <ol class="steps sec-body">
      ${d.start.steps.map(([t, b, cmd], n) => `<li class="card step"><span class="n">${n + 1}</span><h3 class="t-h4">${esc(t)}</h3><p class="t-small">${esc(b)}${n === d.start.steps.length - 1 ? ` <a class="more-link" href="#agents">${esc(d.start.more)}</a>` : ''}</p><div class="code cmd"><span id="start-${n + 1}">${codeText(cmd)}</span>${copyButton(c, 'copy', `start-${n + 1}`, cmd, icon('copy', 14), true, c.common.copiedLine.replace('{line}', cmd))}</div></li>`).join('\n      ')}
    </ol>
  </div>
</section>
<section class="sec" id="agents">
  <div class="wrap">
    ${sectionHead('message-square', d.agents.title, esc(d.agents.lede))}
    <div class="agents sec-body">
      <ul class="agent-chips" aria-label="${esc(d.agents.chipsLabel)}">${d.agents.names.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
      <p class="t-body">${esc(d.agents.other)}</p>
      <div class="code cmd"><span id="agent-env">${codeText(d.agents.env)}</span>${copyButton(c, 'copy', 'agent-env', d.agents.env, icon('copy', 14), true, c.common.copiedLine.replace('{line}', d.agents.env))}</div>
      <a class="btn btn-secondary" href="${to(d.agents.page)}">${icon('file-text', 18)}${esc(d.agents.action)}</a>
    </div>
  </div>
</section>
<section class="sec sunken" id="guides">
  <div class="wrap">
    <div class="sec-head" data-reveal><h2 class="t-h2">${esc(d.guides.title)}</h2><p class="t-lead">${esc(d.guides.lede)}</p></div>
    <div class="grid sec-body rows24">
      ${d.guides.topics.map(([i, t, b, page]) => `<a class="card topic" href="${to(page)}"><span class="disc">${icon(i, 22)}</span><h3 class="t-h4">${esc(t)}</h3><p class="t-small">${esc(b)}</p><span class="go">${esc(d.guides.open)} ${icon('arrow-right', 16)}</span></a>`).join('\n      ')}
    </div>
  </div>
</section>`;
}

// the icon of each docs group in the search list
const GROUP_ICON = { cli: 'terminal', shared: 'layers', desktop: 'monitor', tablet: 'tablet', mobile: 'smartphone' };

/**
 * Every docs page of a language, as { title, group (its platform's name), groupKey, description, url from the site's
 * root }. The title of a docs page is "<Page> · <Platform> · Docs · Komando".
 */
export function docsPages(lang) {
  const base = join(HERE, BASE[lang], 'docs');
  const out = [];
  for (const group of ['cli', 'shared', 'desktop', 'tablet', 'mobile']) {
    const dir = join(base, group);
    if (!existsSync(dir)) continue;
    const pages = [['', join(dir, 'index.html')], ...readdirSync(dir).sort().filter((n) => existsSync(join(dir, n, 'index.html'))).map((n) => [`${n}/`, join(dir, n, 'index.html')])];
    for (const [slug, file] of pages.filter(([, f]) => existsSync(f))) {
      const html = readFileSync(file, 'utf8');
      const t = /<title>([^<]+)<\/title>/.exec(html)[1].split(' · ');
      // the description as text: its entities read back, so esc() writes them once
      const description = (/<meta name="description" content="([^"]*)">/.exec(html)?.[1] ?? '')
        .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d))).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
      // a platform's landing is titled "<Platform> · Docs · Komando"
      const [title, platform] = t.length > 3 ? [t.slice(0, -3).join(' · '), t.at(-3)] : [t[0], t[0]];
      out.push({ title, group: platform, groupKey: group, description, url: `${BASE[lang]}docs/${group}/${slug}` });
    }
  }
  return out;
}

/**
 * The docs search, in the site's look rather than the browser's own list: a combobox and its list of
 * every docs page, drawn in the site's look; site.js filters it as you type, at most eight rows, with the keyboard
 * (arrows, Enter, Escape) and the mouse, an open state before a word is typed and a state for no match. Without the
 * script the list stays hidden and the feature guide below is the way in.
 */
function docsSearch(c, d, root) {
  const pages = docsPages(c.meta.lang);
  const h = d.hero;
  // one drawing per group, used by every row (65 inline icons would weigh 20 KB)
  const sprite = `<svg class="sprite" aria-hidden="true" focusable="false">${Object.entries(GROUP_ICON).map(([g, name]) => icon(name, 18).replace(/^<svg[^>]*>/, `<symbol id="gi-${g}" viewBox="0 0 24 24">`).replace(/<\/svg>$/, '</symbol>')).join('')}</svg>`;
  const use = (g) => `<svg class="i" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#gi-${g}"/></svg>`;
  const options = pages.map((p, n) => `<li role="option" id="dp-${n}" aria-selected="false" data-href="${root}${p.url}" hidden><span class="o-ic">${use(p.groupKey)}</span><span class="o-tx"><span class="o-t">${esc(p.title)}</span><span class="o-d">${esc(p.description)}</span></span><span class="o-g">${esc(p.group)}</span></li>`).join('');
  return `<div class="search-wrap">
    <form class="search" role="search" data-search data-found="${esc(h.found)}" data-found1="${esc(h.found1)}"><span class="nowrap s-ic">${icon('search', 20)}</span><input type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="docs-results" autocomplete="off" spellcheck="false" placeholder="${esc(h.search)}" aria-label="${esc(h.searchLabel)}"><kbd>/</kbd></form>
    <div class="search-pop" hidden>${sprite}
      <ul role="listbox" id="docs-results" aria-label="${esc(h.results)}">${options}</ul>
      <p class="search-msg" data-search-hint>${icon('book-open', 18)}<span>${esc(h.hint.replace('{n}', pages.length))}</span></p>
      <p class="search-msg" data-search-none hidden>${icon('search', 18)}<span data-template="${esc(h.noMatch)}"></span></p>
      <a class="search-guide" href="#guides" data-search-none hidden>${esc(h.guide)} ${icon('arrow-right', 16)}</a>
    </div>
    <p class="sr-only" role="status" data-search-status></p>
  </div>`;
}

export function renderDocsHome(c = en, d = docsEn) {
  return renderPage(c, { slug: 'docs/', page: 'docs', title: d.meta.title, description: d.meta.description, current: 'docs', body: (root) => docsBody(c, d, root) });
}

/**
 * The not-found page. It is Meridian's shared 404.html (guidelines/frameworks.md "A 404
 * page on a static site"), both languages in it as the shared file has them: the mark, the product name in the title and
 * the home links are the things changed. The page's own language comes first (h1), the other second (h2). Cloudflare
 * serves it for any unknown address, at any depth, and takes the nearest 404.html up the path, so /id/... gets
 * id/404.html. Every address in it is therefore from the site's root. It holds two stylesheets (styles.css and
 * not-found.css), no script, no <style> and no style attribute, and follows the system's light or dark.
 */
export function renderNotFound(c = en) {
  const lang = c.meta.lang;
  const order = [lang, ...Object.keys(LANGS).filter((l) => l !== lang)];
  const sections = order.map((l, i) => {
    const nf = LANGS[l].notFound;
    const heading = i === 0 ? 'h1' : 'h2';
    return `    <section class="ef-notfound__lang" lang="${l}" aria-labelledby="not-found-${l}">
      <${heading} class="ef-page-title" id="not-found-${l}">${nf.title}</${heading}>
      <p>${nf.sub}</p>
      <a class="ef-notfound__home" href="/${BASE[l]}">${nf.home}</a>
    </section>`;
  }).join('\n');
  const titles = order.map((l) => LANGS[l].notFound.title).join(' · ');
  return `<!doctype html>
<html lang="${lang}" data-shape="pill">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titles} · Komando</title>
<meta name="robots" content="noindex">
${iconLinks('/').join('\n')}
<link rel="stylesheet" href="/assets/meridian/styles.css">
<link rel="stylesheet" href="/assets/meridian/not-found.css">
<!-- built by web/site/build.mjs from content/; edit the source, not this file. Shape: Meridian 404.html -->
</head>
<body>
<main class="ef-notfound">
  <img class="ef-notfound__mark" src="/icon.svg?v=${ICONS_V}" alt="" width="40" height="40">
  <p class="ef-notfound__code">404</p>
  <div class="ef-notfound__langs">
${sections}
  </div>
</main>
</body>
</html>
`;
}

export function renderShell(c = en, legalOn) {
  return { head: headShared('{{root}}'), header: header(c, '{{root}}', '{{switch}}'), footer: footer(c, '{{root}}', legalOn) };
}

function copyMeridian() {
  const pkg = dirname(createRequire(import.meta.url).resolve('@efolusi/meridian/package.json'));
  const out = join(HERE, 'assets', 'meridian');
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const f of ['styles.css', 'components.css', 'not-found.css', 'tokens']) cpSync(join(pkg, f), join(out, f), { recursive: true });
  cpSync(join(pkg, 'assets', 'fonts'), join(out, 'assets', 'fonts'), { recursive: true });
  mkdirSync(join(out, 'browser'));
  for (const f of ['theme-init.js', 'theme.js', 'marketing.js']) cpSync(join(pkg, 'browser', f), join(out, 'browser', f));
  cpSync(join(pkg, 'lang.js'), join(out, 'lang.js')); // the Worker's language helper (worker.mjs)
  cpSync(join(pkg, 'LICENSE'), join(out, 'LICENSE.txt'));
  const { version } = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8'));
  writeFileSync(join(out, 'VERSION.txt'), `@efolusi/meridian ${version}\n`);
  return version;
}

const write = (rel, html) => {
  mkdirSync(dirname(join(HERE, rel)), { recursive: true });
  writeFileSync(join(HERE, rel), html);
};

function main() {
  const version = copyMeridian();
  const DOCS = { en: docsEn, id: docsId };
  for (const [lang, c] of Object.entries(LANGS)) {
    write(`${BASE[lang]}index.html`, renderHome(c));
    write(`${BASE[lang]}404.html`, renderNotFound(c));
    write(`${BASE[lang]}docs/index.html`, renderDocsHome(c, DOCS[lang]));
    for (const [slug, renderOne] of Object.entries(PAGES)) write(`${BASE[lang]}${slug}/index.html`, renderOne(lang));
    for (const [name, html] of Object.entries(renderShell(c))) write(join('_shell', lang, `${name}.html`), `${html}\n`);
  }
  const drafts = renderDrafts();
  console.log(`build.mjs: ${drafts} draft pages (switched off) written to content/drafts/out/, the home, docs home, ${Object.keys(PAGES).join(', ')} and not-found pages in en and id, and _shell/{en,id}/ written with @efolusi/meridian ${version}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();

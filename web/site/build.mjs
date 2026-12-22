// Render the site's pages with Meridian's marketing components, to static HTML, in English and Indonesian: the home
// page, the pricing, security, compare and download pages (pages.mjs), the not-found page and the page shell.
//
//   cd web/site && pnpm install && node build.mjs
//
// Writes index.html, 404.html, <page>/index.html and the same under id/, the shell partials _shell/{en,id}/{head,header,footer}.html
// that docs/build_apps.py and scripts/docsgen read, and copies Meridian's CSS, fonts and plain browser scripts (browser/theme-init.js, theme.js and
// marketing.js) from the pinned package into assets/meridian/. Every output is
// committed, so serving the site needs no build step. Decision: brainOS 05-Knowledge/.../komando/2026-11-20-site-on-meridian-decision.md.
// The look is design round 4, approved by the owner on 2026-12-22.

import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { Hero } from '@efolusi/meridian/marketing/Hero.js';
import { Section, SectionHead } from '@efolusi/meridian/marketing/Section.js';
import { FeatureCard } from '@efolusi/meridian/marketing/FeatureCard.js';
import { Stage } from '@efolusi/meridian/marketing/Stage.js';
import { Tag } from '@efolusi/meridian/display/Tag.js';
import { Badge } from '@efolusi/meridian/display/Badge.js';
import { Card } from '@efolusi/meridian/display/Card.js';
import { Timeline } from '@efolusi/meridian/display/Timeline.js';
import { Terminal } from '@efolusi/meridian/code/Terminal.js';
import * as en from './content/home.en.mjs';
import * as id from './content/home.id.mjs';
import { renderDrafts } from './content/drafts/render.mjs';
import { BASE, HERE, art, btn, copyLine, footer, frag, h, header, headShared, icon, logo, raw, render, renderPage } from './parts.mjs';
import { PAGES, suiteArt } from './pages.mjs';

export { header, footer };
const LANGS = { en, id };

/** The picture on the hero's stage: the drawing, the agent's message, komando's window, the targets and the record. */
function stage(c) {
  const s = c.hero;
  const w = s.window;
  const targets = s.chips.map(([name, kind], i) => h(Tag, { key: name, className: `site-target site-target--${i + 1}${kind === 'protected' ? ' site-target--protected' : ''}` },
    kind === 'protected' ? icon('shield-check', 14) : null, h('b', null, name), kind));
  return frag(h('div', { className: 'site-stage' },
    h(Stage, { art: raw('div', art('hero'), { className: 'site-world site-flow' }), role: 'img', 'aria-label': s.stageLabel, id: 'world' },
      h(Card, { className: 'site-bubble' },
        h('p', { className: 'site-bubble__who' }, h('span', null, icon('message-square', 14)), s.bubble.author),
        h('p', { className: 'site-bubble__text' }, s.bubble.text),
        h('code', null, s.command)),
      h('div', { className: 'site-window' },
        h('div', { className: 'site-window__bar' }, h('i', null, h('b'), h('b'), h('b')), h('span', null, w.panel)),
        h('div', { className: 'site-window__in' },
          h('p', { className: 'site-window__title' }, h('span', null, icon('shield-check', 18)), w.title),
          h('p', { className: 'site-window__meta' }, w.askedBy, h('br'), w.status),
          h('code', null, s.command),
          h('div', { className: 'site-window__buttons' },
            h('span', { className: 'site-window__deny' }, w.deny),
            h('span', { className: 'site-window__allow' }, icon('fingerprint', 16), w.allow)))),
      ...targets,
      h('p', { className: 'site-audit' }, h('span', null, icon('file-text', 14)), s.audit)),
    h('button', { type: 'button', className: 'ef-btn ef-btn--secondary ef-btn--md site-pause', 'aria-pressed': 'false', 'data-pause': 'world', 'data-label-pause': c.common.pause, 'data-label-play': c.common.play },
      icon('pause', 16), h('span', null, c.common.pause))),
    // the same labels under the drawing where it is too small to carry them (the stage's label already says them)
    h('ul', { className: 'site-stage__key', 'aria-hidden': 'true' },
      s.chips.map(([name, kind]) => h('li', { key: name }, h(Tag, { className: `site-target${kind === 'protected' ? ' site-target--protected' : ''}` },
        kind === 'protected' ? icon('shield-check', 14) : null, h('b', null, name), kind))),
      h('li', null, h('p', { className: 'site-audit' }, h('span', null, icon('file-text', 14)), s.audit))));
}

/** A section heading: Meridian's SectionHead with the title's id, so the section can name itself by it. */
const head = (id, title, lede, props = {}) => h(SectionHead, { title: h('span', { id: `${id}-h` }, title), lede, ...props });

function homeBody(c, root) {
  const r = c.release;
  const home = h(Hero, {
    id: 'hero', className: 'site-hero', align: 'center', 'aria-labelledby': 'hero-h', 'data-enter': '',
    title: h('span', { id: 'hero-h' }, c.hero.title),
    sub: c.hero.sub,
    actions: frag(btn('primary', 'download/', c.hero.primary, 'download', 'xl'), btn('secondary', '#session', c.hero.secondary, 'terminal', 'xl')),
    proof: copyLine('cmd-hero', 'curl --proto \'=https\' --tlsv1.2 -fsSL https://raw.githubusercontent.com/sgnd/komando/main/install.sh | sh', c, c.hero.installLabel),
  }, stage(c),
  h('ul', { className: 'site-facts' }, c.hero.facts.map(([i, text]) => h('li', { key: i }, icon(i, 16), text))));

  const works = h(Section, { id: 'works', className: 'site-works', 'aria-label': c.works.title, ruled: true },
    h('p', { className: 'site-works__title' }, c.works.title),
    raw('div', c.works.logos.map(([n, label]) => logo(n, label, 28)).join(''), { className: 'site-logos' }),
    h('p', { className: 'site-small site-works__more' }, c.works.more));

  const oneCommand = h(Section, { id: 'one-command', 'aria-labelledby': 'one-command-h' },
    h(SectionHead, { title: raw('span', c.oneCommand.titleHtml, { id: 'one-command-h' }), className: 'site-statement' },
      raw('p', c.oneCommand.ledeHtml, { className: 'ef-section-head__lede' })),
    h('ul', { className: 'site-swap', 'aria-label': c.oneCommand.swapLabel },
      c.oneCommand.swap.map(([was, line]) => h('li', { key: was }, h('span', { className: 'site-swap__was' }, was), h('code', null, line)))),
    h('div', { className: 'site-agents' },
      raw('p', c.oneCommand.agentsHtml, { id: 'agents-l', className: 'site-small' }),
      h('ul', { className: 'site-chips', 'aria-labelledby': 'agents-l' },
        c.oneCommand.agents.map(([file, name]) => h('li', { key: file },
          h(Tag, null, h('img', { src: `${root}assets/icons/${file}.svg`, alt: '', width: 16, height: 16, loading: 'lazy' }), name))))));

  const s = c.suite;
  const product = h(Section, { id: 'product', 'aria-labelledby': 'product-h', ruled: true },
    h('div', { className: 'site-split site-split--art' },
      head('product', s.title, s.lede),
      suiteArt(c)),
    h('div', { className: 'site-suite' },
      h(Card, { className: 'site-cli' },
        h('div', { className: 'site-cli__top' }, h('span', { className: 'site-disc' }, icon('terminal', 22)), h(Badge, { variant: 'success' }, icon('circle-check', 12), c.common.ready)),
        h('h3', null, s.cli.title), h('p', { className: 'site-muted' }, s.cli.body),
        h(Terminal, { host: s.cli.host, lines: s.cli.lines.map((text) => ({ type: 'cmd', text })) }),
        h('ul', { className: 'site-checks' }, s.cli.points.map((p) => h('li', { key: p }, icon('check', 18), raw('span', p)))),
        h('div', { className: 'site-actions' }, btn('primary', 'download/', s.cli.primary, 'download'), btn('secondary', 'docs/', s.cli.secondary, 'book-open'))),
      h('div', { className: 'site-suite__list' }, s.items.map(([i, title, body]) => h(FeatureCard, {
        key: i, icon: i, title, body, className: 'site-coming', badge: h(Badge, { variant: 'soon', lang: c.meta.lang }),
      })))));

  const ss = c.session;
  const session = h(Section, { id: 'session', className: 'site-sunken', 'aria-labelledby': 'session-h' },
    head('session', ss.title, ss.lede, { align: 'center' }),
    h('div', { className: 'site-session' },
      h(Terminal, { size: 'display', host: ss.host, maxHeight: 640, lines: ss.lines, className: 'site-session__term' }),
      h(Timeline, { 'aria-label': ss.stepsLabel, className: 'site-steps', items: ss.steps.map(([i, title, description], n) => ({ id: i, icon: i, title, description, tone: n === 2 ? 'success' : 'neutral' })) })));

  const callers = h(Section, { id: 'callers', 'aria-labelledby': 'callers-h' },
    head('callers', c.callers.title, c.callers.lede),
    h('div', { className: 'site-grid3' }, c.callers.cards.map((k) => h(FeatureCard, { key: k.icon, icon: k.icon, title: k.title, body: k.body, className: 'site-caller' },
      h(Terminal, { host: k.host, lines: k.lines, live: k.lines.some((l) => l.type === 'question') })))));

  const kinds = h(Section, { id: 'targets', 'aria-labelledby': 'targets-h', ruled: true },
    head('targets', c.kinds.title, c.kinds.lede),
    h('div', { className: 'site-split site-split--kinds' },
      raw('div', art('reach', c.drawings.reach), { className: 'site-art site-flow' }),
      h('ul', { className: 'site-kinds' }, c.kinds.rows.map(([i, name, logos, text]) => h('li', { key: i },
        h('span', { className: 'site-kinds__icon' }, icon(i, 20)), h('b', null, name),
        raw('span', `${logos.map((n) => logo(n, c.works.logos.find(([k]) => k === n)[1], 20)).join('')}<span>${text}</span>`, { className: 'site-kinds__list' }))))));

  const v = c.vault;
  const rec = c.record;
  const vault = h(Section, { id: 'vault', className: 'site-sunken', 'aria-labelledby': 'vault-h' },
    h('div', { className: 'site-zig' },
      h('div', { className: 'site-zig__copy' }, head('vault', v.title, v.lede),
        h('ul', { className: 'site-points' }, v.points.map(([i, text, warn]) => h('li', { key: i, className: warn ? 'site-points--warn' : undefined }, h('span', null, icon(i, 16)), text)))),
      h(Card, { className: 'site-zig__art' }, raw('div', art('safe', c.drawings.safe), { className: 'site-art' }), h('span', { className: 'site-tag site-tag--top' }, icon('eye-off', 16), v.chip))));
  // the record is its own section, so each section has one heading; it sits on the same ground as the vault
  const record = h(Section, { id: 'record', className: 'site-sunken site-sunken--next', 'aria-labelledby': 'record-h' },
    h('div', { className: 'site-zig site-zig--flip' },
      h(Card, { className: 'site-zig__art' }, raw('div', art('record', c.drawings.record), { className: 'site-art' }), h('span', { className: 'site-tag site-tag--bottom' }, icon('link', 16), rec.chip)),
      h('div', { className: 'site-zig__copy' },
        head('record', rec.title, rec.lede),
        h(Terminal, { host: rec.host, lines: rec.lines }))));

  const p = c.plans;
  const plans = h(Section, { id: 'plans', 'aria-labelledby': 'plans-h' },
    head('plans', p.title, h('span', null, `${p.lede} `, h(Badge, { variant: 'outline' }, c.common.sample)), { align: 'center' }),
    h('div', { className: 'site-grid3 site-plans' }, p.plans.map((plan) => h(Card, { key: plan.name, className: `site-plan${plan.ready ? '' : ' site-plan--soon'}${plan.pop ? ' site-plan--pop' : ''}` },
      h('div', { className: 'site-plan__top' }, h('h3', null, plan.name), plan.ready ? h(Badge, { variant: 'success' }, c.common.ready) : h(Badge, { variant: 'soon', lang: c.meta.lang })),
      h('p', { className: 'site-price' }, plan.price, plan.per ? h('small', null, plan.per) : null),
      h('p', { className: 'site-small' }, plan.note),
      h('ul', { className: 'site-checks site-checks--small' }, plan.points.map((t) => h('li', { key: t }, icon('check', 16), t))),
      btn(plan.ready ? 'primary' : 'secondary', plan.page, plan.action, null, 'lg')))),
    h('p', { className: 'site-center' }, h('a', { href: 'pricing/' }, p.compare)));

  const faq = h(Section, { id: 'faq', className: 'site-sunken', 'aria-labelledby': 'faq-h' },
    h('div', { className: 'site-faq' },
      head('faq', c.faq.title, c.faq.lede),
      h('div', { className: 'site-faq__list' }, c.faq.items.map(([q, a], i) => h('details', { key: q, open: i === 0 ? true : undefined },
        h('summary', null, q, h('span', { className: 'site-faq__mark' }, icon('chevron-down', 16))), raw('p', a))))));

  const unixLine = `curl --proto '=https' --tlsv1.2 -fsSL https://<wbr>raw.githubusercontent.com/<wbr>sgnd/<wbr>komando/<wbr><span data-release>${r}</span>/<wbr>install.sh | <span class="nw">KOMANDO_VERSION=<span data-release>${r}</span></span> sh`;
  const checkLines = `curl --proto '=https' --tlsv1.2 -fsSLO https://<wbr>raw.githubusercontent.com/<wbr>sgnd/<wbr>komando/<wbr><span data-release>${r}</span>/<wbr>install.sh\nshasum -a 256 install.sh\nless install.sh\nKOMANDO_VERSION=<span data-release>${r}</span> sh install.sh`;
  const cmd = (cid, html, kind) => h('div', { className: 'site-cmd' },
    raw('code', html, { id: cid }),
    h('button', { className: `ef-btn ef-btn--${kind} ef-btn--md`, type: 'button', 'data-copy': cid, 'aria-describedby': `${cid}-status` }, c.install.copy));
  const platforms = (list) => h('div', { className: 'site-platforms' }, list.map(([file, alt, wd]) =>
    h('img', { key: file, src: `${root}assets/icons/${file}.svg`, alt, width: wd, height: 44, loading: 'lazy' })));
  // the install card (approved 2026-12-03; stays)
  const install = h(Section, { id: 'install', 'aria-labelledby': 'install-h', ruled: true },
    h(SectionHead, { title: h('span', { id: 'install-h' }, c.install.title) },
      raw('p', c.install.ledeHtml.replaceAll('{release}', r), { className: 'ef-section-head__lede' })),
    h('div', { className: 'site-install' },
      h('article', { className: 'site-card site-card--wide' },
        platforms([['apple', 'Apple macOS', 44], ['linux-tux', 'Linux', 44], ['windows', 'Windows', 44]]),
        h('h3', null, c.install.unix.title), h('p', null, c.install.unix.body),
        cmd('cmd-unix', unixLine, 'primary'),
        h('p', { className: 'site-cmd__status', id: 'cmd-unix-status', role: 'status' }),
        h('div', { className: 'site-check' },
          raw('p', `${c.install.unix.checkHtml} <code class="site-check__sha" data-install-sha>${c.installSha}</code>.`, { className: 'site-small' }),
          raw('pre', `<code>${checkLines}</code>`, { className: 'site-check__code' }),
          raw('p', c.install.unix.signed, { className: 'site-small site-muted' }))),
      h('article', { className: 'site-card' },
        platforms([['go', 'Go', 120]]),
        h('h3', null, c.install.go.title), h('p', null, c.install.go.body),
        cmd('cmd-go', 'go install github.com/<wbr>sgnd/<wbr>komando/<wbr>cmd/<wbr>komando@latest', 'secondary'),
        h('p', { className: 'site-cmd__status', id: 'cmd-go-status', role: 'status' }))));

  const closing = h(Section, { id: 'start', tone: 'band-dark', 'aria-labelledby': 'start-h' },
    h('div', { className: 'site-closing' },
      h('h2', { id: 'start-h', className: 'site-closing__title' }, c.closing.title),
      h('div', { className: 'site-actions' }, btn('primary', 'download/', c.closing.primary, 'download'), btn('secondary', 'docs/', c.closing.secondary, 'book-open'))));

  return render(h('main', { id: 'top', tabIndex: -1 }, home, works, oneCommand, product, session, callers, kinds, vault, record, plans, faq, install, closing));
}

export function renderHome(c = en) {
  return renderPage(c, { slug: '', title: c.meta.title, description: c.meta.description, ogDescription: c.meta.ogDescription, current: 'product', body: (root) => homeBody(c, root) });
}

/**
 * The not-found page (rows W43 and W68). It is Meridian's shared 404.html (MD110, guidelines/frameworks.md "A 404
 * page on a static site"), both languages in it as the shared file has them: the mark, the product name in the title and
 * the home links are the things changed. The page's own language comes first (h1), the other second (h2). One language
 * alone is not used: Meridian's grid is two columns from 880 px, so a single section sits off centre (found in W68).
 * Cloudflare serves it for any unknown address, at any depth, and takes the nearest 404.html up the path, so /id/... gets
 * id/404.html. Every address in it is therefore from the site's root. It holds two stylesheets (styles.css and, since Meridian 2.8.0, not-found.css), no script, no <style>
 * and no style attribute, and follows the system's light or dark (a saved theme needs the theme script).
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
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/meridian/styles.css">
<link rel="stylesheet" href="/assets/meridian/not-found.css">
<!-- built by web/site/build.mjs from content/; edit the source, not this file. Shape: Meridian 404.html (MD110) -->
</head>
<body>
<main class="ef-notfound">
  <img class="ef-notfound__mark" src="/favicon.svg" alt="" width="40" height="40">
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
  return { head: headShared('{{root}}'), header: header(c, '{{root}}', false, '{{switch}}'), footer: footer(c, '{{root}}', false, '{{switch}}', legalOn) };
}

function copyMeridian() {
  const pkg = dirname(createRequire(import.meta.url).resolve('@efolusi/meridian/package.json'));
  const out = join(HERE, 'assets', 'meridian');
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const f of ['styles.css', 'components.css', 'landing.css', 'not-found.css', 'tokens']) cpSync(join(pkg, f), join(out, f), { recursive: true });
  cpSync(join(pkg, 'assets', 'fonts'), join(out, 'assets', 'fonts'), { recursive: true });
  mkdirSync(join(out, 'browser'));
  for (const f of ['theme-init.js', 'theme.js', 'marketing.js']) cpSync(join(pkg, 'browser', f), join(out, 'browser', f));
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
  for (const [lang, c] of Object.entries(LANGS)) {
    write(`${BASE[lang]}index.html`, renderHome(c));
    write(`${BASE[lang]}404.html`, renderNotFound(c));
    for (const [slug, renderOne] of Object.entries(PAGES)) write(`${BASE[lang]}${slug}/index.html`, renderOne(lang));
    for (const [name, html] of Object.entries(renderShell(c))) write(join('_shell', lang, `${name}.html`), `${html}\n`);
  }
  const drafts = renderDrafts();
  console.log(`build.mjs: ${drafts} draft pages (switched off) written to content/drafts/out/, the home, ${Object.keys(PAGES).join(', ')} and not-found pages in en and id, and _shell/{en,id}/ written with @efolusi/meridian ${version}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();

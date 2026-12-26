// Every line on the site that joins parts starts at its first part and ends at its last, within 1 px: no stub past
// either end, in both themes, at every width where the line is drawn. One helper measures each line in LINES on
// every page that has it, in English and Indonesian; a new line that joins parts gets its row here.
// The lines (site.css): the home page's steps rail and its copper fill (.pg-home .step::before, ::after), the hero
// chips' leaders to their targets (.pg-home .stage .tchip::after), and the Coming soon badge's leader to the screen it
// names (.art-soon::after, home and pricing). The links inside the drawings are measured in their own units by
// art-links.test.mjs.
// The browser part needs Chrome: set CHROME to its path, or it looks in the usual places. BASE_URL (such as
// https://komando.efolusi.com) measures a live site instead of the local files; it prints the numbers of every view.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { browser, findChrome, serve, sleep } from './chrome.mjs';

// What each measure returns: pairs of [what, where the line is, where its part is], in CSS px. A measure that finds
// no line where one is drawn, or a line where none may be, returns a pair 100 px apart (FAULT), so it fails as surely
// as a stub. A pseudo-element's top and left count from its element's padding box, so that element's border is added.
const PIECE = `const FAULT = [0, 100];
const piece = (el, pseudo) => {
  const cs = getComputedStyle(el, pseudo);
  if (cs.content === 'none' || cs.display === 'none') return null;
  const r = el.getBoundingClientRect();
  const scale = cs.transform === 'none' ? 1 : new DOMMatrix(cs.transform).d;
  const own = getComputedStyle(el);
  const top = r.top + parseFloat(own.borderTopWidth) + parseFloat(cs.top);
  return { top, bottom: top + parseFloat(cs.height) * scale, x: r.left + parseFloat(own.borderLeftWidth) + parseFloat(cs.left) + parseFloat(cs.width) / 2 };
};`;

// The steps rail: grey from each icon box's bottom edge to the next box's top edge, none past the last box, and the
// copper fill over the pieces up to the step that is on (step 3, after a click on it), none after it.
const RAIL = `(async () => {
  ${PIECE}
  const rail = document.querySelector('.pg-home .rail');
  const steps = [...rail.querySelectorAll('.step')];
  steps[2].querySelector('.step-go').click();
  await new Promise((r) => setTimeout(r, 400));
  const discs = steps.map((s) => s.querySelector('.sd').getBoundingClientRect());
  const out = [];
  for (const p of ['::before', '::after']) {
    const own = getComputedStyle(rail, p);
    if (own.content !== 'none' && own.display !== 'none') out.push(['the rail itself draws a line (' + p + ')', ...FAULT]);
  }
  const on = steps.findIndex((s) => s.classList.contains('on'));
  steps.forEach((s, i) => {
    const grey = piece(s, '::before');
    const fill = piece(s, '::after');
    if (i === steps.length - 1) {
      if (grey && grey.bottom - grey.top > 0.5) out.push(['a grey piece below the last box (' + (grey.bottom - grey.top).toFixed(1) + ' px)', ...FAULT]);
      if (fill && fill.bottom - fill.top > 0.5) out.push(['a copper piece below the last box (' + (fill.bottom - fill.top).toFixed(1) + ' px)', ...FAULT]);
      return;
    }
    const cx = discs[i].left + discs[i].width / 2;
    if (!grey) { out.push(['no grey piece after step ' + (i + 1), ...FAULT]); return; }
    out.push(['grey ' + (i + 1) + ' starts at its box\\'s bottom', grey.top, discs[i].bottom]);
    out.push(['grey ' + (i + 1) + ' ends at the next box\\'s top', grey.bottom, discs[i + 1].top]);
    out.push(['grey ' + (i + 1) + ' runs through the boxes\\' middle', grey.x, cx]);
    if (i < on) {
      if (!fill) { out.push(['no copper piece after step ' + (i + 1), ...FAULT]); return; }
      out.push(['copper ' + (i + 1) + ' starts at its box\\'s bottom', fill.top, discs[i].bottom]);
      out.push(['copper ' + (i + 1) + ' ends at the next box\\'s top', fill.bottom, discs[i + 1].top]);
    } else if (fill) {
      if (fill.bottom - fill.top > 0.5) out.push(['copper past the step that is on (piece ' + (i + 1) + ', ' + (fill.bottom - fill.top).toFixed(1) + ' px)', ...FAULT]);
    }
  });
  if (on !== 2) out.push(['step 3 is not on after a click on it (step ' + (on + 1) + ' is)', ...FAULT]);
  return out;
})()`;

// The hero chips: each leader runs from its chip's bottom to the point the chip stands on (left and top in the stage).
const CHIPS = `(() => {
  ${PIECE}
  const out = [];
  const chips = [...document.querySelectorAll('.pg-home .stage .tchip')];
  if (!chips.length) out.push(['no chip on the stage', ...FAULT]);
  for (const [i, chip] of chips.entries()) {
    const stage = chip.offsetParent.getBoundingClientRect();
    const scale = stage.width / chip.offsetParent.offsetWidth;
    const cs = getComputedStyle(chip);
    const lead = piece(chip, '::after');
    if (!lead) { out.push(['no leader on chip ' + (i + 1), ...FAULT]); continue; }
    out.push(['leader ' + (i + 1) + ' starts at its chip', lead.top, chip.getBoundingClientRect().bottom]);
    out.push(['leader ' + (i + 1) + ' ends at its point', lead.bottom, stage.top + parseFloat(cs.top) * scale]);
    out.push(['leader ' + (i + 1) + ' stands over its point', lead.x, stage.left + parseFloat(cs.left) * scale]);
  }
  return out;
})()`;

// The Coming soon badge: its leader runs from the badge to the top of the screen in the suite drawing, the point
// (164.6, 38.7) in the drawing's units.
const SOON = `(() => {
  ${PIECE}
  const out = [];
  const badges = [...document.querySelectorAll('.art-soon')];
  if (!badges.length) out.push(['no Coming soon badge', ...FAULT]);
  for (const badge of badges) {
    const svg = badge.parentElement.querySelector('svg');
    const pt = svg.createSVGPoint();
    pt.x = 164.6; pt.y = 38.7;
    const p = pt.matrixTransform(svg.getScreenCTM());
    const lead = piece(badge, '::after');
    if (!lead) { out.push(['no leader on the badge', ...FAULT]); continue; }
    out.push(['the leader starts at the badge', lead.top, badge.getBoundingClientRect().bottom]);
    out.push(['the leader ends at the screen\\'s top', lead.bottom, p.y]);
    out.push(['the leader stands over the screen\\'s top', lead.x, p.x]);
  }
  return out;
})()`;

// Each line: the pages that have it, the widths it is drawn at (above its hide point), and whether it moves.
const LINES = [
  { name: 'steps rail', pages: ['/', '/id/'], widths: [1440, 1080, 1024, 800, 761], motion: 'no-preference', measure: RAIL },
  { name: 'hero chip leaders', pages: ['/', '/id/'], widths: [1440, 1080, 1024, 800, 761], motion: 'reduce', measure: CHIPS },
  { name: 'Coming soon leader', pages: ['/', '/id/', '/pricing/', '/id/pricing/'], widths: [1440, 1080, 761, 390, 320], motion: 'reduce', measure: SOON },
];
const THEMES = ['light', 'dark'];

const chrome = findChrome();

test('every line that joins parts starts at its first part and ends at its last, within 1 px', { skip: chrome ? false : 'no Chrome on this machine (set CHROME)', timeout: 300000 }, async () => {
  const base = process.env.BASE_URL ? process.env.BASE_URL.replace(/\/$/, '') : null;
  const server = base ? null : await serve();
  const origin = base || `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    const problems = [];
    let views = 0;
    for (const line of LINES) for (const page of line.pages) for (const width of line.widths) for (const theme of THEMES) {
      await b.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
      await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: line.motion }] });
      await b.send('Page.navigate', { url: origin + page });
      for (let i = 0; i < 100; i++) { await sleep(50); if (await b.evaluate(`document.readyState === 'complete'`)) break; }
      await b.evaluate(`document.documentElement.dataset.theme = '${theme}'; document.fonts.ready.then(() => true)`);
      const pairs = await b.evaluate(line.measure);
      views++;
      if (base) for (const [what, at, want] of pairs) console.log(`${line.name}\t${page}\t${width}\t${theme}\t${what}\t${Number(at).toFixed(1)}\t${Number(want).toFixed(1)}`);
      for (const [what, at, want] of pairs) {
        if (!(Math.abs(at - want) <= 1)) problems.push(`${line.name}, ${page} ${width} ${theme}: ${what} (${Number(at).toFixed(1)} px, its part at ${Number(want).toFixed(1)} px)`);
      }
    }
    assert.ok(views >= 60, `only ${views} views were measured`);
    assert.deepEqual(problems, []);
  } finally { if (b) await b.close(); if (server) { server.closeAllConnections(); server.close(); } }
});

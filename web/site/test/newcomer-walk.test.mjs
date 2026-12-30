// What the newcomer walk of 2026-12-29 found missing, held on the built pages: a page that names its sources links
// them, the docs page about the paid plans gives the prices of the pricing page, and Compare links the one other tool
// the docs have a page for, and the Windows card of the download page checks the zip before it is used.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as pricingEn from '../content/pricing.en.mjs';
import * as pricingId from '../content/pricing.id.mjs';
import { linked } from '../parts.mjs';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(SITE, f), 'utf8');
const GITHUB = 'https://github.com/sgnd/komando';

test('linked makes the first place of each source a link and escapes the rest', () => {
  assert.equal(linked('a & b, a', [['a', 'x/']], (l) => `../${l}`), '<a href="../x/">a</a> &amp; b, a');
  assert.equal(linked('no sources'), 'no sources');
});

// page, the sentence that names the sources, and the link each named source must have
const SOURCES = [
  ['security/index.html', 'Every claim on this page', [['safety guide', '../docs/shared/safety/'], ['source code', GITHUB]]],
  ['id/security/index.html', 'Setiap klaim di halaman ini', [['panduan keamanan', '../../id/docs/shared/safety/'], ['kode sumber', GITHUB]]],
  ['index.html', 'The answers come from', [['README', `${GITHUB}#readme`], ['safety guide', 'docs/shared/safety/']]],
  ['id/index.html', 'Jawabannya diambil dari', [['README', `${GITHUB}#readme`], ['panduan keamanan', '../id/docs/shared/safety/']]],
];

test('a sentence that names its sources links each of them', () => {
  for (const [f, start, links] of SOURCES) {
    const p = new RegExp(`<p class="t-lead">${start}[\\s\\S]*?</p>`).exec(read(f));
    assert.ok(p, `${f}: the sentence "${start}" is gone`);
    for (const [words, href] of links) assert.ok(p[0].includes(`<a href="${href}">${words}</a>`), `${f}: "${words}" does not link ${href}`);
  }
});

test('the cloud plan docs page gives the two plans and the prices of the pricing page', () => {
  for (const [f, plans, soon] of [['docs/shared/cloud-plan/index.html', pricingEn.plans, 'Coming soon.'], ['id/docs/shared/cloud-plan/index.html', pricingId.plans, 'Segera hadir.']]) {
    const html = read(f);
    const price = /<h2 id="price">[^<]*<\/h2>\s*<p>([^<]*)<\/p>/.exec(html);
    assert.ok(price, `${f}: no Price section`);
    assert.notEqual(price[1], soon, `${f}: the price is only "${soon}"`);
    for (const plan of plans.filter((p) => p.ready === false)) {
      assert.ok(price[1].includes(`${plan.name}: ${plan.price}`), `${f}: the Price section does not give ${plan.name} at ${plan.price}`);
      assert.ok(html.includes(`<meta name="description" content="`) && new RegExp(`content="[^"]*${plan.name}[^"]*"`).test(html), `${f}: the description does not name ${plan.name}`);
    }
  }
});

test('Compare links the Termius page of the docs, in each language', () => {
  for (const [f, href, label] of [['compare/index.html', '../docs/cli/switch-from-termius/', 'Switch from Termius'], ['id/compare/index.html', '../../id/docs/cli/switch-from-termius/', 'Pindah dari Termius']]) {
    assert.ok(read(f).includes(`<a href="${href}">${label}</a>`), `${f}: no link to ${href}`);
    assert.match(read(f.replace('compare/index.html', 'docs/cli/switch-from-termius/index.html')), new RegExp(`<h1 class="ef-page-title">${label}`), `${href} is not the Termius page`);
  }
});

test('the Windows card checks the zip against checksums.txt, then says how to reach komando.exe', () => {
  for (const f of ['download/index.html', 'id/download/index.html']) {
    const card = /<h2 class="t-h3">Windows<\/h2>[\s\S]*?<\/article>/.exec(read(f));
    assert.ok(card, `${f}: no Windows card`);
    for (const step of ['checksums.txt', 'PowerShell', 'Get-FileHash .\\komando_windows_amd64.zip', 'arm64', 'SHA-256', 'Path', 'komando version'])
      assert.ok(card[0].includes(step), `${f}: the Windows card does not give "${step}"`);
    // Get-FileHash prints capitals, checksums.txt small letters: the card says the case does not matter
    assert.match(card[0], /case does not matter|besar kecil huruf tidak berpengaruh/, `${f}: the card does not say the case of the hash does not matter`);
  }
});

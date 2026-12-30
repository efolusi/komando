// The home page's feature list stays equal to the command line's docs/features: a redraw once dropped the outside
// secret stores. The list of features is read from the docs pages, which docsgen builds from docs/features at the
// release the site names (each page links its source, docs/features/NAME.md). test/home-features.json says, for each,
// where the home page shows it, or why it is left off. A new feature page fails here until it is placed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderHome } from '../build.mjs';
import * as en from '../content/home.en.mjs';
import * as id from '../content/home.id.mjs';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..');
const MAP = JSON.parse(readFileSync(join(SITE, 'test', 'home-features.json'), 'utf8'));
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const section = (html, sectionId) => {
  const start = html.indexOf(`id="${sectionId}"`);
  assert.ok(start > 0, `no section #${sectionId}`);
  return html.slice(start, html.indexOf('</section>', start));
};

// the features of the docs pages: docs/cli/*/ and docs/shared/*/, each linking its docs/features source
const docsFeatures = () => {
  const found = new Map();
  for (const group of ['cli', 'shared']) {
    for (const page of readdirSync(join(SITE, 'docs', group))) {
      const f = join(SITE, 'docs', group, page, 'index.html');
      if (!existsSync(f)) continue;
      const m = /docs\/features\/([a-z0-9-]+)\.md/.exec(readFileSync(f, 'utf8'));
      if (m) found.set(m[1], `docs/${group}/${page}/`);
    }
  }
  return found;
};

test('every docs/features page is placed on the home page or left off with a reason', () => {
  const features = docsFeatures();
  // v0.34.0 has 29 files in docs/features: README.md (the index, the site's own docs home) and 28 feature pages
  assert.ok(features.size >= 28, `${features.size} feature pages found`);
  const placed = [...Object.keys(MAP.home), ...Object.keys(MAP.off)];
  assert.equal(new Set(placed).size, placed.length, 'a feature is both on the home page and left off');
  const missing = [...features.keys()].filter((f) => !placed.includes(f));
  assert.deepEqual(missing, [], `docs/features pages that test/home-features.json does not place: ${missing.join(', ')}`);
  const gone = placed.filter((f) => !features.has(f));
  assert.deepEqual(gone, [], `test/home-features.json names features the docs no longer have: ${gone.join(', ')}`);
  for (const [f, why] of Object.entries(MAP.off)) assert.ok(why.length > 20, `${f}: left off without a reason`);
});

test('each placed feature shows on the home page, in its section, in both languages', () => {
  for (const [lang, c] of Object.entries({ en, id })) {
    const html = renderHome(c);
    for (const [f, at] of Object.entries(MAP.home)) {
      assert.ok(text(section(html, at.section)).includes(at[lang]), `${lang}: ${f} is not in #${at.section} ("${at[lang]}")`);
    }
  }
});

// docs/features/secrets.md at v0.34.0: outside stores "are meant to come in as read-only providers under credential;
// that is not built yet", and internal/cli/root.go:243-247 refuses `credential store`. So the row says Coming soon.
test('the outside secret stores show as Coming soon, not as working', () => {
  for (const [lang, c] of Object.entries({ en, id })) {
    const row = c.kinds.rows.find(([i]) => i === 'key-round');
    assert.ok(row, `${lang}: no row for the outside secret stores`);
    assert.equal(row[5], true, `${lang}: the outside secret stores row is not marked Coming soon`);
    const kind = section(renderHome(c), 'targets').split('<div class="kind">').find((k) => k.includes('AWS Secrets Manager'));
    assert.match(kind, new RegExp(`badge-soon">${c.common.soon}<`), `${lang}: the row shows no Coming soon badge`);
    // only the stores row is unbuilt
    assert.equal(c.kinds.rows.filter((r) => r[5]).length, 1, `${lang}: another row is marked Coming soon`);
  }
});

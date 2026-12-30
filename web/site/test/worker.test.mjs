// The Worker in front of the two home pages: the root language rule (the stored choice, then the browser language,
// then the country, then English), the guessed 307 and its cache headers, the reader's own choice, and /en.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../worker.mjs';

const ORIGIN = 'https://komando.efolusi.com';
// stands in for Cloudflare's static assets: a page for every path, with a public cache
const env = { ASSETS: { fetch: async (r) => new Response(`page ${new URL(r.url).pathname}`, { status: 200, headers: { 'Cache-Control': 'public, max-age=0, must-revalidate' } }) } };
const visit = (path, headers = {}) => handle(new Request(ORIGIN + path, { headers }), env);

test('step 1: the stored choice wins over the browser and the country', async () => {
  const r = await visit('/', { cookie: 'lang=id', 'accept-language': 'en-US', 'cf-ipcountry': 'US' });
  assert.equal(r.status, 307);
  assert.equal(r.headers.get('location'), '/id/');
  const en = await visit('/', { cookie: 'lang=en', 'accept-language': 'id', 'cf-ipcountry': 'ID' });
  assert.equal(en.status, 200);
});

test('step 2: with no stored choice the browser language decides', async () => {
  const r = await visit('/', { 'accept-language': 'id-ID,id;q=0.9,en;q=0.5', 'cf-ipcountry': 'US' });
  assert.equal(r.status, 307);
  assert.equal(r.headers.get('location'), '/id/');
});

test('step 3: with no stored choice and no known browser language the country decides', async () => {
  const r = await visit('/', { 'accept-language': 'ja', 'cf-ipcountry': 'ID' });
  assert.equal(r.status, 307);
  assert.equal(r.headers.get('location'), '/id/');
});

test('step 4: with nothing to go on the reader gets English', async () => {
  const r = await visit('/', {});
  assert.equal(r.status, 200);
  assert.equal(await r.text(), 'page /');
});

test('an English browser from Indonesia lands on English', async () => {
  const r = await visit('/', { 'accept-language': 'en-US,en;q=0.9', 'cf-ipcountry': 'ID' });
  assert.equal(r.status, 200);
  assert.equal(await r.text(), 'page /');
});

test('a guessed redirect is a 307 kept out of shared caches, and so is the English home it decides', async () => {
  const r = await visit('/', { 'accept-language': 'id' });
  assert.equal(r.status, 307);
  assert.equal(r.headers.get('cache-control'), 'private, no-store');
  assert.equal(r.headers.get('vary'), 'Cookie, Accept-Language');
  assert.equal(r.headers.get('set-cookie'), null, 'a guess is not stored as a choice');
  const home = await visit('/', {});
  assert.equal(home.headers.get('cache-control'), 'private, no-store');
  assert.equal(home.headers.get('vary'), 'Cookie, Accept-Language');
});

test('a reader who comes from this site is never guessed over, and a change of language is remembered', async () => {
  const back = await visit('/', { referer: `${ORIGIN}/id/pricing/`, 'accept-language': 'id', 'cf-ipcountry': 'ID' });
  assert.equal(back.status, 200, 'the English button on an Indonesian page leads to English');
  assert.match(back.headers.get('set-cookie'), /^lang=en; Path=\/; Max-Age=31536000; SameSite=Lax; Secure$/);
  assert.equal(back.headers.get('cache-control'), 'private, no-store');
  const id = await visit('/id/', { referer: `${ORIGIN}/` });
  assert.match(id.headers.get('set-cookie'), /^lang=id;/);
  const same = await visit('/', { referer: `${ORIGIN}/pricing/` });
  assert.equal(same.headers.get('set-cookie'), null, 'no change of language, nothing stored');
  const other = await visit('/', { referer: 'https://example.org/', 'accept-language': 'id' });
  assert.equal(other.status, 307, 'a link from another site is guessed');
});

test('the /en redirect never leaves this site', async () => {
  for (const from of ['/en//example.org', '/en/\\example.org', '/en/%2F%2Fexample.org', '/en///\\/example.org/x']) {
    const r = await visit(from);
    assert.equal(r.status, 307, from);
    assert.equal(r.headers.get('cache-control'), 'private, no-store', from);
    const to = r.headers.get('location');
    assert.match(to, /^\/(?![/\\])/, `${from} answers ${to}`);
    assert.equal(new URL(to, ORIGIN).origin, ORIGIN, `${from} leaves the site for ${to}`);
  }
});

test('/en and /en/... go to the page without the prefix with a 307 that no browser keeps', async () => {
  for (const [from, to] of [['/en', '/'], ['/en/', '/'], ['/en/pricing/', '/pricing/'], ['/en/docs/?q=1', '/docs/?q=1']]) {
    const r = await visit(from);
    assert.equal(r.status, 307, from);
    assert.equal(r.headers.get('cache-control'), 'private, no-store', from);
    assert.equal(r.headers.get('location'), to, from);
  }
});

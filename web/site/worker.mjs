// The site's Worker: it runs only for the paths in wrangler.jsonc "run_worker_first" (the two home pages and /en);
// every other address is a static asset that Cloudflare serves without it. It applies the root language rule of the
// Efolusi sites (Meridian's chooseLanguage: the stored choice, then the browser language, then the country, then
// English). English stays at /, Indonesian at /id/. Not copied into web/dist: build_dist.py copies by name.
// Meridian's language helper, vendored by build.mjs like the other Meridian files: the deploy installs nothing
import { chooseLanguage, languageCookie, guessRedirectHeaders } from './assets/meridian/lang.js';

const HOME = { en: '/', id: '/id/' };

// A visit from a page of this site (a link, the language button) is the reader's own choice: it is never guessed
// over, and it is remembered. A visit from outside (a search, a typed address, a bookmark) is guessed.
function fromThisSite(request, url) {
  const referer = request.headers.get('referer');
  if (!referer) return null;
  try {
    const from = new URL(referer);
    return from.origin === url.origin ? from : null;
  } catch {
    return null;
  }
}

const langOf = (path) => (path === '/id' || path.startsWith('/id/') ? 'id' : 'en');

/** Answers one request; env.ASSETS serves the static pages. */
export async function handle(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;

  // /en and /en/... were never pages here: the English page has no prefix
  if (path === '/en' || path.startsWith('/en/')) {
    // one leading slash only: /en//example.org or /en/\\example.org must not become an address on another host
    const rest = '/' + path.slice(3).replace(/^[/\\]+/, '');
    // 307 and no-store: this address scheme is due to change (English moves under /en/), so no browser may keep it
    return new Response(null, { status: 307, headers: { Location: rest + url.search, 'Cache-Control': 'private, no-store' } });
  }

  const page = langOf(path);
  const from = fromThisSite(request, url);
  if (path === HOME.en && !from && (request.method === 'GET' || request.method === 'HEAD')) {
    const { lang } = chooseLanguage(request);
    if (lang !== page) {
      return new Response(null, { status: 307, headers: { Location: HOME[lang] + url.search, ...guessRedirectHeaders() } });
    }
  }

  const asset = await env.ASSETS.fetch(request);
  const response = new Response(asset.body, asset);
  // the English home depends on the guess: kept out of shared caches, as the redirect is
  if (path === HOME.en) for (const [k, v] of Object.entries(guessRedirectHeaders())) response.headers.set(k, v);
  // a reader who came from the other language on this site chose this one: remember it
  if (from && langOf(from.pathname) !== page && asset.ok) {
    response.headers.append('Set-Cookie', languageCookie(page));
    response.headers.set('Cache-Control', 'private, no-store');
  }
  return response;
}

export default { fetch: handle };

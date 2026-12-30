// One language choice for every site: the stored cookie, then the browser's
// Accept-Language, then the visitor's country, then the fallback. No React, no
// DOM: it runs in Next.js middleware, a Cloudflare Worker or any Fetch API server.

const TAG = /^[a-z]{2,3}$/;
const COOKIE_NAME = /^[A-Za-z0-9_-]{1,64}$/;
// A real Accept-Language header is short; a huge one is noise, not a preference.
const MAX_HEADER = 1024;
const COUNTRY_LANGUAGE = { ID: 'id' };

function header(request, name) {
  const h = request && request.headers;
  if (!h) return '';
  let v = typeof h.get === 'function' ? h.get(name) : h[name];
  if (v === undefined && typeof h.get !== 'function') {
    const key = Object.keys(h).find((k) => k.toLowerCase() === name);
    v = key === undefined ? undefined : h[key];
  }
  return typeof v === 'string' ? v : '';
}

function readCookie(request, name) {
  for (const part of header(request, 'cookie').split(';')) {
    const eq = part.indexOf('=');
    if (eq > 0 && part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return '';
}

function browserLanguages(value) {
  if (!value || value.length > MAX_HEADER) return [];
  const out = [];
  value.split(',').forEach((entry, index) => {
    const [range, ...params] = entry.trim().split(';');
    const primary = range.trim().toLowerCase().split('-')[0];
    if (!TAG.test(primary)) return;
    let q = 1;
    for (const p of params) {
      const m = /^\s*q\s*=\s*(0(?:\.\d{0,3})?|1(?:\.0{0,3})?)\s*$/.exec(p);
      if (m) q = Number(m[1]);
      else if (/^\s*q\s*=/.test(p)) return;
    }
    if (q > 0) out.push({ primary, q, index });
  });
  return out.sort((a, b) => b.q - a.q || a.index - b.index).map((e) => e.primary);
}

function checkTag(lang, what) {
  if (typeof lang !== 'string' || !TAG.test(lang))
    throw new TypeError(`${what} must be a two or three letter language code`);
  return lang;
}

function checkCookieName(name) {
  if (typeof name !== 'string' || !COOKIE_NAME.test(name))
    throw new TypeError('cookie must be letters, digits, _ or -');
  return name;
}

export function chooseLanguage(request, { languages = ['en', 'id'], fallback = 'en', cookie = 'lang' } = {}) {
  const offered = languages.map((l) => checkTag(l, 'each language'));
  if (!offered.includes(checkTag(fallback, 'fallback'))) throw new TypeError('fallback must be one of languages');
  checkCookieName(cookie);

  const stored = readCookie(request, cookie);
  if (offered.includes(stored)) return { lang: stored, source: 'cookie' };

  const browser = browserLanguages(header(request, 'accept-language')).find((l) => offered.includes(l));
  if (browser) return { lang: browser, source: 'browser' };

  const country = header(request, 'cf-ipcountry') || (request && request.cf && request.cf.country) || '';
  const byCountry = typeof country === 'string' ? COUNTRY_LANGUAGE[country.toUpperCase()] : undefined;
  if (byCountry && offered.includes(byCountry)) return { lang: byCountry, source: 'country' };

  return { lang: fallback, source: 'default' };
}

export function languageCookie(lang, { cookie = 'lang', maxAge = 31536000 } = {}) {
  checkTag(lang, 'lang');
  checkCookieName(cookie);
  if (!Number.isInteger(maxAge) || maxAge < 0) throw new TypeError('maxAge must be a whole number of seconds');
  return `${cookie}=${lang}; Path=/; Max-Age=${maxAge}; SameSite=Lax; Secure`;
}

export function guessRedirectHeaders() {
  return { 'Cache-Control': 'private, no-store', Vary: 'Cookie, Accept-Language' };
}

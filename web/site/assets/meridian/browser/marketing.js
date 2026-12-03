// Meridian's marketing behaviour for sites without React: the theme toggle, the site
// header menu and the marquee pause. It reads the markup the React components render
// (data-slot attributes), so a server-rendered page needs only this module.
// Listeners sit on the root and new markup is labelled as it appears, so pages that
// re-render or route on the client keep working.
// CSP: no eval, no HTML strings, no style attributes; values go through the CSSOM.
import {
  LABELS,
  THEME_CHANGE_EVENT,
  THEME_PREFERENCES,
  THEME_STORAGE_KEY,
  applyTheme,
  readThemePreference,
  resolveTheme,
  swapTheme,
  writeThemePreference,
} from './theme.js';

const MARQUEE_LABELS = {
  en: { pause: 'Pause the moving list', play: 'Play the moving list' },
  id: { pause: 'Jeda daftar berjalan', play: 'Putar daftar berjalan' },
};
// A toggle React renders (data-ef-react) is React's; this script leaves it alone.
const TOGGLE = '[data-slot="theme-toggle"]:not([data-ef-react])';
const MENU = '[data-slot="site-header"] .ef-site-header__menu';
const PANEL_LINK = '[data-slot="site-header"] .ef-site-header__panel a[href]';
const PANEL_BUTTON = '[data-slot="site-header"] .ef-site-header__panel button';
// a switch of the settings group, or any theme toggle, keeps the menu open
const PANEL_KEEPS_OPEN = '.ef-site-header__panel-settings, [data-slot="theme-toggle"]';
const SCRIM = '[data-slot="site-header-scrim"]';
const FOCUSABLE = 'a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])';
// The button's name while the menu is open when the markup carries no data-label-close (SiteHeader's `close` label). The name it had closed is put back on closing.
const MENU_LABELS = { en: 'Close menu', id: 'Tutup menu' };
const NARROW = '(max-width: 860px)';
const closedLabel = new WeakMap();
const MARQUEE = '[data-slot="marquee"]';
const active = new WeakMap();

const langOf = (el) =>
  (el.closest('[lang]')?.getAttribute('lang') || '').toLowerCase().startsWith('id') ? 'id' : 'en';
const otherOf = (shown) => THEME_PREFERENCES.find((t) => t !== shown);

function labelToggles(root) {
  const shown = resolveTheme(readThemePreference());
  for (const b of root.querySelectorAll(TOGGLE)) {
    const text = LABELS[langOf(b)];
    const label = `${text.next} ${text[otherOf(shown)].toLowerCase()}`;
    if (b.dataset.themeShown !== shown) b.dataset.themeShown = shown;
    if (b.getAttribute('aria-label') !== label) b.setAttribute('aria-label', label);
    if (b.getAttribute('title') !== text[shown]) b.setAttribute('title', text[shown]);
  }
}

function setPaused(marquee, button, paused) {
  const text = MARQUEE_LABELS[langOf(marquee)];
  marquee.toggleAttribute('data-paused', paused);
  button.setAttribute('aria-pressed', String(paused));
  button.setAttribute('aria-label', paused ? text.play : text.pause);
}

function prepareMarquees(root) {
  for (const marquee of root.querySelectorAll(MARQUEE)) {
    const seconds = Number(marquee.dataset.duration);
    const duration = marquee.dataset.duration && Number.isFinite(seconds) && seconds > 0 ? `${seconds}s` : '';
    if (duration && marquee.style.getPropertyValue('--ef-marquee-duration') !== duration) {
      marquee.style.setProperty('--ef-marquee-duration', duration);
    }
    const button = marquee.querySelector('.ef-marquee__pause');
    if (button && !button.hasAttribute('aria-label'))
      setPaused(marquee, button, button.getAttribute('aria-pressed') === 'true');
  }
}

// What SiteHeader does with its own state, for the same markup without React: the panel, aria-expanded, the button's name and
// focus (into the panel on opening, back to the button on closing unless focus already left for the page).
// The panel is as high as the room under the bar: the bar's real bottom edge is read, so a banner above the bar is accounted for.
function setBarBottom(button) {
  const bar = button.closest('[data-slot="site-header"]');
  bar?.style.setProperty('--ef-site-header-bottom', `${Math.ceil(bar.getBoundingClientRect().bottom)}px`);
}

function setMenu(button, open, restoreFocus = true) {
  const panel = button.ownerDocument.getElementById(button.getAttribute('aria-controls') || '');
  if (open) {
    if (!closedLabel.has(button)) closedLabel.set(button, button.getAttribute('aria-label'));
    button.setAttribute('aria-label', button.dataset.labelClose || MENU_LABELS[langOf(button)]);
  } else if (closedLabel.has(button)) {
    const name = closedLabel.get(button);
    closedLabel.delete(button);
    if (name === null) button.removeAttribute('aria-label');
    else button.setAttribute('aria-label', name);
  }
  button.setAttribute('aria-expanded', String(open));
  panel?.toggleAttribute('data-open', open);
  if (open) {
    setBarBottom(button);
    panel?.querySelector(FOCUSABLE)?.focus({ preventScroll: true });
  } else if (restoreFocus) button.focus({ preventScroll: true });
}

const menuOf = (el) => el.closest('[data-slot="site-header"]')?.querySelector('.ef-site-header__menu');

/** Wire every theme toggle, site header and marquee under root. Returns a function that unwires them. */
export function init(root = document) {
  const doc = root.ownerDocument || root;
  const win = doc.defaultView || window;
  const refresh = () => {
    labelToggles(root);
    prepareMarquees(root);
    for (const header of root.querySelectorAll('[data-slot="site-header"]'))
      header.toggleAttribute('data-scrolled', win.scrollY > 4);
  };
  const sync = () => {
    applyTheme(readThemePreference());
    labelToggles(root);
  };
  if (active.has(root)) {
    sync();
    refresh();
    return active.get(root);
  }

  const onClick = (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;
    if (target.closest(TOGGLE)) {
      swapTheme(() => writeThemePreference(otherOf(resolveTheme(readThemePreference()))));
      return;
    }
    const menu = target.closest(MENU);
    if (menu) {
      setMenu(menu, menu.getAttribute('aria-expanded') !== 'true');
      return;
    }
    // A tap on the scrim, or choosing a link or an action in the panel, closes the menu. A switch of the settings group, such as the
    // theme button, keeps it open.
    const closing =
      target.closest(SCRIM) ||
      target.closest(PANEL_LINK) ||
      (target.closest(PANEL_BUTTON) && !target.closest(PANEL_KEEPS_OPEN) ? target : null);
    const owner = closing ? menuOf(closing) : null;
    if (owner?.getAttribute('aria-expanded') === 'true') {
      setMenu(owner, false);
      return;
    }
    const pause = target.closest('.ef-marquee__pause');
    const marquee = pause?.closest(MARQUEE);
    if (marquee) setPaused(marquee, pause, pause.getAttribute('aria-pressed') !== 'true');
  };
  const onKey = (e) => {
    if (e.key !== 'Escape') return;
    const open = root.querySelector(`${MENU}[aria-expanded="true"]`);
    if (!open) return;
    setMenu(open, false);
  };
  // Focus tabbing out of the open menu into the page closes it. A tap on the scrim has no focus target, so it is the click above.
  const onFocusOut = (e) => {
    const header = e.target instanceof Element ? e.target.closest('[data-slot="site-header"]') : null;
    const open = header?.querySelector(`${MENU}[aria-expanded="true"]`);
    if (open && e.relatedTarget instanceof Element && !header.contains(e.relatedTarget)) setMenu(open, false, false);
  };
  const onResize = () => {
    for (const open of root.querySelectorAll(`${MENU}[aria-expanded="true"]`)) setBarBottom(open);
  };
  const narrow = win.matchMedia?.(NARROW);
  // A window widened with the menu open: the panel is gone, so the state goes with it.
  const onNarrow = () => {
    if (narrow.matches) return;
    for (const open of root.querySelectorAll(`${MENU}[aria-expanded="true"]`)) setMenu(open, false, false);
  };
  const onStorage = (e) => {
    if (e.key === null || e.key === THEME_STORAGE_KEY) sync();
  };
  const onScroll = () => {
    for (const h of root.querySelectorAll('[data-slot="site-header"]'))
      h.toggleAttribute('data-scrolled', win.scrollY > 4);
  };
  // With no choice yet, follow the device. Nothing is stored.
  const media = win.matchMedia?.('(prefers-color-scheme: dark)');
  const onMedia = () => {
    if (!readThemePreference()) {
      swapTheme(() => applyTheme(null));
      labelToggles(root);
    }
  };
  const observer = new win.MutationObserver(refresh);

  root.addEventListener('click', onClick);
  root.addEventListener('focusout', onFocusOut);
  win.addEventListener('resize', onResize);
  narrow?.addEventListener('change', onNarrow);
  doc.addEventListener('keydown', onKey);
  win.addEventListener(THEME_CHANGE_EVENT, sync);
  win.addEventListener('storage', onStorage);
  win.addEventListener('scroll', onScroll, { passive: true });
  media?.addEventListener('change', onMedia);
  observer.observe(root, { childList: true, subtree: true });
  sync();
  refresh();

  const cleanup = () => {
    root.removeEventListener('click', onClick);
    root.removeEventListener('focusout', onFocusOut);
    win.removeEventListener('resize', onResize);
    narrow?.removeEventListener('change', onNarrow);
    doc.removeEventListener('keydown', onKey);
    win.removeEventListener(THEME_CHANGE_EVENT, sync);
    win.removeEventListener('storage', onStorage);
    win.removeEventListener('scroll', onScroll);
    media?.removeEventListener('change', onMedia);
    observer.disconnect();
    active.delete(root);
  };
  active.set(root, cleanup);
  return cleanup;
}

// Loading the module wires the page; React apps use the components instead of this file.
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init(), { once: true });
  else init();
}

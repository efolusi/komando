// The site's own browser script: the header menu on a phone, the Copy buttons, the hero stage (its Pause button and the
// command pulse), the scroll reveals, the typed session and its step buttons, the FAQ's height, the docs search and the
// docs' folding page list.
// The motion is design round 3's motion spec on Meridian's tokens; with reduced motion nothing moves and every part is shown
// whole. The theme button is Meridian's plain browser/marketing.js (loaded before this file); it also sets data-theme on
// <html> to light or dark and never removes it. The page reads whole without this file.

const reduced = (win) => win.matchMedia('(prefers-reduced-motion: reduce)').matches;

// The typed session prints the rest of itself at once when this is called (a Copy while it types); it resolves when the
// whole session is printed, so a selection made after it is not undone by the typing.
let finishTyping = async () => {};

// The menu panel of the header on a phone: the button opens and closes it, Escape closes it and gives the button focus.
function setupMenu(doc) {
  const button = doc.querySelector('.menu-btn');
  const panel = doc.getElementById('mnav');
  if (!button || !panel) return;
  const set = (open, focus) => {
    button.setAttribute('aria-expanded', String(open));
    panel.hidden = !open;
    if (!open && focus) button.focus();
  };
  button.addEventListener('click', () => set(button.getAttribute('aria-expanded') !== 'true'));
  doc.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) set(false, true); });
}

// Copy: the command goes on the clipboard, the icon turns into a check and the label says Copied for 2 s, and the page's
// status region says so; when the clipboard is refused, the command is selected instead.
function setupCopy(doc, win) {
  const status = doc.querySelector('[data-copy-status]');
  for (const button of doc.querySelectorAll('[data-copy-text]')) {
    if (button.tagName !== 'BUTTON') continue;
    const label = button.querySelector('.cl');
    let timer;
    button.addEventListener('click', async () => {
      const text = button.dataset.copyText;
      try {
        await win.navigator.clipboard.writeText(text);
        if (status) status.textContent = button.dataset.statusCopied;
        button.classList.add('copied');
        if (label) label.textContent = button.dataset.labelCopied;
        clearTimeout(timer);
        timer = setTimeout(() => {
          button.classList.remove('copied');
          if (label) label.textContent = button.dataset.labelCopy;
        }, 2000);
      } catch {
        await finishTyping();
        const target = doc.getElementById(button.dataset.copy);
        if (target) {
          const r = doc.createRange();
          r.selectNodeContents(target);
          const s = win.getSelection();
          s.removeAllRanges();
          s.addRange(r);
        }
        if (status) status.textContent = button.dataset.statusBlocked;
      }
    });
  }
}

// Watch elements once: run(el) when the element's top has come up past `line` of the screen's height from its bottom (0:
// the moment its top enters the view). Never a share of the element's own height: a part taller than the screen (a table
// at 400% zoom) would never reach it.
function once(win, els, line, run) {
  if (!els.length) return;
  if (!('IntersectionObserver' in win)) { els.forEach(run); return; }
  const io = new win.IntersectionObserver((entries) => {
    // in view, or already scrolled past (a jump to an anchor below it)
    for (const e of entries) if (e.isIntersecting || e.boundingClientRect.bottom < 0) { io.unobserve(e.target); run(e.target); }
  }, { threshold: 0, rootMargin: `0px 0px -${Math.round(line * 100)}% 0px` });
  els.forEach((el) => io.observe(el));
}

// The moving drawings: the dashed paths run when the drawing comes into view (three cycles on the stage, under 5 s
// elsewhere); a pointer over the stage starts them again. The stage's Pause button stops every moving part of the page.
function setupFlow(doc, win) {
  const flows = [...doc.querySelectorAll('.flow')];
  once(win, flows, 0.2, (el) => el.classList.add('run'));
  const stage = doc.querySelector('[data-stage]');
  const pause = doc.querySelector('.pause');
  if (stage) {
    const world = stage.querySelector('.flow');
    stage.addEventListener('pointerenter', () => {
      if (!world || stage.classList.contains('paused') || reduced(win)) return;
      const running = world.getAnimations ? world.getAnimations({ subtree: true }).some((a) => a.playState === 'running') : false;
      if (running) return;
      world.classList.remove('run');
      void world.getBoundingClientRect();
      world.classList.add('run');
    });
  }
  if (pause) {
    const words = pause.querySelector('span');
    pause.addEventListener('click', () => {
      const paused = pause.getAttribute('aria-pressed') !== 'true';
      if (stage) stage.classList.toggle('paused', paused);
      for (const f of flows) f.classList.toggle('paused', paused);
      pause.setAttribute('aria-pressed', String(paused));
      if (words) words.textContent = paused ? pause.dataset.labelPlay : pause.dataset.labelPause;
    });
  }
}

// Scroll reveals: a section's heading, its main picture and the parts that would hold still rise once, as their top enters
// the view. What is already on screen is shown
// at once, so nothing on the first screen blinks.
function setupReveal(doc, win) {
  const els = [...doc.querySelectorAll('[data-reveal]')];
  if (reduced(win)) return;
  const h = win.innerHeight;
  for (const el of els) if (el.getBoundingClientRect().top < h) el.classList.add('in');
  doc.documentElement.classList.add('js');
  once(win, els.filter((el) => !el.classList.contains('in')), 0, (el) => el.classList.add('in'));
}

// The session: once its top has come 40% up the screen, each command types at 28 ms a character (at most 1.2 s a line), its output shows
// 80 ms after, the dividers fade in; the caret blinks while typing and stays when done. The rail follows: the step of
// the line lights and the copper line grows to it. Copy works at any moment (its text is in the button).
// The step of each session line: a line that names a step starts it, the lines after it belong to it, and the session
// opens at step 1. Lines of a later step than the one shown stay hidden (their place kept, so nothing below moves).
export function stepsOf(lines) {
  let step = 1;
  return lines.map((l) => {
    if (l.dataset.step) step = Number(l.dataset.step);
    return step;
  });
}

// The lines a step shows: a line of a later step than n is hidden (true), the others shown.
export const hiddenLines = (lineSteps, n) => lineSteps.map((step) => step > n);

// Whether a box (a client rect) is off the screen, partly or whole, so a change in it would go unseen.
export const offScreen = (rect, height) => rect.top < 0 || rect.bottom > height;

function setupTyping(doc, win) {
  const pre = doc.querySelector('[data-type]');
  if (!pre) return;
  const rail = doc.querySelector('.rail');
  const steps = rail ? [...rail.querySelectorAll('.step')] : [];
  const lines = [...pre.querySelectorAll('.ln')];
  const lineSteps = stepsOf(lines);
  const light = (n) => {
    steps.forEach((s, i) => {
      s.classList.toggle('on', i === n - 1);
      const go = s.querySelector('.step-go');
      if (go) { if (i === n - 1) go.setAttribute('aria-current', 'step'); else go.removeAttribute('aria-current'); }
    });
    if (!rail || !steps[n - 1]) return;
    const r = rail.getBoundingClientRect();
    const disc = steps[n - 1].querySelector('.sd').getBoundingClientRect();
    const span = r.height - 96;
    rail.style.setProperty('--fill', String(Math.max(0, Math.min(1, (disc.top + disc.height / 2 - r.top - 48) / span))));
  };
  const caret = doc.createElement('span');
  caret.className = 'caret';
  caret.setAttribute('aria-hidden', 'true');
  let started = false;
  let stopped = false;
  // A step button: the session shows the lines up to that step at once, the step lights, and the typing stops for good.
  const jump = (n) => {
    started = true;
    stopped = true;
    finishTyping = async () => {};
    const hide = hiddenLines(lineSteps, n);
    lines.forEach((l, i) => {
      const cmd = l.querySelector('.cmd');
      if (cmd && cmd.dataset.text) cmd.textContent = cmd.dataset.text;
      l.classList.toggle('wait', hide[i]);
      if (l.classList.contains('div')) l.classList.add('show');
    });
    const last = lines.filter((_, i) => !hide[i]).pop();
    caret.classList.add('done');
    if (last && !reduced(win)) last.append(caret); else caret.remove();
    light(n);
    // on a phone the session sits above the steps: bring its last shown line into view when it is off the screen,
    // and leave the page where it is when it is already in view
    if (last && offScreen(last.getBoundingClientRect(), win.innerHeight)) last.scrollIntoView({ block: 'center', behavior: reduced(win) ? 'auto' : 'smooth' });
  };
  steps.forEach((s, i) => {
    const go = s.querySelector('.step-go');
    if (go) go.addEventListener('click', () => jump(i + 1));
  });
  if (reduced(win)) return;
  // hide only what is still below the screen, so a reader who is already there never sees it disappear
  if (pre.getBoundingClientRect().top < win.innerHeight * 0.6) return;
  for (const l of lines) l.classList.add('wait');
  light(1);
  // a Copy before the typing starts shows the whole session at once, and the typing never starts
  finishTyping = async () => {
    if (started) return;
    started = true;
    for (const l of lines) l.classList.remove('wait');
    light(3);
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  once(win, [pre], 0.4, async () => {
    if (started) return;
    started = true;
    let rush = false;
    let printed;
    const whole = new Promise((r) => { printed = r; });
    finishTyping = () => { rush = true; return whole; };
    for (const l of lines) {
      if (stopped) return;
      if (l.dataset.step && Number(l.dataset.step) <= 3) light(Number(l.dataset.step));
      const cmd = l.querySelector('.cmd');
      l.classList.remove('wait');
      if (l.classList.contains('div')) { l.classList.add('show'); if (!rush) await wait(200); continue; }
      if (!cmd) { if (!rush) await wait(80); continue; }
      const text = cmd.textContent;
      cmd.dataset.text = text;
      const step = Math.min(28, 1200 / text.length);
      cmd.textContent = '';
      cmd.after(caret);
      for (let i = 1; i <= text.length && !rush && !stopped; i++) {
        cmd.textContent = text.slice(0, i);
        await wait(step);
      }
      if (stopped) return;
      cmd.textContent = text;
      if (!rush) await wait(80);
    }
    caret.classList.add('done');
    lines[lines.length - 1].append(caret);
    printed();
  });
}

// The FAQ: the answer opens to its measured height in 180 ms and closes in 150 ms, ease-out, fading with it; one read of
// the height per click, nothing else moves. A click mid-way turns it round from where it is (a running animation is
// cancelled, never finished first).
// What a click on a question does: an open item that is not closing yet closes; any other opens (a closed one, or one
// on its way closed, which turns round).
export const faqToggle = (open, closing) => (open && !closing ? 'close' : 'open');

const FAQ_OPEN_MS = 180;
const FAQ_CLOSE_MS = 150;
const EASE_OUT = 'cubic-bezier(.22,1,.36,1)';
function setupFaq(doc, win) {
  for (const d of doc.querySelectorAll('.faq details')) {
    const summary = d.querySelector('summary');
    const ans = d.querySelector('.ans');
    if (!summary || !ans || !ans.animate) continue;
    let anim = null;
    summary.addEventListener('click', (e) => {
      if (reduced(win)) return;
      e.preventDefault();
      const closing = d.classList.contains('closing');
      const from = d.open ? ans.getBoundingClientRect().height : 0;
      if (anim) anim.cancel();
      if (faqToggle(d.open, closing) === 'close') {
        d.classList.add('closing');
        anim = ans.animate([{ height: `${from}px`, opacity: 1 }, { height: '0px', opacity: 0 }], { duration: FAQ_CLOSE_MS, easing: EASE_OUT });
        anim.finished.then(() => { d.open = false; d.classList.remove('closing'); anim = null; }, () => {});
      } else {
        d.classList.remove('closing');
        d.open = true;
        const to = ans.getBoundingClientRect().height;
        anim = ans.animate([{ height: `${from}px`, opacity: from ? 1 : 0 }, { height: `${to}px`, opacity: 1 }], { duration: FAQ_OPEN_MS, easing: EASE_OUT });
        anim.finished.then(() => { anim = null; }, () => {});
      }
    });
  }
}

// The docs search: the field lists every docs page; choosing one, or pressing Enter on words that match one, opens it.
// Ctrl-/ (Cmd-/ on a Mac) puts the cursor in the field: a shortcut with a modifier, so dictated or stray text never
// moves the focus (WCAG 2.1.4); the key hint in the field says which.
function setupSearch(doc, win) {
  const form = doc.querySelector('[data-search]');
  if (!form) return;
  const input = form.querySelector('input');
  const options = [...doc.querySelectorAll(`#${input.getAttribute('list')} option`)];
  // the page whose title holds the most of the words (a plural counts), the shorter title first
  const find = (q) => {
    const words = q.toLowerCase().split(/\s+/).filter((w) => w.length > 2).map((w) => w.replace(/s$/, ''));
    let best = null;
    let score = 0;
    for (const o of options) {
      const t = o.value.toLowerCase();
      const n = words.filter((w) => t.includes(w)).length;
      if (n > score || (n === score && n > 0 && t.length < best.value.length)) { best = o; score = n; }
    }
    return best;
  };
  input.addEventListener('input', () => {
    input.setCustomValidity('');
    const hit = options.find((o) => o.value === input.value);
    if (hit) win.location.href = hit.dataset.href;
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const hit = find(input.value);
    if (hit) { win.location.href = hit.dataset.href; return; }
    input.setCustomValidity(form.dataset.noMatch);
    input.reportValidity();
  });
  const mac = /Mac|iPhone|iPad/.test(win.navigator.platform || win.navigator.userAgent);
  const kbd = form.querySelector('kbd');
  if (kbd) kbd.textContent = mac ? '⌘ /' : 'Ctrl /';
  doc.addEventListener('keydown', (e) => {
    if (e.key !== '/' || !(mac ? e.metaKey : e.ctrlKey) || e.altKey || e.shiftKey) return;
    e.preventDefault();
    input.focus();
  });
}

// On a narrow screen the docs' page list starts folded, so the page's own text comes first.
function setupSideFold(doc, win) {
  const fold = doc.querySelector('.g-side__fold');
  if (fold && win.matchMedia('(max-width: 1023px)').matches) fold.removeAttribute('open');
}

export function init(doc = globalThis.document, win = globalThis.window) {
  setupMenu(doc);
  setupCopy(doc, win);
  setupReveal(doc, win);
  setupFlow(doc, win);
  setupTyping(doc, win);
  setupFaq(doc, win);
  setupSearch(doc, win);
  setupSideFold(doc, win);
}

if (typeof document !== 'undefined') init();

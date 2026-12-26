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

// The menu panel of the header on a phone: the button opens and closes it, Escape closes it and gives the button focus;
// its name says what a click does ("Open menu" / "Close menu", from data-label-open and data-label-close). On opening,
// focus moves to the first link; the browser's :focus-visible shows its ring after a keyboard open only.
function setupMenu(doc) {
  const button = doc.querySelector('.menu-btn');
  const panel = doc.getElementById('mnav');
  if (!button || !panel) return;
  const set = (open, focus) => {
    button.setAttribute('aria-expanded', String(open));
    const name = button.dataset[open ? 'labelClose' : 'labelOpen'];
    if (name) button.setAttribute('aria-label', name);
    panel.hidden = !open;
    if (open) panel.querySelector('a[href]')?.focus();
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
        if (status) { status.textContent = ''; setTimeout(() => { status.textContent = button.dataset.statusCopied; }, 60); }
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

// The moving drawings: the dashed paths run once when a drawing comes into view, and with the stage's window they come to
// rest within 5 s on their finished frame, so no page needs a pause button (WCAG 2.2.2). A drawing plays again when the
// visitor points at it, focuses something in its section, or scrolls back to it. Reduced motion shows the finished frame.
const STORY = new Set(['flow', 'ptr', 'press', 'fp-in', 'fp-out', 'curtain']);
function setupFlow(doc, win) {
  const flows = [...doc.querySelectorAll('.flow')];
  once(win, flows, 0.2, (el) => el.classList.add('run'));
  if (reduced(win)) return;
  const boxes = [...new Set(flows.map((f) => f.closest('[data-stage]') || f))];
  const replay = (box) => {
    if (!box.getAnimations) return;
    const anims = box.getAnimations({ subtree: true }).filter((a) => STORY.has(a.animationName));
    if (!anims.length || anims.some((a) => a.playState === 'running')) return;
    for (const a of anims) { a.currentTime = 0; a.play(); }
  };
  const left = new WeakSet();
  const io = 'IntersectionObserver' in win ? new win.IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) left.add(e.target);
      else if (left.has(e.target)) { left.delete(e.target); replay(e.target); }
    }
  }) : null;
  for (const box of boxes) {
    box.addEventListener('pointerenter', () => replay(box));
    (box.closest('section') || box).addEventListener('focusin', () => replay(box));
    if (io) io.observe(box);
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
// the line lights and the copper line grows to it (site.css draws it up to the step that is on). Copy works at any moment (its text is in the button).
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
  };
  const caret = doc.createElement('span');
  caret.className = 'caret';
  caret.setAttribute('aria-hidden', 'true');
  let started = false;
  let stopped = false;
  // each command's own pieces (a line breaks only at a space or after a /), put back once it is typed
  const pieces = new WeakMap();
  // A step button: the session shows the lines up to that step at once, the step lights, and the typing stops for good.
  const jump = (n) => {
    started = true;
    stopped = true;
    finishTyping = async () => {};
    const hide = hiddenLines(lineSteps, n);
    lines.forEach((l, i) => {
      const cmd = l.querySelector('.cmd');
      if (cmd && pieces.has(cmd)) cmd.replaceChildren(...pieces.get(cmd));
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
      pieces.set(cmd, [...cmd.childNodes]);
      cmd.dataset.text = text;
      const step = Math.min(28, 1000 / text.length); // the whole session types in about 4.5 s: every motion rests within 5 s
      cmd.textContent = '';
      cmd.after(caret);
      for (let i = 1; i <= text.length && !rush && !stopped; i++) {
        cmd.textContent = text.slice(0, i);
        await wait(step);
      }
      if (stopped) return;
      cmd.replaceChildren(...pieces.get(cmd));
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

// The words of a query: lower case, two letters or more, a plural's s dropped ("databases" finds "database").
export const queryWords = (q) => q.toLowerCase().split(/[\s,./]+/).filter((w) => w.length > 1).map((w) => (w.length > 3 ? w.replace(/s$/, '') : w));

// The docs pages that hold every word of the query (or, when none does, the most of them), best first: a word in the title counts 3 (at the title's start 4),
// in the group or the description 1; ties go to the shorter title. pages: [{ title, text }] (text: group and description).
export function rankPages(q, pages) {
  const words = queryWords(q);
  if (!words.length) return [];
  const all = [];
  const some = [];
  pages.forEach((p, i) => {
    const t = p.title.toLowerCase();
    const x = p.text.toLowerCase();
    let score = 0;
    let found = 0;
    for (const w of words) {
      if (t.startsWith(w)) score += 4;
      else if (t.includes(w)) score += 3;
      else if (x.includes(w)) score += 1;
      else continue;
      found++;
    }
    if (found === words.length) all.push([i, score]);
    else if (found) some.push([i, found * 10 + score]);
  });
  // the pages that hold every word; when none does, the pages that hold the most of them ("vpn wireguard" finds VPNs)
  const hits = all.length ? all : some;
  return hits.sort((a, b) => b[1] - a[1] || pages[a[0]].title.length - pages[b[0]].title.length).map(([i]) => i);
}

const MAX_ROWS = 8;

// The docs search: a combobox over the list of every docs page. Typing filters it (at most eight rows, the words marked);
// ArrowDown and ArrowUp move through the rows, Enter opens the row (or the best one), Escape closes the list and then
// clears the field; a click on a row opens it. Before a word is typed the open list says how to search; when nothing
// matches it says so and offers the feature guide. The status region tells a screen reader how many pages match.
// Ctrl-/ (Cmd-/ on a Mac) puts the cursor in the field: a shortcut with a modifier, so dictated or stray text never
// moves the focus (WCAG 2.1.4); the key hint in the field says which.
export function setupSearch(doc, win) {
  const form = doc.querySelector('[data-search]');
  if (!form) return;
  const input = form.querySelector('input');
  const box = form.parentElement;
  const pop = box.querySelector('.search-pop');
  const list = doc.getElementById(input.getAttribute('aria-controls'));
  const status = box.querySelector('[data-search-status]');
  const hint = box.querySelector('[data-search-hint]');
  const none = [...box.querySelectorAll('[data-search-none]')];
  const noneText = box.querySelector('[data-template]');
  const rows = [...list.querySelectorAll('[role="option"]')];
  const pages = rows.map((r) => ({ title: r.querySelector('.o-t').textContent, text: `${r.querySelector('.o-g').textContent} ${r.querySelector('.o-d').textContent}` }));
  let shown = [];
  let active = -1;
  // the title with the typed words marked, built from text nodes and <mark> elements (never a string of markup)
  const mark = (el, title, words) => {
    const parts = words.length ? title.split(new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi')) : [title];
    // a split on a group keeps the matches at the odd places
    el.replaceChildren(...parts.map((part, i) => {
      if (i % 2 === 0) return doc.createTextNode(part);
      const m = doc.createElement('mark');
      m.textContent = part;
      return m;
    }));
  };
  const setActive = (n) => {
    // every row, not only the shown ones: a row hidden by the next key must not stay selected
    rows.forEach((r) => r.setAttribute('aria-selected', String(n >= 0 && r === rows[shown[n]])));
    active = n;
    if (n >= 0) {
      const r = rows[shown[n]];
      input.setAttribute('aria-activedescendant', r.id);
      // keep the row in view inside the list only: scrolling it into view would move the page under the reader
      if (r.offsetTop < pop.scrollTop) pop.scrollTop = r.offsetTop;
      else if (r.offsetTop + r.offsetHeight > pop.scrollTop + pop.clientHeight) pop.scrollTop = r.offsetTop + r.offsetHeight - pop.clientHeight;
    }
    else input.removeAttribute('aria-activedescendant');
  };
  const open = (on) => {
    pop.hidden = !on;
    input.setAttribute('aria-expanded', String(on));
    if (!on) setActive(-1);
  };
  const render = () => {
    const words = queryWords(input.value.trim());
    // a field with no word worth a search yet (one letter, blanks) keeps the open state: no "No page matches" on the first key
    const q = words.length ? input.value.trim() : '';
    const hits = rankPages(q, pages);
    shown = hits.slice(0, MAX_ROWS);
    rows.forEach((r, i) => {
      const on = shown.includes(i);
      r.hidden = !on;
      if (on) mark(r.querySelector('.o-t'), pages[i].title, words);
    });
    // the rows in rank order
    for (const i of shown) list.append(rows[i]);
    hint.hidden = q !== '';
    for (const n of none) n.hidden = !(q && !hits.length);
    if (q && !hits.length) noneText.textContent = noneText.dataset.template.replace('{q}', q);
    status.textContent = !q ? '' : hits.length === 1 ? form.dataset.found1 : hits.length ? form.dataset.found.replace('{n}', hits.length) : noneText.textContent;
    setActive(shown.length && q ? 0 : -1);
  };
  const go = (i) => { win.location.href = rows[i].dataset.href; };
  input.addEventListener('focus', () => { render(); open(true); });
  input.addEventListener('input', () => { render(); open(true); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (pop.hidden) { render(); open(true); return; }
      if (!shown.length) return;
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((active + step + shown.length) % shown.length);
    } else if (e.key === 'Escape') {
      if (!pop.hidden) { e.preventDefault(); open(false); } else if (input.value) { e.preventDefault(); input.value = ''; }
    } else if (e.key === 'Tab' && !(none[0] && !none[0].hidden && !pop.hidden && !e.shiftKey)) open(false);
    // with no match, Tab moves on to the list's own link to the feature guide; the list closes when the focus leaves it
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (active >= 0) { go(shown[active]); return; }
    if (shown.length) { go(shown[0]); return; }
    render();
    open(true);
  });
  // a row keeps the focus in the field while it is pressed, then opens
  list.addEventListener('mousedown', (e) => { if (e.target.closest('[role="option"]')) e.preventDefault(); });
  list.addEventListener('click', (e) => { const r = e.target.closest('[role="option"]'); if (r) go(rows.indexOf(r)); });
  list.addEventListener('mousemove', (e) => { const r = e.target.closest('[role="option"]'); if (r) { const k = shown.indexOf(rows.indexOf(r)); if (k !== active) setActive(k); } });
  // a click or a tab away from the field and its list closes the list
  doc.addEventListener('pointerdown', (e) => { if (!box.contains(e.target)) open(false); });
  box.addEventListener('focusout', (e) => { if (!box.contains(e.relatedTarget)) open(false); });
  const mac = /Mac|iPhone|iPad/.test(win.navigator.platform || win.navigator.userAgent);
  const kbd = form.querySelector('kbd');
  if (kbd) kbd.textContent = mac ? '⌘ /' : 'Ctrl /';
  // a touch screen has no keyboard shortcut to show
  if (kbd && win.matchMedia && win.matchMedia('(hover: none) and (pointer: coarse)').matches) kbd.hidden = true;
  doc.addEventListener('keydown', (e) => {
    if (e.key !== '/' || !(mac ? e.metaKey : e.ctrlKey) || e.altKey || e.shiftKey) return;
    e.preventDefault();
    input.focus();
  });
}

// What a docs code block's Copy button copies, decided per block from its language (docsgen writes it on the block):
// in a block with "$ " (or PowerShell "PS> ") prompts, the prompt lines without their prompt; in any other block of a
// shell or a query language, every line but blank lines and comment lines, with a comment after a command left out;
// an output block (text, json, csv and the rest) gets no button, an empty string.
const COPYABLE = new Set(['bash', 'sh', 'zsh', 'shell', 'console', 'powershell', 'pwsh', 'ps1', 'sql']);
const PROMPT = /^\s*(\$|PS>)\s+/;
export function commandsOf(text, lang = '') {
  const lines = text.split('\n');
  const uncomment = (l) => l.replace(/\s{2,}#\s.*$/, '').trimEnd();
  if (lines.some((l) => PROMPT.test(l))) return lines.filter((l) => PROMPT.test(l)).map((l) => uncomment(l.replace(PROMPT, ''))).join('\n');
  if (!COPYABLE.has(lang)) return '';
  return lines.filter((l) => l.trim() && !l.trim().startsWith('#')).map(uncomment).join('\n');
}

const SVG = 'http://www.w3.org/2000/svg';
const glyph = (doc, shapes, cls) => {
  const svg = doc.createElementNS(SVG, 'svg');
  for (const [k, v] of Object.entries({ class: `i ${cls}`, width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) svg.setAttribute(k, v);
  for (const [tag, attrs] of shapes) { const el = doc.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); svg.append(el); }
  return svg;
};
const CODE_WORDS = {
  en: { copy: 'Copy', copied: 'Copied', status: 'Commands copied.', blocked: 'The browser blocked the clipboard. The block is selected: press Cmd-C or Ctrl-C.' },
  id: { copy: 'Salin', copied: 'Tersalin', status: 'Perintah tersalin.', blocked: 'Browser memblokir clipboard. Blok ini sudah terpilih: tekan Cmd-C atau Ctrl-C.' },
};

// Docs code blocks: each sits in a box; a block with commands gets a Copy button as the home page has (the icon turns
// into a check and the label says Copied for 2 s; the status region says so; a blocked clipboard selects the block).
// A line longer than the box is cut at its right edge, so a wide block shows a fade there until it is scrolled to its
// end, and its scrollbar on hover and focus; it scrolls by keyboard (it takes focus, tabindex 0 from the builder).
function setupCodeBlocks(doc, win) {
  const blocks = [...doc.querySelectorAll('pre.d-code')];
  if (!blocks.length) return;
  const words = CODE_WORDS[doc.documentElement.lang === 'id' ? 'id' : 'en'];
  let status = doc.querySelector('[data-copy-status]');
  if (!status) {
    status = doc.createElement('p');
    status.className = 'sr-only';
    status.setAttribute('role', 'status');
    doc.body.append(status);
  }
  const edges = [];
  for (const pre of blocks) {
    const box = doc.createElement('div');
    box.className = 'd-codebox';
    pre.before(box);
    box.append(pre);
    const commands = commandsOf(pre.textContent, pre.dataset.lang || '');
    if (commands) {
      const button = doc.createElement('button');
      button.type = 'button';
      button.className = 'd-copy';
      const icons = doc.createElement('span');
      icons.className = 'ci';
      icons.append(glyph(doc, [['rect', { width: 14, height: 14, x: 8, y: 8, rx: 2, ry: 2 }], ['path', { d: 'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2' }]], 'ci-copy'), glyph(doc, [['path', { d: 'M20 6 9 17l-5-5' }]], 'ci-ok'));
      const label = doc.createElement('span');
      label.className = 'cl';
      label.textContent = words.copy;
      button.append(icons, label);
      let timer;
      button.addEventListener('click', async () => {
        try {
          await win.navigator.clipboard.writeText(commands);
          // the same words again are not read out unless the region was emptied first
          status.textContent = '';
          setTimeout(() => { status.textContent = words.status; }, 60);
          button.classList.add('copied');
          label.textContent = words.copied;
          clearTimeout(timer);
          timer = setTimeout(() => { button.classList.remove('copied'); label.textContent = words.copy; }, 2000);
        } catch {
          const r = doc.createRange();
          r.selectNodeContents(pre);
          const s = win.getSelection();
          s.removeAllRanges();
          s.addRange(r);
          status.textContent = words.blocked;
        }
      });
      box.classList.add('has-copy');
      // a one-line block keeps its height: the button sits at the right of the line instead of above it
      if (!pre.textContent.trim().includes('\n')) box.classList.add('one-line');
      box.prepend(button);
    }
    const edge = () => {
      const wide = pre.scrollWidth > pre.clientWidth + 1;
      box.classList.toggle('is-wide', wide);
      box.classList.toggle('at-end', !wide || pre.scrollLeft + pre.clientWidth >= pre.scrollWidth - 2);
    };
    pre.addEventListener('scroll', edge, { passive: true });
    edges.push(edge);
  }
  const all = () => edges.forEach((e) => e());
  all();
  if ('ResizeObserver' in win) new win.ResizeObserver(all).observe(doc.body);
}

// Docs tables: a table wider than its box (it scrolls inside .d-table) fades at its right edge until it is scrolled to
// its end, as a wide code block does, so a reader sees there is more to the right.
function setupTables(doc, win) {
  const edges = [];
  for (const table of doc.querySelectorAll('.d-table')) {
    const box = doc.createElement('div');
    box.className = 'd-tablebox';
    table.before(box);
    box.append(table);
    const edge = () => {
      const wide = table.scrollWidth > table.clientWidth + 1;
      box.classList.toggle('is-wide', wide);
      box.classList.toggle('at-end', !wide || table.scrollLeft + table.clientWidth >= table.scrollWidth - 2);
    };
    table.addEventListener('scroll', edge, { passive: true });
    edges.push(edge);
  }
  if (!edges.length) return;
  const all = () => edges.forEach((e) => e());
  all();
  if ('ResizeObserver' in win) new win.ResizeObserver(all).observe(doc.body);
}

// On this page: the link of the section being read carries aria-current="location" (the last section whose heading has
// passed the top fifth of the screen; the first before any has).
export function setupToc(doc, win) {
  const links = [...doc.querySelectorAll('.g-toc a[href^="#"]')];
  if (!links.length) return;
  const heads = links.map((a) => doc.getElementById(decodeURIComponent(a.hash.slice(1)))).filter(Boolean);
  // A contents link the reader chose stays marked (a short section's heading would otherwise be passed by the next
  // one's). The click only sets the choice: the page has not moved yet. On scroll the choice waits until its heading
  // has arrived near the top, then is let go when that heading leaves the screen, or when the reader scrolls on.
  let chosen = -1;
  let arrived = false;
  const mark = (scrolled) => {
    const line = win.innerHeight * 0.2;
    let n = 0;
    heads.forEach((h, i) => { if (h.getBoundingClientRect().top <= line) n = i; });
    if (chosen >= 0 && scrolled) {
      const t = heads[chosen].getBoundingClientRect().top;
      if (!arrived && t <= win.innerHeight * 0.25) arrived = true;
      if (arrived && (t < -2 || t > win.innerHeight)) chosen = -1;
    }
    if (chosen >= 0) n = chosen;
    links.forEach((a, i) => { if (i === n) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
    // a marked link inside the folded "Older versions" marks that entry while it is folded
    for (const d of doc.querySelectorAll('.g-toc__older details')) d.classList.toggle('has-current', !!d.querySelector('a[aria-current]'));
  };
  // on every scroll, once a frame: a jump (End, a link) passes headings without ever crossing a watched line
  let queued = false;
  win.addEventListener('scroll', () => { if (queued) return; queued = true; win.requestAnimationFrame(() => { queued = false; mark(true); }); }, { passive: true });
  links.forEach((a, i) => a.addEventListener('click', () => { chosen = i; arrived = false; mark(false); }));
  const release = () => { chosen = -1; };
  for (const type of ['wheel', 'touchmove']) win.addEventListener(type, release, { passive: true });
  win.addEventListener('keydown', (e) => { if (/^(Arrow(Up|Down)|Page(Up|Down)|Home|End| )$/.test(e.key)) release(); });
  mark(false);
}

// Page changes that feel instant (no skeletons: the pages are static): the browser fetches a page of the site before
// the click. Chrome and Edge read the site's speculation rules from a same-origin file the pages name in a header
// (Speculation-Rules, written by web/deploy/build_dist.py): a link held under the pointer for a moment is fetched
// ahead ("moderate"), and a pressed link is drawn ahead ("conservative" prerender). No script and no CSP keyword are
// needed for that. Other browsers (Safari, Firefox) get a <link rel="prefetch"> from this script on hover, focus or
// touch, and for the header links and previous/next once the page has loaded and they are in view. Only same-site
// pages: never a file, never another site, never the page itself.

// run a task once the page has loaded and the browser has a moment, so it never competes with the page's own loading
export function afterLoad(win, task) {
  const idle = () => (win.requestIdleCallback ? win.requestIdleCallback(task, { timeout: 2000 }) : win.setTimeout(task, 200));
  if (win.document.readyState === 'complete') idle(); else win.addEventListener('load', idle, { once: true });
}

// a link worth fetching ahead: same site, a page (no file extension), not this page, not a download
export function isPageLink(a, loc) {
  if (!a || !a.href || a.hasAttribute('download') || (a.target && a.target !== '_self')) return false;
  let u;
  try { u = new URL(a.href, loc.href); } catch { return false; }
  if (u.origin !== loc.origin) return false;
  if (/\.[a-z0-9]+$/i.test(u.pathname)) return false;
  return u.pathname !== loc.pathname;
}

function setupPrefetch(doc, win) {
  // a browser that prerenders (Chrome, Edge) has read the rules of the header; the others need the links
  if ('prerendering' in doc) return;
  const done = new Set();
  const fetchAhead = (a) => {
    if (!isPageLink(a, win.location)) return;
    const url = new URL(a.href, win.location.href).href.split('#')[0];
    if (done.has(url)) return;
    done.add(url);
    const l = doc.createElement('link');
    l.rel = 'prefetch';
    l.href = url;
    doc.head.append(l);
  };
  const near = (e) => fetchAhead(e.target.closest && e.target.closest('a[href]'));
  doc.addEventListener('pointerover', near, { passive: true });
  doc.addEventListener('focusin', near);
  doc.addEventListener('touchstart', near, { passive: true });
  if ('IntersectionObserver' in win) {
    afterLoad(win, () => {
      const io = new win.IntersectionObserver((entries) => { for (const e of entries) if (e.isIntersecting) { io.unobserve(e.target); fetchAhead(e.target); } });
      doc.querySelectorAll('.nav a, .g-pn').forEach((a) => io.observe(a));
    });
  }
}

// The theme buttons' names and tooltips say what a click does, with a capital first letter ("Switch to dark theme"):
// Meridian's script writes the name in lower case and the title as the theme shown, so this follows it. The tooltip is
// data-tip (the CSS shows it on hover and on keyboard focus), so the title is dropped.
export const capitalised = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

function setupThemeTitle(doc, win) {
  for (const b of doc.querySelectorAll('.head-theme')) {
    const sync = () => {
      const name = capitalised(b.getAttribute('aria-label'));
      if (name && b.getAttribute('aria-label') !== name) b.setAttribute('aria-label', name);
      if (name && b.dataset.tip !== name) b.dataset.tip = name;
      if (b.hasAttribute('title')) b.removeAttribute('title');
    };
    sync();
    if ('MutationObserver' in win) new win.MutationObserver(sync).observe(b, { attributes: true, attributeFilter: ['aria-label', 'title'] });
  }
}

// The docs' page list is folded in the HTML (a phone shows it folded from the first frame); from 1024 px the CSS shows it
// whole, and where the browser has no ::details-content this opens it.
// Escape dismisses a header tool's tooltip (WCAG 1.4.13): the tooltip under the focused or hovered tool hides until the
// pointer leaves it or focus moves on.
export function setupTipEscape(doc) {
  doc.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    for (const el of doc.querySelectorAll('[data-tip]')) {
      if ((el !== doc.activeElement && !el.matches(':hover')) || el.hasAttribute('data-tip-off')) continue;
      el.setAttribute('data-tip-off', '');
      const back = () => el.removeAttribute('data-tip-off');
      el.addEventListener('blur', back, { once: true });
      el.addEventListener('mouseleave', back, { once: true });
    }
  });
}

function setupSideFold(doc, win) {
  const fold = doc.querySelector('.g-side__fold');
  const css = win.CSS;
  if (fold && win.matchMedia('(min-width: 1024px)').matches && !(css && css.supports && css.supports('selector(::details-content)'))) fold.open = true;
}

export function init(doc = globalThis.document, win = globalThis.window) {
  setupMenu(doc);
  setupCopy(doc, win);
  setupReveal(doc, win);
  setupFlow(doc, win);
  setupTyping(doc, win);
  setupFaq(doc, win);
  setupSearch(doc, win);
  setupToc(doc, win);
  setupCodeBlocks(doc, win);
  setupTables(doc, win);
  setupSideFold(doc, win);
  setupThemeTitle(doc, win);
  setupTipEscape(doc);
  setupPrefetch(doc, win);
}

if (typeof document !== 'undefined') init();

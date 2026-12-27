// The theme control is right in the first frame and without script: on a page that opens dark it draws the sun and
// its accessible name and tooltip say "Switch to light theme" ("Ganti ke tema terang"); on a light page the moon and
// "Switch to dark theme" ("Ganti ke tema gelap"). Checked with JavaScript off, and with it on as early as the control
// exists (before the load event), in English and Indonesian. The icon is read through the DevTools CSS domain and the
// name through the accessibility tree, so the checks work with scripts off; the tree must give exactly
// the one name.
// It needs Chrome: set CHROME to its path, or it looks in the usual places.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { browser, findChrome, serve, sleep } from './chrome.mjs';

const chrome = findChrome();
const skip = chrome ? false : 'no Chrome on this machine (set CHROME)';
const WANT = {
  '/': { dark: ['sun', 'Switch to light theme'], light: ['moon', 'Switch to dark theme'] },
  '/id/': { dark: ['sun', 'Ganti ke tema terang'], light: ['moon', 'Ganti ke tema gelap'] },
};

async function read(b) {
  const { root } = await b.send('DOM.getDocument', { depth: -1 });
  const { nodeId } = await b.send('DOM.querySelector', { nodeId: root.nodeId, selector: '.site-header .head-actions .head-theme' });
  if (!nodeId) return null;
  const drawn = [];
  for (const which of ['light', 'dark']) {
    const q = await b.send('DOM.querySelector', { nodeId, selector: `[data-theme-icon="${which}"]` });
    const { computedStyle } = await b.send('CSS.getComputedStyleForNode', { nodeId: q.nodeId });
    if (computedStyle.find((p) => p.name === 'display').value !== 'none') drawn.push(which === 'light' ? 'sun' : 'moon');
  }
  const { attributes } = await b.send('DOM.getAttributes', { nodeId });
  const attrs = {};
  for (let i = 0; i < attributes.length; i += 2) attrs[attributes[i]] = attributes[i + 1];
  // the tooltip: the CSS shows data-tip-light beside the sun and data-tip-dark beside the moon (theme-toggle.test.mjs pins
  // those rules); here the attribute of the drawn pair must hold the name
  const shownDark = drawn[0] === 'sun';
  const { nodes } = await b.send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false });
  const names = nodes.filter((n) => n.role && n.role.value === 'button').map((n) => n.name && n.name.value);
  return { drawn, names, label: attrs['aria-label'] || null, tipFromCss: shownDark ? attrs['data-tip-light'] : attrs['data-tip-dark'] };
}

test('the theme control is right in the first frame and without script, dark and light, English and Indonesian', { skip, timeout: 180000 }, async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let b;
  try {
    b = await browser(chrome);
    await b.send('DOM.enable');
    await b.send('CSS.enable');
    await b.send('Accessibility.enable');
    const problems = [];
    for (const [page, want] of Object.entries(WANT)) for (const theme of ['dark', 'light']) for (const scripts of ['off', 'on']) {
      const at = `${page} ${theme} scripts ${scripts}`;
      await b.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
      await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }] });
      await b.send('Emulation.setScriptExecutionDisabled', { value: scripts === 'off' });
      await b.send('Page.navigate', { url: 'about:blank' });
      await sleep(100);
      await b.send('Page.navigate', { url: origin + page });
      // the first read once the control exists (scripts on: before the load event); scripts off: once the page settled
      let r = null;
      for (let i = 0; i < 200 && !r; i++) { await sleep(10); r = await read(b).catch(() => null); }
      if (scripts === 'off') { await sleep(500); r = await read(b); }
      if (!r) { problems.push(`${at}: no theme control`); continue; }
      const [icon, name] = want[theme];
      if (JSON.stringify(r.drawn) !== JSON.stringify([icon])) problems.push(`${at}: draws ${JSON.stringify(r.drawn)}, not the ${icon}`);
      if (r.names.length !== 1 || r.names[0] !== name) problems.push(`${at}: the accessible name is ${JSON.stringify(r.names)}, not "${name}"`);
      if (r.tipFromCss !== name) problems.push(`${at}: the tooltip is "${r.tipFromCss}", not "${name}"`);
      if (scripts === 'on') {
        // after the scripts ran: still one name and no aria-label of Meridian's left on it
        await sleep(1500);
        const late = await read(b);
        if (late.label !== null || late.names.length !== 1 || late.names[0] !== name) problems.push(`${at} after load: ${JSON.stringify(late)}`);
      }
    }
    await b.send('Emulation.setScriptExecutionDisabled', { value: false });
    assert.deepEqual(problems, []);
  } finally { if (b) await b.close(); server.closeAllConnections(); server.close(); }
});

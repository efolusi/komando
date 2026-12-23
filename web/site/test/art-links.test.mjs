// The links of the drawings in art/: where each dashed link starts and ends, what it passes and what covers it.
// A drawing is the ground (the boards, before the first link), then its links, then its parts, each in a
// <g data-part="name">. A link names its two parts (data-link="a b") and is checked against these rules:
//   1. it runs on the ground from the centre of one part's footprint to the centre of the other's, along the two ground
//      axes (30 degrees on screen), with one right-angled bend at most;
//   2. it is painted before every part, and every part hides it: no part lets a link show through (a faint part has an
//      opaque face of the ground's colour under each faint face);
//   3. it passes under no third part;
//   4. between its two parts at least four dashes show at the smallest size the drawing is shown at.
// The centre of a footprint comes from the part's outline: its left, right and lowest points are corners of the
// footprint (a box, a slab, a cylinder). A part whose outline reaches past its footprint (a laptop's lid, a gate's
// lintel) names its centre (data-foot="x y"); that point must lie on the part. A bead (a part named bead-N, the ring
// the hero puts on a link where it crosses a gap between boards) sits on a link and is not a third part to it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..');
const ART = process.env.ART_LINKS_DIR ?? join(SITE, 'art');
const CSS = readFileSync(join(SITE, 'assets', 'site.css'), 'utf8');
const C = Math.sqrt(3) / 2;

// The smallest size each drawing is shown at, in screen pixels per drawing unit, at 1440 and 390 px wide (measured in a
// browser from the boxes site.css gives the drawings), and the dash it then has (site.css --k-dash). Four dashes take
// three dash periods and one dash. The hero's is the docs home's copy at 390 (its stage is larger). At 820 px the
// pictures beside a page's title are smaller still; the walk looks at them there.
const SMALLEST = { hero: 0.568, suite: 0.794, reach: 0.617, safe: 0.809, record: 0.93, install: 0.897 };
const DASH = 6;
const FOUR_DASHES = 7 * DASH;

const attr = (tag, k) => (new RegExp(`\\s${k}="([^"]*)"`).exec(tag) || [])[1];

function arc(x1, y1, rx, ry, large, sweep, x2, y2) {
  const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2;
  const lam = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
  if (lam > 1) { rx *= Math.sqrt(lam); ry *= Math.sqrt(lam); }
  let co = Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * dy * dy - ry * ry * dx * dx) / (rx * rx * dy * dy + ry * ry * dx * dx)));
  if (large === sweep) co = -co;
  const cxp = (co * rx * dy) / ry, cyp = (-co * ry * dx) / rx;
  const cx = cxp + (x1 + x2) / 2, cy = cyp + (y1 + y2) / 2;
  const ang = (ux, uy, vx, vy) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  const t1 = ang(1, 0, (dx - cxp) / rx, (dy - cyp) / ry);
  let dt = ang((dx - cxp) / rx, (dy - cyp) / ry, (-dx - cxp) / rx, (-dy - cyp) / ry);
  if (!sweep && dt > 0) dt -= 2 * Math.PI;
  if (sweep && dt < 0) dt += 2 * Math.PI;
  return Array.from({ length: 24 }, (_, i) => [cx + rx * Math.cos(t1 + (dt * (i + 1)) / 24), cy + ry * Math.sin(t1 + (dt * (i + 1)) / 24)]);
}

/** The outline of a shape as a polygon: paths of M, L, A and Z, ellipses and circles. */
function outline(tag) {
  if (/^<(ellipse|circle)/.test(tag)) {
    const cx = +attr(tag, 'cx'), cy = +attr(tag, 'cy'), rx = +(attr(tag, 'rx') ?? attr(tag, 'r')), ry = +(attr(tag, 'ry') ?? attr(tag, 'r'));
    return Array.from({ length: 48 }, (_, i) => [cx + rx * Math.cos((i * Math.PI) / 24), cy + ry * Math.sin((i * Math.PI) / 24)]);
  }
  const pts = [];
  let cur;
  for (const t of attr(tag, 'd').match(/[MLAZ][^MLAZ]*/g)) {
    const n = t.slice(1).trim().split(/[\s,]+/).filter(Boolean).map(Number);
    if (t[0] === 'M' || t[0] === 'L') { cur = [n[0], n[1]]; pts.push(cur); }
    else if (t[0] === 'A') { pts.push(...arc(cur[0], cur[1], n[0], n[1], n[3], n[4], n[5], n[6])); cur = [n[5], n[6]]; }
  }
  return pts;
}

function inside(poly, [x, y]) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/** The drawing as an ordered list: { kind: 'ground' | 'link' | 'part' | 'stray', ... }. */
function read(svg) {
  const body = svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'));
  const out = [];
  let seenLink = false;
  for (const m of body.matchAll(/<g data-part="([^"]+)"([^>]*)>(.*?)<\/g>|<(?:path|ellipse|circle|rect)\b[^>]*\/>|<[^>]+>/gs)) {
    if (m[1]) {
      const tags = [...m[3].matchAll(/<(?:path|ellipse|circle|rect)\b[^>]*\/>/g)].map((t) => t[0]);
      // a solid shape hides what is under it; the gate's curtain is glass and hides nothing
      const solid = tags.filter((t) => { const f = attr(t, 'fill'); return f && f !== 'none' && !/class="curtain"/.test(t); });
      const shapes = solid.map(outline);
      const foot = attr(m[2], 'data-foot')?.split(' ').map(Number);
      out.push({ kind: 'part', name: m[1], tags, solid, shapes, foot });
    } else if (/class="k-flow/.test(m[0])) {
      seenLink = true;
      out.push({ kind: 'link', tag: m[0], ends: (attr(m[0], 'data-link') ?? '').split(' ').filter(Boolean), pts: outline(m[0]) });
    } else out.push({ kind: seenLink ? 'stray' : 'ground', tag: m[0] });
  }
  return out;
}

function centre(part) {
  if (part.foot) return part.foot;
  let x0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of part.shapes) for (const [x, y] of s) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return [(x0 + x1) / 2, y1 - (x1 - x0) / (4 * C)];
}

const covers = (part, p) => part.shapes.some((s) => inside(s, p));
/** The convex hull of a part's solid shapes: a gate's centre is in the open between its posts, inside its hull. */
function hull(part) {
  if (part.hull) return part.hull;
  const pts = part.shapes.flat().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length > 1 && cross(lo.at(-2), lo.at(-1), p) <= 0) lo.pop(); lo.push(p); }
  for (const p of pts.reverse()) { while (up.length > 1 && cross(up.at(-2), up.at(-1), p) <= 0) up.pop(); up.push(p); }
  part.hull = [...lo.slice(0, -1), ...up.slice(0, -1)];
  return part.hull;
}
const within = (part, p) => inside(hull(part), p);
const bead = (name) => /^bead-\d+$/.test(name);
/** Whether a point lies on a part: inside it, or within one unit of its outline (the gate's centre is on its curtain's
 * lower edge). */
const onPart = (part, p) => covers(part, p) || part.shapes.some((s) => s.some((q, i) => {
  const r = s[(i + 1) % s.length], dx = r[0] - q[0], dy = r[1] - q[1];
  const t = Math.max(0, Math.min(1, ((p[0] - q[0]) * dx + (p[1] - q[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(q[0] + t * dx - p[0], q[1] + t * dy - p[1]) <= 1;
}));
const near = (a, b, tol) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= tol;

/** The points of a link every half unit, from its first end to its last. */
function samples(pts) {
  const out = [];
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return out;
}

const drawings = readdirSync(ART).filter((n) => n.endsWith('.svg')).map((n) => {
  const name = n.replace(/\.svg$/, '');
  const items = read(readFileSync(join(ART, n), 'utf8'));
  const parts = new Map(items.filter((i) => i.kind === 'part').map((p) => [p.name, p]));
  return { name, items, parts, links: items.filter((i) => i.kind === 'link') };
});
const linked = drawings.filter((d) => d.links.length);

test('the drawings with links are found, and each is drawn as ground, links, then parts', () => {
  assert.deepEqual(linked.map((d) => d.name).sort(), ['hero', 'install', 'reach', 'safe', 'suite']);
  for (const d of linked) {
    const kinds = d.items.map((i) => i.kind);
    assert.ok(kinds.includes('part'), `${d.name}: no part is grouped (<g data-part>)`);
    assert.ok(!kinds.includes('stray'), `${d.name}: a shape after the links belongs to no part`);
    // rule 2: every link comes before every part
    assert.ok(kinds.lastIndexOf('link') < kinds.indexOf('part'), `${d.name}: a link is painted after a part, so it shows on top of it`);
  }
});

for (const d of linked) {
  test(`${d.name}: every link runs centre to centre on the ground, along the ground axes, with one bend at most (rule 1)`, () => {
    for (const l of d.links) {
      const at = `${d.name} ${l.ends.join('-')}`;
      assert.equal(l.ends.length, 2, `${d.name}: a link names no parts (${l.tag.slice(0, 80)})`);
      const [a, b] = l.ends.map((n) => d.parts.get(n));
      assert.ok(a && b, `${at}: names a part the drawing does not have`);
      assert.ok(l.pts.length === 2 || l.pts.length === 3, `${at}: ${l.pts.length - 2} bends`);
      const angles = [];
      for (let i = 1; i < l.pts.length; i++) {
        const [p, q] = [l.pts[i - 1], l.pts[i]];
        const deg = ((Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI + 180) % 180;
        assert.ok(Math.abs(deg - 30) < 0.6 || Math.abs(deg - 150) < 0.6, `${at}: a stretch runs at ${deg.toFixed(1)} degrees, off the ground axes`);
        angles.push(Math.round(deg));
      }
      if (angles.length === 2) assert.notEqual(angles[0], angles[1], `${at}: two stretches on one axis`);
      for (const [end, part] of [[l.pts[0], a], [l.pts.at(-1), b]]) {
        assert.ok(near(end, centre(part), 0.2), `${at}: ends at ${end.map((v) => v.toFixed(1))}, not at the centre of ${part.name} (${centre(part).map((v) => v.toFixed(1))})`);
      }
    }
    for (const p of d.parts.values()) if (p.foot && !bead(p.name)) assert.ok(onPart(p, p.foot) || within(p, p.foot), `${d.name}: the named centre of ${p.name} lies outside it`);
    // a bead sits on a link
    for (const p of d.parts.values()) if (bead(p.name)) assert.ok(d.links.some((l) => samples(l.pts).some((s) => near(s, centre(p), 0.6))), `${d.name}: ${p.name} is on no link`);
  });

  test(`${d.name}: every part hides the links under it (rule 2)`, () => {
    for (const p of d.parts.values()) {
      for (const t of p.tags) {
        // the gate's curtain is glass on purpose: the command shows through it until it is allowed (it then fades out)
        if (!/class="curtain"/.test(t)) assert.doesNotMatch(t, /\s(fill-)?opacity="(?!1")/, `${d.name}: ${p.name} has a see-through shape (${t.slice(0, 70)})`);
        // a faint face (site.css makes .site-soon see-through) has an opaque copy of the ground's colour under it
        if (/class="site-soon/.test(t) && attr(t, 'fill') && attr(t, 'fill') !== 'none') {
          const i = p.tags.indexOf(t);
          const under = p.tags.slice(0, i).some((u) => attr(u, 'd') === attr(t, 'd') && attr(u, 'fill') === 'var(--surface-sunken)' && !/class=/.test(u));
          assert.ok(under, `${d.name}: the faint face ${attr(t, 'd').slice(0, 30)} of ${p.name} has no opaque face under it`);
        }
      }
    }
  });

  test(`${d.name}: no link passes under a third part (rule 3)`, () => {
    for (const l of d.links) {
      for (const s of samples(l.pts)) {
        for (const p of d.parts.values()) {
          if (l.ends.includes(p.name) || bead(p.name)) continue;
          assert.ok(!covers(p, s), `${d.name} ${l.ends.join('-')}: passes under ${p.name} at ${s.map((v) => v.toFixed(1))}`);
        }
      }
    }
  });

  test(`${d.name}: at least four dashes show between the two parts of every link (rule 4)`, () => {
    for (const l of d.links) {
      const [a, b] = l.ends.map((n) => d.parts.get(n));
      const pts = samples(l.pts);
      // the visible stretch: from where the link leaves its first part to where it goes under its second (a stretch inside
      // a part's hull, as in the open of a gate between its posts, belongs to that part)
      // (the last unit at each end belongs to its part: the gate's centre is on the edge of its curtain)
      const out = pts.map((p) => !within(a, p) && !within(b, p) && !near(p, l.pts[0], 1) && !near(p, l.pts.at(-1), 1));
      const first = out.indexOf(true), last = out.lastIndexOf(true);
      assert.ok(first >= 0, `${d.name} ${l.ends.join('-')}: no stretch shows: the parts overlap`);
      assert.ok(out.slice(first, last + 1).every(Boolean), `${d.name} ${l.ends.join('-')}: the link goes under its own part twice`);
      const units = (last - first) * 0.5;
      const px = units * SMALLEST[d.name];
      assert.ok(px >= FOUR_DASHES, `${d.name} ${l.ends.join('-')}: ${px.toFixed(0)} px show at its smallest size (${units.toFixed(0)} units), under four dashes (${FOUR_DASHES} px)`);
    }
  });
}

test('the dash used for rule 4 is the one site.css gives the drawings outside the hero stage', () => {
  assert.match(CSS, new RegExp(`:root\\{[^}]*--k-dash:${DASH}px`));
});

test('a padlock\'s shackle stands in the middle of its top face, its ends along a ground axis (rule 6)', () => {
  let seen = 0;
  for (const d of drawings) {
    const svg = readFileSync(join(ART, `${d.name}.svg`), 'utf8');
    const faces = [...svg.matchAll(/<path d="M(-?[\d.]+) (-?[\d.]+) L(-?[\d.]+) (-?[\d.]+) L(-?[\d.]+) (-?[\d.]+) L(-?[\d.]+) (-?[\d.]+) Z" fill="var\(--copper-fill\)"\/>/g)]
      .map((f) => { const v = f.slice(1).map(Number); return [[v[0], v[1]], [v[2], v[3]], [v[4], v[5]], [v[6], v[7]]]; });
    for (const m of svg.matchAll(/<path class="k-shackle" d="([^"]+)"/g)) {
      seen++;
      const pts = [...m[1].matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((p) => [+p[1], +p[2]]);
      const [a, b] = [pts[0], pts.at(-1)];
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const face = faces.find((f) => inside(f, mid));
      assert.ok(face, `${d.name}: a shackle stands on no top face`);
      const c = [face.reduce((s, p) => s + p[0], 0) / 4, face.reduce((s, p) => s + p[1], 0) / 4];
      assert.ok(near(mid, c, 0.6), `${d.name}: a shackle stands off the middle of its top face (${mid} against ${c})`);
      const deg = ((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI + 180) % 180;
      assert.ok(Math.abs(deg - 30) < 1.5 || Math.abs(deg - 150) < 1.5, `${d.name}: a shackle's ends run at ${deg.toFixed(1)} degrees`);
    }
  }
  assert.ok(seen >= 4, `only ${seen} shackles found`);
});

/** The middle of a part's top: the highest point of its outline (strokes too, as a padlock's shackle) near its centre. */
function topOf(part) {
  const cx = centre(part)[0];
  let top = Infinity;
  for (const t of part.tags) {
    const poly = outline(t);
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      for (let k = 0; k <= 10; k++) { const x = a[0] + ((b[0] - a[0]) * k) / 10, y = a[1] + ((b[1] - a[1]) * k) / 10; if (Math.abs(x - cx) < 3) top = Math.min(top, y); }
    }
  }
  return [cx, top];
}
const viewBox = (name) => readFileSync(join(SITE, 'art', `${name}.svg`), 'utf8').match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
const ofArt = (name) => drawings.find((d) => d.name === name) ?? (() => { const items = read(readFileSync(join(SITE, 'art', `${name}.svg`), 'utf8')); return { parts: new Map(items.filter((i) => i.kind === 'part').map((p) => [p.name, p])) }; })();

test('each hero chip stands on the middle of its target\'s top (site.css .tc1 to .tc6, in the stage\'s px)', () => {
  if (process.env.ART_LINKS_DIR) return; // site.css places the chips for the drawings in art/
  const [vx, vy, vw, vh] = viewBox('hero');
  // the drawing fills the 1104 by 660 px world at 48, 6 in the stage, kept in shape and centred
  const k = Math.min(1104 / vw, 660 / vh), ox = 48 + (1104 - vw * k) / 2, oy = 6 + (660 - vh * k) / 2;
  const parts = ofArt('hero').parts;
  const order = ['web1', 'db', 'k8s', 'redis', 'lock', 'backups']; // the order of the chips in content/home.*.mjs
  for (const [i, name] of order.entries()) {
    const m = new RegExp(`\\.pg-home \\.tc${i + 1}\\{left:([\\d.]+)px;top:([\\d.]+)px\\}`).exec(CSS);
    assert.ok(m, `site.css places no chip ${i + 1}`);
    const [x, y] = topOf(parts.get(name));
    assert.ok(Math.abs(+m[1] - (ox + (x - vx) * k)) < 0.6 && Math.abs(+m[2] - (oy + (y - vy) * k)) < 0.6,
      `chip ${i + 1} (${name}) stands at ${m[1]}, ${m[2]}; the top of ${name} is at ${(ox + (x - vx) * k).toFixed(1)}, ${(oy + (y - vy) * k).toFixed(1)}`);
  }
  assert.match(CSS, /\.pg-home \.tchip\{position:absolute;transform:translate\(-50%,calc\(-100% - 10px\)\)/);
  assert.match(CSS, /\.pg-home \.stage \.tchip::after\{[^}]*top:100%;[^}]*height:10px/);
});

test('the suite\'s soon badge stands above the desktop screen with its leader to the middle of the screen\'s top', () => {
  if (process.env.ART_LINKS_DIR) return;
  const [vx, vy, vw, vh] = viewBox('suite');
  const m = /\.art-soon\{--u:min\(100cqw \/ ([\d.]+),100cqh \/ ([\d.]+)\);position:absolute;left:calc\(50% \+ ([\d.]+) \* var\(--u\)\);top:calc\(50% - ([\d.]+) \* var\(--u\)\);transform:translate\(-50%,calc\(-100% - 12px - ([\d.]+) \* var\(--u\)\)\)\}/.exec(CSS);
  assert.ok(m, 'site.css places the badge another way');
  assert.equal(+m[1], vw);
  assert.equal(+m[2], vh);
  const screen = ofArt('suite').parts.get('screen');
  const [x, y] = topOf(screen);
  assert.ok(Math.abs(+m[3] - (x - (vx + vw / 2))) < 0.2 && Math.abs(-m[4] - (y - (vy + vh / 2))) < 0.2, `the badge stands at ${m[3]}, -${m[4]} from the middle; the screen's top is at ${(x - (vx + vw / 2)).toFixed(1)}, ${(y - (vy + vh / 2)).toFixed(1)}`);
  // the leader is long enough to clear the screen's highest corner
  const highest = Math.min(...screen.shapes.flat().map((p) => p[1]));
  assert.ok(Math.abs(+m[5] - (y - highest)) < 0.2, `the leader adds ${m[5]} units; the screen's back corner stands ${(y - highest).toFixed(1)} above its top's middle`);
  assert.match(CSS, new RegExp(`\\.art-soon::after\\{[^}]*height:calc\\(13px \\+ ${m[5]} \\* var\\(--u\\)\\)`));
});

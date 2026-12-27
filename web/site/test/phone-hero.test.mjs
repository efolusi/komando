// On a phone the hero's approval window stands in the stage's flow, under its top padding, and the drawing (.world)
// is placed absolutely from the stage's top: the padding must be at least the drawing's bottom, or the window covers
// parts of it (issue 175: the office padlock and the cache box at 390 px).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../assets/site.css', import.meta.url), 'utf8');

test('phone hero: the approval window starts below the drawing', () => {
  const phone = css.split('@media (max-width:760px){').find((block) => /\.pg-home \.stage \.world\{left:/.test(block));
  assert.ok(phone, 'the phone block of the hero stage');
  const pad = Number(/\.pg-home \.stage\{[^}]*padding:(\d+)px/.exec(phone)[1]);
  const world = /\.pg-home \.stage \.world\{[^}]*top:(\d+)(?:px)?[^}]*height:(\d+)px/.exec(phone);
  assert.ok(world, 'the drawing has a top and a height on a phone');
  assert.ok(pad >= Number(world[1]) + Number(world[2]), `padding ${pad} px, drawing ends at ${Number(world[1]) + Number(world[2])} px`);
});

/**
 * molique - checkbox and radio mark that pops in (since 1.8.4), in a real
 * browser.
 *
 * The tick and the radio dot are a ::before that scales from 0 to 1 with an
 * overshoot when the box is checked. What must hold: it looks exactly as
 * before at rest (same size, white on --primary); it is a TRANSITION, so a box
 * already checked at page load does not bounce; checking overshoots, while
 * unchecking only shrinks (the overshoot curve run backwards would flip the
 * tick); only transform moves; reduced motion = no movement.
 *
 * Needs Playwright, which is not a dependency of this repo: without it the test
 * skips. npm run test:form-check
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(process.env.MOLIQUE_TEST_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'));
const require = createRequire(import.meta.url);

let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  console.log('SKIP  Playwright is not installed');
  process.exit(0);
}

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '   ' + detail : ''));
};

const BODY = `<main style="padding:20px">
<label class="form-check"><input class="form-check-input" type="checkbox" id="pre" checked><span class="form-check-label">Checked at load</span></label>
<label class="form-check"><input class="form-check-input" type="checkbox" id="cb"><span class="form-check-label">Checkbox</span></label>
<label class="form-check"><input class="form-check-input" type="radio" name="r" id="r1" checked><span class="form-check-label">Radio 1</span></label>
<label class="form-check"><input class="form-check-input" type="radio" name="r" id="r2"><span class="form-check-label">Radio 2</span></label>
<label class="form-check" style="--form-check-size: 18px"><input class="form-check-input" type="checkbox" id="small" checked><span class="form-check-label">18px</span></label>
<label class="form-check"><input class="form-check-input" type="checkbox" id="dis" checked disabled><span class="form-check-label">Disabled</span></label>
</main>`;
const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<link rel="stylesheet" href="/css/molique-style.css"></head><body>${BODY}</body></html>`;

const browser = await chromium.launch();
const errors = [];

async function openPage(reducedMotion = 'no-preference') {
  const context = await browser.newContext({ viewport: { width: 500, height: 400 }, reducedMotion });
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/t.html') return route.fulfill({ contentType: 'text/html; charset=utf-8', body: PAGE });
    const file = path.join(ROOT, url.pathname);
    if (fs.existsSync(file)) return route.fulfill({ contentType: 'text/css; charset=utf-8', body: fs.readFileSync(file, 'utf8') });
    return route.fulfill({ status: 404, body: '' });
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('http://check.test/t.html', { waitUntil: 'load' });
  return page;
}

const before = (page, id) => page.evaluate((i) => {
  const cs = getComputedStyle(document.getElementById(i), '::before');
  const m = cs.transform === 'none' ? 1 : Number(cs.transform.match(/matrix\(([^,]+)/)[1]);
  return { scale: m, width: parseFloat(cs.width), height: parseFloat(cs.height), bg: cs.backgroundColor, prop: cs.transitionProperty, content: cs.content };
}, id);
// The running transitions on a box's ::before.
const transitions = (page, id) => page.evaluate((i) => document.getAnimations()
  .filter((a) => a.effect && a.effect.target === document.getElementById(i) && a.effect.pseudoElement === '::before')
  .map((a) => ({ prop: a.transitionProperty, dur: a.effect.getTiming().duration, easing: a.effect.getTiming().easing })), id);
// Scale of the mark at a fraction of its running transition (paused there).
const scaleAt = (page, id, fraction) => page.evaluate(([i, f]) => {
  const a = document.getAnimations().find((x) => x.effect && x.effect.target === document.getElementById(i) && x.effect.pseudoElement === '::before');
  if (!a) return null;
  a.pause();
  a.currentTime = a.effect.getTiming().duration * f;
  const t = getComputedStyle(document.getElementById(i), '::before').transform;
  return t === 'none' ? 1 : Number(t.match(/matrix\(([^,]+)/)[1]);
}, [id, fraction]);
async function pixel(page, id, fx, fy) {
  const r = await page.locator('#' + id).boundingBox();
  const shot = await page.screenshot({ clip: { x: r.x + r.width * fx, y: r.y + r.height * fy, width: 1, height: 1 } });
  return page.evaluate(async (b64) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = 1; c.height = 1; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, 1, 1).data; return `rgb(${d[0]}, ${d[1]}, ${d[2]})`;
  }, shot.toString('base64'));
}

// ----------------------------------------------------------- 1. at rest
{
  const page = await openPage();
  check('1.1 nothing moves at page load: a box checked in the HTML does not bounce', (await transitions(page, 'pre')).length === 0 && (await transitions(page, 'r1')).length === 0);
  const pre = await before(page, 'pre');
  const off = await before(page, 'cb');
  check('1.2 checked: the mark is at full size', pre.scale === 1, JSON.stringify(pre));
  check('1.3 unchecked: the mark is scaled to nothing', off.scale === 0, JSON.stringify(off));
  check('1.4 tick 14px in a 24px box (70% inside the 2px border, as the old image)', pre.width === 14 && pre.height === 14, JSON.stringify(pre));
  const r1 = await before(page, 'r1');
  check('1.5 radio dot 10px (half the inside, as the old image)', r1.width === 10 && r1.height === 10, JSON.stringify(r1));
  const small = await before(page, 'small');
  check('1.6 the mark follows --form-check-size (18px box: 9.8px tick)', Math.abs(small.width - 9.8) < 0.05, JSON.stringify(small));
  check('1.7 white mark', pre.bg === 'rgb(255, 255, 255)' && (await pixel(page, 'r1', 0.5, 0.5)) === 'rgb(255, 255, 255)');
  // The middle of the tick's long arm (12,10 in its 20 box) lands at 13.4,12
  // of the 24px box - where the old background image drew it. Antialiased
  // edges are never pure white, so "nearly white".
  const arm = await pixel(page, 'pre', 13.4 / 24, 12 / 24);
  check('1.8 the tick is drawn where the old one was (white on its long arm)', arm.match(/\d+/g).every((v) => Number(v) > 225), arm);
  const gap = await pixel(page, 'pre', 7 / 24, 7 / 24);
  check('1.8b ...and not as a white square (a missing mask): its corner stays blue', gap.match(/\d+/g).map(Number)[2] > 200 && gap.match(/\d+/g).map(Number)[0] < 150, gap);
  check('1.9 only transform is transitioned on the mark', pre.prop === 'transform', pre.prop);
  check('1.9b ...in both states (the unchecked one decides how it shrinks)', off.prop === 'transform', off.prop);
  check('1.10 a disabled checked box still shows its mark', (await before(page, 'dis')).scale === 1);

  // ------------------------------------------------------ 2. checking
  await page.click('#cb');
  let t = await transitions(page, 'cb');
  check('2.1 checking starts a transform transition on the mark', t.length === 1 && t[0].prop === 'transform', JSON.stringify(t));
  check('2.2 ...with the overshoot curve', t[0] && t[0].easing === 'cubic-bezier(0.34, 1.56, 0.64, 1)', JSON.stringify(t));
  const peak = await scaleAt(page, 'cb', 0.6);
  check('2.3 ...which goes past full size on the way (the pop)', peak > 1.02, String(peak));
  await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
  check('2.4 and ends at full size', (await before(page, 'cb')).scale === 1);

  // ---------------------------------------------------- 3. unchecking
  await page.click('#cb');
  t = await transitions(page, 'cb');
  check('3.1 unchecking: a shorter, plain shrink', t.length === 1 && t[0].easing === 'ease-in' && t[0].dur < 200, JSON.stringify(t));
  const samples = [];
  for (const f of [0.1, 0.3, 0.5, 0.7, 0.9]) samples.push(await scaleAt(page, 'cb', f));
  check('3.2 ...that never goes below zero (no flipped tick) nor above full size', samples.every((s) => s >= 0 && s <= 1), samples.join(' '));
  await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));

  // ---------------------------------------------------- 4. radio group
  await page.click('#r2');
  const r2t = await transitions(page, 'r2');
  const r1t = await transitions(page, 'r1');
  check('4.1 the newly picked radio pops in', r2t.length === 1 && r2t[0].easing.startsWith('cubic-bezier'), JSON.stringify(r2t));
  check('4.2 the one it replaced shrinks out', r1t.length === 1 && r1t[0].easing === 'ease-in', JSON.stringify(r1t));
  await page.context().close();
}

// ------------------------------------------------- 5. reduced motion
{
  const page = await openPage('reduce');
  await page.click('#cb');
  check('5.1 reduced motion: the mark appears without moving', (await transitions(page, 'cb')).length === 0 && (await before(page, 'cb')).scale === 1);
  await page.context().close();
}

check('no page errors', errors.length === 0, errors.join(' | '));
await browser.close();
console.log(failed ? `\n${failed} FAIL` : '\nall PASS');
process.exit(failed ? 1 : 0);

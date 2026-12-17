/**
 * molique - skeleton placeholders (.skeleton) in a real browser.
 *
 * Pure CSS; everything it promises is measured on live elements:
 *   - N lines take exactly the room of N lines of text (bars + margins), so
 *     swapping the placeholder for content does not move the page;
 *   - the last line is shorter only when there is more than one;
 *   - .w-* utilities still narrow a line (the component sets no width of its
 *     own - the layout layer would lose to it, silently);
 *   - .skeleton-block / .skeleton-circle sizes and tokens;
 *   - the shine really runs (its @keyframes exist) and, under
 *     prefers-reduced-motion, gives way to a breathing opacity.
 *
 * Needs Playwright, which is not a dependency of this repo: without it the
 * test skips. Install it elsewhere and point NODE_PATH at it.
 * npm run test:skeleton
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = process.env.MOLIQUE_TEST_ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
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
const near = (name, got, want, tol = 0.6) =>
  check(name, Math.abs(got - want) <= tol, `got ${Number(got).toFixed(2)} want ${Number(want).toFixed(2)}`);
const eq = (name, got, want) => check(name, got === want, `got ${JSON.stringify(got)} want ${JSON.stringify(want)}`);

const PAGE = `<!doctype html><html lang="pl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/molique-style.css"></head>
<body style="padding:24px">
<span id="probe" style="color:var(--text-main)">x</span>
<div id="box" style="width:400px; font-size:20px">
  <span class="skeleton" id="one"></span>
  <span class="skeleton" id="three" style="--skeleton-lines: 3"></span>
  <span class="skeleton" id="last" style="--skeleton-lines: 2; --skeleton-last-line: 30%"></span>
  <span class="skeleton" id="lh" style="--skeleton-lines: 2; --skeleton-line-height: 2em"></span>
  <span class="skeleton w-50" id="half"></span>
  <span class="skeleton skeleton-block" id="block"></span>
  <span class="skeleton skeleton-block" id="blockTall" style="--skeleton-height: 50px"></span>
  <div style="display:flex; width:200px" id="row">
    <span class="skeleton skeleton-circle" id="circle"></span>
    <span style="flex:1 0 400px">long sibling that wants all the room</span>
  </div>
  <span class="skeleton skeleton-circle" id="circleBig" style="--skeleton-size: 64px"></span>
  <!-- NEGATIVE CONTROL: a plain element, no class -->
  <span id="plain">plain</span>
</div>
</body></html>`;

const open = async (browser, opts = {}) => {
  const page = await browser.newPage({ viewport: { width: 900, height: 900 }, ...opts });
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.pathname === '/') return r.fulfill({ contentType: 'text/html; charset=utf-8', body: PAGE });
    const f = path.join(ROOT, u.pathname);
    if (fs.existsSync(f)) return r.fulfill({ contentType: 'text/css; charset=utf-8', body: fs.readFileSync(f) });
    return r.fulfill({ status: 404, body: '' });
  });
  await page.goto('http://molique.test/');
  return page;
};

const css = (page, id, props, pseudo = null) =>
  page.evaluate(
    ([i, ps, p]) => {
      const cs = getComputedStyle(document.getElementById(i), p);
      const out = {};
      for (const k of ps) out[k] = cs[k];
      return out;
    },
    [id, props, pseudo]
  );

// The room an element takes in the flow: its height plus both margins.
const room = (page, id) =>
  page.evaluate((i) => {
    const el = document.getElementById(i);
    const cs = getComputedStyle(el);
    return el.getBoundingClientRect().height + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom);
  }, id);
const width = (page, id) => page.evaluate((i) => document.getElementById(i).getBoundingClientRect().width, id);
const lastLayer = (maskSize) => maskSize.split(',')[1].trim().split(' ')[0];

const browser = await chromium.launch();
try {
  const page = await open(browser);
  // font-size 20px: bar 16px, line pitch 30px

  // 1. Room and bars
  near('one line takes the room of one line of text (1.5em)', await room(page, 'one'), 30);
  near('one line: the bar is 0.8em', (await page.evaluate(() => document.getElementById('one').getBoundingClientRect().height)), 16);
  near('three lines take the room of three lines', await room(page, 'three'), 90);
  near('--skeleton-line-height changes the pitch', await room(page, 'lh'), 80);
  eq('display: block (fills the line)', (await css(page, 'one', ['display'])).display, 'block');
  near('full width by default', await width(page, 'one'), 400);

  // 2. The last line
  eq('one line: the last (only) line is full width', lastLayer((await css(page, 'one', ['maskSize'])).maskSize), '100%');
  eq('three lines: the last line is 60%', lastLayer((await css(page, 'three', ['maskSize'])).maskSize), '60%');
  eq('--skeleton-last-line sets it', lastLayer((await css(page, 'last', ['maskSize'])).maskSize), '30%');

  // 3. Utilities still work (the component sets no width of its own)
  near('.w-50 narrows a line', await width(page, 'half'), 200);

  // 4. Shapes
  const block = await css(page, 'block', ['height', 'maskImage', 'backgroundImage', 'backgroundColor']);
  eq('.skeleton-block: 8rem by default', block.height, '128px');
  eq('.skeleton-block: no line mask', block.maskImage, 'none');
  check('.skeleton-block: solid colour, not stripes', block.backgroundImage === 'none' && block.backgroundColor !== 'rgba(0, 0, 0, 0)', JSON.stringify(block));
  eq('--skeleton-height', (await css(page, 'blockTall', ['height'])).height, '50px');
  const c = await page.evaluate(() => {
    const r = document.getElementById('circle').getBoundingClientRect();
    return { w: r.width, h: r.height, radius: getComputedStyle(document.getElementById('circle')).borderRadius };
  });
  near('.skeleton-circle: 2.5rem wide, even next to a greedy flex sibling', c.w, 40);
  near('.skeleton-circle: 2.5rem tall', c.h, 40);
  eq('.skeleton-circle: a circle', c.radius, '50%');
  near('--skeleton-size', await width(page, 'circleBig'), 64);

  // 5. Colour follows the text colour (both themes) - 10% of it
  const tone = await page.evaluate(() => {
    const t = getComputedStyle(document.getElementById('probe')).color;
    const b = getComputedStyle(document.getElementById('block')).backgroundColor;
    return { t, b };
  });
  check('default colour is the text colour at low alpha', /color\(srgb|rgba\(/.test(tone.b) && tone.b !== tone.t, JSON.stringify(tone));

  // 6. Shine
  const shine = await css(page, 'one', ['animationName', 'content'], '::after');
  eq('shine: ::after runs skeletonShine', shine.animationName, 'skeletonShine');
  const runs = await page.evaluate(() =>
    document.getAnimations().some((a) => a.animationName === 'skeletonShine' && a.effect?.target?.id === 'one')
  );
  check('shine: the keyframes exist (a running Animation object)', runs);
  const animated = await page.evaluate(() => {
    const a = document.getAnimations().find((x) => x.animationName === 'skeletonShine');
    const props = new Set();
    for (const k of a.effect.getKeyframes()) for (const p of Object.keys(k)) if (!['offset', 'computedOffset', 'easing', 'composite'].includes(p)) props.add(p);
    return [...props];
  });
  eq('shine: animates transform only (GPU rule)', animated.join(','), 'transform');
  eq('control: a plain element has no ::after', (await css(page, 'plain', ['content'], '::after')).content, 'none');
  eq('control: the element itself does not breathe without reduced motion', (await css(page, 'one', ['animationName'])).animationName, 'none');
  await page.close();

  // 7. Reduced motion
  const still = await open(browser, { reducedMotion: 'reduce' });
  eq('reduced motion: the shine is gone', (await css(still, 'one', ['display'], '::after')).display, 'none');
  eq('reduced motion: the placeholder breathes instead', (await css(still, 'one', ['animationName'])).animationName, 'skeletonBreathe');
  const breathes = await still.evaluate(() =>
    document.getAnimations().some((a) => a.animationName === 'skeletonBreathe')
  );
  check('reduced motion: skeletonBreathe keyframes exist', breathes);
  await still.close();
} catch (e) {
  failed++;
  console.log('FAIL  crashed: ' + (e && e.stack ? e.stack : e));
} finally {
  setTimeout(() => process.exit(failed ? 1 : 0), 3000);
  await browser.close();
  console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED');
  process.exit(failed ? 1 : 0);
}

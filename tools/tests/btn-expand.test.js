/**
 * molique - a button that unfolds into its text (.btn-expand, since 1.8.12).
 *
 * Folded only where there is a mouse, unfolded by the mouse or the keyboard,
 * open from the start on a phone - and the number is on the page all the time,
 * for a screen reader and without JavaScript (there is none here at all).
 *
 * Needs Playwright, which is not a dependency of this repo: without it the
 * test skips. npm run test:btn-expand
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
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (ok || !detail ? '' : '   ' + detail));
};
const eq = (name, got, want) => check(name, JSON.stringify(got) === JSON.stringify(want), `got ${JSON.stringify(got)} want ${JSON.stringify(want)}`);

const icon = '<svg class="icon" aria-hidden="true" viewBox="0 0 10 10"><path d="M0 0h10v10z"/></svg>';
const PAGE = `<!doctype html><html lang="pl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/molique-style.css"></head>
<body style="padding: 16px">
<button id="before">x</button>
<a class="btn btn-primary btn-expand" id="call" href="tel:+48600100200">${icon}<span>+48 600 100 200</span></a>
<button type="button" class="btn-outline-primary btn-expand" id="button">${icon}<span>Napisz do nas</span></button>
<a class="btn btn-primary btn-expand" id="big" href="#" style="--btn-expand-size: 60px">${icon}<span>Duży</span></a>
<div style="width: 200px"><a class="btn btn-primary btn-expand" id="long" href="#">${icon}<span>bardzo.dlugi.adres.biura.obslugi.klienta@firma.example</span></a></div>
<a class="btn btn-primary" id="normal" href="#">Zwykły</a>
</body></html>`;

const browser = await chromium.launch();
async function open(options = {}) {
  const p = await browser.newPage({ viewport: { width: 700, height: 500 }, ...options });
  p.setDefaultTimeout(5000);
  await p.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.pathname === '/') return r.fulfill({ contentType: 'text/html; charset=utf-8', body: PAGE });
    const f = path.join(ROOT, u.pathname);
    return fs.existsSync(f) ? r.fulfill({ contentType: f.endsWith('.css') ? 'text/css; charset=utf-8' : 'application/octet-stream', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' });
  });
  await p.goto('http://molique.test/');
  return p;
}
const box = (p, id) => p.evaluate((i) => {
  const el = document.getElementById(i);
  const b = el.getBoundingClientRect();
  const text = el.querySelector('span');
  const svg = el.querySelector('svg').getBoundingClientRect();
  const words = document.createRange();
  words.selectNodeContents(text);
  return { width: b.width, height: b.height, whole: text.clientWidth >= Math.floor(words.getBoundingClientRect().width), seen: text.clientWidth, off: Math.abs(svg.left + svg.width / 2 - (b.left + b.width / 2)), right: b.right };
}, id);
const settled = (p) => p.waitForTimeout(450);

try {
  const p = await open();
  for (const id of ['call', 'button']) {
    const folded = await box(p, id);
    check(`#${id}: folded to a square with the icon in the middle`, folded.seen === 0 && Math.abs(folded.width - folded.height) <= 2 && folded.height >= 44 && folded.off < 1, JSON.stringify(folded));
  }
  const big = await box(p, 'big');
  check('--btn-expand-size', Math.abs(big.width - 60) <= 2 && Math.abs(big.height - 60) <= 2, JSON.stringify(big));
  check('the number is there for a screen reader while folded', await p.getByRole('link', { name: '+48 600 100 200' }).count() === 1);

  await p.hover('#call');
  await p.waitForTimeout(100);
  const half = await box(p, 'call');
  await settled(p);
  const full = await box(p, 'call');
  check('the mouse unfolds it, the whole number shows', full.whole && full.width > 150, JSON.stringify(full));
  check('... smoothly', half.width > 50 && half.width < full.width - 5, `${half.width} of ${full.width}`);
  await p.hover('#normal');
  await settled(p);
  eq('... and folds it back', (await box(p, 'call')).seen, 0);

  await p.focus('#before');
  await p.keyboard.press('Tab');
  await settled(p);
  check('the keyboard unfolds it too', (await box(p, 'call')).whole);
  await p.hover('#long');
  await settled(p);
  const long = await box(p, 'long');
  check('a text longer than the place is shortened, not pushed out', long.width <= 200.5 && !long.whole, JSON.stringify(long));
  await p.close();

  const calm = await open({ reducedMotion: 'reduce' });
  await calm.hover('#call');
  await calm.waitForTimeout(40);
  check('reduced motion: open at once', (await box(calm, 'call')).whole);
  await calm.close();

  const phone = await open({ viewport: { width: 320, height: 700 }, hasTouch: true, isMobile: true });
  const open44 = await box(phone, 'call');
  check('a phone: the number is there from the start, 44px tall', open44.whole && open44.height >= 44, JSON.stringify(open44));
  check('... and nothing sticks out at 320px', await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await phone.close();
} catch (e) {
  failed++;
  console.log('FAIL  crashed: ' + (e && e.stack ? e.stack : e));
} finally {
  await browser.close();
  console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED');
  process.exit(failed ? 1 : 0);
}

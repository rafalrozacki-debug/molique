/**
 * molique - the toast stack (since 1.7.61), in a real browser.
 *
 * Toasts used to pile up as a column that could cover half the screen. Now
 * the newest is in front and older ones wait behind it as card edges. It is
 * a QUEUE: only the front toast counts down, and not while someone points at
 * it or has focus in it, so nothing expires unseen. data-toast-stack="off"
 * on <html> or <body> must give back the old column untouched.
 *
 * Measured on the compiled css/molique-style.css and the shipped
 * js/molique-script.js, with real timers (short durations).
 *
 * Needs Playwright, which is not a dependency of this repo: without it the test
 * skips. Install it elsewhere and point NODE_PATH at it. npm run test:toast-stack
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

const PAGE = (htmlAttrs = '') => `<!doctype html><html lang="en" ${htmlAttrs}><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/molique-style.css"></head>
<body><main class="container"><button id="other" type="button">Elsewhere</button></main>
<script src="/js/molique-script.js"></script></body></html>`;
const PAGES = { '/stack.html': PAGE(), '/off.html': PAGE('data-toast-stack="off"') };

const browser = await chromium.launch();
const errors = [];

async function openPage(file, width = 1280) {
  const context = await browser.newContext({ viewport: { width, height: 800 } });
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (PAGES[url.pathname]) return route.fulfill({ contentType: 'text/html; charset=utf-8', body: PAGES[url.pathname] });
    const file = path.join(ROOT, url.pathname);
    if (fs.existsSync(file)) {
      const type = file.endsWith('.css') ? 'text/css' : 'text/javascript';
      return route.fulfill({ contentType: type + '; charset=utf-8', body: fs.readFileSync(file, 'utf8') });
    }
    return route.fulfill({ status: 404, body: '' });
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('http://toast.test' + file, { waitUntil: 'load' });
  return page;
}

const show = (page, options) => page.evaluate((o) => window.MoliqueToast.show(o), options);
// Toasts of one container, newest first, with what the test needs to know.
const cards = (page, corner) =>
  page.evaluate((c) => {
    const box = document.querySelector('.toast-container.toast-' + c);
    if (!box) return null;
    let list = [...box.querySelectorAll(':scope > .toast:not(.is-closing)')];
    if (c.startsWith('bottom')) list = list.reverse();
    return {
      stacked: box.classList.contains('toast-stack'),
      items: list.map((t) => {
        const r = t.getBoundingClientRect();
        const cs = getComputedStyle(t);
        return {
          text: t.querySelector('span').textContent,
          front: t.classList.contains('is-front'),
          inert: t.inert,
          top: r.top, bottom: r.bottom, height: t.offsetHeight, width: t.offsetWidth,
          opacity: Number(cs.opacity),
          textOpacity: Number(getComputedStyle(t.firstElementChild).opacity),
          // a sticky toast (1.7.65) has no progress bar at all
          progress: t.querySelector('.toast-progress') ? getComputedStyle(t.querySelector('.toast-progress')).animationPlayState : 'none',
        };
      }),
    };
  }, corner);
const settle = (page, ms = 550) => page.waitForTimeout(ms);

try {
  /* ---------- 1. the stack ---------- */
  let page = await openPage('/stack.html');
  for (const m of ['First', 'Second', 'Third, a longer message that wraps onto a second line in the card', 'Fourth']) {
    await show(page, { message: m, duration: 60000 });
    await page.waitForTimeout(60);
  }
  await settle(page);
  let s = await cards(page, 'top-right');
  check('the stack is the default', s.stacked);
  check('newest in front, marked .is-front', s.items[0].text === 'Fourth' && s.items[0].front && s.items.filter((c) => c.front).length === 1);
  check('cards behind are inert (Tab cannot reach their close buttons)', !s.items[0].inert && s.items.slice(1).every((c) => c.inert));
  // A toast is as wide as its text (280-350 px): without this a longer
  // message behind stuck out sideways (seen on the first screenshot).
  check('cards behind take the width of the front card', s.items.slice(1).every((c) => c.width === s.items[0].width),
    s.items.map((c) => c.width).join(' '));
  check('cards behind take the height of the front card', s.items.slice(1).every((c) => c.height === s.items[0].height),
    s.items.map((c) => c.height).join(' '));
  const peek1 = s.items[1].bottom - s.items[0].bottom, peek2 = s.items[2].bottom - s.items[0].bottom;
  check('top corner: older cards peek out BELOW, 10 px per step', Math.abs(peek1 - 10) < 1.5 && Math.abs(peek2 - 20) < 1.5, peek1.toFixed(1) + ' / ' + peek2.toFixed(1));
  check('... and they are behind it: their top edge is lower', s.items[1].top > s.items[0].top);
  check('text of the cards behind is hidden', s.items[0].textOpacity === 1 && s.items.slice(1).every((c) => c.textOpacity === 0));
  check('the 4th card fades out (3 visible by default), the 3rd does not',
    s.items[3].opacity === 0 && s.items[2].opacity === 1, s.items.map((c) => c.opacity).join(' '));

  /* ---------- 2. a queue: only the front counts down ---------- */
  page = await openPage('/stack.html');
  await show(page, { message: 'A', duration: 900 });
  await show(page, { message: 'B', duration: 900 });
  await show(page, { message: 'C', duration: 900 });
  s = await cards(page, 'top-right');
  check('the front countdown runs, the ones behind are paused', s.items[0].progress === 'running' && s.items.slice(1).every((c) => c.progress === 'paused'),
    s.items.map((c) => c.progress).join(' '));
  await page.waitForTimeout(1300);
  s = await cards(page, 'top-right');
  check('after its time only the front one is gone, nothing behind expired unseen', s.items.map((c) => c.text).join('') === 'BA', s.items.map((c) => c.text).join(''));
  check('... the next came forward and counts down', s.items[0].front && s.items[0].progress === 'running' && !s.items[0].inert);
  await page.waitForTimeout(2300);
  check('... and the queue empties one by one', (await cards(page, 'top-right')) === null);

  /* ---------- 3. pause while pointed at or focused ---------- */
  page = await openPage('/stack.html');
  // Hover only after the entry animation: Playwright waits for a still target.
  await show(page, { message: 'Hover me', duration: 1500 });
  await settle(page, 450);
  await page.hover('.toast.is-front');
  await page.waitForTimeout(2000);
  s = await cards(page, 'top-right');
  check('pointing at the front toast stops its countdown', s && s.items.length === 1 && s.items[0].progress === 'paused');
  await page.mouse.move(5, 700);
  await page.waitForTimeout(1800);
  check('... leaving it resumes and the toast goes', (await cards(page, 'top-right')) === null);

  await show(page, { message: 'Focus me', duration: 1000 });
  await page.focus('.toast.is-front .toast-close');
  await page.waitForTimeout(1600);
  check('focus inside the toast stops the countdown too', (await cards(page, 'top-right'))?.items.length === 1);
  await page.focus('#other');
  await page.waitForTimeout(1600);
  check('... and focus leaving resumes it', (await cards(page, 'top-right')) === null);

  /* ---------- 4. closing the front ---------- */
  await show(page, { message: 'Old', duration: 60000 });
  await show(page, { message: 'New', duration: 60000 });
  await page.click('.toast.is-front .toast-close');
  await settle(page);
  s = await cards(page, 'top-right');
  check('closing the front brings the next one forward', s.items.length === 1 && s.items[0].text === 'Old' && s.items[0].front && s.items[0].textOpacity === 1);

  /* ---------- 5. bottom corner ---------- */
  await show(page, { message: 'One', position: 'bottom-center', duration: 60000 });
  await show(page, { message: 'Two', position: 'bottom-center', duration: 60000 });
  await settle(page);
  s = await cards(page, 'bottom-center');
  const up = s.items[0].top - s.items[1].top;
  check('bottom corner: newest in front, older peek out ABOVE', s.items[0].text === 'Two' && Math.abs(up - 10) < 1.5, up.toFixed(1));

  /* ---------- 6. phone ---------- */
  page = await openPage('/stack.html', 390);
  await show(page, { message: 'Phone one', duration: 60000 });
  await show(page, { message: 'Phone two', duration: 60000 });
  await settle(page);
  s = await cards(page, 'top-right');
  const box = await page.evaluate(() => document.querySelector('.toast-container').getBoundingClientRect().top);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check('phone: the stack stays at the top edge (the !important centring does not move it)', s.items[0].top - box < 40, (s.items[0].top - box).toFixed(1));
  check('phone: older card peeks below, no horizontal overflow', Math.abs(s.items[1].bottom - s.items[0].bottom - 10) < 1.5 && over <= 0);

  /* ---------- 7. switched off: the old column ---------- */
  page = await openPage('/off.html');
  await show(page, { message: 'Col A', duration: 900 });
  await show(page, { message: 'Col B', duration: 900 });
  await settle(page);
  s = await cards(page, 'top-right');
  check('data-toast-stack="off": no stack class', !s.stacked);
  check('... toasts sit in a column, not on top of each other', s.items[1].top >= s.items[0].bottom, s.items[0].bottom.toFixed(0) + ' / ' + s.items[1].top.toFixed(0));
  check('... nothing is inert or marked front', s.items.every((c) => !c.inert && !c.front));
  await page.waitForTimeout(900);
  check('... every toast counts down at once, as before', (await cards(page, 'top-right')) === null);

  /* ---------- 8. sticky (1.7.65): stays until closed ---------- */
  page = await openPage('/stack.html');
  await page.evaluate(() => { window.__h = window.MoliqueToast.show({ message: 'Sticky', duration: 300, sticky: true }); });
  await page.waitForTimeout(900);
  s = await cards(page, 'top-right');
  check('sticky: still there long after its duration', s && s.items.length === 1 && s.items[0].text === 'Sticky');
  check('sticky: no progress bar', s.items[0].progress === 'none');
  const handle = await page.evaluate(() => ({
    isToast: window.__h.element === document.querySelector('.toast.is-front'),
    hasClose: typeof window.__h.close === 'function',
  }));
  check('show() returns { element, close }', handle.isToast && handle.hasClose, JSON.stringify(handle));
  // Pointing at it and leaving must not start a countdown (runToast guard)
  await settle(page, 300);
  await page.hover('.toast.is-front');
  await page.mouse.move(5, 700);
  await page.waitForTimeout(700);
  check('sticky: hover and leave do not start a countdown', (await cards(page, 'top-right'))?.items.length === 1);
  // A new, ordinary toast goes in front, counts down, and the sticky one comes back
  await show(page, { message: 'Passing', duration: 700 });
  s = await cards(page, 'top-right');
  check('a newer toast goes in front of the sticky one and counts down', s.items[0].text === 'Passing' && s.items[0].progress === 'running' && s.items[1].text === 'Sticky');
  await page.waitForTimeout(1300);
  s = await cards(page, 'top-right');
  check('... after it goes, the sticky one is in front again and still not counting', s && s.items.length === 1 && s.items[0].front && s.items[0].text === 'Sticky');
  await page.evaluate(() => { window.__h.close(); window.__h.close(); });
  await settle(page);
  check('close() on the handle removes it (twice is harmless)', (await cards(page, 'top-right')) === null);

  // An older toast waiting behind a sticky one waits, it does not expire unseen
  await show(page, { message: 'Older', duration: 500 });
  await page.evaluate(() => { window.__h2 = window.MoliqueToast.show({ message: 'Sticky 2', sticky: true }); });
  await page.waitForTimeout(1000);
  s = await cards(page, 'top-right');
  check('an older toast behind a sticky one waits paused', s.items.length === 2 && s.items[1].text === 'Older' && s.items[1].progress === 'paused');
  await page.click('.toast.is-front .toast-close');
  // Move away: the older card slides in under the pointer, and pointing at a
  // toast pauses it - correct behaviour, not what this check is about.
  await page.mouse.move(5, 700);
  await page.waitForTimeout(1300);
  check('... and closing the sticky one lets it run out', (await cards(page, 'top-right')) === null);

  // The close button has a name in the page's language (read when the toast is made)
  const labels = await page.evaluate(() => {
    const out = {};
    for (const lang of ['en', 'pl', 'de']) {
      document.documentElement.lang = lang;
      const h = window.MoliqueToast.show({ message: lang, sticky: true });
      out[lang] = h.element.querySelector('.toast-close').getAttribute('aria-label');
      h.close();
    }
    document.documentElement.lang = 'en';
    return out;
  });
  check('close button aria-label follows <html lang>', labels.en === 'Close' && labels.pl === 'Zamknij' && labels.de === 'Schließen', JSON.stringify(labels));
  const plainLabel = await page.evaluate(() => {
    const h = window.MoliqueToast.show({ message: 'plain', duration: 60000 });
    const l = h.element.querySelector('.toast-close').getAttribute('aria-label');
    h.close();
    return l;
  });
  check('... on an ordinary toast too', plainLabel === 'Close');

  // Column mode: the sticky one stays while the others run out
  page = await openPage('/off.html');
  // a short duration on purpose: the sticky one must outlive it
  await page.evaluate(() => { window.__c = window.MoliqueToast.show({ message: 'Col sticky', sticky: true, duration: 300 }); });
  await show(page, { message: 'Col short', duration: 500 });
  await page.waitForTimeout(1200);
  s = await cards(page, 'top-right');
  check('column mode: the sticky toast stays, the ordinary one went', s && s.items.length === 1 && s.items[0].text === 'Col sticky' && s.items[0].progress === 'none');
  await page.evaluate(() => window.__c.close());
  await settle(page);
  check('column mode: close() on the handle removes it', (await cards(page, 'top-right')) === null);

  check('no page errors', errors.length === 0, errors.join(' | '));
} catch (err) {
  check('the run reached the end', false, err.message);
} finally {
  await Promise.race([browser.close(), new Promise((resolve) => setTimeout(resolve, 3000))]);
}

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);

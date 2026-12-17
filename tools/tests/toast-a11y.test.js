/**
 * molique - toasts for a screen reader and inside a modal (since 1.7.67),
 * in a real browser.
 *
 * Two faults, found together:
 * - a toast was silent for a screen reader: nothing on it was a live region;
 * - a toast shown while a modal <dialog> was open lived in <body>, which the
 *   modal makes inert. It was drawn on top of the modal, but a click on its
 *   close button went to the dialog and the accessibility tree did not have
 *   it at all, so a sticky toast in a modal could not be closed.
 * Now the message goes to a live region that exists before the text does, a
 * toast goes into the topmost open modal, and when that modal closes its
 * toasts move one floor down without restarting their animations.
 *
 * Measured on the compiled css/molique-style.css and the shipped
 * js/molique-script.js, with real timers (short durations), plus the
 * accessibility tree read over the DevTools protocol.
 *
 * Needs Playwright, which is not a dependency of this repo: without it the test
 * skips. Install it elsewhere and point NODE_PATH at it. npm run test:toast-a11y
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
<body><main class="container"><button id="open" type="button">Open</button></main>
<dialog class="modal-dialog" id="modal"><div class="card"><div class="card-body"><p>Window</p>
<button id="inside" type="button">Inside</button></div></div></dialog>
<script src="/js/molique-script.js"></script></body></html>`;
const PAGES = { '/stack.html': PAGE(), '/off.html': PAGE('data-toast-stack="off"') };

const browser = await chromium.launch();
const errors = [];

async function openPage(file, { clock = false } = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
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
  if (clock) await page.clock.install();
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('http://toast.test' + file, { waitUntil: 'load' });
  await page.waitForFunction(() => window.MoliqueToast);
  return page;
}

const show = (page, options) => page.evaluate((o) => { window.__last = window.MoliqueToast.show(o); }, options);
const region = (page, politeness, scope = 'body') =>
  page.evaluate(([p, s]) => {
    const host = s === 'body' ? document.body : document.getElementById(s);
    const r = [...host.children].find((el) => el.dataset.moliqueAnnounce === p);
    // A missing region is a plain FAIL further on, not a crash of the script.
    if (!r) return { missing: true, role: null, live: null, lines: [], width: -1 };
    return { role: r.getAttribute('role'), live: r.getAttribute('aria-live'), lines: [...r.children].map((l) => l.textContent), width: r.offsetWidth };
  }, [politeness, scope]);

// Every non-ignored node of the accessibility tree whose name contains `text`.
async function axHas(page, text) {
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  await cdp.detach();
  return nodes.some((n) => !n.ignored && n.name && String(n.name.value).includes(text));
}
// Is the element at the middle of `selector` the element itself?
const hits = (page, selector) =>
  page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === el;
  }, selector);
// A click that cannot land is a FAIL, not a crash (in the old code the dialog
// took every click meant for the toast).
const click = (page, selector) => page.click(selector, { timeout: 2000 }).then(() => true, () => false);

// ---------------------------------------------------------------- 1. announce
{
  const page = await openPage('/stack.html');
  const sync = await page.evaluate(() => {
    window.MoliqueToast.show({ message: 'Saved' });
    const r = [...document.body.children].find((el) => el.dataset.moliqueAnnounce === 'polite');
    return r ? r.textContent : null;
  });
  check('1.1 the polite region exists the moment show() returns', sync !== null);
  check('1.2 ...but is still empty: the text comes AFTER the region (a region born with its text is often not read)', sync === '');
  await page.waitForTimeout(350);
  const polite = await region(page, 'polite');
  check('1.3 the message reaches the polite region', polite && polite.lines.join('|') === 'Saved', JSON.stringify(polite));
  check('1.4 role="status" + aria-live="polite"', polite && polite.role === 'status' && polite.live === 'polite');
  check('1.5 the region is visually hidden (1px)', polite.width >= 0 && polite.width <= 1, polite && String(polite.width));
  check('1.6 only the message is announced - not the close button', polite && !/Close|×/.test(polite.lines.join(' ')));
  check('1.7 the visible toast is NOT a live region of its own (no double reading)',
    await page.evaluate(() => !document.querySelector('.toast[role], .toast[aria-live], .toast-container[aria-live], .toast-container[role]')));
  check('1.8 the region with the text is in the accessibility tree', await axHas(page, 'Saved'));

  await show(page, { message: 'Saved' });
  await page.waitForTimeout(350);
  const twice = await region(page, 'polite');
  check('1.9 the same message twice is announced twice', twice && twice.lines.filter((l) => l === 'Saved').length === 2, JSON.stringify(twice && twice.lines));

  await show(page, { message: 'Payment failed', type: 'danger' });
  await page.waitForTimeout(350);
  const assertive = await region(page, 'assertive');
  check('1.10 an error goes to the assertive region (role="alert")', assertive && assertive.role === 'alert' && assertive.live === 'assertive' && assertive.lines.includes('Payment failed'), JSON.stringify(assertive));
  check('1.11 ...and not to the polite one', !(await region(page, 'polite')).lines.includes('Payment failed'));

  await show(page, { message: 'Quietly', announce: false });
  await show(page, { message: 'Loudly', type: 'success', announce: 'assertive' });
  await show(page, { message: 'Softly', type: 'danger', announce: 'polite' });
  await show(page, { message: '<b>Bold</b> part', html: true });
  await page.waitForTimeout(350);
  const p2 = await region(page, 'polite');
  const a2 = await region(page, 'assertive');
  check('1.12 announce: false says nothing', !p2.lines.includes('Quietly') && !a2.lines.includes('Quietly'));
  check('1.13 announce: "assertive" overrides the type', a2.lines.includes('Loudly') && !p2.lines.includes('Loudly'));
  check('1.14 announce: "polite" overrides an error', p2.lines.includes('Softly') && !a2.lines.includes('Softly'));
  check('1.15 html: true is announced as text, without tags', p2.lines.includes('Bold part'), JSON.stringify(p2.lines));
  check('1.16 one polite and one assertive region, not one per toast',
    await page.evaluate(() => document.querySelectorAll('[data-molique-announce]').length === 2));
  await page.context().close();
}

// ------------------------------------------- 2. lines do not pile up for ever
{
  const page = await openPage('/stack.html', { clock: true });
  await show(page, { message: 'One' });
  await page.clock.runFor(400);
  check('2.1 the line is there after the delay', (await region(page, 'polite')).lines.includes('One'));
  await page.clock.runFor(7500);
  check('2.2 ...and gone a few seconds later (a region must not fill up)', (await region(page, 'polite')).lines.length === 0);
  await page.context().close();
}

// ------------------------------------------------------- 3. inside a modal
{
  const page = await openPage('/stack.html');
  await page.evaluate(() => document.getElementById('modal').showModal());
  await show(page, { message: 'In the modal', sticky: true });
  await page.waitForTimeout(450);
  check('3.1 with a modal open the container goes INTO the dialog',
    await page.evaluate(() => document.querySelector('.toast-container').parentElement.id === 'modal'));
  const box = await page.evaluate(() => {
    const r = document.querySelector('.toast').getBoundingClientRect();
    return { right: r.right, top: r.top };
  });
  check('3.2 ...and still sits in the corner of the VIEWPORT, not of the dialog', box.right > 1240 && box.top < 40, JSON.stringify(box));
  check('3.3 the close button is hit by a click (not inert)', await hits(page, '.toast-close'));
  check('3.4 the toast is in the accessibility tree', await axHas(page, 'In the modal'));
  const inModal = await region(page, 'polite', 'modal');
  check('3.5 the announcement is in a region inside the dialog', inModal && inModal.lines.includes('In the modal'), JSON.stringify(inModal));
  check('3.6a the click on "x" lands', await click(page, '.toast-close'));
  await page.waitForTimeout(500);
  check('3.6 clicking "x" closes the sticky toast', (await page.locator('.toast').count()) === 0);
  check('3.7 the modal is still open (the click did not go to the dialog)', await page.evaluate(() => document.getElementById('modal').open));
  check('3.8 an empty container goes away with its last toast', (await page.locator('.toast-container').count()) === 0);
  await page.context().close();
}

// ------------------------------------------------- 4. the modal closes
{
  const page = await openPage('/stack.html');
  await page.evaluate(() => document.getElementById('modal').showModal());
  await show(page, { message: 'Survivor', duration: 3000 });
  await page.waitForTimeout(1000);
  await page.evaluate(() => document.getElementById('modal').close());
  await page.waitForTimeout(50);
  const after = await page.evaluate(() => {
    const c = document.querySelector('.toast-container');
    const t = c && c.querySelector('.toast');
    const prog = t && t.querySelector('.toast-progress');
    const p = prog && prog.getAnimations()[0];
    return {
      parent: c && c.parentElement.tagName,
      open: c && c.matches(':popover-open'),
      progressTime: p ? p.currentTime : null,
      entering: t ? t.getAnimations().some((a) => a.animationName === 'toastEnter' && a.playState === 'running') : null,
      opacity: t ? Number(getComputedStyle(t).opacity) : null,
    };
  });
  check('4.1 when the modal closes the toast moves to <body>', after.parent === 'BODY', JSON.stringify(after));
  check('4.2 ...and is still shown (popover open)', after.open === true);
  check('4.3 the progress bar goes on where it was, not from full', after.progressTime !== null && after.progressTime > 800, String(after.progressTime));
  check('4.4 the toast does not jump in a second time', after.entering === false && after.opacity > 0.95, JSON.stringify(after));
  check('4.5 in <body> its close button is hit by a click', await hits(page, '.toast-close'));
  await page.waitForTimeout(2600);
  check('4.6 it still goes on time (3 s in total)', (await page.locator('.toast').count()) === 0);
  check('4.7 ...taking its container with it', (await page.locator('.toast-container').count()) === 0);
  await page.context().close();
}

// ----------------------------------- 5. merging with toasts already in <body>
{
  const page = await openPage('/stack.html');
  await show(page, { message: 'Older', sticky: true });
  await page.evaluate(() => document.getElementById('modal').showModal());
  await show(page, { message: 'Newer', sticky: true });
  await page.waitForTimeout(450);
  check('5.1 a toast from before the modal stays in <body>, the new one goes into the modal',
    await page.evaluate(() => document.querySelectorAll('.toast-container').length === 2));
  await page.evaluate(() => document.getElementById('modal').close());
  await page.waitForTimeout(100);
  const merged = await page.evaluate(() => {
    const boxes = [...document.querySelectorAll('.toast-container')];
    const toasts = boxes[0] ? [...boxes[0].querySelectorAll('.toast')] : [];
    return {
      boxes: boxes.length,
      parent: boxes[0] && boxes[0].parentElement.tagName,
      order: toasts.map((t) => t.querySelector('span').textContent),
      front: (toasts.find((t) => t.classList.contains('is-front')) || { textContent: '' }).querySelector('span')?.textContent,
    };
  });
  check('5.2 after closing: one container, in <body>', merged.boxes === 1 && merged.parent === 'BODY', JSON.stringify(merged));
  check('5.3 the newer toast is in front of the older one', merged.front === 'Newer' && merged.order[0] === 'Newer', JSON.stringify(merged));
  check('5.4a the click on the front "x" lands', await click(page, '.toast.is-front .toast-close'));
  await page.waitForTimeout(500);
  check('5.4 closing the front one brings the older one forward', await page.evaluate(() => document.querySelector('.toast.is-front span')?.textContent === 'Older'));
  await page.context().close();
}
{
  // The toast that came from the modal goes LAST: its own container is gone,
  // so the empty one it leaves behind is a different element.
  const page = await openPage('/stack.html');
  await page.evaluate(() => { window.__older = window.MoliqueToast.show({ message: 'Older', sticky: true }); });
  await page.evaluate(() => document.getElementById('modal').showModal());
  await show(page, { message: 'Newer', sticky: true });
  await page.waitForTimeout(450);
  await page.evaluate(() => document.getElementById('modal').close());
  await page.waitForTimeout(100);
  await page.evaluate(() => window.__older.close());
  await page.waitForTimeout(500);
  await click(page, '.toast.is-front .toast-close');
  await page.waitForTimeout(500);
  check('5.5 the merged container goes away with its last toast', (await page.locator('.toast-container').count()) === 0);
  await page.context().close();
}

// ------------------------------------------------ 6. the old column (off)
{
  const page = await openPage('/off.html');
  await page.evaluate(() => document.getElementById('modal').showModal());
  await show(page, { message: 'Column', sticky: true });
  await page.waitForTimeout(450);
  check('6.1 column mode: into the modal as well', await page.evaluate(() => document.querySelector('.toast-container').parentElement.id === 'modal'));
  check('6.2 column mode: clickable inside the modal', await hits(page, '.toast-close'));
  await page.evaluate(() => document.getElementById('modal').close());
  await page.waitForTimeout(100);
  check('6.3 column mode: moves to <body> when the modal closes',
    await page.evaluate(() => document.querySelector('.toast-container').parentElement === document.body));
  await page.evaluate(() => window.__last.close());
  await page.waitForTimeout(500);
  check('6.4 column mode: close() still works after the move', (await page.locator('.toast').count()) === 0);
  await page.context().close();
}

check('no page errors', errors.length === 0, errors.join(' | '));
await browser.close();
console.log(failed ? `\n${failed} FAIL` : '\nall PASS');
process.exit(failed ? 1 : 0);

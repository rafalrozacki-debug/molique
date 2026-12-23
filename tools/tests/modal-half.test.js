/**
 * molique - the half-screen panel (.modal-half, since 1.8.12) and closing a
 * modal by clicking outside it, in a real browser.
 *
 *   - size and place: half from the right, half from the bottom, almost whole
 *     on a phone, enough room on a tablet and in a low window;
 *   - a short and a long form: the header and the footer stay in sight, only
 *     the middle scrolls, with a form around the card, inside it or without;
 *   - it slides in and out, and does not with reduced motion;
 *   - the safety net (.is-fallback) still wins over it;
 *   - a click outside closes, a text selection that ends outside does not,
 *     nor does any click with closedby="closerequest".
 *
 * Needs Playwright, which is not a dependency of this repo: without it the
 * test skips. npm run test:modal-half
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

const field = (n) => `<input class="input" value="pole ${n}">`;
const LONG = Array.from({ length: 40 }, (_, i) => field(i)).join('');
const parts = (body) => ['<div class="card-header">Nagłówek</div>', `<div class="card-body">${body}</div>`, '<div class="card-footer"><button class="btn btn-primary">Zapisz</button></div>'];
const dialog = (id, cls, inner, attrs = '') => `<dialog id="${id}" class="modal-dialog ${cls}" ${attrs}>${inner}</dialog>`;
const card = (body) => `<div class="card">${parts(body).join('')}</div>`;

const PAGE = `<!doctype html><html lang="pl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/molique-style.css"></head>
<body><p style="height: 2000px">Strona</p>
${dialog('short', 'modal-half', card(field(1) + '<div class="card" id="nested">karta w treści</div>'))}
${dialog('shortAround', 'modal-half', `<form>${card(field(1))}</form>`)}
${dialog('long', 'modal-half', card(LONG))}
${dialog('around', 'modal-half', `<form>${card(LONG)}</form>`, 'closedby="closerequest"')}
${dialog('within', 'modal-half', `<div class="card">${parts(LONG)[0]}<form>${parts(LONG).slice(1).join('')}</form></div>`)}
${dialog('bottom', 'modal-half modal-half-bottom', card(LONG))}
${dialog('narrow', 'modal-half', card(field(1)), 'style="--modal-half-size: 70%"')}
${dialog('plain', '', card(field(1)))}
<script src="/js/molique-script.js?v=test"></script></body></html>`;

const browser = await chromium.launch();

async function open(options) {
  const page = await browser.newPage(options);
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.pathname === '/') return r.fulfill({ contentType: 'text/html; charset=utf-8', body: PAGE });
    const f = path.join(ROOT, u.pathname);
    if (fs.existsSync(f) && fs.statSync(f).isFile()) return r.fulfill({ contentType: `${f.endsWith('.js') ? 'text/javascript' : 'text/css'}; charset=utf-8`, body: fs.readFileSync(f) });
    return r.fulfill({ status: 404, body: '' });
  });
  await page.goto('http://molique.test/');
  return page;
}
const show = async (page, id) => {
  await page.evaluate((i) => { document.querySelectorAll('dialog[open]').forEach((d) => d.close()); document.getElementById(i).showModal(); }, id);
  await page.waitForTimeout(350);
};
const box = (page, selector) => page.evaluate((s) => {
  const r = document.querySelector(s).getBoundingClientRect();
  return [r.left, r.top, r.right, r.bottom].map(Math.round);
}, selector);
const isOpen = (page, id) => page.evaluate((i) => document.getElementById(i).open, id);
/** Header at the top, footer at the bottom of the panel, and the body scrolls on its own. */
const chain = (page, id) => page.evaluate((i) => {
  const d = document.getElementById(i);
  const [panel, head, body, foot] = [d, ...['.card-header', '.card-body', '.card-footer'].map((s) => d.querySelector(s))];
  body.scrollTop = 1e6;
  const at = (el) => el.getBoundingClientRect();
  return {
    head: Math.abs(at(head).top - at(panel).top) <= 2,
    foot: Math.abs(at(foot).bottom - at(panel).bottom) <= 2,
    scrolls: body.scrollTop > 0,
    lastSeen: at(body.lastElementChild).bottom <= at(foot).top + 1,
    inside: at(panel).bottom <= innerHeight + 1 && at(panel).top >= -1,
  };
}, id);
const whole = { head: true, foot: true, scrolls: true, lastSeen: true, inside: true };

try {
  const page = await open({ viewport: { width: 1400, height: 800 } });

  await show(page, 'short');
  eq('from the right: exactly half of the width, the whole height', await box(page, '#short'), [700, 0, 1400, 800]);
  eq('a short form: the card fills the panel, the footer is at the bottom', [await box(page, '#short > .card'), (await box(page, '#short .card-footer'))[3]], [[700, 0, 1400, 800], 800]);
  await show(page, 'shortAround');
  eq('... also with a form around the card', await box(page, '#shortAround .card'), [700, 0, 1400, 800]);
  await show(page, 'short');
  check('the page behind is dimmed, not blurred', await page.evaluate(() => getComputedStyle(document.getElementById('short'), '::backdrop').backdropFilter === 'none'));
  const radius = await page.evaluate(() => ['#short > .card', '#nested'].map((s) => { const c = getComputedStyle(document.querySelector(s)); return [c.borderTopRightRadius !== '0px', c.borderTopLeftRadius !== '0px', c.borderRightWidth !== '0px']; }));
  eq('straight at the edge of the screen, round inside; a card in the content is ordinary', radius, [[false, true, false], [true, true, true]]);
  for (const id of ['long', 'around', 'within']) {
    await show(page, id);
    eq(`a long form (${id}): only the middle scrolls`, await chain(page, id), whole);
  }
  await show(page, 'bottom');
  eq('from the bottom: the whole width, half of the height', await box(page, '#bottom'), [0, 400, 1400, 800]);
  eq('... only the middle scrolls', await chain(page, 'bottom'), whole);
  await show(page, 'narrow');
  eq('--modal-half-size', await box(page, '#narrow'), [420, 0, 1400, 800]);
  await show(page, 'plain');
  const plain = await box(page, '#plain');
  check('control: an ordinary modal is still in the middle', plain[0] === 400 && plain[2] === 1000 && plain[1] > 100, plain.join());

  /* Movement */
  const slides = (id) => page.evaluate(async (i) => {
    document.querySelectorAll('dialog[open]').forEach((d) => d.close());
    const d = document.getElementById(i);
    d.showModal();
    // eslint-disable-next-line no-unused-expressions
    d.offsetWidth;
    const props = d.getAnimations().map((a) => a.transitionProperty);
    d.getAnimations().forEach((a) => { a.pause(); a.currentTime = 0; });
    const from = new DOMMatrix(getComputedStyle(d).transform);
    const opacity = getComputedStyle(d).opacity;
    d.getAnimations().forEach((a) => a.finish());
    return { props: props.includes('transform'), x: Math.round(from.e), y: Math.round(from.f), opacity };
  }, id);
  eq('slides in from the right, visible from the first frame', await slides('short'), { props: true, x: 700, y: 0, opacity: '1' });
  eq('slides in from the bottom', await slides('bottom'), { props: true, x: 0, y: 400, opacity: '1' });

  /* Closing */
  await show(page, 'short');
  await page.mouse.click(200, 400);
  check('a click on the dimmed half closes', !(await isOpen(page, 'short')));
  for (const id of ['short', 'plain']) {
    await show(page, id);
    const input = await page.locator(`#${id} input`).boundingBox();
    await page.mouse.move(input.x + 60, input.y + 15);
    await page.mouse.down();
    await page.mouse.move(100, input.y + 15, { steps: 4 });
    await page.mouse.up();
    check(`selecting text and letting go outside leaves the window open (${id})`, await isOpen(page, id));
    await page.mouse.click(100, 700);
    check(`... and the next click outside closes it (${id})`, !(await isOpen(page, id)));
  }
  await show(page, 'around');
  await page.mouse.click(200, 400);
  check('closedby="closerequest": a click outside does not close', await isOpen(page, 'around'));
  await page.keyboard.press('Escape');
  check('... Esc does', !(await isOpen(page, 'around')));

  /* The safety net */
  await show(page, 'short');
  const net = await page.evaluate(() => {
    const d = document.getElementById('short');
    d.classList.add('is-fallback');
    const r = d.getBoundingClientRect();
    return { middle: Math.abs(r.left + r.width / 2 - innerWidth / 2) < 2, width: Math.round(r.width) };
  });
  eq('.is-fallback draws a plain window in the middle', net, { middle: true, width: 600 });
  await page.close();

  const low = await open({ viewport: { width: 1000, height: 460 } });
  await show(low, 'bottom');
  eq('a low window: the bottom panel takes what a form needs', await box(low, '#bottom'), [0, 460 - 384, 1000, 460]);
  await low.close();
  const tablet = await open({ viewport: { width: 800, height: 900 } });
  await show(tablet, 'short');
  eq('a tablet: 30rem, more than half', await box(tablet, '#short'), [320, 0, 800, 900]);
  await tablet.close();

  const phone = await open({ viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true });
  for (const id of ['long', 'bottom', 'around']) {
    await show(phone, id);
    eq(`a phone (${id}): from the bottom, almost the whole screen`, await box(phone, '#' + id), [0, 48, 390, 760]);
    eq(`... only the middle scrolls (${id})`, await chain(phone, id), whole);
  }
  await phone.close();

  const calm = await open({ viewport: { width: 1400, height: 800 }, reducedMotion: 'reduce' });
  const moved = await calm.evaluate(() => {
    const d = document.getElementById('short');
    d.showModal();
    return getComputedStyle(d).transform;
  });
  eq('reduced motion: it is simply there', moved, 'none');
  await calm.close();
} catch (e) {
  failed++;
  console.log('FAIL  crashed: ' + (e && e.stack ? e.stack : e));
} finally {
  setTimeout(() => process.exit(failed ? 1 : 0), 3000);
  await browser.close();
  console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED');
  process.exit(failed ? 1 : 0);
}

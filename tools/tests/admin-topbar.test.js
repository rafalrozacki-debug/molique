/**
 * molique - .admin-topbar, the bar above the whole admin panel (since 1.8.5),
 * in a real browser.
 *
 * What must hold: the bar spans every column; it sticks to the top while the
 * page scrolls, and the sidebar and the rail stick BELOW it, filling the rest
 * of the window (the offset is one variable the layout publishes); floating
 * mode keeps the same geometry with its padding and gap, and the strip above
 * the bar shows the page ground, not content scrolling past; a global navbar
 * above the layout pushes everything down; a layout WITHOUT the bar is
 * untouched; the sidebar toggle works from the bar and reads in its colours;
 * on a phone the bar stays on top and the sidebar is the bottom bar.
 *
 * Needs Playwright, which is not a dependency of this repo: without it the test
 * skips. npm run test:admin-topbar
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

const TOPBAR = `<header class="admin-topbar" id="bar">
  <button id="molique-sidebar-toggle" class="admin-nav-link" type="button" aria-label="Toggle sidebar">
    <span class="sidebar-toggle-icon"><span></span><span></span><span></span></span>
  </button>
  <a class="admin-topbar-brand" id="brand" href="#">Acme Panel</a>
  <form class="admin-topbar-search" id="search" role="search"><input class="input input-sm" type="search" aria-label="Search" placeholder="Search"></form>
  <div class="admin-topbar-actions" id="actions">
    <button class="btn-icon" type="button" aria-label="Notifications">N<span class="indicator indicator-danger" aria-hidden="true">3</span></button>
    <button class="btn-icon rounded-circle" type="button" aria-label="Account">A</button>
  </div>
</header>`;
const SIDEBAR = `<aside class="admin-sidebar" id="side"><nav class="admin-nav">
  ${Array.from({ length: 6 }, (_, i) => `<a class="admin-nav-link" href="#s${i}"><span class="nav-text">Section ${i}</span></a>`).join('')}
</nav></aside>`;
const MAIN = `<main class="admin-main" id="main">${'<p>Content line.</p>'.repeat(120)}</main>`;
const PAGES = {
  '/bar.html': `<div class="admin-layout" id="layout">${TOPBAR}${SIDEBAR}${MAIN}</div>`,
  '/float.html': `<div class="admin-layout admin-layout-floating" id="layout">${TOPBAR}${SIDEBAR}${MAIN}</div>`,
  '/rail.html': `<div class="admin-layout" id="layout">${TOPBAR}${SIDEBAR}<div class="admin-rail" id="rail"><p>Filters</p></div>${MAIN}</div>`,
  '/nobar.html': `<div class="admin-layout" id="layout">${SIDEBAR}${MAIN}</div>`,
  '/short.html': `<div class="admin-layout" id="layout">${TOPBAR}${SIDEBAR}<main class="admin-main" id="main"><p>One line.</p></main></div>`,
  '/navbar.html': `<nav class="navbar" id="nav"><div class="navbar-container"><a class="navbar-brand" href="#">Site</a></div></nav><div class="admin-layout" id="layout">${TOPBAR}${SIDEBAR}${MAIN}</div>`,
};
const wrap = (body) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/molique-style.css"><link rel="stylesheet" href="/css/molique-style-admin.css"></head>
<body>${body}<script src="/js/molique-script.js"></script></body></html>`;

const browser = await chromium.launch();
const errors = [];

async function openPage(file, width = 1280, height = 800) {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript(() => localStorage.clear());
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (PAGES[url.pathname]) return route.fulfill({ contentType: 'text/html; charset=utf-8', body: wrap(PAGES[url.pathname]) });
    const file = path.join(ROOT, url.pathname);
    if (fs.existsSync(file)) {
      const type = file.endsWith('.css') ? 'text/css' : 'text/javascript';
      return route.fulfill({ contentType: type + '; charset=utf-8', body: fs.readFileSync(file, 'utf8') });
    }
    return route.fulfill({ status: 404, body: '' });
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('http://admin.test' + file, { waitUntil: 'load' });
  await page.waitForTimeout(150);
  return page;
}
const rect = (page, id) => page.evaluate((i) => {
  const el = document.getElementById(i);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width), height: Math.round(r.height) };
}, id);
// behavior: 'instant' - html has scroll-behavior: smooth, and a measurement
// taken while the page is still gliding reads a state that is about to change.
const scroll = (page, y) => page.evaluate((v) => { window.scrollTo({ top: v, behavior: 'instant' }); }, y).then(() => page.waitForTimeout(100));
async function pixel(page, x, y) {
  const shot = await page.screenshot({ clip: { x, y, width: 1, height: 1 } });
  return page.evaluate(async (b64) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = 1; c.height = 1; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, 1, 1).data; return `rgb(${d[0]}, ${d[1]}, ${d[2]})`;
  }, shot.toString('base64'));
}
const bodyBg = (page) => page.evaluate(() => { const p = document.createElement('i'); p.style.color = 'var(--bg-body)'; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return c; });

// --------------------------------------------------------- 1. standard
{
  const page = await openPage('/bar.html');
  const layout = await rect(page, 'layout');
  let bar = await rect(page, 'bar');
  let side = await rect(page, 'side');
  const main = await rect(page, 'main');
  check('1.1 the bar spans every column', bar.left === layout.left && bar.right === layout.right, JSON.stringify({ bar, layout }));
  check('1.2 it is --admin-topbar-height tall (3.5rem = 56px)', bar.height === 56, String(bar.height));
  check('1.3 sidebar and content start under it', side.top === bar.bottom && main.top === bar.bottom, JSON.stringify({ side: side.top, main: main.top, bar: bar.bottom }));
  check('1.4 the sidebar fills the window under the bar', side.bottom === 800, JSON.stringify(side));
  await scroll(page, 2000);
  bar = await rect(page, 'bar');
  side = await rect(page, 'side');
  check('1.5 scrolled: the bar sticks to the top', bar.top === 0, JSON.stringify(bar));
  check('1.6 scrolled: the sidebar sticks UNDER it, down to the window bottom', side.top === 56 && side.bottom === 800, JSON.stringify(side));
  const z = await page.evaluate(() => [getComputedStyle(document.getElementById('bar')).zIndex, getComputedStyle(document.getElementById('side')).zIndex].map(Number));
  check('1.7 the bar is above the sidebar', z[0] > z[1], z.join(' > '));
  const search = await rect(page, 'search');
  const actions = await rect(page, 'actions');
  check('1.8 the actions sit at the end of the bar', bar.right - actions.right <= 16 && actions.left > search.right, JSON.stringify({ search, actions }));
  check('1.9 the search grows to a readable width (28rem = 448px)', search.width === 448, String(search.width));

  // the sidebar toggle in the bar
  const tg = await page.evaluate(() => {
    const t = document.getElementById('molique-sidebar-toggle');
    const p = document.createElement('i'); p.style.color = 'var(--text-main)'; document.body.append(p);
    const main = getComputedStyle(p).color; p.remove();
    return { w: Math.round(t.getBoundingClientRect().width), color: getComputedStyle(t).color, main };
  });
  check('1.10 the toggle in the bar is a 44px square, not a sidebar-wide row', tg.w === 44, String(tg.w));
  check('1.11 ...in the bar\'s text colour (not the light sidebar text)', tg.color === tg.main, JSON.stringify(tg));
  await page.click('#molique-sidebar-toggle');
  await page.waitForTimeout(400);
  check('1.12 ...and it still collapses the sidebar', await page.evaluate(() => document.getElementById('layout').classList.contains('sidebar-md')));
  await page.mouse.move(700, 500); // off the button: hover paints it on purpose
  await page.waitForTimeout(300);
  const btn = await page.evaluate(() => { const cs = getComputedStyle(document.getElementById('molique-sidebar-toggle')); return cs.backgroundColor + ' / ' + cs.borderTopStyle; });
  check('1.13 a <button class="admin-nav-link"> has no browser button look (grey face, outset border)', btn === 'rgba(0, 0, 0, 0) / none', btn);
  await page.context().close();
}

// --------------------------------------------------------- 2. floating
{
  const page = await openPage('/float.html');
  let bar = await rect(page, 'bar');
  const side0 = await rect(page, 'side');
  check('2.1 floating: the bar starts at the layout padding (24px)', bar.top === 24 && bar.left === 24, JSON.stringify(bar));
  check('2.2 floating: the sidebar starts one gap under the bar', side0.top === bar.bottom + 24, JSON.stringify({ side: side0.top, bar: bar.bottom }));
  await scroll(page, 2000);
  bar = await rect(page, 'bar');
  const side = await rect(page, 'side');
  check('2.3 floating, scrolled: the bar stays 24px from the top', bar.top === 24, JSON.stringify(bar));
  check('2.4 floating, scrolled: the sidebar under the bar and its gap, 24px off the bottom', side.top === 24 + 56 + 24 && side.bottom === 800 - 24, JSON.stringify(side));
  const strip = await pixel(page, 700, 10);
  const at = await page.evaluate(() => { const e = document.elementFromPoint(700, 10); return e && (e.id || e.tagName); });
  check('2.5 floating, scrolled: the strip above the bar shows the page ground, not passing content', strip === (await bodyBg(page)), strip + ' at ' + at);
  const under = await pixel(page, 700, 92);
  check('2.5b ...and so does the gap UNDER the bar', under === (await bodyBg(page)), under);
  const card = await page.evaluate(() => { const cs = getComputedStyle(document.getElementById('bar')); return { r: parseFloat(cs.borderTopLeftRadius), sh: cs.boxShadow }; });
  check('2.6 floating: the bar is a card (radius, shadow)', card.r > 0 && card.sh !== 'none', JSON.stringify(card));
  await page.context().close();
}

// ------------------------------------------- 3. rail, navbar, no bar
{
  const page = await openPage('/rail.html');
  await scroll(page, 2000);
  const rail = await rect(page, 'rail');
  check('3.1 the rail also sticks under the bar', rail.top === 56 && rail.bottom === 800, JSON.stringify(rail));
  await page.context().close();
}
{
  const page = await openPage('/navbar.html');
  // The framework offsets by the --navbar-h TOKEN (the existing sidebar rule
  // does the same), not by the navbar's measured height.
  const navH = await page.evaluate(() => { const p = document.createElement('div'); p.style.height = 'var(--navbar-h)'; document.body.append(p); const h = Math.round(p.getBoundingClientRect().height); p.remove(); return h; });
  await scroll(page, 2000);
  const bar = await rect(page, 'bar');
  const side = await rect(page, 'side');
  check('3.2 with a navbar above: the sidebar sticks under the navbar height plus the bar', side.top === navH + 56, JSON.stringify({ navH, side: side.top, bar: bar.top }));
  check('3.3 ...and the bar sticks under the navbar height', bar.top === navH, JSON.stringify(bar));
  await page.context().close();
}
{
  const page = await openPage('/nobar.html');
  await scroll(page, 2000);
  const side = await rect(page, 'side');
  const rows = await page.evaluate(() => getComputedStyle(document.getElementById('layout')).gridTemplateRows.split(' ').length);
  check('3.4 a layout WITHOUT the bar: the sidebar sticks at the top as before', side.top === 0 && side.bottom === 800, JSON.stringify(side));
  check('3.5 ...and the grid keeps a single row', rows === 1, String(rows));
  await page.context().close();
}

{
  // A page shorter than the window: the layout's min-height leaves free
  // space, and with two automatic rows it would be shared out, opening a
  // hole between the bar and everything under it.
  const page = await openPage('/short.html');
  const bar = await rect(page, 'bar');
  const side = await rect(page, 'side');
  const main = await rect(page, 'main');
  check('3.6 a short page: no hole under the bar, the content row takes the free space', side.top === bar.bottom && main.top === bar.bottom && main.bottom === 800, JSON.stringify({ bar: bar.bottom, side: side.top, main }));
  await page.context().close();
}
{
  // On a phone the sidebar is fixed (out of the grid), so nothing else fills
  // the window: this is where the two automatic rows would split the space.
  const page = await openPage('/short.html', 390, 800);
  const bar = await rect(page, 'bar');
  const main = await rect(page, 'main');
  check('3.7 a short page on a phone: the content starts right under the bar', main.top === bar.bottom && bar.height === 56, JSON.stringify({ bar, main }));
}

// ------------------------------------------------------------ 4. phone
{
  const page = await openPage('/bar.html', 390, 800);
  await scroll(page, 1500);
  const bar = await rect(page, 'bar');
  const side = await rect(page, 'side');
  const actions = await rect(page, 'actions');
  check('4.1 phone: the bar stays on top, edge to edge', bar.top === 0 && bar.left === 0 && bar.right === 390, JSON.stringify(bar));
  check('4.2 phone: the sidebar is the bottom bar', side.bottom === 800 && side.top > 600, JSON.stringify(side));
  check('4.3 phone: the actions still fit (the search gives way)', actions.right <= 390, JSON.stringify(actions));
  check('4.4 phone: no sidebar toggle in the bar (nothing to resize there)', await page.evaluate(() => getComputedStyle(document.getElementById('molique-sidebar-toggle')).display === 'none'));
  const brand = await rect(page, 'brand');
  check('4.5 phone: the brand is not squeezed into wrapping', brand.height <= 56, JSON.stringify(brand));
  await page.context().close();
}

check('no page errors', errors.length === 0, errors.join(' | '));
await browser.close();
console.log(failed ? `\n${failed} FAIL` : '\nall PASS');
process.exit(failed ? 1 : 0);

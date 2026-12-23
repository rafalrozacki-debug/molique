/**
 * molique - component behaviour that only a real layout engine can show.
 *
 * Each check reproduces a symptom reported from production: a divider after the
 * last visible button, a menu taller than the screen, a pill claiming the width
 * of the row, a badge with no background. Sass compiles all of these without a
 * word and the console stays clean, so they are measured, not read from the CSS.
 *
 * Needs Playwright, which is not a dependency of this repo: without it the test
 * skips. Install it elsewhere and point NODE_PATH at it. npm run test:components
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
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

const CSS = ['molique-style.css', 'molique-style-admin.css', 'molique-style-shop.css']
  .map((file) => fs.readFileSync(path.join(process.env.MOLIQUE_TEST_CSS_DIR || path.join(ROOT, 'css'), file), 'utf8'))
  .join('\n');

const items = (n) => '<a class="dropdown-item" href="#">Item</a>'.repeat(n);
const tile = (attrs, content = 'Tile') =>
  `<label class="selection-tile"><input type="radio" name="t" ${attrs}><div class="tile-content p-3">${content}</div></label>`;

const PAGE = `<!doctype html><html lang="en"><head><style>${CSS}</style></head><body style="margin:0;padding:0 200px">
<div id="row" class="d-flex gap-3" style="width:700px">
  <div id="switcher" class="tabs tabs-pill" style="--tab-count:2">
    <input class="tab-input" type="radio" name="a" id="a1" checked><input class="tab-input" type="radio" name="a" id="a2">
    <div class="tabs-header"><span class="tabs-pill-indicator"></span><label class="tab-label" for="a1">List</label><label class="tab-label" for="a2">Calendar</label></div>
  </div>
  <button class="btn-primary">Add</button>
</div>
<div id="with-panels" class="tabs tabs-pill" style="--tab-count:2;width:700px">
  <input class="tab-input" type="radio" name="b" id="b1" checked><input class="tab-input" type="radio" name="b" id="b2">
  <div class="tabs-header"><span class="tabs-pill-indicator"></span><label class="tab-label" for="b1">One</label><label class="tab-label" for="b2">Two</label></div>
  <div class="tabs-content"><div class="tab-pane">Panel</div><div class="tab-pane">Panel</div></div>
</div>

<div class="btn-action-group with-dividers">
  <button id="first" class="btn-action">A</button>
  <button id="last-visible" class="btn-action" popovertarget="group-menu">B</button>
  <div id="group-menu" class="dropdown-menu" popover>${items(2)}</div>
</div>
<div class="btn-action-group with-dividers">
  <button id="plain-first" class="btn-action">A</button>
  <button id="plain-last" class="btn-action">B</button>
</div>
<div class="btn-action-group with-dividers">
  <button id="two-menus" class="btn-action" popovertarget="m1">A</button>
  <div id="m1" class="dropdown-menu" popover>${items(1)}</div>
  <button id="two-menus-last" class="btn-action" popovertarget="m2">B</button>
  <div id="m2" class="dropdown-menu" popover>${items(1)}</div>
</div>

<span id="bare" class="badge">3</span>
<span id="on-utility" class="badge bg-success">3</span>
<span id="light" class="badge badge-light">3</span>
<span id="variant" class="badge badge-danger">3</span>

<button id="long-trigger" popovertarget="long-menu">Open</button>
<div id="long-menu" class="dropdown-menu" popover>${items(60)}</div>
<button id="short-trigger" popovertarget="short-menu">Open</button>
<div id="short-menu" class="dropdown-menu" popover><div id="menu-header" class="dropdown-header">Move to</div><a id="menu-item" class="dropdown-item" href="#">Item</a></div>

<span id="tip" class="tooltip-element tooltip-element-start" data-tooltip="A long sentence explaining why this field is locked">?</span>
<span id="tip-center" class="tooltip-element" data-tooltip="Centred">?</span>

<div id="tiles" style="width:300px">
  ${tile('id="tile-plain"')}
  ${tile('id="tile-disabled" disabled')}
  ${tile('id="tile-disabled-checked" disabled checked')}
  <fieldset disabled style="border:0;padding:0;margin:0">${tile('id="tile-in-fieldset"')}</fieldset>
</div>

<div id="nowrap" class="text-nowrap" style="width:30px">one two three</div>
<div class="card" style="width:400px"><div id="card-row" class="card-body flex-row"><span>a</span><span>b</span></div></div>
<div id="card-md-row" class="card flex-column flex-md-row" style="width:400px"><span>a</span><span>b</span></div>
<div id="row-then-column" class="d-flex flex-row flex-md-column"><span>a</span><span>b</span></div>
<div class="d-flex" style="width:100px"><span id="no-shrink" class="flex-shrink-0" style="width:150px">a</span><span>some text that needs the room</span></div>

<label class="form-switch"><input id="sw" type="checkbox" class="form-switch-input"><span class="form-switch-label">Timed</span></label>
<div id="opens" class="grid-expand"><div class="grid-expand-inner"><p>Hours</p></div></div>
<div id="closes" class="grid-expand grid-expand-unchecked"><div class="grid-expand-inner"><p>All day</p></div></div>
<div id="grid-2-4" class="grid-cols-2 grid-md-cols-4 gap-2"><i>a</i><i>b</i></div>
<div id="grid-reversed" class="grid-md-cols-4 grid-cols-2 gap-2"><i>a</i><i>b</i></div>
<div id="grid-alone" class="grid-md-cols-4 gap-2"><i>a</i><i>b</i></div>
<div id="grid-1-3" class="grid-cols-1 grid-md-cols-3 gap-2"><i>a</i><i>b</i></div>
<div id="grid-2-lg" class="grid-cols-2 grid-lg-cols-4 gap-2"><i>a</i><i>b</i></div>
<div id="grid-md-lg" class="grid-md-cols-2 grid-lg-cols-4 gap-2"><i>a</i><i>b</i></div>
<section><div id="no-switch" class="grid-expand grid-expand-unchecked"><div class="grid-expand-inner"><p>Open</p></div></div></section>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
const style = (sel, prop, pseudo) =>
  page.evaluate(([s, p, ps]) => getComputedStyle(document.querySelector(s), ps || null)[p], [sel, prop, pseudo]);
const rect = (sel) =>
  page.evaluate((s) => {
    const r = document.querySelector(s).getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
  }, sel);
// A pseudo-element with no content reports a display of its own, so both count.
const dividerShown = async (sel) =>
  (await style(sel, 'display', '::after')) !== 'none' && !['none', 'normal'].includes(await style(sel, 'content', '::after'));

try {
  await page.setContent(PAGE);

  /* ---------- fixed grids: how many columns at which width ---------- */
  // The default of a responsive grid is one column below its breakpoint, and that
  // rule used to win over .grid-cols-* next to it, so the phone layout someone
  // asked for was silently dropped. It must lose to it and still lose to the
  // media queries: both directions are checked, the second is the easy one to break.
  const columns = (sel) =>
    page.evaluate((s) => getComputedStyle(document.querySelector(s)).gridTemplateColumns.split(' ').length, sel);
  const GRIDS = [
    ['#grid-2-4', 'grid-cols-2 grid-md-cols-4', [2, 4, 4]],
    ['#grid-reversed', 'the same in the other order', [2, 4, 4]],
    ['#grid-alone', 'grid-md-cols-4 alone', [1, 4, 4]],
    ['#grid-1-3', 'grid-cols-1 grid-md-cols-3', [1, 3, 3]],
    ['#grid-2-lg', 'grid-cols-2 grid-lg-cols-4', [2, 2, 4]],
    ['#grid-md-lg', 'grid-md-cols-2 grid-lg-cols-4', [1, 2, 4]],
  ];
  for (const [width, index, label] of [[390, 0, 'phone'], [800, 1, 'tablet'], [1200, 2, 'desktop']]) {
    await page.setViewportSize({ width, height: 800 });
    for (const [sel, name, expected] of GRIDS) {
      const got = await columns(sel);
      check(`grid on a ${label}: ${name} has ${expected[index]} column(s)`, got === expected[index], String(got));
    }
  }
  await page.setViewportSize({ width: 390, height: 800 });
  check('a responsive grid alone is a grid on a phone, so gap works', (await style('#grid-alone', 'display')) === 'grid');
  await page.setViewportSize({ width: 1200, height: 800 });

  /* ---------- tabs ---------- */
  const row = await rect('#switcher');
  const pill = await rect('#switcher .tabs-header');
  check('a pill with no panels is as wide as the pill it draws', Math.abs(row.width - pill.width) < 2, `${Math.round(row.width)} vs ${Math.round(pill.width)}`);
  check('a pill with panels keeps the full width for them', (await rect('#with-panels')).width === 700, String((await rect('#with-panels')).width));

  /* ---------- dividers ---------- */
  check('dividers: the button before a menu shows none', !(await dividerShown('#last-visible')));
  check('dividers: the button after it keeps its own', await dividerShown('#first'));
  check('dividers: a plain group still drops only the last one', (await dividerShown('#plain-first')) && !(await dividerShown('#plain-last')));
  check('dividers: a menu between two buttons does not remove the divider', await dividerShown('#two-menus'));
  check('dividers: nor does a menu at the end leave one', !(await dividerShown('#two-menus-last')));
  check('dividers: the menu itself takes no divider', !(await dividerShown('#group-menu')));

  /* ---------- badge ---------- */
  const noColour = 'rgba(0, 0, 0, 0)';
  const secondary = await page.evaluate(() => {
    const el = document.createElement('span');
    el.className = 'badge badge-secondary';
    document.body.appendChild(el);
    const bg = getComputedStyle(el).backgroundColor;
    el.remove();
    return bg;
  });
  check('a badge with no variant has a background', (await style('#bare', 'backgroundColor')) === secondary, await style('#bare', 'backgroundColor'));
  check('a background utility still beats it', ![noColour, secondary].includes(await style('#on-utility', 'backgroundColor')));
  check('a variant still beats it', (await style('#variant', 'backgroundColor')) !== secondary);
  const lightBadge = await page.evaluate(() => {
    const cs = getComputedStyle(document.querySelector('#light'));
    return { bg: cs.backgroundColor, fg: cs.color };
  });
  check('.badge-light is dark text on a light background', lightBadge.bg !== noColour && lightBadge.bg !== lightBadge.fg, JSON.stringify(lightBadge));

  /* ---------- dropdown ---------- */
  await page.click('#long-trigger');
  const menu = await rect('#long-menu');
  check('a long menu stays inside the screen', menu.top >= 0 && menu.bottom <= 800 && menu.height > 100, `${Math.round(menu.top)}-${Math.round(menu.bottom)}`);
  const lastItem = await page.evaluate(() => {
    const m = document.querySelector('#long-menu');
    m.scrollTop = m.scrollHeight;
    const r = m.lastElementChild.getBoundingClientRect();
    return document.elementFromPoint(r.left + 4, r.top + 4) === m.lastElementChild;
  });
  check('its last item can be reached and clicked', lastItem);
  await page.keyboard.press('Escape');

  await page.click('#short-trigger');
  const headerText = await page.evaluate(() => {
    const padding = (s) => parseFloat(getComputedStyle(document.querySelector(s)).paddingLeft);
    return [padding('#menu-header'), padding('#menu-item')];
  });
  check('.dropdown-header lines up with the items', headerText[0] === headerText[1], headerText.join(' / '));
  check('a short menu is not stretched', (await rect('#short-menu')).height < 120, String((await rect('#short-menu')).height));
  await page.keyboard.press('Escape');

  /* ---------- tooltip ---------- */
  await page.hover('#tip');
  await page.waitForTimeout(350);
  const tipLeft = await page.evaluate(() => {
    const trigger = document.querySelector('#tip');
    const cs = getComputedStyle(trigger, '::after');
    const box = new DOMMatrix(cs.transform);
    return trigger.getBoundingClientRect().left + parseFloat(cs.left) + box.m41 - trigger.getBoundingClientRect().left;
  });
  check('.tooltip-element-start opens from the left edge of its trigger', Math.abs(tipLeft) < 1, String(tipLeft));
  await page.mouse.move(0, 0);

  /* ---------- selection tile ---------- */
  const opacity = (id) => page.evaluate((i) => getComputedStyle(document.getElementById(i).nextElementSibling).opacity, id);
  const cursor = (id) => page.evaluate((i) => getComputedStyle(document.getElementById(i).closest('.selection-tile')).cursor, id);
  check('a tile has a border without the .border class', (await page.evaluate(() => parseFloat(getComputedStyle(document.getElementById('tile-plain').nextElementSibling).borderTopWidth))) === 1);
  check('an enabled tile is not dimmed', (await opacity('tile-plain')) === '1' && (await cursor('tile-plain')) === 'pointer');
  check('a disabled tile is dimmed', (await opacity('tile-disabled')) === '0.5' && (await cursor('tile-disabled')) === 'not-allowed');
  check('a tile in <fieldset disabled> is dimmed too', (await opacity('tile-in-fieldset')) === '0.5');
  check('a disabled but chosen tile stays readable as chosen', (await opacity('tile-disabled-checked')) === '1');

  /* ---------- utilities ---------- */
  check('.text-nowrap keeps text on one line', (await rect('#nowrap')).height < 30, String((await rect('#nowrap')).height));
  check('.flex-row beats .card-body', (await style('#card-row', 'flexDirection')) === 'row');
  check('.flex-md-row beats .card from md up', (await style('#card-md-row', 'flexDirection')) === 'row');
  check('.flex-md-column beats .flex-row from md up', (await style('#row-then-column', 'flexDirection')) === 'column');
  check('.flex-shrink-0 keeps its width', (await rect('#no-shrink')).width === 150, String((await rect('#no-shrink')).width));

  /* ---------- grid-expand ---------- */
  const open = async (sel) => (await rect(sel)).height > 5;
  await page.addStyleTag({ content: '.grid-expand { transition: none !important; }' });
  check('switch off: the unchecked panel is open', (await open('#closes')) && !(await open('#opens')));
  await page.check('#sw', { force: true });
  check('switch on: the panels trade places', !(await open('#closes')) && (await open('#opens')));
  check('with no switch before it the panel stays open', await open('#no-switch'));

  /* ---------- admin ---------- */
  await page.setContent(`<!doctype html><html><head><style>${CSS}</style></head><body><div class="admin-layout"><main id="main" class="admin-main">x</main></div></body></html>`);
  const padding = () => style('#main', 'paddingLeft');
  check('.admin-main keeps 32 px on a desktop', (await padding()) === '32px', await padding());
  await page.setViewportSize({ width: 390, height: 800 });
  check('.admin-main gives the width back on a phone', parseFloat(await padding()) <= 16, await padding());
  check('... and keeps the room above the mobile nav', parseFloat(await style('#main', 'paddingBottom')) >= 80, await style('#main', 'paddingBottom'));

  /* ---------- the Bottom Nav is the sidebar only ---------- */
  // On a phone the sidebar's nav becomes the bottom bar: a row of tiles with
  // small labels. Those rules caught every .admin-nav, so the nav in .admin-rail,
  // which stacks above the content there, turned into the same tiles. Still at 390 px.
  const navList = (id) => `<ul id="${id}" class="admin-nav"><li><a href="#" class="admin-nav-link is-active"><i>*</i><span class="nav-text">General settings</span></a></li>`
    + `<li class="admin-nav-divider"></li><li><a href="#" class="admin-nav-link"><i>*</i><span class="nav-text">Users and roles</span></a></li></ul>`;
  await page.setContent(`<!doctype html><html><head><style>${CSS}</style></head><body><div class="admin-layout">`
    + `<aside class="admin-sidebar">${navList('side')}<ul id="side-bottom" class="admin-nav admin-nav-bottom"><li><a href="#" class="admin-nav-link">Log out</a></li></ul></aside>`
    + `<aside class="admin-rail">${navList('rail')}</aside><main class="admin-main">x</main></div></body></html>`);
  check('phone: the sidebar nav is still the bottom bar', (await style('#side', 'flexDirection')) === 'row' && (await style('#side .admin-nav-link', 'flexDirection')) === 'column');
  check('phone: the bottom bar still drops its divider and lower section', (await style('#side .admin-nav-divider', 'display')) === 'none' && (await style('#side-bottom', 'display')) === 'none');
  check('phone: the rail nav keeps its list', (await style('#rail', 'flexDirection')) === 'column', await style('#rail', 'flexDirection'));
  check('phone: a rail link keeps its icon beside the label', (await style('#rail .admin-nav-link', 'flexDirection')) === 'row', await style('#rail .admin-nav-link', 'flexDirection'));
  check('phone: a rail label keeps its size', parseFloat(await style('#rail .nav-text', 'fontSize')) >= 13, await style('#rail .nav-text', 'fontSize'));
  check('phone: the rail keeps its divider', (await style('#rail .admin-nav-divider', 'display')) !== 'none');
  check('phone: the active rail item keeps its background', (await style('#rail .is-active', 'backgroundColor')) !== noColour);
  await page.setViewportSize({ width: 1200, height: 800 });

  /* ---------- progress dots sit between the buttons ---------- */
  // The nav group has margin-left: auto, which takes all the free space before
  // space-between can share it, so the dots sat right next to "Skip".
  const dots = (cls, dot) => `<div class="${cls}-dots">${`<button type="button" class="${dot}"></button>`.repeat(3)}</div>`;
  await page.setContent(`<!doctype html><html><head><style>${CSS}</style></head><body>`
    + `<div style="width:440px"><div class="onboarding-footer"><button type="button" class="onboarding-skip">Skip</button>${dots('onboarding', 'onboarding-dot')}`
    + `<div class="onboarding-nav"><button type="button" class="onboarding-next">Next</button></div></div></div>`
    + `<div style="width:300px"><div class="tour-tooltip-footer"><button type="button" class="tour-skip">Skip</button>${dots('tour', 'tour-dot')}`
    + `<div class="tour-nav"><button type="button" class="tour-next">Next</button></div></div></div></body></html>`);
  for (const [name, prefix, nav] of [['onboarding', '.onboarding', '.onboarding-nav'], ['tour', '.tour', '.tour-nav']]) {
    const gaps = await page.evaluate(([p, n]) => {
      const box = (s) => document.querySelector(s).getBoundingClientRect();
      const dotList = document.querySelectorAll(`${p}-dots > *`);
      const first = dotList[0].getBoundingClientRect();
      const last = dotList[dotList.length - 1].getBoundingClientRect();
      return [first.left - box(`${p}-skip`).right, box(n).left - last.right];
    }, [prefix, nav]);
    check(`${name}: the dots are centred between Skip and the buttons`, Math.abs(gaps[0] - gaps[1]) <= 2, gaps.map(Math.round).join(' / '));
  }

  /* ---------- status dot, poster, smooth scrolling ---------- */
  const slides = '<div class="carousel-slide" style="height:40px">x</div>'.repeat(3);
  await page.setContent(`<!doctype html><html><head><style>${CSS}</style></head><body><div style="height:3000px">`
    + '<div style="width:90px"><span id="dot" class="status-dot status-done">Waiting for the customer to accept the offer</span></div>'
    + '<div class="bg-video-container" style="height:200px"><img id="poster" class="bg-video" alt=""></div>'
    + `<div class="carousel"><div id="track" class="carousel-track">${slides}</div></div><div id="snap" class="stacking-container-snap"></div></div></body></html>`);
  check('status dot: the label wraps in this test', (await rect('#dot')).height > 30, String((await rect('#dot')).height));
  const dot = [await style('#dot', 'width', '::before'), await style('#dot', 'height', '::before')].join(' x ');
  check('status dot: still round next to a label of several lines', dot === '8px x 8px', dot);
  check('the poster under a video is cropped, not squeezed', (await style('#poster', 'objectFit')) === 'cover', await style('#poster', 'objectFit'));
  for (const [motion, expected] of [['no-preference', 'smooth'], ['reduce', 'auto']]) {
    await page.emulateMedia({ reducedMotion: motion });
    for (const sel of ['html', '#track', '#snap']) {
      const got = await style(sel, 'scrollBehavior');
      check(`scrolling, prefers-reduced-motion ${motion}: ${sel} is ${expected}`, got === expected, got);
    }
  }
  // The same promise for scrolling started by a script. What it asks for is recorded,
  // because how far a page has got after a click depends on the machine.
  await page.setViewportSize({ width: 1200, height: 400 });
  await page.evaluate(() => {
    window.asked = [];
    window.scrollTo = (options) => window.asked.push(options.behavior);
    Element.prototype.scrollTo = Element.prototype.scrollBy = (options) => window.asked.push(options.behavior);
    document.querySelector('.carousel').insertAdjacentHTML('beforeend', '<button class="carousel-prev">p</button><button class="carousel-next">n</button>');
    document.body.insertAdjacentHTML('beforeend', '<button class="scroll-to-top">up</button>');
  });
  const JS_DIR = process.env.MOLIQUE_TEST_JS_DIR || path.join(ROOT, 'js');
  await page.addScriptTag({ content: fs.readFileSync(path.join(JS_DIR, 'modules', 'molique-carousel.js'), 'utf8') });
  await page.addScriptTag({ content: fs.readFileSync(path.join(JS_DIR, 'molique-script.js'), 'utf8') });
  await page.evaluate(() => document.dispatchEvent(new Event('DOMContentLoaded')));
  for (const [motion, expected] of [['reduce', 'instant'], ['no-preference', 'smooth']]) {
    await page.emulateMedia({ reducedMotion: motion });
    const asked = await page.evaluate(() => {
      window.asked = [];
      for (const s of ['.carousel-prev', '.carousel-next', '.carousel-dot', '.scroll-to-top']) document.querySelector(s).click();
      return window.asked.join(' ');
    });
    check(`scrolling from a script, ${motion}: arrows, dots and "to top" ask for ${expected}`, asked === Array(4).fill(expected).join(' '), asked);
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  /* ---------- the open mobile menu of the overlay bars ---------- */
  // Over a photo the bar has its own colors, and the panel that slides out has a
  // background of its own. Whenever only one of them changed, the menu was there
  // but nobody could see it: white on white, or navy on navy after scrolling.
  await page.setViewportSize({ width: 390, height: 700 });
  for (const variant of ['navbar-transparent', 'navbar-pill']) for (const theme of ['light', 'dark']) for (const state of ['', 'is-scrolled']) {
    await page.setContent(`<!doctype html><html data-theme="${theme}"><head><style>${CSS} * { transition: none !important; }</style></head><body><nav class="navbar ${variant} ${state}"><div class="container navbar-container">`
      + '<input type="checkbox" id="menu" class="navbar-offcanvas-toggle" checked><label for="menu" class="navbar-offcanvas-backdrop"></label><a href="#" class="navbar-brand">Logo</a>'
      + '<label for="menu" class="navbar-toggle"><span></span><span></span><span></span></label><div class="navbar-menu navbar-menu-offcanvas"><a href="#" class="navbar-item">Link</a></div></div></nav></body></html>');
    const contrast = await page.evaluate(() => {
      const light = (color) => {
        const context = document.createElement('canvas').getContext('2d');
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const panel = light(getComputedStyle(document.querySelector('.navbar-menu')).backgroundColor);
      return [getComputedStyle(document.querySelector('.navbar-item')).color, getComputedStyle(document.querySelector('.navbar-toggle span')).backgroundColor]
        .map(light).map((own) => (Math.max(own, panel) + 0.05) / (Math.min(own, panel) + 0.05));
    });
    check(`open menu, ${variant} ${theme} ${state || 'at the top'}: the links and the cross can be seen`, contrast.every((ratio) => ratio >= 4.5), contrast.map((ratio) => ratio.toFixed(1)).join(' and '));
  }

  const shadow = () => style('.navbar-menu', 'boxShadow');
  const opened = await shadow();
  await page.evaluate(() => { document.querySelector('#menu').checked = false; });
  check('the closed menu casts no shadow over the edge of the screen', opened !== 'none' && (await shadow()) === 'none', await shadow());

  /* ---------- the fade at the end of the admin sidebar ---------- */
  // The sidebar's color is slightly see-through, so a gradient of the same color
  // on top of it added up to a darker rectangle. Compared on pixels: an empty part
  // of the sidebar inside the fade has the color of an empty part far above it.
  const sidebar = (n) => `<!doctype html><html><head><style>${CSS} .admin-sidebar { transition: none !important; }</style></head><body><div class="admin-layout">`
    + `<aside class="admin-sidebar fade-bottom"><ul class="admin-nav">${'<li><a href="#" class="admin-nav-link" style="visibility:hidden">Item</a></li>'.repeat(n)}</ul></aside><main class="admin-main">x</main></div></body></html>`;
  const pixels = async () => {
    const box = await rect('.admin-sidebar');
    const x = Math.round(box.left + box.width / 2);
    const colorAt = async (y) => {
      const shot = await page.screenshot({ clip: { x, y, width: 1, height: 1 } });
      return page.evaluate(async (src) => {
        const image = new Image();
        image.src = src;
        await image.decode();
        const context = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d');
        context.drawImage(image, 0, 0);
        return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
      }, `data:image/png;base64,${shot.toString('base64')}`);
    };
    return [await colorAt(Math.round(box.top + 200)), await colorAt(Math.round(box.bottom - 35))];
  };
  const fade = () => style('.admin-sidebar', 'opacity', '::after');
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.setContent(sidebar(60));
  for (const theme of ['light', 'dark']) {
    await page.evaluate((name) => document.documentElement.setAttribute('data-theme', name), theme);
    const [above, inside] = await pixels();
    check(`sidebar fade, ${theme}: no darker rectangle`, above.every((value, i) => Math.abs(value - inside[i]) <= 2), `${above} vs ${inside}`);
  }
  check('sidebar fade: visible while there is more below', (await fade()) === '1', await fade());
  const reach = [await style('.admin-sidebar', 'bottom', '::after'), await style('.admin-sidebar', 'paddingBottom')];
  check('sidebar fade: covers the padding too, so no label shows below it', reach[0] === `-${reach[1]}`, reach.join(' and '));
  await page.evaluate(() => { document.querySelector('.admin-sidebar').scrollTop = 1e5; });
  await page.waitForTimeout(100);
  check('sidebar fade: gone at the end of the list', (await fade()) === '0', await fade());
  await page.setContent(sidebar(3));
  await page.waitForTimeout(100);
  check('sidebar fade: none in a menu that fits', (await fade()) === '0', await fade());
} catch (err) {
  check('the run reached the end', false, err.message);
} finally {
  await Promise.race([browser.close(), new Promise((resolve) => setTimeout(resolve, 3000))]);
}

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);

/**
 * molique - interactive modules under real input, in a real browser.
 *
 * Every scenario here was a bug found by the 1.8.6 review, in a module no
 * other test touched:
 *   - blocked localStorage took down the whole script;
 *   - lightbox: a finger swipe was cancelled by the browser, a mouse drag over
 *     the background closed the gallery;
 *   - .qty-input: silent buttons, min="0" acting as 1;
 *   - sortable: an item stuck as "dragged", keyboard focus lost on every move;
 *   - tour: tooltip left on the wrong element, position: fixed targets dropped;
 *   - onboarding: icon address relative to the page;
 *   - counters: "1 250" counted to 1; reduced motion ignored;
 *   - contrast: muted and danger text, white text on --primary in dark mode,
 *     every .bg-*-subtle on the page and on a card, the hint in an empty field.
 *
 * NEGATIVE CONTROL: MOLIQUE_TEST_ROOT=<dir with css/ and js/> serves another
 * copy of the framework, e.g. the one from before a change.
 *
 * Needs Playwright, which is not a dependency of this repo: without it the test
 * skips. Install it elsewhere and point NODE_PATH at it.
 * npm run test:interactions
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ROOT = process.env.MOLIQUE_TEST_ROOT ? path.resolve(process.env.MOLIQUE_TEST_ROOT) : REPO;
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
const eq = (name, got, want) =>
  check(name, JSON.stringify(got) === JSON.stringify(want), `got ${JSON.stringify(got)} want ${JSON.stringify(want)}`);

/* ---------- pages ---------- */

const page = (body, { lang = 'pl', theme = 'light' } = {}) => `<!doctype html>
<html lang="${lang}" data-theme="${theme}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/molique-style.css">
<link rel="stylesheet" href="/css/molique-style-shop.css">
<link rel="stylesheet" href="/css/molique-style-blog.css"></head>
<body>${body}<script src="/js/molique-script.js?v=test"></script></body></html>`;

const picture = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="teal"/></svg>');
const gallery = [1, 2, 3].map((n) => `<a href="${picture}" data-lightbox data-gallery="g" id="l${n}">${n}</a>`).join(' ');

const qty = (id, attrs) => `<div class="qty-input" id="${id}"><button class="qty-btn">-</button><input type="number" class="qty-val" ${attrs}><button class="qty-btn">+</button></div>`;
const row = (n) => `<li class="sortable-item" data-sortable-id="${n}"><button type="button" class="sortable-handle" id="h${n}">::</button><span class="sortable-content">Pozycja ${n}</span><span class="sortable-controls"><button type="button" data-sortable-up id="u${n}">g</button><button type="button" data-sortable-down id="d${n}">d</button></span></li>`;
const TINTS = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'];
const colours = `<p class="text-muted" id="muted">x</p><p class="text-secondary" id="secondary">x</p>
<span class="badge badge-warning" id="warning">x</span>
<div class="post-date"><span class="day">1</span><span class="month" id="month">Gru</span></div>
<p class="text-danger" id="danger">x</p><span class="badge bg-danger-subtle" id="dangerSubtle">x</span>
<ul class="pagination"><li class="page-item is-active"><a class="page-link" id="page">1</a></li></ul>
<div class="nav-filters"><button class="is-active" id="filter">x</button></div>
<div class="progress"><div class="progress-bar" id="progress" style="width:50%">50%</div></div>
<input class="input" id="field" placeholder="x">
<div class="card"><div class="form-floating"><input class="input" id="filled" placeholder=" " value="x"><label for="filled" id="raised">x</label></div></div>
${TINTS.map((color) => `<span class="badge bg-${color}-subtle" id="tint-${color}">x</span>
<div class="card"><span class="badge bg-${color}-subtle" id="tint-${color}-card">x</span></div>
<button class="btn btn-outline-${color} btn-outline-soft" id="soft-${color}">x</button>`).join('')}`;
const counters = `<div id="near">
<b class="counter-value" id="space">1 250</b> <b class="counter-value" id="nbsp">12\u00a0345\u00a0678</b>
<b class="counter-value" id="comma">12,5</b> <b class="counter-value" id="zero">4.90</b>
<b class="counter-value" id="plain">512</b> <b class="counter-value" id="affix" data-prefix="~" data-suffix=" zł">99</b>
<b class="counter-value" id="percent">75%</b> <b class="counter-value" id="none">n/d</b></div>`;

const PAGES = {
  '/lightbox': page(gallery),
  '/qty': page(qty('a', 'value="1" min="0" max="3"') + qty('b', 'value="0.1" min="0.1" step="0.1"') + qty('c', 'value="" min="2"') + qty('d', 'value="5" min="1" disabled')),
  '/sortable': page(`<ul class="sortable-list" data-sortable style="width:400px">${[1, 2, 3, 4].map(row).join('')}</ul><p style="margin-top:300px">poza listą</p>`),
  '/tour': page(`<div style="padding:40px">${['a', 'b', 'c'].map((id) => `<p id="${id}" data-tour data-tour-title="${id}" style="margin-bottom:90px;width:200px">${id}</p>`).join('')}</div>
<button id="fixed" data-tour data-tour-title="fixed" style="position:fixed;right:200px;bottom:300px">stały</button>
<p id="gone" data-tour data-tour-title="gone" hidden>ukryty</p>`),
  '/shop/course/': page('<div data-onboarding hidden><div data-onboarding-slide data-onboarding-icon="ph-bell" data-onboarding-title="1"></div><div data-onboarding-slide data-onboarding-icon="/own/sprite.svg#ph-x" data-onboarding-title="2"></div></div>'),
  '/counters': page(counters),
  '/counters-en': page('<b class="counter-value" id="en">1,250</b> <b class="counter-value" id="enDec">1,250.5</b>', { lang: 'en' }),
  '/type': page('<p class="typewriter" id="t">Ala &amp; &lt;b&gt;kot&lt;/b&gt;</p>'),
  '/storage': page(`<button id="go">x</button>${qty('a', 'value="1" min="1"')}<div data-tour data-tour-title="T">tour</div><nav class="language-switch-menu"><a data-lang="en" href="#">EN</a></nav>`),
  '/light': page(colours),
  '/dark': page(colours, { theme: 'dark' }),
};

const TYPES = { '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const missing = [];
const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (PAGES[url]) {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(PAGES[url]);
    return;
  }
  const file = path.join(/^\/(css|js)\//.test(url) ? ROOT : REPO, url);
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    missing.push(url);
    res.writeHead(404);
    res.end();
    return;
  }
  res.writeHead(200, { 'content-type': (TYPES[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const ORIGIN = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch();

/* ---------- scenarios ---------- */

const open = async (p, url, ready) => {
  await p.goto(ORIGIN + url);
  if (ready) await p.waitForFunction(ready);
};
const moduleLoaded = (name) => `performance.getEntriesByType('resource').some((r) => r.name.includes('${name}') && r.responseEnd > 0)`;
const settled = 250;

const scenarios = {
  async storage(p) {
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } }));
    await open(p, '/storage');
    await p.waitForTimeout(900);
    eq('storage: no uncaught errors', errors, []);
    eq('storage: toasts exist', await p.evaluate(() => typeof window.MoliqueToast), 'object');
    check('storage: the tour still starts', await p.evaluate(() => !!document.querySelector('.tour-dialog[open]')));
    eq('storage: no language bar that cannot be dismissed', await p.locator('.lang-suggest-bar').count(), 0);
    await p.evaluate(() => document.querySelector('.tour-dialog')?.close());
    await p.click('#a .qty-btn:last-child', { timeout: 2000 }).catch(() => {});
    eq('storage: modules work', await p.inputValue('#a .qty-val'), '2');
  },

  async lightboxTouch(p, context) {
    await open(p, '/lightbox', moduleLoaded('lightbox.js'));
    await p.waitForTimeout(settled);
    await p.tap('#l1');
    await p.waitForTimeout(500);
    const cdp = await context.newCDPSession(p);
    const swipe = async (dx, dy) => {
      const box = await p.locator('.lightbox-content img').boundingBox();
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (let i = 1; i <= 10; i++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * i) / 10, y: y + (dy * i) / 10 }] });
        await p.waitForTimeout(16);
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await p.waitForTimeout(800);
      return p.evaluate(() => [
        document.querySelector('.lightbox-counter').textContent,
        Math.abs(new DOMMatrix(getComputedStyle(document.querySelector('.lightbox-content img')).transform).e) < 1,
        document.querySelector('.lightbox-overlay').open,
      ]);
    };
    eq('lightbox: swipe left = next, image centred', await swipe(-130, 0), ['2 / 3', true, true]);
    eq('lightbox: swipe right = previous', await swipe(130, 0), ['1 / 3', true, true]);
    eq('lightbox: a short swipe changes nothing', await swipe(-30, 0), ['1 / 3', true, true]);
    eq('lightbox: a vertical swipe leaves the image centred', await swipe(12, -160), ['1 / 3', true, true]);
  },

  async lightboxMouse(p) {
    await open(p, '/lightbox', moduleLoaded('lightbox.js'));
    await p.waitForTimeout(settled);
    await p.click('#l1');
    await p.waitForTimeout(500);
    const state = () => p.evaluate(() => [document.querySelector('.lightbox-counter').textContent, document.querySelector('.lightbox-overlay').open]);
    const drag = async (x, y, dx) => {
      await p.mouse.move(x, y);
      await p.mouse.down();
      await p.mouse.move(x + dx, y, { steps: 6 });
      await p.mouse.up();
      await p.waitForTimeout(700);
    };
    await drag(200, 600, -150);
    eq('lightbox: dragging the background changes the image, gallery stays', await state(), ['2 / 3', true]);
    await p.evaluate(() => {
      const img = document.querySelector('.lightbox-content img');
      const fire = (type, x) => img.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, pointerId: 7, buttons: 1, pointerType: 'touch' }));
      fire('pointerdown', 300); fire('pointermove', 340); fire('pointercancel', 340); fire('pointermove', 600);
    });
    await p.waitForTimeout(400);
    eq('lightbox: after pointercancel the image does not follow', await p.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector('.lightbox-content img')).transform).e), 0);
    await p.mouse.click(60, 600);
    await p.waitForTimeout(100);
    eq('lightbox: a plain click on the background still closes', (await state())[1], false);
  },

  async lightboxReduced(p) {
    await open(p, '/lightbox', moduleLoaded('lightbox.js'));
    await p.waitForTimeout(settled);
    await p.click('#l1');
    await p.waitForTimeout(200);
    await p.mouse.move(500, 350);
    await p.mouse.down();
    await p.mouse.move(380, 350, { steps: 4 });
    await p.mouse.up();
    await p.waitForTimeout(200);
    eq('lightbox, reduced motion: image centred after a drag', await p.evaluate(() => [document.querySelector('.lightbox-counter').textContent, new DOMMatrix(getComputedStyle(document.querySelector('.lightbox-content img')).transform).e]), ['2 / 3', 0]);
  },

  async qty(p) {
    await open(p, '/qty', moduleLoaded('shop.js'));
    await p.waitForTimeout(settled);
    await p.evaluate(() => {
      window.log = [];
      ['input', 'change'].forEach((t) => document.addEventListener(t, (e) => window.log.push(t + ':' + e.target.value)));
    });
    const minus = (id) => p.click(`#${id} .qty-btn:first-child`);
    const plus = (id) => p.click(`#${id} .qty-btn:last-child`);
    const value = (id) => p.inputValue(`#${id} .qty-val`);
    const log = () => p.evaluate(() => window.log.splice(0));

    await plus('a');
    eq('qty: plus fires input and change with the new value', await log(), ['input:2', 'change:2']);
    await minus('a'); await minus('a');
    eq('qty: min="0" is reachable', await value('a'), '0');
    await log();
    await minus('a');
    eq('qty: nothing fires at the limit', await log(), []);
    await plus('a');
    eq('qty: plus from 0 gives 1', await value('a'), '1');
    await plus('a'); await plus('a'); await plus('a');
    eq('qty: stops at max', await value('a'), '3');
    await plus('b'); await plus('b');
    eq('qty: step="0.1" without a float tail', await value('b'), '0.3');
    await plus('c');
    eq('qty: an empty field starts at min', await value('c'), '2');
    await plus('d');
    eq('qty: a disabled field does not change', await value('d'), '5');
  },

  async sortableKeyboard(p) {
    await open(p, '/sortable', 'window.MoliqueSortable');
    const focus = () => p.evaluate(() => document.activeElement.id || document.activeElement.tagName);
    await p.focus('#d1');
    await p.keyboard.press('Enter');
    eq('sortable: focus stays on the pressed button', await focus(), 'd1');
    await p.keyboard.press('Enter');
    await p.keyboard.press('Enter');
    eq('sortable: three presses = three moves', await p.evaluate(() => [...document.querySelectorAll('.sortable-item')].map((e) => e.dataset.sortableId).join('')), '2341');
    eq('sortable: at the end focus goes to the other button', await focus(), 'u1');
    await p.focus('#h3');
    await p.keyboard.press('ArrowUp');
    eq('sortable: arrows on the handle keep focus', await focus(), 'h3');
  },

  async sortableDrag(p) {
    await open(p, '/sortable', 'window.MoliqueSortable');
    await p.evaluate(() => { window.updates = 0; document.addEventListener('sortable:update', () => window.updates++); });
    const state = () => p.evaluate(() => ({
      dragging: document.querySelectorAll('.is-dragging').length,
      select: document.body.style.userSelect,
      order: [...document.querySelectorAll('.sortable-item')].map((e) => e.dataset.sortableId).join(''),
      updates: window.updates,
    }));
    const box = await p.locator('#h1').boundingBox();
    const x = box.x + 5;
    const y = box.y + 5;
    const second = await p.locator('#h2').boundingBox();
    const pitch = second.y - box.y;
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(x, y + pitch * 1.6, { steps: 8 });
    await p.mouse.move(800, y + pitch * 1.6, { steps: 5 });
    eq('sortable: still dragged outside the list', (await state()).dragging, 1);
    await p.mouse.up();
    eq('sortable: released outside the list ends the drag', await state(), { dragging: 0, select: '', order: '2134', updates: 1 });

    const again = await p.locator('#h1').boundingBox();
    await p.mouse.move(again.x + 5, again.y + 5);
    await p.mouse.down();
    await p.mouse.move(again.x + 5, again.y + 5 + pitch * 1.6, { steps: 8 });
    await p.keyboard.press('Escape');
    eq('sortable: Escape restores the order', await state(), { dragging: 0, select: '', order: '2134', updates: 1 });
    await p.mouse.up();
  },

  async tour(p) {
    await open(p, '/tour', "document.querySelector('.tour-dialog[open]')");
    await p.waitForTimeout(700);
    eq('tour: fixed target counted, hidden one not', await p.locator('.tour-step-count').textContent(), 'Krok 1 z 4');
    const state = () => p.evaluate(() => {
      const box = (el) => el.getBoundingClientRect();
      const hole = box(document.querySelector('.tour-spotlight'));
      const near = (el) => Math.abs(box(el).top - 8 - hole.top) < 2 && Math.abs(box(el).left - 8 - hole.left) < 2;
      const steps = [...document.querySelectorAll('[data-tour]')];
      const tip = box(document.querySelector('.tour-tooltip'));
      const title = document.querySelector('.tour-tooltip-title').textContent;
      const target = box(document.getElementById(title));
      const gap = Math.max(tip.top - target.bottom, target.top - tip.bottom);
      return { title, hole: steps.find(near)?.id, anchors: steps.filter((e) => e.style.getPropertyValue('anchor-name')).map((e) => e.id), beside: gap >= 0 && gap < 40 };
    });
    await p.click('.tour-next');
    await p.waitForTimeout(600);
    await p.click('.tour-next');
    await p.waitForTimeout(80);
    await p.click('.tour-prev');
    await p.waitForTimeout(1200);
    eq('tour: quick Next + Back ends on one step', await state(), { title: 'b', hole: 'b', anchors: ['b'], beside: true });
    await p.click('.tour-next');
    await p.waitForTimeout(600);
    await p.click('.tour-next');
    await p.waitForTimeout(600);
    eq('tour: a fixed target is highlighted', await state(), { title: 'fixed', hole: 'fixed', anchors: ['fixed'], beside: true });
    await p.keyboard.press('Escape');
    await p.waitForTimeout(600);
    eq('tour: closing leaves no anchors', await p.evaluate(() => [...document.querySelectorAll('[data-tour]')].filter((e) => e.style.getPropertyValue('anchor-name')).length), 0);
  },

  async onboarding(p) {
    await open(p, '/shop/course/', "document.querySelector('.onboarding-dialog[open]')");
    const href = () => p.evaluate(() => new URL(document.querySelector('.onboarding-slide-icon use').getAttribute('href'), location.href).pathname);
    eq('onboarding: the sprite is found from a nested page', await href(), '/img/icons-sprite.svg');
    await p.waitForTimeout(300);
    eq('onboarding: no 404 for the sprite', missing.filter((u) => u.includes('icons-sprite')), []);
    await p.click('.onboarding-next');
    eq('onboarding: a full address is used as it is', await href(), '/own/sprite.svg');
  },

  async counters(p) {
    await open(p, '/counters', moduleLoaded('counters.js'));
    await p.waitForTimeout(900);
    const mid = await p.textContent('#space');
    check('counters: counting keeps the grouping', /^1 [0-2]\d\d$/.test(mid), mid);
    await p.waitForTimeout(1800);
    const all = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.counter-value')].map((e) => [e.id, e.textContent])));
    eq('counters: every number ends as written', all, { space: '1 250', nbsp: '12\u00a0345\u00a0678', comma: '12,5', zero: '4.90', plain: '512', affix: '~99 zł', percent: '75%', none: 'n/d' });
  },

  async countersEn(p) {
    await open(p, '/counters-en', moduleLoaded('counters.js'));
    await p.waitForTimeout(1000);
    const mid = await p.textContent('#en');
    check('counters: an English comma groups thousands', /^1,[0-2]\d\d$/.test(mid), mid);
    await p.waitForTimeout(1700);
    eq('counters: English formats end as written', [await p.textContent('#en'), await p.textContent('#enDec')], ['1,250', '1,250.5']);
  },

  async countersReduced(p) {
    await open(p, '/counters', moduleLoaded('counters.js'));
    await p.waitForTimeout(300);
    eq('counters, reduced motion: final value at once', [await p.textContent('#plain'), await p.textContent('#affix')], ['512', '~99 zł']);
  },

  async typewriter(p) {
    await open(p, '/type', moduleLoaded('text-effects.js'));
    await p.waitForTimeout(1500);
    eq('typewriter: types text, not markup', await p.evaluate(() => [document.getElementById('t').textContent, document.getElementById('t').children.length]), ['Ala & <b>kot</b>', 0]);
  },

  async typewriterReduced(p) {
    await open(p, '/type', moduleLoaded('text-effects.js'));
    await p.waitForTimeout(100);
    eq('typewriter, reduced motion: the whole text at once', await p.textContent('#t'), 'Ala & <b>kot</b>');
  },
};

/** Runs in the page: window.contrastOf(id, pseudo) is the ratio of an element's text to what lies under it. */
const CONTRAST = () => {
  // color-mix() computes to "color(srgb ...)" - rewrite it as rgb().
  const norm = (c) => (c.startsWith('color(srgb') ? 'rgb(' + c.match(/[\d.]+/g).map((v, i) => (i < 3 ? v * 255 : v)).join(',') + ')' : c);
  const rgb = (c) => norm(c).match(/[\d.]+/g).slice(0, 3).map(Number);
  const lum = (c) => rgb(c).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const over = (top, under, opacity = 1) => {
    const [r, g, b, a = 1] = norm(top).match(/[\d.]+/g).map(Number);
    return 'rgb(' + rgb(under).map((v, i) => v * (1 - a * opacity) + [r, g, b][i] * a * opacity).join(',') + ')';
  };
  const bg = (el) => (el ? over(getComputedStyle(el).backgroundColor, bg(el.parentElement)) : 'rgb(255,255,255)');
  window.contrastOf = (id, pseudo) => {
    const el = document.getElementById(id);
    const text = getComputedStyle(el, pseudo);
    const [a, b] = [lum(over(text.color, bg(el), Number(text.opacity))), lum(bg(el))].sort((x, y) => y - x);
    return Math.round(((a + 0.05) / (b + 0.05)) * 100) / 100;
  };
};

const contrast = (theme) => async (p) => {
  await p.addInitScript((t) => localStorage.setItem('molique-theme', t), theme);
  await p.addInitScript(CONTRAST);
  await open(p, '/' + theme);
  await p.waitForTimeout(settled);
  const enough = async (id, name = id, pseudo = null) => {
    const ratio = await p.evaluate(([target, part]) => window.contrastOf(target, part), [id, pseudo]);
    check(`contrast, ${theme}: ${name} >= 4.5`, ratio >= 4.5, String(ratio));
  };
  for (const id of ['muted', 'secondary', 'warning', 'month', 'danger', 'dangerSubtle', 'page', 'filter', 'progress']) await enough(id);
  await enough('field', 'the hint in an empty field', '::placeholder');
  await enough('raised', 'the floating label of a filled field');
  for (const color of TINTS) {
    await enough(`tint-${color}`, `.bg-${color}-subtle on the page`);
    await enough(`tint-${color}-card`, `.bg-${color}-subtle on a card`);
    await p.hover(`#soft-${color}`);
    await p.waitForTimeout(settled);
    await enough(`soft-${color}`, `.btn-outline-${color}.btn-outline-soft under the mouse`);
  }
};
scenarios.contrastLight = contrast('light');
scenarios.contrastDark = contrast('dark');

const OPTIONS = {
  lightboxTouch: { viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true },
  lightboxReduced: { reducedMotion: 'reduce' },
  countersReduced: { reducedMotion: 'reduce' },
  typewriterReduced: { reducedMotion: 'reduce' },
};

const queue = Object.entries(scenarios);
const worker = async () => {
  for (let job = queue.shift(); job; job = queue.shift()) {
    const [name, run] = job;
    const context = await browser.newContext({ viewport: { width: 1000, height: 700 }, locale: 'en-US', ...OPTIONS[name] });
    context.setDefaultTimeout(5000);
    try {
      await run(await context.newPage(), context);
    } catch (error) {
      check(`${name}: scenario finished`, false, error.message.split('\n')[0]);
    }
    await context.close();
  }
};
await Promise.all([worker(), worker(), worker(), worker()]);

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
// browser.close() can hang on this machine - do not let it hold the exit code.
await Promise.race([browser.close(), new Promise((resolve) => setTimeout(resolve, 3000))]);
process.exit(failed ? 1 : 0);

/**
 * molique - corner indicator (.indicator) in a real browser.
 *
 * Pure CSS, so everything it promises is measured on live elements:
 *   - the parent gets a positioning context ONLY when an indicator is its
 *     direct child, and any rule that positions the parent still wins
 *     (the reason it is not .position-relative, which carries !important);
 *   - the indicator's centre sits on the chosen corner, and on the rim of a
 *     .rounded-circle parent;
 *   - one digit is a circle, more digits a pill; a dot has its own size;
 *   - colours, the separating ring, an icon instead of a number;
 *   - the ping ring really animates (its @keyframes exist) and goes away
 *     with prefers-reduced-motion;
 *   - in the admin navigation: at the end of the row in a wide sidebar, on
 *     the icon in a collapsed one and in the phone's bottom bar, in a row
 *     again in the "More" drawer.
 *
 * Every claim has a negative control - a parent without an indicator, an
 * indicator that is not a direct child, the button's own icon.
 *
 * Needs Playwright, which is not a dependency of this repo: without it the
 * test skips. Install it elsewhere and point NODE_PATH at it.
 * npm run test:indicator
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
const near = (name, got, want, tol = 0.75) =>
  check(name, Math.abs(got - want) <= tol, `got ${got.toFixed(2)} want ${want.toFixed(2)}`);
const eq = (name, got, want) => check(name, got === want, `got ${JSON.stringify(got)} want ${JSON.stringify(want)}`);

const I = (n) => `<svg class="icon" aria-hidden="true"><use href="/img/icons-sprite.svg#${n}"></use></svg>`;
const HEAD = `<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/molique-style.css">`;

const BUTTONS = `<!doctype html><html lang="pl"><head>${HEAD}
<style>
  /* An integrator's own, unlayered rule - must beat the framework's context */
  #pOwn { position: absolute; top: 300px; left: 600px; }
  .sq { display: inline-block; width: 60px; height: 60px; background: #ccc; }
</style></head>
<body style="padding:48px">
<span id="probe" style="color:var(--danger);background-color:var(--semantic-fg);border-color:var(--primary);outline-color:var(--bg-surface)">x</span>

<button class="btn-icon" id="bBell" aria-label="x">${I('ph-bell')}<span class="indicator indicator-danger" id="iBell">3</span></button>
<button class="btn-icon" id="bTwo" aria-label="x">${I('ph-bell')}<span class="indicator" id="iTwo">12</span></button>
<!-- NEGATIVE CONTROLS: no indicator at all; an indicator that is not a direct child -->
<button class="btn-icon" id="bNone" aria-label="x">${I('ph-bell')}</button>
<div id="pDeep"><span><span class="indicator" id="iDeep">1</span></span></div>

<div class="mt-5 d-flex gap-5">
  <span class="sq" id="pDot"><span class="indicator indicator-dot indicator-success" id="iDot"></span></span>
  <span class="sq" id="pBottom"><span class="indicator indicator-bottom" id="iBottom">1</span></span>
  <span class="sq" id="pStart"><span class="indicator indicator-start" id="iStart">1</span></span>
  <span class="sq" id="pBoth"><span class="indicator indicator-bottom indicator-start" id="iBoth">1</span></span>
  <span class="sq rounded-circle" id="pCircle"><span class="indicator" id="iCircle">1</span></span>
  <span class="sq" id="pTokens" style="--indicator-inset: 10px"><span class="indicator" id="iTokens" style="--indicator-size: 24px; --indicator-ring-width: 0px">1</span></span>
  <span class="sq" id="pLight"><span class="indicator indicator-light" id="iLight">1</span></span>
  <!-- a project colour through the tokens; a colour class must still win -->
  <span class="sq" id="pBrand" style="--indicator-bg: rgb(1, 2, 3); --indicator-color: rgb(4, 5, 6)"><span class="indicator" id="iBrand">1</span><span class="indicator indicator-danger indicator-start" id="iBrandClass">1</span></span>
  <span class="sq" id="pPing"><span class="indicator indicator-dot indicator-ping" id="iPing"></span></span>
  <span class="sq" id="pPop"></span>
  <span class="sq" id="pIcon"><span class="indicator indicator-success" id="iIcon">${I('ph-check')}</span></span>
  <span class="sq position-absolute" id="pUtil" style="top:400px;left:40px"><span class="indicator" id="iUtil">1</span></span>
</div>
<span class="sq" id="pOwn"><span class="indicator" id="iOwn">1</span></span>
<!-- A framework component that positions itself (fixed): the context rule
     sits LATER in the same layer, so only its zero specificity keeps it from
     turning this into position: relative. -->
<button class="scroll-to-top" id="pFixed" aria-label="x">${I('ph-bell')}<span class="indicator indicator-dot" id="iFixed"></span></button>
</body></html>`;

const link = (id, icon, text, ind, extra = '') =>
  `<a href="#" class="admin-nav-link${extra}" id="${id}">${I(icon)}<span class="nav-text">${text}</span>${ind}</a>`;

const ADMIN = (cls) => `<!doctype html><html lang="pl" class="${cls}"><head>${HEAD}
<link rel="stylesheet" href="/css/molique-style-admin.css"></head>
<body>
<div class="admin-layout ${cls}">
  <aside class="admin-sidebar">
    <nav><ul class="admin-nav">
      <li><button id="molique-sidebar-toggle" class="admin-nav-link"><span class="sidebar-toggle-icon"><span></span><span></span><span></span></span><span class="nav-text">Zwiń</span></button></li>
      <li>${link('lCount', 'ph-bell', 'Powiadomienia', '<span class="indicator indicator-danger" id="nCount">3</span>')}</li>
      <li>${link('lActive', 'ph-user', 'Klienci', '<span class="indicator indicator-danger" id="nActive">12</span>', ' is-active')}</li>
      <li>${link('lIcon', 'ph-gear', 'Ustawienia', `<span class="indicator indicator-success" id="nIcon">${I('ph-check')}</span>`)}</li>
      <!-- an icon FONT (Phosphor <i>) is sized by font-size, which the nav's own "i, svg" rule sets -->
      <li>${link('lFont', 'ph-gear', 'Konto', '<span class="indicator indicator-success"><i class="ph ph-check" id="fIcon"></i></span>')}</li>
      <li><details class="admin-nav-submenu" id="dBranch"><summary class="admin-nav-link" id="sBranch">${I('ph-house')}<span class="nav-text">Gałąź</span><span class="indicator indicator-danger" id="nBranch">2</span></summary>
        <div class="admin-nav-submenu-list"><a href="#" class="admin-nav-submenu-link" id="lSub">Pozycja<span class="indicator indicator-danger" id="nSub">1</span></a></div></details></li>
      <li class="admin-nav-more-item">
        <input type="checkbox" class="mobile-more-toggle" id="more">
        <label for="more" class="admin-nav-link mobile-more-label">${I('ph-gear')}<span class="nav-text">Więcej</span></label>
        <ul class="admin-nav-dropdown-menu"><li>${link('lDrawer', 'ph-chat-circle', 'Czat', '<span class="indicator indicator-danger" id="nDrawer">5</span>')}</li>
          <li>${link('lDrawerFont', 'ph-gear', 'Konto', '<span class="indicator indicator-success"><i class="ph ph-check" id="fDrawer"></i></span>')}</li></ul>
      </li>
    </ul></nav>
  </aside>
  <main class="admin-main">
    <header class="dashboard-header">
      <div><h1 class="text-6">Pulpit</h1></div>
      <div class="dashboard-header-actions" id="hActions">
        <button class="btn-icon" id="hBell" aria-label="x">${I('ph-bell')}<span class="indicator indicator-danger">3</span></button>
      </div>
    </header>
  </main>
</div></body></html>`;

const PAGES = {
  '/': BUTTONS,
  '/admin-lg': ADMIN(''),
  '/admin-md': ADMIN('sidebar-md'),
  '/admin-sm': ADMIN('sidebar-sm'),
};

const open = async (browser, route, viewport = { width: 1200, height: 800 }, opts = {}) => {
  const page = await browser.newPage({ viewport, ...opts });
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (PAGES[u.pathname]) return r.fulfill({ contentType: 'text/html; charset=utf-8', body: PAGES[u.pathname] });
    const f = path.join(ROOT, u.pathname);
    if (fs.existsSync(f)) {
      const type = u.pathname.endsWith('.css') ? 'text/css; charset=utf-8' : 'image/svg+xml';
      return r.fulfill({ contentType: type, body: fs.readFileSync(f) });
    }
    return r.fulfill({ status: 404, body: '' });
  });
  await page.goto('http://molique.test' + route);
  return page;
};

const box = (page, id) =>
  page.evaluate((i) => {
    const el = document.getElementById(i);
    const r = el.getBoundingClientRect();
    // pad* = the PADDING box: what an absolutely positioned child's top/right
    // are measured from. On a bordered button (.btn-outline-*) it sits one
    // border width inside the outer edge.
    const padX = r.x + el.clientLeft;
    const padY = r.y + el.clientTop;
    return {
      x: r.x, y: r.y, w: r.width, h: r.height, cx: r.x + r.width / 2, cy: r.y + r.height / 2, right: r.right, bottom: r.bottom,
      padX, padY, padRight: padX + el.clientWidth, padBottom: padY + el.clientHeight,
    };
  }, id);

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

const corner = async (page, name, iid, pid, where) => {
  const i = await box(page, iid);
  const p = await box(page, pid);
  const x = where.includes('left') ? p.padX : p.padRight;
  const y = where.includes('bottom') ? p.padBottom : p.padY;
  near(`${name}: centre on the ${where} corner (x)`, i.cx, x);
  near(`${name}: centre on the ${where} corner (y)`, i.cy, y);
};

async function buttons(browser) {
  const page = await open(browser, '/');
  const probe = await css(page, 'probe', ['color', 'backgroundColor', 'borderColor', 'outlineColor']);
  const rem = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));

  // 1. Positioning context
  eq('context: a button with a direct .indicator becomes relative', (await css(page, 'bBell', ['position'])).position, 'relative');
  eq('control: a button without an indicator stays static', (await css(page, 'bNone', ['position'])).position, 'static');
  eq('control: an indicator nested deeper does not position the outer element', (await css(page, 'pDeep', ['position'])).position, 'static');
  eq('context loses to an unlayered rule of the integrator', (await css(page, 'pOwn', ['position'])).position, 'absolute');
  eq('context loses to .position-absolute', (await css(page, 'pUtil', ['position'])).position, 'absolute');
  eq('context loses to a component that positions itself (.scroll-to-top: fixed)', (await css(page, 'pFixed', ['position'])).position, 'fixed');
  await corner(page, 'unlayered absolute parent', 'iOwn', 'pOwn', 'top-right');

  // 2. Corners
  await corner(page, 'default', 'iBell', 'bBell', 'top-right');
  await corner(page, '.indicator-bottom', 'iBottom', 'pBottom', 'bottom-right');
  await corner(page, '.indicator-start', 'iStart', 'pStart', 'top-left');
  await corner(page, 'bottom + start combined', 'iBoth', 'pBoth', 'bottom-left');

  // On a circle the centre lands on the rim, at 45 degrees
  const c = await box(page, 'iCircle');
  const pc = await box(page, 'pCircle');
  const dist = Math.hypot(c.cx - pc.cx, c.cy - pc.cy);
  near('.rounded-circle: indicator centre lies on the circle', dist, pc.w / 2, 1);
  check('.rounded-circle: in the upper-right quadrant', c.cx > pc.cx && c.cy < pc.cy);
  // The same inset, set as a token on the parent
  const t = await box(page, 'iTokens');
  const pt = await box(page, 'pTokens');
  near('--indicator-inset on the parent moves the anchor in (x)', t.cx, pt.right - 10);
  near('--indicator-inset on the parent moves the anchor in (y)', t.cy, pt.y + 10);

  // 3. Size and shape
  const one = await box(page, 'iBell');
  near('one digit: height = --indicator-size default (1.125rem)', one.h, 1.125 * rem, 0.1);
  near('one digit: a circle (width = height)', one.w, one.h, 0.1);
  const two = await box(page, 'iTwo');
  check('two digits: a pill, wider than tall', two.w > two.h + 2, `w ${two.w} h ${two.h}`);
  eq('font size is fixed in rem (11px), not inherited', (await css(page, 'iBell', ['fontSize'])).fontSize, `${0.6875 * rem}px`);
  near('--indicator-size token', t.h, 24, 0.1);
  const dot = await box(page, 'iDot');
  near('dot: 0.625rem wide', dot.w, 0.625 * rem, 0.1);
  near('dot: 0.625rem tall', dot.h, 0.625 * rem, 0.1);

  // 4. Colours and ring
  const bell = await css(page, 'iBell', ['backgroundColor', 'color', 'boxShadow']);
  eq('.indicator-danger: background = --danger', bell.backgroundColor, probe.color);
  eq('.indicator-danger: text = --semantic-fg', bell.color, probe.backgroundColor);
  eq('default colour = primary', (await css(page, 'iTwo', ['backgroundColor'])).backgroundColor, probe.borderColor);
  check('ring: 2px spread in the surface colour', bell.boxShadow.includes(probe.outlineColor) && bell.boxShadow.includes('0px 0px 0px 2px'), bell.boxShadow);
  check('--indicator-ring-width: 0 removes the ring', /0px 0px 0px 0px/.test((await css(page, 'iTokens', ['boxShadow'])).boxShadow));
  const brand = await css(page, 'iBrand', ['backgroundColor', 'color']);
  eq('--indicator-bg colours an indicator without a colour class', brand.backgroundColor, 'rgb(1, 2, 3)');
  eq('--indicator-color sets its text', brand.color, 'rgb(4, 5, 6)');
  eq('a colour class wins over the token', (await css(page, 'iBrandClass', ['backgroundColor'])).backgroundColor, probe.color);
  check('.indicator-light: inset hairline edge', (await css(page, 'iLight', ['boxShadow'])).boxShadow.includes('inset'));
  check('control: other colours have no inset edge', !bell.boxShadow.includes('inset'));

  // 5. Icon inside - not reached by .btn-icon's "svg { font-size: 1.1em }"
  const icon = await page.evaluate(() => {
    const r = document.querySelector('#iIcon svg').getBoundingClientRect();
    return { w: r.width, h: r.height };
  });
  near('icon in the indicator: 0.75rem', icon.w, 0.75 * rem, 0.1);
  const own = await page.evaluate(() => getComputedStyle(document.querySelector('#bBell > svg')).fontSize);
  check('control: the button\'s own icon keeps its size', own !== `${0.75 * rem}px`, own);

  // 6. The button does not clip it
  eq('.btn-icon does not clip the indicator', (await css(page, 'bBell', ['overflow'])).overflow, 'visible');

  // 7. Ping
  const ping = await css(page, 'iPing', ['animationName', 'display'], '::after');
  eq('ping: ::after runs indicatorPing', ping.animationName, 'indicatorPing');
  const running = await page.evaluate(() =>
    document.getAnimations().some((a) => a.animationName === 'indicatorPing' && a.effect?.target?.id === 'iPing')
  );
  check('ping: the keyframes exist (a running Animation object)', running);
  eq('control: a plain dot has no ::after', (await css(page, 'iDot', ['content'], '::after')).content, 'none');

  // 8. Pop - inserted by the test itself: a 0.32s animation would already be
  // over by the time a page-load measurement runs.
  const pop = await page.evaluate(() => {
    const host = document.getElementById('pPop');
    const el = document.createElement('span');
    el.className = 'indicator indicator-pop';
    el.textContent = '1';
    host.append(el);
    const anim = el.getAnimations().find((a) => a.animationName === 'indicatorPop');
    if (!anim) return { running: false };
    anim.pause();
    anim.currentTime = 80; // early: scale still well below 1
    const mid = el.getBoundingClientRect();
    const midScale = getComputedStyle(el).scale;
    const p = host.getBoundingClientRect();
    anim.finish();
    return {
      running: true,
      midW: mid.width,
      fullW: el.getBoundingClientRect().width,
      midScale,
      cx: mid.x + mid.width / 2,
      cy: mid.y + mid.height / 2,
      px: p.right,
      py: p.y,
    };
  });
  check('pop: the keyframes exist (a running Animation object)', pop.running);
  check('pop: mid-animation the indicator is smaller', pop.midW < pop.fullW - 2, `${pop.midW} vs ${pop.fullW}`);
  check('pop: animates the scale property', pop.midScale !== 'none', pop.midScale);
  near('pop: mid-animation the centre stays on the corner (x)', pop.cx, pop.px);
  near('pop: mid-animation the centre stays on the corner (y)', pop.cy, pop.py);
  await page.waitForTimeout(50);
  const after = await page.evaluate(() => {
    const el = document.querySelector('#pPop .indicator');
    const cs = getComputedStyle(el);
    return { scale: cs.scale, opacity: cs.opacity, anims: el.getAnimations().length };
  });
  check('pop: after the end no fill - final state is the normal one', after.scale === 'none' && after.opacity === '1' && after.anims === 0, JSON.stringify(after));
  eq('control: an indicator without .indicator-pop has no animation', (await css(page, 'iBell', ['animationName'])).animationName, 'none');
  const replay = await page.evaluate(() => {
    const old = document.querySelector('#pPop .indicator');
    const fresh = old.cloneNode();
    fresh.textContent = '2';
    old.replaceWith(fresh);
    return {
      fresh: fresh.getAnimations().some((a) => a.animationName === 'indicatorPop'),
    };
  });
  check('pop: a replaced element plays again (the documented way to show a new number)', replay.fresh);
  await page.close();

  const still = await open(browser, '/', undefined, { reducedMotion: 'reduce' });
  eq('reduced motion: the ping ring is gone', (await css(still, 'iPing', ['display'], '::after')).display, 'none');
  const dotStill = await box(still, 'iPing');
  check('reduced motion: the dot itself stays', dotStill.w > 0 && dotStill.h > 0);
  const popStill = await still.evaluate(() => {
    const el = document.createElement('span');
    el.className = 'indicator indicator-pop';
    el.textContent = '1';
    document.getElementById('pPop').append(el);
    return { name: getComputedStyle(el).animationName, anims: el.getAnimations().length };
  });
  check('reduced motion: no pop', popStill.name === 'none' && popStill.anims === 0, JSON.stringify(popStill));
  await still.close();
}

async function admin(browser) {
  // Wide sidebar: in the row, at the end, no ring
  let page = await open(browser, '/admin-lg');
  let n = await box(page, 'nCount');
  let l = await box(page, 'lCount');
  const pad = await page.evaluate(() => parseFloat(getComputedStyle(document.getElementById('lCount')).paddingRight));
  eq('wide: indicator back in the flow (relative)', (await css(page, 'nCount', ['position'])).position, 'relative');
  near('wide: pushed to the end of the row', n.right, l.right - pad);
  near('wide: vertically centred in the link', n.cy, l.cy);
  const wideRing = (await css(page, 'nCount', ['boxShadow'])).boxShadow;
  check('wide: no ring next to text', !/ 2px/.test(wideRing) && (wideRing === 'none' || wideRing.startsWith('rgba(0, 0, 0, 0)')), wideRing);
  const navIcon = await page.evaluate(() => document.querySelector('#nIcon svg').getBoundingClientRect().width);
  const rem = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
  near('wide: icon inside the indicator not blown up by the nav rule', navIcon, 0.75 * rem, 0.1);
  eq('wide: icon font inside the indicator keeps 0.75rem (nav sets 1.25rem on every i)',
    (await css(page, 'fIcon', ['fontSize'])).fontSize, `${0.75 * rem}px`);
  const sub = await box(page, 'nSub');
  const subLink = await box(page, 'lSub');
  check('wide: submenu entry - at the end of its row', sub.right > subLink.right - 20 && sub.right <= subLink.right, `${sub.right} vs ${subLink.right}`);
  // A branch: the arrow must not split the free space with the indicator
  const branch = await box(page, 'nBranch');
  const summary = await box(page, 'sBranch');
  check('wide: branch indicator near the end, not in the middle', branch.cx > summary.x + summary.w * 0.75, `${branch.cx} in ${summary.x}..${summary.right}`);
  await page.close();

  // Collapsed: on the icon
  for (const [route, topPad] of [['/admin-md', 4], ['/admin-sm', 8]]) {
    page = await open(browser, route);
    n = await box(page, 'nCount');
    l = await box(page, 'lCount');
    eq(`${route}: absolute on the icon`, (await css(page, 'nCount', ['position'])).position, 'absolute');
    near(`${route}: left edge just right of the link centre`, n.x, l.cx + 0.25 * rem);
    near(`${route}: top edge ${topPad}px into the link`, n.y, l.y + topPad);
    const ringIdle = (await css(page, 'nCount', ['boxShadow'])).boxShadow;
    const ringActive = (await css(page, 'nActive', ['boxShadow'])).boxShadow;
    check(`${route}: ring on the active (primary) tile differs from the idle one`, ringIdle !== ringActive, `${ringIdle} | ${ringActive}`);
    const primary = await page.evaluate(() => {
      const s = document.createElement('span');
      s.style.color = 'var(--primary)';
      document.body.append(s);
      return getComputedStyle(s).color;
    });
    check(`${route}: active tile ring = primary`, ringActive.includes(primary), ringActive);
    await page.close();
  }

  // Phone: bottom bar on the icon, drawer back in a row
  page = await open(browser, '/admin-lg', { width: 390, height: 800 });
  n = await box(page, 'nCount');
  l = await box(page, 'lCount');
  eq('phone bar: absolute on the icon', (await css(page, 'nCount', ['position'])).position, 'absolute');
  near('phone bar: left edge just right of the tile centre', n.x, l.cx + 0.25 * rem);
  eq('phone drawer: back in the row', (await css(page, 'nDrawer', ['position'])).position, 'relative');
  const fd = await css(page, 'fDrawer', ['fontSize', 'marginRight']);
  eq('phone drawer: icon font in the indicator not 1.5rem', fd.fontSize, `${0.75 * rem}px`);
  eq('phone drawer: no 16px !important margin on that icon', fd.marginRight, '0px');
  // Header: a bell with an indicator is still "only .btn-icon" and stays on the title row
  const h1 = await page.evaluate(() => document.querySelector('.dashboard-header h1').getBoundingClientRect());
  const bell = await box(page, 'hBell');
  check('phone header: the bell with an indicator stays on the title row', bell.y < h1.bottom && bell.bottom > h1.y, `bell ${bell.y}-${bell.bottom}, h1 ${h1.y}-${h1.bottom}`);
  await page.close();
}

const browser = await chromium.launch();
try {
  await buttons(browser);
  await admin(browser);
} catch (e) {
  failed++;
  console.log('FAIL  crashed: ' + (e && e.stack ? e.stack : e));
} finally {
  // browser.close() can hang on this machine - race it, then exit with the result
  setTimeout(() => process.exit(failed ? 1 : 0), 3000);
  await browser.close();
  console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED');
  process.exit(failed ? 1 : 0);
}

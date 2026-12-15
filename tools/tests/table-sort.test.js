/**
 * molique - sortable table header (.table-sort) in a real browser.
 *
 * The component is pure CSS driven by ONE attribute: aria-sort on the <th>.
 * Everything it promises is therefore measured on live elements:
 *   - the arrow follows aria-sort (neutral / up / down), nothing else;
 *   - the label looks like the header, not like a link;
 *   - the whole header cell is the hit area, not just the label;
 *   - a <button> variant does not inflate the header row (also with a
 *     coarse pointer, where molique forces 44px on every other button);
 *   - on .thead-dark / .thead-primary the accent falls back to the text color.
 *
 * Every claim has a negative control - a header without .table-sort, a plain
 * <button>, an aria-sort the component must ignore.
 *
 * Needs Playwright, which is not a dependency of this repo: without it the test
 * skips. Install it elsewhere and point NODE_PATH at it. npm run test:table-sort
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const require = createRequire(import.meta.url);
const SHOTS = process.env.MOLIQUE_SHOT_DIR || '';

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
const eq = (name, got, want) => check(name, got === want, `got ${JSON.stringify(got)} want ${JSON.stringify(want)}`);

const PAGE = `<!doctype html><html lang="pl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/molique-style.css"></head>
<body style="padding:24px">
<span id="primaryProbe" style="color:var(--primary)">primary</span>

<div class="table-wrapper">
  <table class="table">
    <thead class="thead-light">
      <tr>
        <th id="thNeutral"><a class="table-sort" id="aNeutral" href="?sortuj=klient">Klient</a></th>
        <th id="thAsc" aria-sort="ascending"><a class="table-sort" id="aAsc" href="?sortuj=data-desc">Data</a></th>
        <th id="thDesc" aria-sort="descending"><a class="table-sort" id="aDesc" href="?sortuj=kwota">Kwota</a></th>
        <th id="thNone" aria-sort="none"><a class="table-sort" id="aNone" href="?sortuj=status">Status</a></th>
        <!-- NEGATIVE CONTROL: a plain header, no .table-sort -->
        <th id="thPlain">Uwagi</th>
      </tr>
    </thead>
    <tbody><tr><td>A</td><td>1</td><td>2</td><td>3</td><td>4</td></tr></tbody>
  </table>
</div>

<!-- the same, with buttons (sorting in JS) and a dense table -->
<div class="table-wrapper mt-3">
  <table class="table table-sm" id="tSm">
    <thead class="thead-light">
      <tr>
        <th id="thBtn" aria-sort="ascending"><button type="button" class="table-sort" id="bAsc">Klient</button></th>
        <th id="thLink"><a class="table-sort" id="aSm" href="#">Data</a></th>
        <!-- NEGATIVE CONTROL: a plain button in a header keeps the global rule -->
        <th id="thPlainBtn"><button type="button" id="bPlain">Kwota</button></th>
      </tr>
    </thead>
    <tbody><tr><td>A</td><td>1</td><td>2</td></tr></tbody>
  </table>
</div>

<div class="table-wrapper mt-3">
  <table class="table">
    <thead class="thead-primary">
      <tr>
        <th id="thPrim" aria-sort="ascending"><a class="table-sort" id="aPrim" href="#">Klient</a></th>
        <th><a class="table-sort" id="aPrim2" href="#">Data</a></th>
      </tr>
    </thead>
  </table>
</div>

<div class="table-wrapper mt-3">
  <table class="table">
    <thead class="thead-dark">
      <tr><th id="thDark" aria-sort="descending"><a class="table-sort" id="aDark" href="#">Klient</a></th></tr>
    </thead>
  </table>
</div>

<!-- an integrator color, set on the table -->
<div class="table-wrapper mt-3">
  <table class="table" style="--table-sort-active-color: rgb(200, 0, 100)">
    <thead class="thead-light">
      <tr><th id="thCustom" aria-sort="ascending"><a class="table-sort" id="aCustom" href="#">Klient</a></th></tr>
    </thead>
  </table>
</div>
</body></html>`;

const serve = async (page) => {
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/') return route.fulfill({ contentType: 'text/html; charset=utf-8', body: PAGE });
    if (url.pathname.startsWith('/css/')) {
      const file = path.join(ROOT, url.pathname);
      if (fs.existsSync(file)) {
        return route.fulfill({ contentType: 'text/css; charset=utf-8', body: fs.readFileSync(file, 'utf8') });
      }
    }
    return route.fulfill({ status: 404, body: '' });
  });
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

const box = (page, id) =>
  page.evaluate((i) => {
    const r = document.getElementById(i).getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  }, id);

/* What a click at a point inside the header cell lands on. */
const hitAt = (page, thId, fx, fy) =>
  page.evaluate(
    ([i, a, b]) => {
      const r = document.getElementById(i).getBoundingClientRect();
      const el = document.elementFromPoint(r.x + r.width * a, r.y + r.height * b);
      return el ? el.id || el.tagName : null;
    },
    [thId, fx, fy]
  );

const isNeutral = (mask) => (mask.match(/polyline/g) || []).length === 2 && !/line x1/.test(mask);
const isArrow = (mask) => /line x1/.test(mask);

const browser = await chromium.launch();

/* ---------- desktop, fine pointer ---------- */
{
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  await serve(page);
  await page.goto('http://molique.test/');

  const primary = (await css(page, 'primaryProbe', ['color'])).color;

  /* 1. the arrow follows aria-sort and nothing else */
  const n = await css(page, 'aNeutral', ['maskImage', 'opacity', 'backgroundColor', 'rotate'], '::after');
  const th = await css(page, 'thNeutral', ['color', 'fontWeight', 'textTransform', 'fontSize', 'letterSpacing']);
  check('bez aria-sort: znak gora-dol', isNeutral(n.maskImage), n.maskImage.slice(0, 60));
  eq('bez aria-sort: przygaszony', n.opacity, '0.4');
  eq('bez aria-sort: w kolorze naglowka', n.backgroundColor, th.color);

  const none = await css(page, 'aNone', ['maskImage', 'opacity'], '::after');
  check('aria-sort="none": tak samo jak bez atrybutu', isNeutral(none.maskImage) && none.opacity === '0.4');

  const asc = await css(page, 'aAsc', ['maskImage', 'opacity', 'backgroundColor', 'rotate'], '::after');
  check('ascending: strzalka', isArrow(asc.maskImage));
  eq('ascending: pelne krycie', asc.opacity, '1');
  eq('ascending: kolor primary', asc.backgroundColor, primary);
  eq('ascending: strzalka w gore (bez obrotu)', asc.rotate, 'none');

  const desc = await css(page, 'aDesc', ['maskImage', 'rotate', 'backgroundColor'], '::after');
  check('descending: strzalka', isArrow(desc.maskImage));
  eq('descending: obrocona w dol', desc.rotate, '180deg');
  eq('descending: kolor primary', desc.backgroundColor, primary);

  /* NEGATIVE CONTROL: a plain header has no ::after icon at all */
  const plain = await css(page, 'thPlain', ['content'], '::after');
  check('kontrola: zwykly th nie dostaje ikony', plain.content === 'none' || plain.content === 'normal', plain.content);

  /* 2. the label looks like the header, not like a link */
  const a = await css(page, 'aNeutral', ['color', 'fontWeight', 'textTransform', 'fontSize', 'letterSpacing', 'textDecorationLine']);
  eq('etykieta: kolor naglowka, nie linku', a.color, th.color);
  check('kontrola: link poza .table-sort bylby w primary', th.color !== primary, `${th.color} vs ${primary}`);
  eq('etykieta: waga naglowka', a.fontWeight, th.fontWeight);
  eq('etykieta: wersaliki naglowka', a.textTransform, th.textTransform);
  eq('etykieta: rozmiar naglowka', a.fontSize, th.fontSize);
  eq('etykieta: rozstrzelenie naglowka', a.letterSpacing, th.letterSpacing);
  eq('etykieta: bez podkreslenia', a.textDecorationLine, 'none');

  /* 3. the whole header cell is the hit area */
  const thBox = await box(page, 'thNeutral');
  const aBox = await box(page, 'aNeutral');
  check('etykieta jest mniejsza niz komorka (inaczej test nic nie mowi)', aBox.w < thBox.w - 20 && aBox.h < thBox.h, JSON.stringify({ aBox, thBox }));
  eq('klik w prawy dolny rog komorki trafia w link', await hitAt(page, 'thNeutral', 0.95, 0.9), 'aNeutral');
  eq('klik w lewy gorny rog komorki trafia w link', await hitAt(page, 'thNeutral', 0.03, 0.08), 'aNeutral');
  eq('kontrola: klik w zwykly th trafia w th', await hitAt(page, 'thPlain', 0.95, 0.9), 'thPlain');
  eq('klik nie wycieka do sasiedniej komorki', await hitAt(page, 'thAsc', 0.03, 0.5), 'aAsc');

  /* 4. hover and keyboard focus */
  await page.hover('#thNeutral', { position: { x: thBox.w - 6, y: thBox.h - 4 } });
  await page.waitForTimeout(600); /* color and opacity have a transition */
  const hov = await css(page, 'aNeutral', ['color']);
  const hovIcon = await css(page, 'aNeutral', ['opacity'], '::after');
  eq('hover na rogu komorki: kolor primary', hov.color, primary);
  eq('hover: ikona w pelnym kryciu', hovIcon.opacity, '1');
  await page.mouse.move(0, 0);

  await page.keyboard.press('Tab');
  const focused = await page.evaluate(() => document.activeElement.id);
  eq('Tab trafia w pierwszy sortowalny naglowek', focused, 'aNeutral');
  const ring = await css(page, 'aNeutral', ['outlineStyle', 'outlineWidth']);
  check('fokus z klawiatury: widoczna obwodka', ring.outlineStyle === 'solid' && parseFloat(ring.outlineWidth) >= 2, JSON.stringify(ring));

  /* 5. button variant: same look, no inflated header */
  const bBox = await box(page, 'bAsc');
  const lBox = await box(page, 'aSm');
  check('przycisk: tej samej wysokosci co link', Math.abs(bBox.h - lBox.h) < 1, `${bBox.h} vs ${lBox.h}`);
  const b = await css(page, 'bAsc', ['backgroundColor', 'borderTopWidth', 'paddingTop', 'color']);
  const thB = await css(page, 'thBtn', ['color']);
  eq('przycisk: bez tla', b.backgroundColor, 'rgba(0, 0, 0, 0)');
  eq('przycisk: bez ramki', b.borderTopWidth, '0px');
  eq('przycisk: bez paddingu', b.paddingTop, '0px');
  eq('przycisk: kolor naglowka', b.color, thB.color);
  /* a <button> does NOT inherit type from the header by itself - Chrome's own
     stylesheet gives it text-transform: none, letter-spacing: normal and a
     control font. The link inherits these anyway, so only the button proves
     the reset. */
  const typeProps = ['textTransform', 'letterSpacing', 'fontSize', 'fontWeight', 'fontFamily'];
  const bType = await css(page, 'bAsc', typeProps);
  const thType = await css(page, 'thBtn', typeProps);
  for (const k of typeProps) eq(`przycisk: ${k} naglowka`, bType[k], thType[k]);
  const plainType = await css(page, 'bPlain', ['textTransform']);
  check('kontrola: zwykly przycisk w th NIE ma wersalikow naglowka', plainType.textTransform !== thType.textTransform, plainType.textTransform);
  const plainBtn = await box(page, 'bPlain');
  check('kontrola: zwykly przycisk w th ma 36px', plainBtn.h >= 35.5, String(plainBtn.h));

  /* 6. .table-sm: the cell is still the hit area */
  eq('table-sm: klik w dolna krawedz komorki trafia w przycisk', await hitAt(page, 'thBtn', 0.9, 0.92), 'bAsc');

  /* 7. dark and brand-colored headers: the accent takes the text color */
  const thP = await css(page, 'thPrim', ['color']);
  const prim = await css(page, 'aPrim', ['backgroundColor'], '::after');
  eq('thead-primary: strzalka w kolorze tekstu', prim.backgroundColor, thP.color);
  check('kontrola: tekst thead-primary nie jest primary', thP.color !== primary);
  const thD = await css(page, 'thDark', ['color']);
  const dark = await css(page, 'aDark', ['backgroundColor', 'rotate'], '::after');
  eq('thead-dark: strzalka w kolorze tekstu', dark.backgroundColor, thD.color);
  eq('thead-dark: kierunek dziala', dark.rotate, '180deg');

  await page.hover('#aPrim2');
  await page.waitForTimeout(600);
  eq('thead-primary: hover nie zmienia koloru na niewidoczny', (await css(page, 'aPrim2', ['color'])).color, thP.color);
  /* keyboard focus: Tab from the link before it */
  await page.mouse.move(0, 0);
  await page.focus('#aPrim');
  await page.keyboard.press('Tab');
  eq('Tab przechodzi na nastepny naglowek', await page.evaluate(() => document.activeElement.id), 'aPrim2');
  const ringP = await css(page, 'aPrim2', ['outlineColor', 'outlineStyle']);
  eq('thead-primary: obwodka fokusu w kolorze tekstu', ringP.outlineColor, thP.color);
  eq('thead-primary: obwodka widoczna', ringP.outlineStyle, 'solid');

  /* 8. the token */
  const custom = await css(page, 'aCustom', ['backgroundColor'], '::after');
  eq('--table-sort-active-color ustawiony na tabeli', custom.backgroundColor, 'rgb(200, 0, 100)');

  if (SHOTS) {
    await page.evaluate(() => document.activeElement.blur());
    await page.waitForTimeout(600); /* let the last focus transition settle */
    await page.screenshot({ path: path.join(SHOTS, 'table-sort.png'), fullPage: true });
  }
  await page.close();
}

/* ---------- touch device: coarse pointer forces 44px on buttons ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await serve(page);
  await page.goto('http://molique.test/');
  const coarse = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
  check('kontekst dotykowy ma pointer: coarse (inaczej test nic nie mowi)', coarse);
  const bBox = await box(page, 'bAsc');
  const lBox = await box(page, 'aSm');
  check('dotyk: przycisk .table-sort nie rosnie do 44px', Math.abs(bBox.h - lBox.h) < 1 && bBox.h < 40, `${bBox.h} vs ${lBox.h}`);
  const plainBtn = await box(page, 'bPlain');
  check('kontrola: zwykly przycisk w th rosnie do 44px', plainBtn.h >= 43.5, String(plainBtn.h));
  await ctx.close();
}

console.log(failed ? `\n${failed} nie przeszlo` : '\ntable-sort: wszystko przeszlo');
const r = await Promise.race([browser.close().then(() => 'c'), new Promise((x) => setTimeout(() => x('t'), 3000))]);
if (r === 't') console.log('(close zawisl)');
process.exit(failed ? 1 : 0);

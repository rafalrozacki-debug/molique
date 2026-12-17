/**
 * molique - password strength hint (since 1.7.70), in a real browser.
 *
 * data-password-strength on a password field: a native <meter> and a word
 * under it. What must hold: length first, common passwords and keyboard runs
 * weak whatever their length; below minlength never green; the word follows
 * <html lang>; the bar's colour comes from the native meter (--danger,
 * --warning, --success); the word, not the bar, is what a screen reader gets;
 * and the password never leaves the page.
 *
 * Needs Playwright, which is not a dependency of this repo: without it the test
 * skips. npm run test:password-strength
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

const BODY = `<main class="container py-4" style="max-width:480px">
<div class="card"><div class="card-body">
  <div class="form-floating">
    <input type="password" class="input" id="pw" placeholder=" " autocomplete="new-password" data-password-strength>
    <label for="pw">Password</label>
  </div>
  <div class="form-floating">
    <input type="password" class="input" id="min" placeholder=" " minlength="12" data-password-strength>
    <label for="min">With minlength</label>
  </div>
</div></div>
<input type="password" class="input" id="own" aria-label="Own words" data-password-strength="Bad|Meh|Okay|Great">
<input type="password" class="input" id="hand" aria-label="Hand-written" data-password-strength>
<div class="password-strength" id="handbox"><span class="password-strength-label"></span></div>
<div id="later"></div>
</main>`;
const PAGE = (lang, withJs = true) => `<!doctype html><html${lang ? ` lang="${lang}"` : ''}><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/molique-style.css">
<style>/* Distinct -text tokens: by default they equal --danger etc., so a rule
   using the wrong one would look right. */
:root { --danger-text: rgb(160, 0, 1); --warning-text: rgb(160, 0, 2); --success-text: rgb(160, 0, 3); }</style></head><body>${BODY}
${withJs ? '<script src="/js/molique-script.js"></script>' : ''}</body></html>`;

const browser = await chromium.launch();
const errors = [];

async function openPage(lang = 'pl', withJs = true) {
  const context = await browser.newContext({ viewport: { width: 900, height: 900 } });
  const requests = [];
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    requests.push(url.pathname + url.search);
    if (url.pathname === '/t.html') return route.fulfill({ contentType: 'text/html; charset=utf-8', body: PAGE(lang, withJs) });
    const file = path.join(ROOT, url.pathname);
    if (fs.existsSync(file)) {
      const type = file.endsWith('.css') ? 'text/css' : 'text/javascript';
      return route.fulfill({ contentType: type + '; charset=utf-8', body: fs.readFileSync(file, 'utf8') });
    }
    return route.fulfill({ status: 404, body: '' });
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('http://pw.test/t.html', { waitUntil: 'load' });
  if (withJs) await page.waitForFunction(() => window.MoliquePasswordStrength, null, { timeout: 5000 }).catch(() => {});
  return { page, requests };
}

const state = (page, id) => page.evaluate((i) => {
  const f = document.getElementById(i);
  const ids = (f.getAttribute('aria-describedby') || '').split(/\s+/);
  const box = [...document.querySelectorAll('.password-strength')].find((b) => ids.includes(b.querySelector('.password-strength-label')?.id));
  if (!box) return null;
  const m = box.querySelector('meter');
  return { score: box.dataset.score, word: box.querySelector('.password-strength-label').textContent, value: m ? m.value : null };
}, id);
const tokenColor = (page, name) => page.evaluate((n) => { const p = document.createElement('i'); p.style.color = `var(${n})`; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return c; }, name);
async function pixel(page, locator, fx) {
  const r = await locator.boundingBox();
  const shot = await page.screenshot({ clip: { x: r.x + r.width * fx, y: r.y + r.height / 2, width: 1, height: 1 } });
  return page.evaluate(async (b64) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = 1; c.height = 1; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, 1, 1).data; return `rgb(${d[0]}, ${d[1]}, ${d[2]})`;
  }, shot.toString('base64'));
}

// ------------------------------------------------------------- 1. scoring
{
  const { page, requests } = await openPage('pl');
  const CASES = [
    ['', 0], ['password', 1], ['Password', 1], ['qwerty123', 1], ['zaq12wsx', 1], ['12345678', 1], ['87654321', 1],
    ['aaaaaaaaaaaaaaaaaaaa', 1], ['abababababababab', 1], ['kot123', 1], ['kotek123', 2], ['Kotek12!', 3],
    ['kotekmruczek', 3], ['Tr0ub4dor&3', 3], ['korekta pociąg ławka', 4], ['Kotek-Mruczek', 4], ['301948572613', 3],
    // only the keyboard / alphabet run rule catches these (forwards and back)
    ['asdfghjkl', 1], ['lkjhgfdsa', 1], ['abcdefghijkl', 1],
    // seven different emoji are 14 UTF-16 units but seven characters: short
    ['😀😺🚀🍕🎉🌍🔑', 1],
  ];
  const got = await page.evaluate((cases) => cases.map(([p]) => MoliquePasswordStrength.score(p)), CASES);
  CASES.forEach(([p, want], i) => check(`1.${i + 1} score("${p}") = ${want}`, got[i] === want, 'got ' + got[i]));

  // ------------------------------------------------- 2. the element and ARIA
  const el = await page.evaluate(() => {
    const f = document.getElementById('pw');
    const wrap = f.closest('.form-floating');
    const box = wrap.nextElementSibling;
    const m = box && box.querySelector('meter');
    const label = box && box.querySelector('.password-strength-label');
    return {
      afterWrap: !!box && box.classList.contains('password-strength'),
      labelStillAfterInput: f.nextElementSibling && f.nextElementSibling.tagName,
      meter: m && [m.min, m.max, m.low, m.high, m.optimum].join(','),
      meterHidden: m && m.getAttribute('aria-hidden'),
      described: label && (f.getAttribute('aria-describedby') || '').split(' ').includes(label.id),
      margin: box && getComputedStyle(box).marginTop,
    };
  });
  check('2.1 the bar goes under the whole .form-floating', el.afterWrap, JSON.stringify(el));
  check('2.2 ...so the floating label stays right after its input', el.labelStillAfterInput === 'LABEL');
  check('2.3 a native meter 0-4, low 1.5, high 2.5, optimum 4', el.meter === '0,4,1.5,2.5,4', el.meter);
  check('2.4 the bar is hidden from a screen reader, the word is linked (aria-describedby)', el.meterHidden === 'true' && el.described === true);
  check('2.5 in .card-body no extra margin (the gap already spaces it)', el.margin === '0px', el.margin);

  // ------------------------------------------------- 3. typing, words, colours
  await page.click('#pw');
  await page.keyboard.type('kot');
  let s = await state(page, 'pw');
  check('3.1 a short password: weak, "Słabe" (lang pl)', s.score === '1' && s.word === 'Słabe' && s.value === 1, JSON.stringify(s));
  const label = page.locator('.form-floating:has(#pw) + .password-strength .password-strength-label');
  const meter = page.locator('.form-floating:has(#pw) + .password-strength meter');
  check('3.2 weak: the word in --danger-text', (await label.evaluate((e) => getComputedStyle(e).color)) === (await tokenColor(page, '--danger-text')));
  check('3.3 weak: the bar is --danger (native meter, low region)', (await pixel(page, meter, 0.05)) === (await tokenColor(page, '--danger')));
  await page.keyboard.type('ek123');
  s = await state(page, 'pw');
  check('3.4 "kotek123": fair, "Średnie", --warning bar', s.score === '2' && s.word === 'Średnie' && (await pixel(page, meter, 0.05)) === (await tokenColor(page, '--warning')), JSON.stringify(s));
  check('3.5 fair: the word in --warning-text', (await label.evaluate((e) => getComputedStyle(e).color)) === (await tokenColor(page, '--warning-text')));
  await page.fill('#pw', 'korekta pociąg ławka');
  s = await state(page, 'pw');
  check('3.6 a long passphrase: strong, "Bardzo dobre", --success bar', s.score === '4' && s.word === 'Bardzo dobre' && (await pixel(page, meter, 0.9)) === (await tokenColor(page, '--success')), JSON.stringify(s));
  check('3.7 strong: the word in --success-text', (await label.evaluate((e) => getComputedStyle(e).color)) === (await tokenColor(page, '--success-text')));
  await page.fill('#pw', '');
  s = await state(page, 'pw');
  check('3.8 empty: no word, empty bar', s.score === '0' && s.word === '' && s.value === 0, JSON.stringify(s));

  // ------------------------------------------------ 4. minlength and options
  await page.fill('#min', 'Kotek12!');
  s = await state(page, 'min');
  check('4.1 below minlength: never more than weak, and it says why', s.score === '1' && s.word === 'Za krótkie (min. 12)', JSON.stringify(s));
  await page.fill('#min', 'Kotek12!Mruczek');
  s = await state(page, 'min');
  check('4.2 ...and above it, the real level', s.score === '4', JSON.stringify(s));
  await page.fill('#own', 'kotek123');
  s = await state(page, 'own');
  check('4.3 own words from the attribute', s.word === 'Meh', JSON.stringify(s));
  await page.fill('#hand', 'kotek123');
  check('4.4 a hand-written .password-strength right after the field is used, not duplicated',
    await page.evaluate(() => document.querySelectorAll('#handbox meter').length === 1 && document.querySelector('#handbox').nextElementSibling?.id === 'later'));
  await page.evaluate(() => { window.__levels = []; document.getElementById('pw').addEventListener('password:strength', (e) => window.__levels.push(e.detail.score)); });
  await page.fill('#pw', '');
  await page.click('#pw');
  await page.keyboard.type('kotek123x');
  check('4.5 password:strength fires only when the level changes', JSON.stringify(await page.evaluate(() => window.__levels)) === '[1,2]', JSON.stringify(await page.evaluate(() => window.__levels)));
  await page.evaluate(() => { document.getElementById('later').innerHTML = '<input type="password" class="input" id="late" aria-label="Late" data-password-strength>'; });
  await page.fill('#late', 'password');
  check('4.6 a field added later works (delegation)', (await state(page, 'late'))?.word === 'Słabe');
  await page.evaluate(() => { const f = document.getElementById('pw'); f.value = 'Kotek-Mruczek'; MoliquePasswordStrength.update(f); });
  check('4.7 MoliquePasswordStrength.update after .value from code', (await state(page, 'pw')).score === '4');
  const before = requests.length;
  await page.fill('#pw', 'tajne-haslo-do-banku');
  await page.waitForTimeout(300);
  check('4.8 typing a password makes no request at all', requests.length === before && !requests.some((r) => r.includes('tajne')), requests.slice(before).join(', '));
  await page.context().close();
}

// --------------------------------------------------------- 5. languages
for (const [lang, want] of [['en', 'Fair'], ['de', 'Mittel'], ['', 'Fair'], ['pl-PL', 'Średnie']]) {
  const { page } = await openPage(lang);
  await page.fill('#pw', 'kotek123');
  check(`5.${lang || 'none'} <html lang="${lang}"> gives "${want}"`, (await state(page, 'pw')).word === want, (await state(page, 'pw')).word);
  await page.context().close();
}

// --------------------------------------------------------- 6. without JS
{
  const { page } = await openPage('pl', false);
  await page.fill('#pw', 'kotek123');
  check('6.1 without JS: no bar, the field works as usual', (await page.evaluate(() => document.querySelectorAll('.password-strength meter').length)) === 0 && (await page.inputValue('#pw')) === 'kotek123');
  await page.context().close();
}

check('no page errors', errors.length === 0, errors.join(' | '));
await browser.close();
console.log(failed ? `\n${failed} FAIL` : '\nall PASS');
process.exit(failed ? 1 : 0);

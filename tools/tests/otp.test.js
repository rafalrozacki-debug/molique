/**
 * molique - one-time code field .otp (since 1.7.69), in a real browser.
 *
 * One native <input autocomplete="one-time-code"> drawn as separate cells by
 * js/modules/molique-otp.js. What must hold: the field stays the one real,
 * labelled, focusable input (autofill, paste, screen reader, form submit);
 * the cells follow its value; a paste is cleaned BEFORE maxlength cuts it;
 * otp:complete fires once; without JS it is a plain readable field; six cells
 * fit a 320px phone.
 *
 * Loaded the way a page loads it: molique-script.js autoloads the module from
 * /js/modules/. Needs Playwright, which is not a dependency of this repo:
 * without it the test skips. npm run test:otp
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

const BODY = `<main class="container py-4">
<form id="f" onsubmit="event.preventDefault(); window.__submits = (window.__submits || 0) + 1">
  <label for="code">Code from the SMS</label>
  <div class="otp" id="box">
    <input id="code" class="input otp-input" name="code" type="text" inputmode="numeric"
      autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required>
  </div>
  <button id="send" type="submit">Send</button>
</form>
<label for="txt">Recovery code</label>
<div class="otp" id="tbox"><input id="txt" class="input otp-input" type="text" maxlength="4"></div>
<form id="af" onsubmit="event.preventDefault(); window.__auto = (window.__auto || 0) + 1">
  <div class="otp" id="abox" data-otp-autosubmit><input id="auto" class="input otp-input" inputmode="numeric" maxlength="4" aria-label="Auto"></div>
</form>
<form id="rf"><div class="otp" id="rbox"><input id="pre" class="input otp-input" inputmode="numeric" maxlength="6" value="12 34" aria-label="Prefilled"></div></form>
<div class="otp" id="nobox"><input class="input otp-input" aria-label="No limit"></div>
<div id="later"></div>
</main>`;
const PAGE = (withJs) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/molique-style.css"></head><body>${BODY}
${withJs ? '<script src="/js/molique-script.js"></script>' : ''}</body></html>`;

const browser = await chromium.launch();
const errors = [];
const warnings = [];

async function openPage({ js = true, width = 1000, reducedMotion = 'no-preference' } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 800 }, reducedMotion });
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/t.html') return route.fulfill({ contentType: 'text/html; charset=utf-8', body: PAGE(js) });
    const file = path.join(ROOT, url.pathname);
    if (fs.existsSync(file)) {
      const type = file.endsWith('.css') ? 'text/css' : 'text/javascript';
      return route.fulfill({ contentType: type + '; charset=utf-8', body: fs.readFileSync(file, 'utf8') });
    }
    return route.fulfill({ status: 404, body: '' });
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'warning') warnings.push(m.text()); });
  await page.goto('http://otp.test/t.html', { waitUntil: 'load' });
  if (js) await page.waitForFunction(() => document.getElementById('box').classList.contains('is-ready'), null, { timeout: 5000 }).catch(() => {});
  return page;
}

const slots = (page, box = 'box') =>
  page.evaluate((b) => [...document.querySelectorAll('#' + b + ' .otp-slot')].map((s) => (s.classList.contains('is-active') ? '[' + s.textContent + ']' : s.textContent || '_')).join(''), box);
const value = (page, id = 'code') => page.evaluate((i) => document.getElementById(i).value, id);
const paste = (page, id, text) => page.evaluate(([i, t]) => {
  const el = document.getElementById(i);
  el.focus();
  const dt = new DataTransfer();
  dt.setData('text', t);
  el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
}, [id, text]);

// ------------------------------------------------------------- 1. building
{
  const page = await openPage();
  const b = await page.evaluate(() => ({
    ready: document.getElementById('box').classList.contains('is-ready'),
    cells: document.querySelectorAll('#box .otp-slot').length,
    hidden: document.querySelector('#box .otp-slots')?.getAttribute('aria-hidden'),
    tcells: document.querySelectorAll('#tbox .otp-slot').length,
  }));
  check('1.1 the autoloader draws the cells (.is-ready)', b.ready === true);
  check('1.2 as many cells as maxlength (6 and 4)', b.cells === 6 && b.tcells === 4, JSON.stringify(b));
  check('1.3 the cells are hidden from a screen reader (the input is what it reads)', b.hidden === 'true');
  check('1.4 the input is still the labelled field', (await page.getByLabel('Code from the SMS').count()) === 1);
  const geo = await page.evaluate(() => {
    const i = document.getElementById('code').getBoundingClientRect();
    const s = document.querySelector('#box .otp-slots').getBoundingClientRect();
    return { dx: Math.abs(i.left - s.left) + Math.abs(i.right - s.right), dy: Math.abs(i.top - s.top) + Math.abs(i.bottom - s.bottom), font: parseFloat(getComputedStyle(document.getElementById('code')).fontSize), op: getComputedStyle(document.getElementById('code')).opacity };
  });
  check('1.5 the invisible field lies exactly over the cells (a tap anywhere hits it)', geo.dx < 1 && geo.dy < 1, JSON.stringify(geo));
  check('1.6 field font >= 16px (no iOS zoom on focus)', geo.font >= 16, String(geo.font));
  check('1.7 the field is invisible, not hidden (opacity 0, still focusable)', geo.op === '0');

  // ----------------------------------------------------------- 2. typing
  await page.click('#box');
  check('2.1 focus: the first cell is active', (await slots(page)) === '[]_____', await slots(page));
  const caret = await page.evaluate(() => getComputedStyle(document.querySelector('#box .otp-slot.is-active'), '::after').animationName);
  check('2.2 the empty active cell draws a blinking caret', caret === 'otpCaretBlink', caret);
  await page.keyboard.type('12a3');
  check('2.3 a letter in a numeric field is dropped', (await value(page)) === '123', await value(page));
  check('2.4 the cells follow the value, the next one is active', (await slots(page)) === '123[]__', await slots(page));
  await page.keyboard.press('Backspace');
  check('2.5 Backspace takes the last digit back', (await slots(page)) === '12[]___', await slots(page));
  await page.mouse.click(...(await page.evaluate(() => { const r = document.querySelector('#box .otp-slot').getBoundingClientRect(); return [r.left + 5, r.top + 5]; })));
  await page.waitForTimeout(50);
  const sel = await page.evaluate(() => document.getElementById('code').selectionStart);
  check('2.6 a click on the first cell keeps the caret at the end', sel === 2, String(sel));
  await page.evaluate(() => { window.__complete = []; document.addEventListener('otp:complete', (e) => window.__complete.push(e.detail.value)); });
  await page.keyboard.type('3456789');
  check('2.7 maxlength stops at six', (await value(page)) === '123456');
  check('2.8 when full, the last cell stays active (no caret)', (await slots(page)) === '12345[6]', await slots(page));
  check('2.9 otp:complete fired once, with the value', JSON.stringify(await page.evaluate(() => window.__complete)) === '["123456"]', JSON.stringify(await page.evaluate(() => window.__complete)));
  await page.keyboard.press('Backspace');
  await page.keyboard.type('6');
  check('2.10 ...and again after the code changed and was full again', (await page.evaluate(() => window.__complete.length)) === 2);
  await page.evaluate(() => MoliqueOtp.update(document.getElementById('code')));
  check('2.10b a redraw of a field that is already full does not fire it again', (await page.evaluate(() => window.__complete.length)) === 2);
  await page.click('#send');
  await page.locator('#send').focus();
  check('2.11 blur: no active cell', !(await slots(page)).includes('['), await slots(page));
  check('2.12 the form submits the value under the input\'s name', (await page.evaluate(() => new FormData(document.getElementById('f')).get('code'))) === '123456');

  // ----------------------------------------------------------- 3. paste
  await page.evaluate(() => { document.getElementById('code').value = ''; MoliqueOtp.update(document.getElementById('code')); });
  await paste(page, 'code', '123-456');
  check('3.1 "123-456" pasted gives 123456 (cleaned BEFORE maxlength cuts it)', (await value(page)) === '123456', await value(page));
  check('3.2 the cells show the pasted code', (await slots(page)).replace(/[[\]]/g, '') === '123456', await slots(page));
  await page.evaluate(() => { document.getElementById('code').value = ''; MoliqueOtp.update(document.getElementById('code')); });
  await paste(page, 'code', 'Your code: 987 654. Do not share it.');
  check('3.3 a whole SMS pasted keeps only the code', (await value(page)) === '987654', await value(page));
  await paste(page, 'txt', 'ab-12');
  check('3.4 a field without inputmode="numeric" keeps letters', (await value(page, 'txt')) === 'ab12', await value(page, 'txt'));

  // ------------------------------------------------- 4. validity and API
  await page.evaluate(() => { const i = document.getElementById('code'); i.value = '12'; MoliqueOtp.update(i); window.__submits = 0; });
  await page.click('#send');
  // after the border-color transition
  await page.waitForTimeout(500);
  const border = await page.evaluate(() => getComputedStyle(document.querySelector('#box .otp-slot')).borderTopColor);
  const danger = await page.evaluate(() => { const p = document.createElement('i'); p.style.color = 'var(--danger)'; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return c; });
  check('4.1 an incomplete code after a submit attempt: the cells go red (:user-invalid)', border === danger, border + ' vs ' + danger);
  check('4.2 ...and the browser blocked the submit (pattern + required)', !(await page.evaluate(() => window.__submits)));
  check('4.3 a server value is cleaned on build ("12 34")', (await value(page, 'pre')) === '1234' && (await slots(page, 'rbox')) === '1234__');
  await page.evaluate(() => { const i = document.getElementById('pre'); i.value = '555'; MoliqueOtp.update(i); });
  check('4.4 MoliqueOtp.update after .value from code', (await slots(page, 'rbox')) === '555___');
  await page.evaluate(() => document.getElementById('rf').reset());
  await page.waitForTimeout(50);
  check('4.5 form reset redraws the cells (back to the HTML value)', (await slots(page, 'rbox')) === '1234__', await slots(page, 'rbox'));
  await page.click('#abox');
  await page.keyboard.type('4321');
  await page.waitForTimeout(100);
  check('4.6 data-otp-autosubmit submits the form when the code is full', (await page.evaluate(() => window.__auto)) === 1);
  check('4.7 a field without maxlength gets a console warning and no cells',
    warnings.some((w) => w.includes('[molique-otp]') && w.includes('maxlength')) && (await page.evaluate(() => document.querySelectorAll('#nobox .otp-slot').length)) === 0);
  await page.evaluate(() => { document.getElementById('later').innerHTML = '<div class="otp" id="lbox"><input class="input otp-input" inputmode="numeric" maxlength="5" aria-label="Later"></div>'; });
  await page.waitForTimeout(400);
  check('4.8 a field added later (AJAX) gets its cells', (await page.evaluate(() => document.querySelectorAll('#lbox .otp-slot').length)) === 5);
  await page.context().close();
}

// ------------------------------------------------------- 5. without JS
{
  const page = await openPage({ js: false });
  const s = await page.evaluate(() => {
    const i = getComputedStyle(document.getElementById('code'));
    return { op: i.opacity, pos: i.position, ls: i.letterSpacing, align: i.textAlign, cells: document.querySelectorAll('.otp-slot').length };
  });
  check('5.1 without JS: a visible, normal field', s.op === '1' && s.pos !== 'absolute' && s.cells === 0, JSON.stringify(s));
  check('5.2 ...with spaced, centred digits', parseFloat(s.ls) > 0 && s.align === 'center', JSON.stringify(s));
  await page.fill('#code', '123456');
  check('5.3 ...that takes the code', (await value(page)) === '123456');
  await page.context().close();
}

// ------------------------------------------------------ 6. narrow phone
{
  const page = await openPage({ width: 320 });
  const m = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    right: document.querySelector('#box .otp-slot:last-child').getBoundingClientRect().right,
    cell: document.querySelector('#box .otp-slot').getBoundingClientRect().width,
  }));
  check('6.1 320px: six cells fit, the page does not scroll sideways', m.scroll <= 320 && m.right <= 320, JSON.stringify(m));
  check('6.2 ...and are still usable cells (at least 36px wide)', m.cell >= 36, String(m.cell));
  const wide = await page.evaluate(() => document.querySelector('#tbox').getBoundingClientRect().width);
  check('6.3 four cells keep their full size and do not stretch', Math.round(wide) === 4 * 48 + 3 * 8, String(wide));
  await page.evaluate(() => {
    document.getElementById('later').innerHTML = '<div class="otp" id="xbox"><input id="x12" class="input otp-input" maxlength="12" value="ABCDEFGHJKLM" aria-label="Twelve"></div>';
  });
  await page.waitForTimeout(400);
  // The LAST cell, not the row: html has overflow-x: clip, so neither the row
  // box nor scrollWidth shows cells that spill out - they are just cut off.
  const twelve = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, right: document.querySelector('#xbox .otp-slot:last-child').getBoundingClientRect().right, cells: document.querySelectorAll('#xbox .otp-slot').length }));
  check('6.4 twelve FILLED cells at 320px still do not push the page sideways', twelve.cells === 12 && twelve.scroll <= 320 && twelve.right <= 320, JSON.stringify(twelve));
  // Without min-inline-size: 0 a shrinking cell stops at its letter, so an M
  // cell came out 22px and an I cell 16px - a ragged row.
  const widths = await page.evaluate(() => [...document.querySelectorAll('#xbox .otp-slot')].map((s) => s.getBoundingClientRect().width));
  check('6.5 ...and all twelve are the same width, whatever the letter', Math.max(...widths) - Math.min(...widths) < 0.5, widths.map((w) => w.toFixed(1)).join(' '));
  await page.context().close();
}

// --------------------------------------------------- 7. reduced motion
{
  const page = await openPage({ reducedMotion: 'reduce' });
  await page.click('#box');
  const caret = await page.evaluate(() => getComputedStyle(document.querySelector('#box .otp-slot.is-active'), '::after').animationName);
  check('7.1 reduced motion: the caret does not blink', caret === 'none', caret);
  await page.context().close();
}

check('no page errors', errors.length === 0, errors.join(' | '));
await browser.close();
console.log(failed ? `\n${failed} FAIL` : '\nall PASS');
process.exit(failed ? 1 : 0);

/**
 * molique - the checklist (.checklist, since 1.8.12), in a real browser.
 *
 *   - ticking: a click on the text, on the gap and on the padding of the row
 *     ticks the item, a click on a button in the row does not;
 *   - done: only the text is crossed out, not the details, not the subtasks;
 *   - layout: the box and the actions stand at the first line of a long text,
 *     a menu does not make the row taller, subtasks start under the text;
 *   - the size of a finger on a touch screen, no overflow at 320px, contrast.
 *
 * Needs Playwright, which is not a dependency of this repo: without it the
 * test skips. npm run test:checklist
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
const near = (name, got, want, by = 1) => check(name, Math.abs(got - want) <= by, `got ${got.toFixed(1)} want ${want.toFixed(1)}`);

const LONG = 'Zamówić materiał na elewację, sprawdzić termin dostawy i potwierdzić z kierownikiem budowy, że ktoś odbierze towar';
const item = (id, text, { details = '', actions = '', sub = '', attrs = '' } = {}) => `<li class="checklist-item" id="${id}">
  <input type="checkbox" class="form-check-input" id="${id}-box" ${details ? `aria-describedby="${id}-info"` : ''} ${attrs}>
  <label class="checklist-label" for="${id}-box">${text}</label>
  ${details ? `<div class="checklist-details" id="${id}-info">${details}</div>` : ''}
  ${actions ? `<div class="checklist-actions">${actions}</div>` : ''}
  ${sub ? `<ul class="checklist" role="list">${sub}</ul>` : ''}
</li>`;
const MENU = '<button type="button" class="btn-action btn-icon" aria-label="Więcej">x</button>';
const BIG = '<button type="button" class="btn btn-outline-dark">Zmień</button>';

const PAGE = `<!doctype html><html lang="pl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/molique-style.css">
<style>*, ::before, ::after { transition: none !important }</style></head>
<body style="padding: 16px"><div class="card"><div class="card-body">
<ul class="checklist" role="list" id="list">
  ${item('plain', 'Wysłać ofertę')}
  ${item('menu', 'Oddzwonić', { actions: MENU })}
  ${item('big', 'Podpisać umowę', { actions: BIG })}
  ${item('long', LONG, { details: '<span>Anna Nowak</span><a href="#x">12.01.2027</a>', actions: MENU })}
  ${item('done', 'Zmierzyć okna', { details: 'Jan Kowalski', attrs: 'checked' })}
  ${item('parent', 'Przygotować budowę', { sub: item('child1', 'Ogrodzenie') + item('child2', 'Tablica', { attrs: 'checked' }) })}
  ${item('after', 'Po podzadaniach')}
  ${item('word', 'https://example.com/' + 'bardzo-dluga-nazwa-pliku_'.repeat(4), { actions: MENU })}
  ${item('locked', 'Bez uprawnień', { attrs: 'disabled' })}
</ul>
<ul class="checklist checklist-divided" role="list" id="divided">${item('d1', 'A')}${item('d2', 'B', { sub: item('d3', 'C') + item('d4', 'D') })}</ul>
<ul class="checklist" role="list" id="small" style="--form-check-size: 18px; --checklist-padding: 4px">${item('s1', LONG)}${item('s2', 'B')}</ul>
<ul class="checklist" role="list" id="large" style="font-size: 28px">${item('l1', 'Duży tekst')}</ul>
</div></div></body></html>`;

const browser = await chromium.launch();

async function open(options) {
  const page = await browser.newPage(options);
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.pathname === '/') return r.fulfill({ contentType: 'text/html; charset=utf-8', body: PAGE });
    const f = path.join(ROOT, u.pathname);
    if (fs.existsSync(f)) return r.fulfill({ contentType: 'text/css; charset=utf-8', body: fs.readFileSync(f) });
    return r.fulfill({ status: 404, body: '' });
  });
  await page.goto('http://molique.test/');
  await page.evaluate(() => {
    window.box = (selector) => document.querySelector(selector).getBoundingClientRect().toJSON();
    // The middle of the first line of the text, not of the whole label.
    window.firstLine = (id) => {
      const range = document.createRange();
      range.selectNodeContents(document.querySelector(`#${id} > .checklist-label`));
      const line = range.getClientRects()[0];
      return line.top + line.height / 2;
    };
    window.middle = (selector) => { const r = window.box(selector); return r.top + r.height / 2; };
    window.struck = (selector) => getComputedStyle(document.querySelector(selector)).textDecorationLine === 'line-through';
  });
  return page;
}

try {
  const page = await open({ viewport: { width: 500, height: 1100 }, colorScheme: 'light' });
  const box = (selector) => page.evaluate((s) => window.box(s), selector);
  const struck = (selector) => page.evaluate((s) => window.struck(s), selector);
  const isDone = (id) => page.locator(`#${id}-box`).isChecked();

  /* Ticking */
  const name = await page.getByRole('checkbox', { name: 'Wysłać ofertę', exact: true }).count();
  check('the box is named after the item', name === 1);
  check('a list for the screen reader, with the subtasks as a list inside', await page.getByRole('list').count() === 6, String(await page.getByRole('list').count()));
  check('before: not crossed out', !(await struck('#plain > .checklist-label')));
  await page.click('#plain > .checklist-label');
  check('a click on the text ticks the item', await isDone('plain'));
  check('... and crosses it out at once', await struck('#plain > .checklist-label'));
  await page.click('#plain > .checklist-label');
  check('a second click takes it back', !(await isDone('plain')) && !(await struck('#plain > .checklist-label')));

  const row = await box('#plain');
  const tick = await box('#plain-box');
  await page.mouse.click(tick.right + 5, tick.top + 10);
  check('a click between the box and the text ticks too', await isDone('plain'));
  await page.mouse.click(row.right - 20, row.top + 2);
  check('a click at the far end of the row, in its padding, too', !(await isDone('plain')));
  await page.click('#menu .btn-action');
  await page.click('#big .btn');
  check('a click on a button in the row does not tick', !(await isDone('menu')) && !(await isDone('big')));
  await page.click('#long-info a');
  await page.click('#long-info span');
  check('a click on the details does not tick, and their link works', !(await isDone('long')) && page.url().endsWith('#x'));
  await page.locator('#locked > .checklist-label').click({ force: true });
  check('a disabled item stays as it was', !(await isDone('locked')));
  await page.focus('#plain-box');
  await page.keyboard.press('Space');
  check('the space bar ticks', await isDone('plain'));

  /* Done */
  check('an item done on the server is crossed out from the start', await struck('#done > .checklist-label'));
  check('the details of a done item are not', !(await struck('#done > .checklist-details')));
  await page.click('#parent > .checklist-label');
  check('ticking the parent does not tick or cross out its subtasks', await isDone('parent') && !(await isDone('child1')) && !(await struck('#child1 > .checklist-label')));
  check('a done subtask does not touch the other one', await struck('#child2 > .checklist-label') && !(await struck('#child1 > .checklist-label')));

  /* Layout */
  const at = await page.evaluate(() => Object.fromEntries(['plain', 'long', 's1', 'l1', 'child1'].map((id) => [id, { line: window.firstLine(id), box: window.middle(`#${id}-box`) }])));
  for (const [id, { line, box: middle }] of Object.entries(at)) near(`the box at the first line: ${id}`, middle, line, 1);
  const long = await box('#long > .checklist-label');
  check('control: the long text really takes several lines', long.height > 60, String(long.height));
  near('the menu at the first line of a long text', await page.evaluate(() => window.middle('#long .btn-action')), at.long.line, 1);
  const heights = await page.evaluate(() => ['plain', 'menu', 'big'].map((id) => window.box('#' + id).height));
  check('a menu or a button does not make the row taller', new Set(heights).size === 1, heights.join(' '));
  check('the button stays inside its row', await page.evaluate(() => {
    const [row2, button] = [window.box('#big'), window.box('#big .btn')];
    return button.top >= row2.top && button.bottom <= row2.bottom;
  }));
  const sub = await page.evaluate(() => ({ text: window.box('#parent > .checklist-label').left, box: window.box('#child1-box').left, line: window.box('#parent > .checklist').left + 0.5, middle: window.box('#parent-box').left + window.box('#parent-box').width / 2 }));
  near('the box of a subtask starts where the text of its parent does', sub.box, sub.text, 0.6);
  near('the line runs under the middle of the box', sub.line, sub.middle, 0.6);
  const gaps = await page.evaluate(() => [
    window.box('#menu-box').top - window.box('#plain-box').top,
    window.box('#after-box').top - window.box('#child2-box').top,
  ]);
  near('the same step after the subtasks as between two items', gaps[1], gaps[0], 0.6);
  const borders = await page.evaluate(() => ['d1', 'd2', 'd3', 'd4', 'menu'].map((id) => getComputedStyle(document.getElementById(id)).borderTopWidth));
  check('.checklist-divided: a line between its items only', borders.join() === '0px,1px,0px,0px,0px', borders.join());
  const small = await page.evaluate(() => {
    const line = parseFloat(getComputedStyle(document.querySelector('#s2 > .checklist-label')).lineHeight);
    return { box: window.box('#s2-box').width, row: window.box('#s2').height, wanted: Math.max(line, 18) + 2 * 4 };
  });
  check('--form-check-size sets the box', small.box === 18, String(small.box));
  near('--checklist-padding sets the row', small.row, small.wanted, 0.1);

  /* Contrast of what is done and of the details, both themes */
  for (const theme of ['light', 'dark']) {
    const ratio = await page.evaluate((name2) => {
      document.documentElement.dataset.theme = name2;
      const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const lum = (color) => {
        canvas.clearRect(0, 0, 1, 1);
        canvas.fillStyle = color;
        canvas.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...canvas.getImageData(0, 0, 1, 1).data].map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const back = lum(getComputedStyle(document.querySelector('.card')).backgroundColor);
      return Math.min(...['#done > .checklist-label', '#done > .checklist-details'].map((s) => {
        const text = lum(getComputedStyle(document.querySelector(s)).color);
        return (Math.max(text, back) + 0.05) / (Math.min(text, back) + 0.05);
      }));
    }, theme);
    check(`done text and details are readable, ${theme}`, ratio >= 4.5, ratio.toFixed(2));
  }
  await page.close();

  /* A phone */
  const phone = await open({ viewport: { width: 320, height: 1400 }, hasTouch: true, isMobile: true });
  const rows = await phone.evaluate(() => ['plain', 'menu', 'child1', 's2'].map((id) => window.box('#' + id).height));
  check('touch: every row is at least 44px tall', rows.every((height) => height >= 44), rows.join(' '));
  check('320px: nothing sticks out', await phone.evaluate(() => {
    const edge = document.querySelector('.card-body').getBoundingClientRect().right;
    return [...document.querySelectorAll('.checklist *')].every((el) => el.getBoundingClientRect().right <= edge + 0.5);
  }));
  check('320px: a long address breaks inside its label', await phone.evaluate(() => {
    const label = document.querySelector('#word > .checklist-label');
    return label.scrollWidth <= label.clientWidth && document.querySelector('#word').getBoundingClientRect().height > 50;
  }));
  await phone.tap('#plain > .checklist-label');
  check('a tap ticks', await phone.locator('#plain-box').isChecked());
  await phone.close();
} catch (e) {
  failed++;
  console.log('FAIL  crashed: ' + (e && e.stack ? e.stack : e));
} finally {
  setTimeout(() => process.exit(failed ? 1 : 0), 3000);
  await browser.close();
  console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED');
  process.exit(failed ? 1 : 0);
}

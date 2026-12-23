/**
 * molique - the tag input (data-tag-input, since 1.8.12), in a real browser.
 *
 *   - what adds a tag: Enter, a comma, a pasted list, a suggestion, leaving
 *     the field; what does not: a duplicate, spaces, a key held down;
 *   - what the server gets, also without JavaScript, from a disabled field and
 *     after a reset;
 *   - suggestions: filtered, without the tags already added, from the
 *     keyboard, inside a modal (Esc closes the list, not the modal);
 *   - the look: as tall as an ordinary field, a floating label, a phone.
 *
 * Needs Playwright, which is not a dependency of this repo: without it the
 * test skips. npm run test:tag-input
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

const PAGE = `<!doctype html><html lang="pl-PL"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/molique-style.css"></head>
<body style="padding: 16px">
<form id="form" action="/sent" method="get">
  <label for="tags">Tagi</label>
  <input class="input" id="tags" name="tags" list="known" placeholder="Dodaj tag" value="dach, elewacja" data-tag-input>
  <datalist id="known"><option value="dach"><option value="Okna dachowe"><option value="Ścianki działowe"><option value="elewacja"><option value="schody"></datalist>
  <input class="input" id="plain" name="plain" value="x">
  <div class="form-floating" id="floating"><input class="input" id="needed" name="needed" placeholder=" " required data-tag-input><label for="needed">Etykiety</label></div>
  <div class="form-floating"><input class="input" id="plainFloating" placeholder=" "><label for="plainFloating">Zwykłe</label></div>
  <input class="input input-sm" id="small" data-tag-input value="a"><input class="input input-sm" id="plainSmall">
  <fieldset disabled><input class="input" id="off" name="off" value="stary" data-tag-input></fieldset>
  <button type="submit" id="save">Zapisz</button><button type="reset" id="reset">Cofnij</button>
</form>
<div id="later"></div>
<dialog class="modal-dialog" id="modal"><div class="card"><div class="card-body"><input class="input" id="inModal" list="known" data-tag-input></div></div></dialog>
<script src="/js/molique-script.js?v=test"></script></body></html>`;

const TYPES = { '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const browser = await chromium.launch();

async function open(options = {}) {
  const page = await browser.newPage({ viewport: { width: 700, height: 900 }, ...options });
  page.errors = [];
  page.sent = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.pathname === '/sent') { page.sent.push([...u.searchParams].map((pair) => pair.join('=')).join(' & ')); return r.fulfill({ status: 204, body: '' }); }
    if (u.pathname === '/') return r.fulfill({ contentType: 'text/html; charset=utf-8', body: PAGE });
    const f = path.join(ROOT, u.pathname);
    if (fs.existsSync(f) && fs.statSync(f).isFile()) return r.fulfill({ contentType: (TYPES[path.extname(f)] || 'application/octet-stream') + '; charset=utf-8', body: fs.readFileSync(f) });
    return r.fulfill({ status: 404, body: '' });
  });
  await page.goto('http://molique.test/');
  if (options.javaScriptEnabled !== false) await page.waitForSelector('.tag-input-tag');
  return page;
}

const tags = (page, id = 'tags') => page.evaluate((i) => window.MoliqueTagInput.get(document.getElementById(i)), id);
const pills = (page, id = 'tags') => page.evaluate((i) => [...document.getElementById(i).closest('.tag-input').querySelectorAll('.tag-input-tag')].map((el) => el.firstChild.textContent), id);
const value = (page, name = 'tags') => page.evaluate((n) => document.querySelector(`input[type="hidden"][name="${n}"]`).value, name);
const list = (page, id = 'tags') => page.evaluate((i) => {
  const menu = document.querySelector('.suggest-menu');
  return document.getElementById(i).getAttribute('aria-expanded') === 'true' && menu.matches(':popover-open') ? [...menu.children].map((el) => (el.classList.contains('is-active') ? '>' : '') + el.textContent) : null;
}, id);
const paste = (page, content) => page.evaluate((c) => {
  const data = new DataTransfer();
  data.setData('text/plain', c);
  return document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
}, content);
const said = (page) => page.evaluate(() => document.querySelector('.tag-input [aria-live]').textContent);

const scenarios = {
  async typing(page) {
    eq('the value from the server becomes pills', await pills(page), ['dach', 'elewacja']);
    check('the label still belongs to the field', await page.getByLabel('Tagi').count() === 1);
    await page.evaluate(() => { window.changes = []; document.getElementById('form').addEventListener('change', (e) => { if (e.target.type === 'hidden') window.changes.push(e.target.value); }); });
    await page.click('#tags');
    await page.keyboard.type('  balkon   duży ');
    await page.keyboard.press('Enter');
    eq('Enter adds, spaces are tidied up', await tags(page), ['dach', 'elewacja', 'balkon duży']);
    eq('... and it is said', await said(page), 'Dodano: balkon duży');
    await page.keyboard.press('Enter');
    eq('Enter in the empty field does not send the form', page.sent, []);
    await page.keyboard.type('taras,ogród,');
    eq('a comma adds', await tags(page), ['dach', 'elewacja', 'balkon duży', 'taras', 'ogród']);
    eq('nothing is left in the field', await page.inputValue('#tags'), '');
    await page.keyboard.type('TARAS,');
    eq('a duplicate is not added, whatever the case', (await tags(page)).length, 5);
    eq('... the pill that is there answers', await page.evaluate(() => [...document.querySelectorAll('.is-duplicate')].map((el) => el.firstChild.textContent)), ['taras']);
    eq('... and it is said', await said(page), 'Już jest na liście: taras');
    await page.keyboard.type(' , ,');
    eq('empty ones are skipped', (await tags(page)).length, 5);
    eq('the form hears every change', await page.evaluate(() => window.changes), ['dach, elewacja, balkon duży', 'dach, elewacja, balkon duży, taras', 'dach, elewacja, balkon duży, taras, ogród']);
    await page.keyboard.type('<b>x</b>,');
    eq('HTML stays text', await page.evaluate(() => document.querySelectorAll('.tag-input-tag b').length), 0);
  },
  async pasting(page) {
    await page.click('#tags');
    await paste(page, 'taras; ogród\nbalkon\r\ndach,  garaż ');
    eq('a pasted list: commas, semicolons, lines, no duplicates', await tags(page), ['dach', 'elewacja', 'taras', 'ogród', 'balkon', 'garaż']);
    check('a single pasted word is left to the browser', await paste(page, 'piwnica'));
    eq('... so nothing is added yet', (await tags(page)).length, 6);
  },
  async leaving(page) {
    await page.click('#tags');
    await page.keyboard.type('zapomniany');
    await page.locator('#needed').fill('x');
    await page.click('#save');
    await page.waitForTimeout(150);
    eq('a word without Enter is not lost: leaving the field and "Save"', page.sent, ['plain=x & tags=dach, elewacja, zapomniany & needed=x'].map((s) => page.sent.length === 1 && s.split(' & ').sort().join() === page.sent[0].split(' & ').sort().join() ? page.sent[0] : s));
    await page.click('#reset');
    await page.waitForTimeout(50);
    eq('reset brings back the tags from the server', [await tags(page), await value(page), await tags(page, 'needed'), await page.inputValue('#tags')], [['dach', 'elewacja'], 'dach, elewacja', [], '']);
    await page.click('#save');
    await page.waitForTimeout(150);
    eq('required: an empty field stops the form', page.sent.length, 1);
    check('... and its frame turns red', await page.evaluate(() => {
      const probe = Object.assign(document.createElement('i'), { style: 'color: var(--danger)' });
      document.body.append(probe);
      const red = getComputedStyle(probe).color;
      return new Promise((done) => setTimeout(() => done(getComputedStyle(document.getElementById('needed').parentElement).borderTopColor === red), 400));
    }));
  },
  async removing(page) {
    await page.getByRole('button', { name: 'Usuń: dach' }).click();
    eq('the cross removes its tag', [await tags(page), await value(page)], [['elewacja'], 'elewacja']);
    eq('... it is said', await said(page), 'Usunięto: dach');
    eq('... and the focus goes to the field', await page.evaluate(() => document.activeElement.id), 'tags');
    await page.keyboard.press('Backspace');
    eq('Backspace takes the last tag back into the field', [await tags(page), await page.inputValue('#tags')], [[], 'elewacja']);
    await page.keyboard.press('Enter');
    await page.keyboard.type('ab');
    await page.keyboard.down('Backspace');
    for (let i = 0; i < 6; i++) await page.keyboard.down('Backspace');
    await page.keyboard.up('Backspace');
    eq('a held Backspace stops at the empty field', await tags(page), ['elewacja']);
  },
  async suggestions(page) {
    await page.click('#tags');
    eq('nothing pops up by itself', await list(page), null);
    await page.keyboard.type('sci');
    eq('found without Polish letters', await list(page), ['Ścianki działowe']);
    await page.click('#tags');
    eq('a click in the field leaves the list open', await list(page), ['Ścianki działowe']);
    check('the browser does not show a list of its own', await page.evaluate(() => !document.getElementById('tags').hasAttribute('list')));
    await page.keyboard.press('Escape');
    eq('Esc closes the list, the text stays', [await list(page), await page.inputValue('#tags')], [null, 'sci']);
    await page.fill('#tags', '');
    await page.keyboard.press('ArrowDown');
    eq('the arrow opens the whole list, without the tags already added', await list(page), ['>Okna dachowe', 'Ścianki działowe', 'schody']);
    await page.keyboard.press('ArrowUp');
    eq('and goes round', (await list(page))[2], '>schody');
    check('the highlighted one is told to a screen reader', await page.evaluate(() => document.getElementById(document.getElementById('tags').getAttribute('aria-activedescendant'))?.textContent === 'schody'));
    await page.keyboard.press('Enter');
    eq('Enter picks the highlighted one', [await tags(page), await list(page)], [['dach', 'elewacja', 'schody'], null]);
    await page.keyboard.type('okna');
    eq('typing highlights nothing', await list(page), ['Okna dachowe']);
    await page.keyboard.press('Enter');
    eq('... so Enter adds what was typed', (await tags(page)).at(-1), 'okna');
    await page.keyboard.type('okna d');
    await page.locator('.suggest-option').first().click();
    eq('a click picks', (await tags(page)).at(-1), 'Okna dachowe');
    eq('... and the typed letters are gone, the focus stays', [await page.inputValue('#tags'), await page.evaluate(() => document.activeElement.id)], ['', 'tags']);
    await page.keyboard.type('ŚCIANKI DZIAŁOWE,');
    eq('the spelling of the list wins', (await tags(page)).at(-1), 'Ścianki działowe');
    await page.keyboard.type('zz');
    await page.evaluate(() => { document.getElementById('known').innerHTML = '<option value="zzz z serwera">'; });
    await page.waitForFunction(() => document.querySelector('.suggest-menu:popover-open'), null, { timeout: 2000 }).catch(() => {});
    eq('options that come later show up', await list(page), ['zzz z serwera']);
    await page.evaluate(() => { document.body.style.minHeight = '3000px'; window.scrollTo(0, 12); });
    const place = await page.evaluate(() => {
      const [frame, menu] = [document.getElementById('tags').parentElement, document.querySelector('.suggest-menu:popover-open')].map((el) => el.getBoundingClientRect());
      return { left: menu.left - frame.left, width: menu.width - frame.width, gap: menu.top - frame.bottom };
    });
    check('the list hangs right under the field', Math.abs(place.left) < 1 && Math.abs(place.width) < 1 && Math.abs(place.gap - 4) < 1, JSON.stringify(place));
  },
  async modal(page) {
    await page.evaluate(() => document.getElementById('modal').showModal());
    await page.click('#inModal');
    await page.keyboard.type('da');
    eq('in a modal the list opens', await list(page, 'inModal'), ['dach', 'Okna dachowe']);
    check('... above it, where it can be clicked', await page.evaluate(() => {
      const r = document.querySelector('#modal .suggest-option').getBoundingClientRect();
      return document.elementFromPoint(r.left + 20, r.top + r.height / 2)?.className === 'suggest-option';
    }));
    await page.keyboard.press('Escape');
    eq('Esc closes the list and not the modal', [await list(page, 'inModal'), await page.evaluate(() => document.getElementById('modal').open)], [null, true]);
    await page.keyboard.press('Escape');
    eq('the second Esc closes the modal', await page.evaluate(() => document.getElementById('modal').open), false);
  },
  async other(page) {
    check('a disabled field: no crosses, nothing sent', await page.evaluate(() => !document.querySelector('fieldset .tag-input-remove').checkVisibility() && !new FormData(document.getElementById('form')).has('off')));
    await page.evaluate(() => { document.getElementById('tags').disabled = true; });
    await page.waitForTimeout(30);
    check('disabled later from code: not sent either', await page.evaluate(() => !new FormData(document.getElementById('form')).has('tags')));
    await page.evaluate(() => { document.getElementById('tags').disabled = false; window.MoliqueTagInput.set(document.getElementById('tags'), ['jeden', 'dwa, trzy']); });
    eq('set() from code', [await tags(page), await value(page)], [['jeden', 'dwa', 'trzy'], 'jeden, dwa, trzy']);
    await page.evaluate(() => { document.getElementById('later').innerHTML = '<input class="input" id="fetched" name="fetched" value="z ajaxa" data-tag-input>'; });
    await page.waitForSelector('#later .tag-input-tag');
    eq('a field that came later works', await tags(page, 'fetched'), ['z ajaxa']);
  },
  async look(page) {
    await page.waitForTimeout(400); // the label is on its way for a moment
    const m = await page.evaluate(() => {
      const box = (id) => document.getElementById(id).getBoundingClientRect();
      const frame = (id) => document.getElementById(id).parentElement.getBoundingClientRect();
      const label = (id) => new DOMMatrix(getComputedStyle(document.querySelector(`label[for="${id}"]`)).transform).a;
      return {
        normal: [frame('tags').height, box('plain').height], small: [frame('small').height, box('plainSmall').height],
        floating: [frame('needed').height, box('plainFloating').height], resting: label('needed'),
      };
    });
    const same = ([a, b]) => Math.abs(a - b) < 1;
    check('as tall as an ordinary field', same(m.normal), m.normal.join(' '));
    check('... also .input-sm', same(m.small), m.small.join(' '));
    check('... also in .form-floating', same(m.floating), m.floating.join(' '));
    eq('the floating label of an empty field rests', m.resting, 1);
    const up = () => page.waitForFunction(() => new DOMMatrix(getComputedStyle(document.querySelector('label[for="needed"]')).transform).a < 0.86, null, { timeout: 1500 }).then(() => true, () => false);
    await page.click('#needed');
    check('... goes up when somebody comes in', await up());
    await page.keyboard.type('x');
    await page.click('#plain');
    await page.waitForTimeout(300);
    check('... and stays up with a tag', await up());
  },
};

try {
  for (const [name, scenario] of Object.entries(scenarios)) {
    const page = await open();
    try {
      await scenario(page);
      eq(`${name}: no errors`, page.errors, []);
    } catch (e) {
      check(`${name}: finished`, false, e.message.split('\n')[0]);
    }
    await page.close();
  }

  const plain = await open({ javaScriptEnabled: false });
  await plain.fill('#needed', 'a, b');
  await plain.click('#save');
  await plain.waitForTimeout(150);
  eq('without JavaScript the server gets the same', plain.sent, ['tags=dach, elewacja & plain=x & needed=a, b']);
  await plain.close();

  const phone = await open({ viewport: { width: 320, height: 700 }, hasTouch: true, isMobile: true });
  await phone.evaluate(() => window.MoliqueTagInput.set(document.getElementById('tags'), ['krótki', 'bardzo długi tag, '.replace(',', ''), 'słowo'.repeat(14), 'ogród']));
  const p = await phone.evaluate(() => {
    const frame = document.getElementById('tags').parentElement.getBoundingClientRect();
    const cross = document.querySelector('.tag-input-remove');
    const c = cross.getBoundingClientRect();
    return {
      inside: [...document.querySelectorAll('#form .tag-input-tag')].every((el) => el.getBoundingClientRect().right <= innerWidth - 16 && (() => { const words = document.createRange(); words.selectNodeContents(el.firstChild); return words.getBoundingClientRect().right <= el.getBoundingClientRect().right; })()),
      scroll: document.documentElement.scrollWidth <= innerWidth,
      size: [c.width, c.height],
      reach: document.elementFromPoint(c.left + 12, c.top - 4) === cross,
      one: document.getElementById('small').parentElement.getBoundingClientRect().height,
      frame: frame.width,
    };
  });
  check('320px: pills stay inside, also a very long word', p.inside && p.scroll, JSON.stringify(p));
  eq('the cross is 24px and can be hit from outside', [p.size, p.reach], [[24, 24], true]);
  check('touch: .input-sm is at least 44px tall, like other fields', p.one >= 44, String(p.one));
  await phone.locator('.tag-input-remove').first().tap();
  eq('a tap on the cross removes and does not call the keyboard', [await tags(phone).then((t) => t.length), await phone.evaluate(() => document.activeElement.id)], [3, '']);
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

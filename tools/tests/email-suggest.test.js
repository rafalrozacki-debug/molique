/**
 * molique - the email field (data-email-suggest, since 1.8.12), in a browser.
 *
 *   - the list: when it opens, what is on it, mouse, keyboard, a modal;
 *   - slips: what gets a hint and - more important - what does not, because a
 *     real address called a mistake is worse than a missed one;
 *   - the hint never costs a click on "Save", though it moves the page.
 *
 * Needs Playwright, which is not a dependency of this repo: without it the
 * test skips. npm run test:email-suggest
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

const page = (lang) => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/molique-style.css"></head>
<body style="padding: 16px">
<form id="form" action="/sent" method="get">
  <div class="form-floating"><input type="email" class="input" id="email" name="email" placeholder=" " autocomplete="email" data-email-suggest><label for="email">E-mail</label></div>
  <button type="submit" id="save">Save</button>
</form>
<div class="input-group"><input type="email" class="input" id="grouped" data-email-suggest="Firma.pl, @gmail.com"><button class="btn" type="button">OK</button></div>
<input class="input" id="other"><div id="later"></div>
<dialog class="modal-dialog" id="modal"><div class="card"><div class="card-body"><input type="email" class="input" id="inModal" data-email-suggest></div></div></dialog>
<script src="/js/molique-script.js?v=test"></script></body></html>`;

const TYPES = { '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const browser = await chromium.launch();

async function open(lang = 'pl-PL', options = {}) {
  const p = await browser.newPage({ viewport: { width: 700, height: 900 }, ...options });
  p.setDefaultTimeout(5000);
  p.errors = [];
  p.sent = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  await p.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.pathname === '/sent') { p.sent.push(u.searchParams.get('email')); return r.fulfill({ status: 204, body: '' }); }
    if (u.pathname === '/') return r.fulfill({ contentType: 'text/html; charset=utf-8', body: page(lang) });
    const f = path.join(ROOT, u.pathname);
    if (fs.existsSync(f) && fs.statSync(f).isFile()) return r.fulfill({ contentType: (TYPES[path.extname(f)] || 'application/octet-stream') + '; charset=utf-8', body: fs.readFileSync(f) });
    return r.fulfill({ status: 404, body: '' });
  });
  await p.goto('http://molique.test/');
  await p.waitForFunction(() => window.MoliqueEmailSuggest && window.MoliqueSuggest && window.__moliqueEmailSuggestBound);
  return p;
}

const list = (p) => p.evaluate(() => {
  const menu = document.querySelector('.suggest-menu');
  return menu?.matches(':popover-open') ? [...menu.children].map((el) => (el.classList.contains('is-active') ? '>' : '') + el.textContent) : null;
});
const hint = (p, after = '.form-floating') => p.evaluate((s) => {
  const el = document.querySelector(s).nextElementSibling;
  return el?.matches('.email-hint') ? el.textContent : null;
}, after);
const value = (p, id = 'email') => p.inputValue('#' + id);
const fixed = (p, addresses) => p.evaluate((all) => all.map((a) => window.MoliqueEmailSuggest.correct(a)), addresses);

const scenarios = {
  async list(p) {
    await p.click('#email');
    await p.keyboard.type('jan');
    eq('nothing before "@"', await list(p), null);
    await p.keyboard.type('@');
    eq('after "@" the domains of the language', await list(p), ['jan@gmail.com', 'jan@wp.pl', 'jan@onet.pl', 'jan@o2.pl', 'jan@interia.pl', 'jan@op.pl']);
    await p.keyboard.type('O');
    eq('narrowed down by what is typed, whatever the case', await list(p), ['jan@onet.pl', 'jan@o2.pl', 'jan@op.pl', 'jan@outlook.com']);
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('ArrowDown');
    eq('the arrows move the highlight', await list(p), ['jan@onet.pl', '>jan@o2.pl', 'jan@op.pl', 'jan@outlook.com']);
    await p.evaluate(() => { window.heard = []; for (const type of ['input', 'change']) document.getElementById('form').addEventListener(type, (e) => window.heard.push(type + ' ' + e.target.value)); });
    await p.keyboard.press('Enter');
    eq('Enter picks and does not send the form', [await value(p), await list(p), p.sent], ['jan@o2.pl', null, []]);
    eq('... and the form hears it', await p.evaluate(() => window.heard), ['input jan@o2.pl', 'change jan@o2.pl']);
    await p.keyboard.press('Enter');
    await p.waitForTimeout(100);
    eq('Enter without a highlight sends, as in any field', p.sent, ['jan@o2.pl']);
    await p.fill('#email', 'anna@g');
    await p.locator('.suggest-option').first().click();
    eq('a click picks, the focus stays in the field', [await value(p), await p.evaluate(() => document.activeElement.id)], ['anna@gmail.com', 'email']);
    await p.fill('#email', 'anna@g');
    await p.keyboard.press('Escape');
    eq('Esc closes the list, the text stays', [await list(p), await value(p)], [null, 'anna@g']);
    await p.fill('#email', '@g');
    eq('no name before "@": nothing', await list(p), null);
    await p.fill('#email', 'anna@g');
    await p.click('#other');
    eq('leaving the field closes the list', await list(p), null);
    check('autofill is left alone', await p.evaluate(() => document.getElementById('email').autocomplete === 'email'));
    check('the field says it has a list', await p.evaluate(() => { const f = document.getElementById('email'); return f.getAttribute('role') === 'combobox' && f.getAttribute('aria-expanded') === 'false' && !f.hasAttribute('aria-activedescendant'); }));
  },
  async own(p) {
    const below = () => p.evaluate(() => document.getElementById('other').getBoundingClientRect().top);
    const rest = await below();
    await p.click('#grouped');
    eq('coming into the field moves nothing', await below(), rest);
    await p.keyboard.type('jan@');
    eq('own domains replace the list', await list(p), ['jan@firma.pl', 'jan@gmail.com']);
    await p.fill('#grouped', 'jan@fimra.pl');
    await p.click('#other');
    await p.waitForTimeout(120);
    eq('... slips in them are caught too, and the hint is under the whole group', await hint(p, '.input-group'), 'Czy chodziło o jan@firma.pl?');
    check('... so the group keeps its corners', await p.evaluate(() => document.querySelector('.input-group').lastElementChild.matches('button')));
  },
  async slips(p) {
    const wrong = {
      'jan@gmial.com': 'jan@gmail.com', 'jan@gmai.com': 'jan@gmail.com', 'jan@gmaill.com': 'jan@gmail.com', 'jan@gnail.com': 'jan@gmail.com',
      'jan@gmail.con': 'jan@gmail.com', 'jan@gmail.co': 'jan@gmail.com', 'jan@gmail,com': 'jan@gmail.com', 'jan@gmailcom': 'jan@gmail.com',
      'jan@gmail': 'jan@gmail.com', 'jan@gmail.pl': 'jan@gmail.com', 'jan@gmail.com.pl': 'jan@gmail.com', 'jan@gmial.con': 'jan@gmail.com',
      'Jan.K@GMIAL.COM': 'Jan.K@gmail.com', 'jan@interia.lp': 'jan@interia.pl', 'jan@wp': 'jan@wp.pl', 'jan@outlok.com': 'jan@outlook.com', 'jan@t-onlin.de': 'jan@t-online.de',
    };
    const got = await fixed(p, Object.keys(wrong));
    eq('slips are corrected', got, Object.values(wrong));
    const real = ['jan@gmail.com', 'jan@wp.pl', 'jan@web.de', 'jan@rp.pl', 'jan@op.eu', 'jan@onet.eu', 'jan@o2.com', 'jan@gmx.com', 'jan@mail.com', 'jan@ymail.com', 'jan@mail.de',
      'jan@email.com', 'jan@cloud.com', 'jan@hotmail.co.uk', 'jan@hotmail.fr', 'jan@outlook.pl', 'jan@yahoo.fr', 'jan@interia.eu', 'jan@interia.com', 'jan@molique.dev', 'jan@w.pl', 'jan@inter.pl', 'jan@online.de', 'jan@firma.gmail.example'];
    const complained = (await fixed(p, real)).map((c, i) => c && `${real[i]} -> ${c}`).filter(Boolean);
    eq('real addresses are left alone', complained, []);
    eq('something that is not an address too', await fixed(p, ['', 'jan', '@gmial.com', 'jan@', 'jan@g', 'jan nowak@gmial.com']), [null, null, null, null, null, null]);
  },
  async hint(p) {
    await p.click('#email');
    check('the live region is there before it speaks', await p.evaluate(() => { const el = document.querySelector('.form-floating').nextElementSibling; return el.matches('.email-hint[role="status"]:empty') && el.offsetHeight === 0; }));
    await p.keyboard.type('jan@gmial.com');
    await p.waitForTimeout(120);
    eq('no hint while typing', await hint(p), '');
    await p.click('#other');
    await p.waitForTimeout(120);
    eq('after leaving the field there is one', await hint(p), 'Czy chodziło o jan@gmail.com?');
    await p.locator('.email-hint-button').click();
    eq('one click corrects, the hint goes, the focus has a place', [await value(p), await hint(p), await p.evaluate(() => document.activeElement.id)], ['jan@gmail.com', '', 'email']);
    await p.click('#other');
    await p.waitForTimeout(120);
    eq('... and it does not come back', await hint(p), '');
    await p.fill('#email', '<b>x</b>@gmial.com');
    await p.click('#other');
    await p.waitForTimeout(120);
    eq('HTML stays text', await p.evaluate(() => document.querySelectorAll('.email-hint b').length), 0);
    await p.click('#email');
    await p.keyboard.press('End');
    await p.keyboard.type('x');
    eq('typing again takes the hint away', await hint(p), '');
  },
  async save(p) {
    const before = await p.evaluate(() => document.getElementById('save').getBoundingClientRect().top);
    await p.click('#email');
    await p.keyboard.type('jan@gmial.com');
    const box = await p.locator('#save').boundingBox();
    await p.mouse.move(box.x + box.width / 2, box.y + 4);
    await p.mouse.down();
    await p.waitForTimeout(250); // a slow click
    eq('while the button is pressed nothing moves', [await hint(p), await p.evaluate(() => document.getElementById('save').getBoundingClientRect().top)], ['', before]);
    await p.mouse.up();
    await p.waitForTimeout(200);
    eq('the click on "Save" is not lost', p.sent, ['jan@gmial.com']);
    eq('... and the hint comes after it', await hint(p), 'Czy chodziło o jan@gmail.com?');
  },
  async modal(p) {
    await p.evaluate(() => document.getElementById('modal').showModal());
    await p.click('#inModal');
    await p.keyboard.type('jan@w');
    eq('in a modal the list opens', await list(p), ['jan@wp.pl']);
    await p.locator('.suggest-option').click();
    eq('... and can be clicked', [await value(p, 'inModal'), await p.evaluate(() => document.getElementById('modal').open)], ['jan@wp.pl', true]);
    await p.fill('#inModal', 'jan@w');
    await p.keyboard.press('Escape');
    eq('Esc closes the list and not the modal', [await list(p), await p.evaluate(() => document.getElementById('modal').open)], [null, true]);
    await p.keyboard.press('Escape');
    await p.click('#email');
    await p.keyboard.type('x@w');
    eq('the same list goes back to a field outside', [await list(p), await p.evaluate(() => document.querySelectorAll('.suggest-menu').length)], [['x@wp.pl'], 1]);
  },
  async later(p) {
    await p.evaluate(() => { document.getElementById('later').innerHTML = '<input type="email" class="input" id="fetched" data-email-suggest><input type="email" class="input" id="many" multiple data-email-suggest>'; });
    await p.click('#fetched');
    await p.keyboard.type('jan@w');
    eq('a field that came later works', await list(p), ['jan@wp.pl']);
    await p.keyboard.press('Tab'); // the list covers the field below
    await p.keyboard.type('jan@w');
    eq('a field for many addresses is left alone', await list(p), null);
    await p.evaluate(() => { document.getElementById('fetched').readOnly = true; });
    await p.click('#fetched');
    await p.keyboard.press('ArrowDown');
    eq('so is a read-only one', await list(p), null);
  },
};

try {
  await Promise.all(Object.entries(scenarios).map(async ([name, scenario]) => {
    const p = await open();
    try {
      await scenario(p);
      eq(`${name}: no errors`, p.errors, []);
    } catch (e) {
      check(`${name}: finished`, false, e.message.split('\n')[0]);
    }
    await p.close();
  }));

  for (const [lang, first, words] of [['de', 'jan@gmx.de', 'Meinten Sie jan@gmail.com?'], ['fr', 'jan@outlook.com', 'Did you mean jan@gmail.com?']]) {
    const p = await open(lang);
    await p.click('#email');
    await p.keyboard.type('jan@');
    eq(`${lang}: the domains follow the page`, (await list(p))[1], first);
    await p.keyboard.type('gmial.com');
    await p.click('#other');
    await p.waitForTimeout(120);
    eq(`${lang}: so do the words`, await hint(p), words);
    await p.close();
  }

  const phone = await open('pl', { viewport: { width: 320, height: 700 }, hasTouch: true, isMobile: true });
  await phone.fill('#email', 'bardzo.dlugi.adres.pracownika.biura@gmial.com');
  await phone.locator('#other').tap();
  await phone.waitForSelector('.email-hint-button');
  const size = await phone.evaluate(() => ({ height: document.querySelector('.email-hint-button').getBoundingClientRect().height, inside: document.documentElement.scrollWidth <= innerWidth }));
  check('320px: a long address stays inside and has 44px to touch', size.inside && size.height >= 44, JSON.stringify(size));
  await phone.locator('.email-hint-button').tap();
  eq('a tap corrects and does not call the keyboard', [await value(phone), await phone.evaluate(() => document.activeElement.id)], ['bardzo.dlugi.adres.pracownika.biura@gmail.com', '']);
  await phone.close();
} catch (e) {
  failed++;
  console.log('FAIL  crashed: ' + (e && e.stack ? e.stack : e));
} finally {
  await browser.close();
  console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED');
  process.exit(failed ? 1 : 0);
}

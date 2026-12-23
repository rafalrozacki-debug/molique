/**
 * molique - avatar, person and choosing a person (since 1.8.12), in a browser.
 *
 *   - picking an option with a .person puts the person on the button, with the
 *     photo; an option without one still gives only its text;
 *   - searching: words in any order, initials, no Polish letters;
 *   - the look: a round avatar whatever is next to it, a field that keeps its
 *     height, readable initials in both themes;
 *   - a list opened near the bottom of the window goes above the button.
 *
 * Needs Playwright, which is not a dependency of this repo: without it the
 * test skips. npm run test:avatar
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

const person = (initials, name, note) => `<span class="person"><span class="avatar" id="a-${initials}" aria-hidden="true">${initials}</span><span class="person-name">${name} <small class="person-note">${note}</small></span></span>`;
const PAGE = `<!doctype html><html lang="pl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/molique-style.css"></head>
<body style="padding: 16px">
<div class="select-search" id="s">
  <button type="button" class="input select-search-trigger" id="trigger" popovertarget="menu" data-placeholder="Wybierz"><span style="color: var(--text-muted)">Wybierz</span></button>
  <div class="select-search-menu" popover id="menu">
    <input class="input select-search-input" id="search" aria-label="Szukaj">
    <div class="select-search-list">
      <div class="select-search-option" data-value=""><span class="person"><span class="avatar avatar-empty" aria-hidden="true"></span><span class="person-name">Nieprzypisane</span></span></div>
      <div class="select-search-option" data-value="7"><span class="person"><img class="avatar" src="/site/photos/woman-200.webp" alt=""><span class="person-name">Anna Kowalska <small class="person-note">Kierowniczka robót</small></span></span></div>
      <div class="select-search-option" data-value="8">${person('PW', 'Piotr Wiśniewski', 'Brygada 2')}</div>
      <div class="select-search-option" data-value="9">${person('ŻŁ', 'Żaneta Łukaszewicz-Brzęczyszczykiewicz-Konstantynopolitańczykowianka', 'Biuro, umowy i rozliczenia')}</div>
      <div class="select-search-option" data-value="10"><b>Zwykła</b> opcja</div>
    </div>
  </div>
  <input type="hidden" class="select-search-hidden" id="value">
</div>
<input class="input" id="plain">
<div id="free">${person('AK', 'Anna Kowalska', 'Biuro')}<span class="avatar avatar-sm">AK</span><span class="avatar avatar-lg">AK</span><span class="avatar" style="--avatar-size: 5rem">AK</span></div>
<script src="/js/molique-script.js?v=test"></script></body></html>`;

const TYPES = { '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp' };
const browser = await chromium.launch();

async function open(options = {}) {
  const p = await browser.newPage({ viewport: { width: 500, height: 700 }, ...options });
  p.setDefaultTimeout(5000);
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  await p.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.pathname === '/') return r.fulfill({ contentType: 'text/html; charset=utf-8', body: PAGE });
    const f = path.join(ROOT, u.pathname);
    if (fs.existsSync(f) && fs.statSync(f).isFile()) return r.fulfill({ contentType: (TYPES[path.extname(f)] || 'application/octet-stream') + '; charset=utf-8', body: fs.readFileSync(f) });
    return r.fulfill({ status: 404, body: '' });
  });
  await p.goto('http://molique.test/');
  await p.waitForFunction(() => window.MoliqueSelectSearch && window.MoliqueCombobox);
  return p;
}
const shown = (p) => p.evaluate(() => {
  const label = document.querySelector('#trigger > span');
  return { text: label.textContent.replace(/\s+/g, ' ').trim(), avatar: label.querySelector('.avatar')?.tagName || null, value: document.getElementById('value').value };
});
const visible = (p) => p.evaluate(() => [...document.querySelectorAll('.select-search-option:not(.is-hidden)')].map((o) => o.dataset.value));

try {
  const p = await open();
  const height = () => p.evaluate(() => document.getElementById('trigger').getBoundingClientRect().height);
  const empty = await height();

  await p.click('#trigger');
  await p.click('[data-value="7"]');
  eq('the picked person is on the button, with the photo', await shown(p), { text: 'Anna Kowalska Kierowniczka robót', avatar: 'IMG', value: '7' });
  check('the field keeps its height', Math.abs((await height()) - empty) < 1, `${empty} -> ${await height()}`);
  check('... also next to an ordinary field', Math.abs((await height()) - (await p.evaluate(() => document.getElementById('plain').getBoundingClientRect().height))) < 3);
  eq('its name for a screen reader: no initials, no file name', await p.evaluate(() => document.querySelector('#trigger img').alt), '');

  await p.click('#trigger');
  await p.waitForFunction(() => document.activeElement.id === 'search');
  await p.keyboard.type('wisniewski piotr');
  eq('words in any order, without Polish letters', await visible(p), ['8']);
  await p.keyboard.press('Enter');
  eq('Enter picks', await shown(p), { text: 'PW Piotr Wiśniewski Brygada 2'.replace('PW ', 'PW'), avatar: 'SPAN', value: '8' });
  eq('no id twice on the page', await p.evaluate(() => { const ids = [...document.querySelectorAll('[id]')].map((el) => el.id); return ids.filter((id, i) => ids.indexOf(id) !== i); }), []);
  await p.click('#trigger');
  await p.fill('#search', 'żł');
  eq('initials find a person', await visible(p), ['9']);
  await p.fill('#search', 'anna wis');
  eq('every word has to fit', await visible(p), []);
  await p.fill('#search', '');
  await p.click('[data-value="9"]');
  const long = await p.evaluate(() => {
    const t = document.getElementById('trigger').getBoundingClientRect();
    const name = document.querySelector('#trigger .person-name').getBoundingClientRect();
    return { height: t.height, inside: name.right < t.right - 20 };
  });
  check('a very long name is shortened and the arrow stays', long.inside && Math.abs(long.height - empty) < 1, JSON.stringify(long));

  await p.click('#trigger');
  await p.click('[data-value="10"]');
  eq('an option without a person gives its text, as before', [await shown(p), await p.evaluate(() => document.querySelectorAll('#trigger b').length)], [{ text: 'Zwykła opcja', avatar: null, value: '10' }, 0]);
  await p.click('#trigger');
  await p.click('.select-search-option[data-value=""]');
  eq('nobody: an empty value', [(await shown(p)).text, (await shown(p)).value], ['Nieprzypisane', '']);
  await p.evaluate(() => window.MoliqueSelectSearch.setValue(document.getElementById('value'), '7'));
  eq('setValue() from code shows the person too', await shown(p), { text: 'Anna Kowalska Kierowniczka robót', avatar: 'IMG', value: '7' });
  await p.evaluate(() => window.MoliqueSelectSearch.setValue(document.getElementById('value'), 'nie ma'));
  eq('... and an unknown one goes back to the placeholder', await shown(p), { text: 'Wybierz', avatar: null, value: '' });

  const sizes = await p.evaluate(() => [...document.querySelectorAll('#free .avatar')].map((el) => { const b = el.getBoundingClientRect(); return [b.width, b.height]; }));
  eq('sizes', sizes, [[36, 36], [24, 24], [56, 56], [80, 80]]);
  await p.evaluate(() => { document.querySelector('#free .person').style.width = '90px'; });
  eq('a narrow place does not squeeze the avatar', await p.evaluate(() => { const b = document.querySelector('#free .avatar').getBoundingClientRect(); return [b.width, b.height]; }), [36, 36]);

  // The colours are painted, not read: the tint is transparent over the page.
  for (const theme of ['light', 'dark']) {
    const ratio = await p.evaluate((t) => {
      document.documentElement.dataset.theme = t;
      const probe = (color) => { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d', { willReadFrequently: true }); return (...layers) => { layers.forEach((l) => { x.fillStyle = l; x.fillRect(0, 0, 1, 1); }); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); }; };
      const lum = (rgb) => rgb.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
      const avatar = getComputedStyle(document.querySelector('#free .avatar'));
      const page = getComputedStyle(document.body).backgroundColor;
      const [a, b] = [lum(probe()(page, avatar.backgroundColor)), lum(probe()(avatar.color))].sort((x, y) => y - x);
      return (a + 0.05) / (b + 0.05);
    }, theme);
    check(`${theme}: initials have at least 7:1`, ratio >= 7, ratio.toFixed(2));
  }
  eq('no errors', p.errors, []);
  await p.close();

  const low = await open({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true });
  await low.evaluate(() => { document.body.style.paddingTop = '560px'; });
  await low.locator('#trigger').tap();
  await low.waitForTimeout(350);
  const place = await low.evaluate(() => {
    const m = document.getElementById('menu').getBoundingClientRect();
    return { top: m.top, bottom: m.bottom, button: document.getElementById('trigger').getBoundingClientRect().top };
  });
  check('near the bottom of the window the list opens above', place.top >= 0 && place.bottom <= place.button, JSON.stringify(place));
  await low.close();
} catch (e) {
  failed++;
  console.log('FAIL  crashed: ' + (e && e.stack ? e.stack : e));
} finally {
  await browser.close();
  console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED');
  process.exit(failed ? 1 : 0);
}

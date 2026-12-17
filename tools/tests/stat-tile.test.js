/**
 * molique - KPI tile (.stat-tile) and its compact variant .stat-tile-sm
 * (since 1.7.66), in a real browser.
 *
 *   - the compact variant works on the row's container (the recommended
 *     place: one number size for the whole row) and on a single tile;
 *   - in a row of eight tiles at 1280px the number stays on one line and
 *     the labels are not cut - the problem the icon-above layout solves;
 *   - the ordinary tile is untouched (negative control).
 *
 * Needs Playwright, which is not a dependency of this repo: without it the
 * test skips. npm run test:stat-tile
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
const eq = (name, got, want) => check(name, got === want, `got ${JSON.stringify(got)} want ${JSON.stringify(want)}`);

const tile = (id, label, value) => `<div class="card stat-tile" id="${id}">
  <div class="stat-tile-icon"><svg class="icon"></svg></div>
  <div class="stat-tile-body"><span class="stat-tile-label">${label}</span><span class="stat-tile-value">${value}<span class="stat-tile-unit">zł</span></span></div>
</div>`;

const LABELS = ['Wartość netto', 'Nowi klienci', 'Reklamacje', 'Zlecenia', 'Faktury', 'Zaległe', 'Marża', 'Pracownicy'];
const PAGE = `<!doctype html><html lang="pl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/molique-style.css">
<style>.probe-h2 { font-size: var(--h2-size); } .probe-h4 { font-size: var(--h4-size); }</style></head>
<body style="padding:24px">
<span class="probe-h2" id="h2">x</span><span class="probe-h4" id="h4">x</span>
<div class="grid grid-md-cols-4 gap-3 mb-4">${tile('plain', 'Wartość netto', '18 420')}</div>
<div class="grid grid-cols-2 grid-md-cols-4 grid-lg-cols-8 gap-3 stat-tile-sm" id="row">
  ${LABELS.map((l, i) => tile('sm' + i, l, i === 0 ? '18 420' : String(100 + i))).join('')}
</div>
<div class="grid grid-md-cols-4 gap-3 mt-4">
  <div class="card stat-tile stat-tile-sm" id="single"><div class="stat-tile-icon"><svg class="icon"></svg></div><div class="stat-tile-body"><span class="stat-tile-label">Pojedynczy</span><span class="stat-tile-value">5</span></div></div>
</div>
</body></html>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.pathname === '/') return r.fulfill({ contentType: 'text/html; charset=utf-8', body: PAGE });
    const f = path.join(ROOT, u.pathname);
    if (fs.existsSync(f)) return r.fulfill({ contentType: 'text/css; charset=utf-8', body: fs.readFileSync(f) });
    return r.fulfill({ status: 404, body: '' });
  });
  await page.goto('http://molique.test/');

  const m = await page.evaluate(() => {
    const fs = (el) => getComputedStyle(el).fontSize;
    const info = (id) => {
      const t = document.getElementById(id);
      const v = t.querySelector('.stat-tile-value');
      const l = t.querySelector('.stat-tile-label');
      const icon = t.querySelector('.icon').getBoundingClientRect();
      const ir = t.querySelector('.stat-tile-icon').getBoundingClientRect();
      const br = t.querySelector('.stat-tile-body').getBoundingClientRect();
      const lineH = parseFloat(getComputedStyle(v).lineHeight) || parseFloat(fs(v)) * 1.1;
      return {
        dir: getComputedStyle(t).flexDirection,
        value: fs(v),
        icon: Math.round(icon.width),
        valueLines: Math.round(v.getBoundingClientRect().height / lineH),
        labelCut: l.scrollWidth > l.clientWidth,
        iconAbove: ir.bottom <= br.top + 0.5,
        nowrap: getComputedStyle(v).whiteSpace,
      };
    };
    return {
      h2: fs(document.getElementById('h2')),
      h4: fs(document.getElementById('h4')),
      plain: info('plain'),
      row: [...Array(8)].map((_, i) => info('sm' + i)),
      single: info('single'),
    };
  });

  // Ordinary tile - unchanged
  eq('ordinary: icon beside the text (row)', m.plain.dir, 'row');
  eq('ordinary: number at h2 size', m.plain.value, m.h2);
  eq('ordinary: 30px icon', m.plain.icon, 30);
  eq('control: ordinary number may wrap as before', m.plain.nowrap, 'normal');

  // Compact on the row's container
  check('compact on the container: every tile switches (column)', m.row.every((t) => t.dir === 'column'), m.row.map((t) => t.dir).join(' '));
  check('compact: number at h4 size in every tile', m.row.every((t) => t.value === m.h4), m.row.map((t) => t.value).join(' '));
  check('compact: one number size for the whole row', new Set(m.row.map((t) => t.value)).size === 1);
  check('compact: 22px icon', m.row.every((t) => t.icon === 22));
  check('compact: icon above the text', m.row.every((t) => t.iconAbove));
  check('compact: eight in a row at 1280px - the number stays on one line', m.row.every((t) => t.valueLines === 1), m.row.map((t) => t.valueLines).join(' '));
  check('compact: eight in a row at 1280px - no label is cut', m.row.every((t) => !t.labelCut), m.row.map((t) => t.labelCut).join(' '));
  eq('compact: the number never wraps', m.row[0].nowrap, 'nowrap');

  // Compact on a single tile
  eq('compact on a single tile works too', m.single.dir, 'column');
  eq('... with the h4 number', m.single.value, m.h4);
  await page.close();
} catch (e) {
  failed++;
  console.log('FAIL  crashed: ' + (e && e.stack ? e.stack : e));
} finally {
  setTimeout(() => process.exit(failed ? 1 : 0), 3000);
  await browser.close();
  console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED');
  process.exit(failed ? 1 : 0);
}

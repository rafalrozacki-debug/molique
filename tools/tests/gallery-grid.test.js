/**
 * molique - the gallery grid (.gallery-grid, since 1.8.12) and what the
 * Lightbox learnt together with it, in a real browser.
 *
 *   - grid: equal tiles whatever the photo, never fewer than two columns, the
 *     big tile lines up with the small ones, "+N" covers its tile;
 *   - Lightbox: photos behind the hidden attribute are part of the gallery,
 *     captions (as text, not HTML), the description of the photo, photos added
 *     and removed after the page loaded, a button inside a tile;
 *   - a tall photo with a long caption still fits on the screen.
 *
 * Needs Playwright, which is not a dependency of this repo: without it the
 * test skips. npm run test:gallery-grid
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
const eq = (name, got, want) => check(name, JSON.stringify(got) === JSON.stringify(want), `got ${JSON.stringify(got)} want ${JSON.stringify(want)}`);

const SHAPES = { wide: [1600, 600], tall: [600, 1600], square: [900, 900] };
const LONG = 'Podpis z dłuższym opisem realizacji, w którym jest nazwa inwestycji, zakres prac i rok zakończenia. '.repeat(6).trim();
const tile = (id, shape, { alt = `Zdjęcie ${id}`, caption = '', extra = '', cls = '', attrs = '' } = {}) =>
  `<a class="gallery-tile ${cls}" id="${id}" href="/${shape}.svg?${id}" data-lightbox data-gallery="house" ${caption && `data-caption="${caption}"`} ${attrs}><img src="/${shape}.svg" alt="${alt}">${extra}</a>`;

const PAGE = `<!doctype html><html lang="pl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/molique-style.css"></head>
<body style="padding: 16px">
<div class="gallery-grid" id="grid">
  ${tile('a', 'wide', { caption: 'Elewacja &lt;b&gt;frontowa&lt;/b&gt;' })}
  ${tile('b', 'tall', { caption: LONG })}
  ${tile('c', 'square', { extra: '<button type="button" id="delete" onclick="event.preventDefault(); event.stopPropagation()" style="position:absolute;top:0;right:0">x</button>' })}
  ${tile('d', 'wide', { extra: '<span class="gallery-more">+2<span class="sr-only"> zdjęcia</span></span>' })}
  ${tile('e', 'wide', { attrs: 'hidden' })}
  ${tile('f', 'wide', { attrs: 'hidden' })}
</div>
<div class="gallery-grid" id="big" style="margin-top: 16px">${tile('big1', 'tall', { cls: 'gallery-tile-lg' })}${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => tile('s' + n, 'wide')).join('')}</div>
<div class="gallery-grid" id="one" style="margin-top: 16px">${tile('only', 'wide', { cls: 'gallery-tile-lg' })}</div>
<p><a href="/wide.svg?file" id="file" data-lightbox data-gallery="files">umowa.jpg</a> <a href="/wide.svg?x" id="solo" data-lightbox data-gallery="solo" aria-label="Podgląd rzutu"><i></i></a></p>
<script src="/js/molique-script.js?v=test"></script></body></html>`;

const TYPES = { '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const browser = await chromium.launch();

async function open(options) {
  const page = await browser.newPage(options);
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url());
    const shape = SHAPES[u.pathname.slice(1, -4)];
    if (u.pathname === '/') return r.fulfill({ contentType: 'text/html; charset=utf-8', body: PAGE });
    if (shape) return r.fulfill({ contentType: 'image/svg+xml', body: `<svg xmlns="http://www.w3.org/2000/svg" width="${shape[0]}" height="${shape[1]}"><rect width="100%" height="100%" fill="teal"/></svg>` });
    const f = path.join(ROOT, u.pathname);
    if (fs.existsSync(f) && fs.statSync(f).isFile()) return r.fulfill({ contentType: (TYPES[path.extname(f)] || 'application/octet-stream') + '; charset=utf-8', body: fs.readFileSync(f) });
    return r.fulfill({ status: 404, body: '' });
  });
  await page.goto('http://molique.test/');
  await page.waitForSelector('.lightbox-overlay', { state: 'attached' });
  return page;
}
const shown = (page) => page.evaluate(() => {
  const box = document.querySelector('.lightbox-overlay');
  const caption = box.querySelector('.lightbox-caption');
  return {
    open: box.open,
    photo: new URL(box.querySelector('img').src).search.slice(1),
    alt: box.querySelector('img').alt,
    count: box.querySelector('.lightbox-counter').style.display === 'none' ? '' : box.querySelector('.lightbox-counter').textContent,
    caption: caption?.checkVisibility() ? caption.textContent : null,
  };
});
const turn = async (page, key) => { await page.keyboard.press(key); await page.waitForTimeout(300); };
const close = (page) => page.evaluate(() => document.querySelector('.lightbox-overlay').close());

try {
  const page = await open({ viewport: { width: 900, height: 900 }, reducedMotion: 'reduce' });

  /* The grid */
  const grid = await page.evaluate(() => ({
    sizes: ['a', 'b', 'c', 'd'].map((id) => { const r = document.getElementById(id).getBoundingClientRect(); return [r.width, r.height, r.top].map(Math.round); }),
    hidden: ['e', 'f'].every((id) => !document.getElementById(id).checkVisibility()),
    photo: getComputedStyle(document.querySelector('#b img')).objectFit,
  }));
  check('wide, tall and square photos: tiles of one size, in one row', new Set(grid.sizes.map(String)).size === 1, grid.sizes.join(' | '));
  const [width, height] = grid.sizes[0];
  check('a tile is 4:3', Math.abs(width / height - 4 / 3) < 0.02, `${width} x ${height}`);
  eq('the photo fills its tile', grid.photo, 'cover');
  check('photos behind hidden take no place', grid.hidden);
  const big = await page.evaluate(() => {
    const at = (id) => document.getElementById(id).getBoundingClientRect();
    const below = [...document.querySelectorAll('#big .gallery-tile')].find((t) => t.id !== 'big1' && at(t.id).top > at('s1').top + 5 && at(t.id).left > at('big1').right);
    return { top: at('big1').top - at('s1').top, bottom: at('big1').bottom - at(below.id).bottom, wide: at('big1').width / at('s1').width, alone: at('only').height };
  });
  check('.gallery-tile-lg: level with two rows of small ones', Math.abs(big.top) < 0.6 && Math.abs(big.bottom) < 1 && big.wide > 2, JSON.stringify(big));
  check('.gallery-tile-lg on its own still has its height', big.alone > 100, String(big.alone));
  check('"+2" covers the whole tile', await page.evaluate(() => {
    const [more, tileBox] = ['#d .gallery-more', '#d'].map((s) => document.querySelector(s).getBoundingClientRect());
    return Math.abs(more.width - tileBox.width) < 1 && Math.abs(more.height - tileBox.height) < 1;
  }));

  /* The Lightbox */
  await page.click('#a');
  eq('opens at the photo, counts the hidden ones, a caption is text and not HTML', await shown(page), { open: true, photo: 'a', alt: 'Zdjęcie a', count: '1 / 16', caption: 'Elewacja <b>frontowa</b>' });
  eq('opening says nothing on its own', await page.textContent('.lightbox-overlay [aria-live]'), '');
  check('the dialog has a name', await page.getByRole('dialog', { name: 'Powiększenie' }).count() === 1);
  await turn(page, 'ArrowRight');
  await turn(page, 'ArrowRight');
  eq('the next photo without a caption shows none', await shown(page), { open: true, photo: 'c', alt: 'Zdjęcie c', count: '3 / 16', caption: null });
  eq('a changed photo is announced', await page.textContent('.lightbox-overlay [aria-live]'), '3 / 16: Zdjęcie c');
  await turn(page, 'ArrowRight');
  await turn(page, 'ArrowRight');
  eq('goes on to a photo that is hidden on the page', (await shown(page)).photo, 'e');
  await close(page);
  await page.click('#delete');
  check('a button in a tile that stops its click keeps the gallery closed', !(await shown(page)).open);
  await page.click('#file');
  eq('a link with text: the file name describes the photo', await shown(page), { open: true, photo: 'file', alt: 'umowa.jpg', count: '', caption: null });
  await close(page);
  await page.click('#solo i', { force: true }).catch(() => {});
  await page.evaluate(() => document.getElementById('solo').click());
  eq('a link with an icon: aria-label describes the photo', (await shown(page)).alt, 'Podgląd rzutu');
  await close(page);

  /* The page changes after it loaded */
  await page.evaluate(() => {
    const added = document.getElementById('a').cloneNode(true);
    added.id = 'new';
    added.href = '/square.svg?new';
    added.querySelector('img').alt = 'Dodane';
    document.getElementById('a').before(added);
    document.getElementById('b').remove();
    document.querySelectorAll('#big .gallery-tile, #one .gallery-tile').forEach((t) => t.remove());
  });
  await page.waitForTimeout(250);
  await page.click('#new');
  eq('a photo added later opens, first in the gallery, a removed one is not counted', await shown(page), { open: true, photo: 'new', alt: 'Dodane', count: '1 / 6', caption: 'Elewacja <b>frontowa</b>' });
  await turn(page, 'ArrowRight');
  await turn(page, 'ArrowRight');
  eq('and the arrows skip the removed one', (await shown(page)).photo, 'c');
  await close(page);
  eq('no errors', page.errors, []);
  await page.close();

  /* A tall photo with a long caption */
  for (const viewport of [{ width: 1280, height: 720 }, { width: 360, height: 640 }]) {
    const p = await open({ viewport, reducedMotion: 'reduce' });
    const size = `${viewport.width}x${viewport.height}`;
    const columns = await p.evaluate(() => getComputedStyle(document.getElementById('grid')).gridTemplateColumns.split(' ').length);
    if (viewport.width === 360) eq('phone: two columns', columns, 2);
    await p.click('#b');
    await p.waitForFunction(() => document.querySelector('.lightbox-content img').naturalWidth === 600);
    const fit = await p.evaluate(() => {
      const [img, text] = ['.lightbox-content img', '.lightbox-caption'].map((s) => document.querySelector(s).getBoundingClientRect());
      return { below: text.top >= img.bottom - 0.5, inside: img.top >= 0 && text.bottom <= innerHeight && text.left >= 0 && text.right <= innerWidth, shape: img.width / img.height, height: img.height };
    });
    check(`${size}: a tall photo and its long caption fit, one under the other`, fit.below && fit.inside && fit.height > viewport.height * 0.5, JSON.stringify(fit));
    check(`${size}: the photo keeps its shape`, Math.abs(fit.shape - 600 / 1600) < 0.02, fit.shape.toFixed(3));
    check(`${size}: the page does not scroll sideways`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await p.close();
  }
  const narrow = await open({ viewport: { width: 280, height: 640 } });
  eq('280px: still two columns, and the big tile stands on both', await narrow.evaluate(() => [
    getComputedStyle(document.getElementById('grid')).gridTemplateColumns.split(' ').length,
    getComputedStyle(document.getElementById('big')).gridTemplateColumns.split(' ').length,
  ]), [2, 2]);
  await narrow.close();
} catch (e) {
  failed++;
  console.log('FAIL  crashed: ' + (e && e.stack ? e.stack : e));
} finally {
  setTimeout(() => process.exit(failed ? 1 : 0), 3000);
  await browser.close();
  console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED');
  process.exit(failed ? 1 : 0);
}

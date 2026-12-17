/**
 * molique - native tags without classes (since 1.7.68), in a real browser.
 *
 * fieldset, legend, progress, meter, blockquote and dl get a decent look as
 * bare tags; dialog and [popover] only when they have NO class attribute.
 * The second scope is the one that can hurt: .modal-dialog, the toast
 * container, .dropdown-menu[popover], .tooltip-popover and the command
 * palette are built on the same tags and each leaves some properties alone.
 * Section 6 removes the new rules from the live stylesheet and checks that
 * not one computed property of those components changed.
 *
 * Measured on the compiled css/molique-style.css (pixels read from
 * screenshots for the bars, whose colours live in pseudo-elements).
 *
 * Needs Playwright, which is not a dependency of this repo: without it the test
 * skips. Install it elsewhere and point NODE_PATH at it. npm run test:native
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

const BODY = `<main class="container py-4" style="max-width:720px">
<fieldset id="fs"><legend id="lg">Company</legend><p id="fsp">Inside</p></fieldset>
<fieldset id="fs0" class="border-0 p-0 m-0"><legend>Invisible group</legend></fieldset>
<div id="grid" style="display:grid;grid-template-columns:1fr 1fr;width:600px;gap:0">
  <fieldset id="fsg"><pre style="overflow:auto;margin:0">${'x'.repeat(200)}</pre></fieldset><div>right</div>
</div>
<p><span id="trk" style="display:inline-block;width:20px;height:8px;background:color-mix(in srgb, var(--text-main) 10%, transparent)"></span>
<progress id="p1" value="70" max="100"></progress> <progress id="p0"></progress> <progress id="pw" class="w-100" value="10" max="100"></progress></p>
<p><meter id="m1" value="0.3" low="0.5" high="0.8" optimum="0.1"></meter>
<meter id="m2" value="0.65" low="0.5" high="0.8" optimum="0.1"></meter>
<meter id="m3" value="0.9" low="0.5" high="0.8" optimum="0.1"></meter></p>
<blockquote id="bq"><p id="bqp">Quote</p><footer id="bqf">Author</footer></blockquote>
<blockquote id="bq2"><p id="bq2p">Quote without an author</p></blockquote>
<dl id="dl"><dt id="dt">Size</dt><dd id="dd">120 cm</dd><dt>Weight</dt><dd id="ddl">14 kg</dd></dl>
<button id="ob" popovertarget="pp">Open</button>
<div id="pp" popover><p class="m-0">Bare popover</p></div>
<dialog id="dd0"><p>Bare dialog</p></dialog>
<dialog id="ddp" class="p-4"><p>Dialog with a utility</p></dialog>
<dialog id="md" class="modal-dialog"><div class="card"><div class="card-body">Modal</div></div></dialog>
<button id="dt1" popovertarget="dm">Menu</button>
<div id="dm" class="dropdown-menu" popover><a class="dropdown-item" href="#">Item</a></div>
<button id="tt" aria-describedby="tp">Tip</button>
<div id="tp" class="tooltip-popover" popover="manual" role="tooltip">Tooltip</div>
<div id="tc" class="toast-container toast-top-right toast-stack" popover="manual"></div>
<dialog id="cp" class="command-palette"><div class="command-palette-header"><input class="command-palette-input"></div></dialog>
</main>`;
const PAGE = (theme) => `<!doctype html><html lang="en" data-theme="${theme}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/molique-style.css"></head><body>${BODY}</body></html>`;

const browser = await chromium.launch();
const errors = [];

async function openPage(theme = 'light', reducedMotion = 'no-preference') {
  const context = await browser.newContext({ viewport: { width: 1000, height: 900 }, reducedMotion });
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/t.html') return route.fulfill({ contentType: 'text/html; charset=utf-8', body: PAGE(theme) });
    const file = path.join(ROOT, url.pathname);
    if (fs.existsSync(file)) return route.fulfill({ contentType: 'text/css; charset=utf-8', body: fs.readFileSync(file, 'utf8') });
    return route.fulfill({ status: 404, body: '' });
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('http://native.test/t.html', { waitUntil: 'load' });
  return page;
}

const css = (page, sel, props) =>
  page.evaluate(([s, p]) => { const cs = getComputedStyle(document.querySelector(s)); return Object.fromEntries(p.map((k) => [k, cs.getPropertyValue(k)])); }, [sel, props]);
const token = (page, name) => page.evaluate((n) => {
  const probe = document.createElement('div');
  probe.style.color = `var(${n})`;
  document.body.append(probe);
  const v = getComputedStyle(probe).color;
  probe.remove();
  return v;
}, name);
// Colour of one pixel at a fraction of an element's width, from a screenshot.
async function pixel(page, sel, fx) {
  const r = await page.locator(sel).boundingBox();
  const shot = await page.screenshot({ clip: { x: r.x + r.width * fx, y: r.y + r.height / 2, width: 1, height: 1 } });
  return page.evaluate(async (b64) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = 1; c.height = 1;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, 1, 1).data;
    return `rgb(${d[0]}, ${d[1]}, ${d[2]})`;
  }, shot.toString('base64'));
}

for (const theme of ['light', 'dark']) {
  const page = await openPage(theme);
  const T = theme === 'light' ? '' : ' (dark)';

  // ------------------------------------------------------------ 1. fieldset
  if (theme === 'light') {
    const fs1 = await css(page, '#fs', ['border-top-width', 'border-top-style', 'border-top-left-radius', 'margin-left', 'min-inline-size']);
    check('1.1 fieldset: 1px solid instead of the 2px groove', fs1['border-top-width'] === '1px' && fs1['border-top-style'] === 'solid', JSON.stringify(fs1));
    check('1.2 fieldset: rounded, no UA side margin', parseFloat(fs1['border-top-left-radius']) > 0 && fs1['margin-left'] === '0px', JSON.stringify(fs1));
    const lg = await css(page, '#lg', ['font-weight']);
    check('1.3 legend: semibold', lg['font-weight'] === '600', lg['font-weight']);
    const fs0 = await css(page, '#fs0', ['border-top-width', 'padding-top', 'margin-bottom']);
    check('1.4 border-0 p-0 m-0 still make it an invisible group', fs0['border-top-width'] === '0px' && fs0['padding-top'] === '0px' && fs0['margin-bottom'] === '0px', JSON.stringify(fs0));
    const w = await page.evaluate(() => document.getElementById('fsg').getBoundingClientRect().width);
    check('1.5 a wide child does not blow the grid track (min-inline-size: 0)', w <= 301, String(w));
  }

  // ------------------------------------------------------ 2. progress, meter
  const primary = await token(page, '--primary');
  check('2.1 progress value is --primary' + T, (await pixel(page, '#p1', 0.1)) === primary, await pixel(page, '#p1', 0.1) + ' vs ' + primary);
  const empty = await pixel(page, '#p1', 0.9);
  const track = await pixel(page, '#trk', 0.5);
  check('2.2 progress empty part is the molique track (10% of --text-main), not the UA grey' + T, empty === track, empty + ' vs ' + track);
  const pr = await css(page, '#p1', ['height', 'border-top-left-radius', 'width']);
  check('2.3 progress: 8px, pill' + T, pr.height === '8px' && parseFloat(pr['border-top-left-radius']) >= 4, JSON.stringify(pr));
  check('2.4 progress keeps the browser width; .w-100 still widens it' + T,
    await page.evaluate(() => document.getElementById('pw').getBoundingClientRect().width > document.getElementById('p1').getBoundingClientRect().width * 3));
  check('2.5 meter good = --success' + T, (await pixel(page, '#m1', 0.1)) === (await token(page, '--success')));
  check('2.6 meter so-so = --warning' + T, (await pixel(page, '#m2', 0.1)) === (await token(page, '--warning')));
  check('2.7 meter bad = --danger' + T, (await pixel(page, '#m3', 0.1)) === (await token(page, '--danger')));
  check('2.7b meter empty part is the same single track as progress' + T, (await pixel(page, '#m1', 0.9)) === track, (await pixel(page, '#m1', 0.9)) + ' vs ' + track);
  if (theme === 'light') {
    const ind = await css(page, '#p0', ['animation-name']);
    check('2.8 progress without a value breathes (nativeProgressPulse)', ind['animation-name'] === 'nativeProgressPulse', ind['animation-name']);
  }

  // -------------------------------------------------------- 3. blockquote, dl
  if (theme === 'light') {
    const bq = await css(page, '#bq', ['margin-left', 'border-left-width', 'border-left-color', 'padding-left']);
    check('3.1 blockquote: no 40px indent, a 3px --primary line', bq['margin-left'] === '0px' && bq['border-left-width'] === '3px' && bq['border-left-color'] === primary, JSON.stringify(bq));
    check('3.2 blockquote: a paragraph that ends it has no bottom margin', (await css(page, '#bq2p', ['margin-bottom']))['margin-bottom'] === '0px');
    check('3.3 blockquote footer is muted', (await css(page, '#bqf', ['color'])).color === (await token(page, '--text-muted')));
    check('3.4 dd: no 40px indent', (await css(page, '#dd', ['margin-left']))['margin-left'] === '0px');
    check('3.5 dt: semibold', (await css(page, '#dt', ['font-weight']))['font-weight'] === '600');
    check('3.6 the last dd has no bottom margin', (await css(page, '#ddl', ['margin-bottom']))['margin-bottom'] === '0px');
  }

  // ------------------------------------------------ 4. bare dialog / popover
  await page.evaluate(() => document.getElementById('dd0').showModal());
  await page.waitForTimeout(50);
  const d = await css(page, '#dd0', ['background-color', 'color', 'box-shadow', 'border-top-left-radius', 'animation-name']);
  const surface = await page.evaluate(() => {
    const probe = document.createElement('div');
    probe.style.backgroundColor = 'var(--bg-surface)';
    document.body.append(probe);
    const v = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return v;
  });
  check('4.1 bare dialog: the theme surface (--bg-surface), not Canvas' + T, d['background-color'] === surface, d['background-color'] + ' vs ' + surface);
  check('4.2 bare dialog: text in --text-main' + T, d.color === (await token(page, '--text-main')), d.color);
  check('4.3 bare dialog: shadow and radius', d['box-shadow'] !== 'none' && parseFloat(d['border-top-left-radius']) > 0);
  check('4.4 bare dialog: entry animation nativeDialogIn' + T, d['animation-name'] === 'nativeDialogIn');
  const noOpacity = await page.evaluate(() => document.getElementById('dd0').getAnimations().every((a) => a.effect.getKeyframes().every((k) => !('opacity' in k))));
  check('4.5 ...that does NOT animate opacity (the iOS invisible-window lesson)', noOpacity);
  await page.evaluate(() => document.getElementById('dd0').close());
  await page.evaluate(() => document.getElementById('ddp').showModal());
  const dp = await css(page, '#ddp', ['box-shadow', 'animation-name']);
  check('4.6 a dialog with ANY class (even a utility) is not touched', dp['box-shadow'] === 'none' && dp['animation-name'] === 'none', JSON.stringify(dp));
  await page.evaluate(() => document.getElementById('ddp').close());
  await page.click('#ob');
  await page.waitForTimeout(50);
  const p = await css(page, '#pp', ['box-shadow', 'color', 'animation-name', 'padding-top']);
  check('4.7 bare popover: shadow, theme text, padding, entry animation' + T,
    p['box-shadow'] !== 'none' && p.color === (await token(page, '--text-main')) && p['animation-name'] === 'nativePopoverIn' && parseFloat(p['padding-top']) >= 12, JSON.stringify(p));
  await page.keyboard.press('Escape');

  // ------------------------------------ 5. no leak into class-based components
  if (theme === 'light') {
    const PROPS = ['box-shadow', 'padding-top', 'padding-left', 'border-top-width', 'border-top-left-radius', 'background-color', 'color', 'max-width', 'max-height', 'animation-name', 'margin-top', 'font-size', 'min-width'];
    const snap = () => page.evaluate((props) => {
      const out = {};
      const open = (id, how) => { const el = document.getElementById(id); if (how === 'modal') el.showModal(); else el.showPopover(); };
      const close = (id, how) => { const el = document.getElementById(id); if (how === 'modal') el.close(); else el.hidePopover(); };
      for (const [id, how] of [['md', 'modal'], ['cp', 'modal'], ['dm', 'pop'], ['tp', 'pop'], ['tc', 'pop']]) {
        open(id, how);
        const cs = getComputedStyle(document.getElementById(id));
        out[id] = Object.fromEntries(props.map((k) => [k, cs.getPropertyValue(k)]));
        close(id, how);
      }
      for (const id of ['fs', 'bq', 'dd', 'p1']) {
        const cs = getComputedStyle(document.getElementById(id));
        out[id] = cs.getPropertyValue('margin-left') + '|' + cs.getPropertyValue('border-top-width') + '|' + cs.getPropertyValue('height');
      }
      return out;
    }, PROPS);
    const before = await snap();
    check('5.a the toast container has no shadow and no border (no leak from [popover])',
      before.tc['box-shadow'] === 'none' && before.tc['border-top-width'] === '0px', JSON.stringify(before.tc));
    check('5.b .modal-dialog has no shadow of its own (the card has it)', before.md['box-shadow'] === 'none', before.md['box-shadow']);
    // Delete the rules of _native.scss from the live sheet: every rule in the
    // base layer whose selector names one of its tags.
    const removed = await page.evaluate(() => {
      // Every dialog and popover rule of the base layer, not only the
      // :not([class]) ones: a rule that lost its :not() must be swept too,
      // or the comparison would not see the leak.
      const re = /(^|[\s,(])(fieldset|legend|progress|meter|blockquote|dl|dt|dd|dialog)\b|\[popover\]/;
      let n = 0;
      const sweep = (list) => {
        for (let i = list.cssRules.length - 1; i >= 0; i--) {
          const r = list.cssRules[i];
          if (r.cssRules && !(r instanceof CSSStyleRule)) sweep(r);
          else if (r.selectorText && re.test(r.selectorText)) { list.deleteRule(i); n++; }
        }
      };
      for (const s of document.styleSheets) for (const r of s.cssRules) if (r instanceof CSSLayerBlockRule && r.name === 'base') sweep(r);
      return n;
    });
    const after = await snap();
    check('5.0 the sweep found the new rules', removed >= 20, String(removed));
    for (const id of ['md', 'cp', 'dm', 'tp', 'tc']) {
      const diff = PROPS.filter((k) => before[id][k] !== after[id][k]).map((k) => `${k}: ${before[id][k]} / ${after[id][k]}`);
      check(`5.${id} #${id} looks the same with and without the new rules`, diff.length === 0, diff.join('; '));
    }
    check('5.x control: the sweep DID change the bare tags', ['fs', 'bq', 'dd', 'p1'].every((id) => before[id] !== after[id]), JSON.stringify({ before: before.fs, after: after.fs }));
  }
  await page.context().close();
}

// ---------------------------------------------------------- 6. reduced motion
{
  const page = await openPage('light', 'reduce');
  await page.evaluate(() => document.getElementById('dd0').showModal());
  check('6.1 reduced motion: the bare dialog does not move', (await css(page, '#dd0', ['animation-name']))['animation-name'] === 'none');
  await page.evaluate(() => document.getElementById('dd0').close());
  check('6.2 reduced motion: the indeterminate bar does not breathe', (await css(page, '#p0', ['animation-name']))['animation-name'] === 'none');
  await page.click('#ob');
  check('6.3 reduced motion: the bare popover does not move', (await css(page, '#pp', ['animation-name']))['animation-name'] === 'none');
  await page.context().close();
}

check('no page errors', errors.length === 0, errors.join(' | '));
await browser.close();
console.log(failed ? `\n${failed} FAIL` : '\nall PASS');
process.exit(failed ? 1 : 0);

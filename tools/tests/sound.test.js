/**
 * molique - notification sounds (js/modules/molique-sound.js and the sound /
 * vibrate options of MoliqueToast.show), in a real browser.
 *
 * Nothing here listens to a speaker. An init script wraps AudioContext and
 * records every oscillator and buffer that is actually STARTED, plus every
 * navigator.vibrate call, so "it played" and "it stayed silent" are facts the
 * test can read.
 *
 * Chromium runs with --autoplay-policy=user-gesture-required, the policy real
 * visitors get, so the "no sound before the first interaction" rule is tested
 * against the browser and not against an assumption.
 *
 * Needs Playwright, which is not a dependency of this repo: without it the test
 * skips. Install it elsewhere and point NODE_PATH at it. npm run test:sound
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

/* ---------- pages ---------- */

const SHELL = (body = '', after = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8"></head><body>
<button id="act" type="button">An ordinary button</button>
<main id="slot"></main>
${body}
<script src="/js/molique-script.js"></script>
${after}
</body></html>`;

// page.evaluate() runs AS A USER GESTURE in Chromium, so any evaluate before
// the "first interaction" checks would hand the page the very activation those
// checks are about. This page raises its toast itself and reports through the
// console instead.
const AUTO = `<script>
document.addEventListener('DOMContentLoaded', () => {
  window.MoliqueToast.show({ message: 'x', type: 'success', sound: true, vibrate: true });
  setTimeout(() => console.log('REPORT ' + JSON.stringify({
    active: navigator.userActivation.hasBeenActive,
    loaded: typeof window.MoliqueSound !== 'undefined',
    log: window.__sound,
  })), 700);
});
</script>`;

const PAGES = {
  '/plain.html': SHELL(),
  '/auto.html': SHELL('', AUTO),
  '/toggles.html': SHELL(`
    <label class="form-switch"><input type="checkbox" class="form-switch-input" id="box" data-sound-toggle><span class="form-switch-label">Sound</span></label>
    <button type="button" id="btn" data-sound-toggle>Sound</button>`),
  '/manual.html': SHELL('<script src="/js/modules/molique-sound.js" defer></script>'),
};

// 0.1 s of a 440 Hz tone, 8 kHz, 16-bit mono PCM: a real file to decode.
function wav() {
  const rate = 8000;
  const samples = 800;
  const data = Buffer.alloc(samples * 2);
  for (let i = 0; i < samples; i++) data.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * i) / rate) * 8000), i * 2);
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}
const WAV = wav();

/* ---------- the recorder ---------- */

const RECORDER = () => {
  const log = { contexts: 0, notes: [], buffers: [], vibrations: [], events: [] };
  window.__sound = log;
  const Native = window.AudioContext;
  window.AudioContext = class extends Native {
    constructor(...args) {
      super(...args);
      log.contexts++;
    }
  };
  const createOscillator = Native.prototype.createOscillator;
  Native.prototype.createOscillator = function () {
    const osc = createOscillator.call(this);
    const start = osc.start.bind(osc);
    osc.start = (...a) => {
      log.notes.push(osc.frequency.value);
      return start(...a);
    };
    return osc;
  };
  const createBufferSource = Native.prototype.createBufferSource;
  Native.prototype.createBufferSource = function () {
    const src = createBufferSource.call(this);
    const start = src.start.bind(src);
    src.start = (...a) => {
      // The iOS unlock plays a one-sample silent buffer; that is not a sound.
      // Duration, not length: decoding resamples to the context rate.
      if (src.buffer && src.buffer.length > 1) log.buffers.push(Math.round(src.buffer.duration * 1000));
      return start(...a);
    };
    return src;
  };
  Object.defineProperty(navigator, 'vibrate', {
    configurable: true,
    value: (pattern) => {
      log.vibrations.push(pattern);
      return true;
    },
  });
  document.addEventListener('sound:change', (e) => log.events.push(e.detail.muted));
};

/* ---------- browser ---------- */

const browser = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required'] });
const context = await browser.newContext();
await context.addInitScript(RECORDER);

let moduleDelay = 0;
await context.route('**/*', async (route) => {
  const url = new URL(route.request().url());
  if (PAGES[url.pathname]) return route.fulfill({ contentType: 'text/html; charset=utf-8', body: PAGES[url.pathname] });
  if (url.pathname === '/ding.wav') return route.fulfill({ contentType: 'audio/wav', body: WAV });
  if (url.pathname.startsWith('/js/')) {
    const file = path.join(ROOT, url.pathname);
    if (fs.existsSync(file)) {
      if (moduleDelay && url.pathname.endsWith('molique-sound.js')) await new Promise((r) => setTimeout(r, moduleDelay));
      return route.fulfill({ contentType: 'text/javascript; charset=utf-8', body: fs.readFileSync(file, 'utf8') });
    }
  }
  return route.fulfill({ status: 404, body: '' });
});

const errors = [];
const warnings = [];
const watch = (page) => {
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'warning' || m.type() === 'error') warnings.push(m.text());
  });
  return page;
};

const open = async (page, file) => {
  await page.goto(`http://sound.test/${file}`, { waitUntil: 'load' });
  await page.waitForTimeout(150);
};
const log = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__sound)));
const loaded = (page) => page.evaluate(() => typeof window.MoliqueSound !== 'undefined');
const copies = (page) => page.evaluate(() => [...document.scripts].filter((s) => s.src.includes('molique-sound.js')).length);
const waitForModule = (page) =>
  page.waitForFunction(() => typeof window.MoliqueSound !== 'undefined', null, { timeout: 4000 }).catch(() => {});
const toast = (page, options) => page.evaluate((o) => window.MoliqueToast.show(o), options);
// Longer than the 100 ms throttle, long enough for a started context.
const settle = (page, ms = 250) => page.waitForTimeout(ms);
const notesAfter = async (page, before) => (await log(page)).notes.slice(before);

try {
  const page = watch(await context.newPage());

  /* ---------- 1. nothing before the first interaction ---------- */
  await open(page, 'plain.html');
  check('without a toggle the module is not loaded at the start', (await copies(page)) === 0 && !(await loaded(page)));

  const reported = page.waitForEvent('console', { predicate: (m) => m.text().startsWith('REPORT '), timeout: 5000 });
  await page.goto('http://sound.test/auto.html', { waitUntil: 'load' });
  const report = JSON.parse((await reported).text().slice(7));
  check('(the page really has had no interaction)', report.active === false);
  check('the first sound toast loads the module', report.loaded);
  check('before any interaction no AudioContext is created', report.log.contexts === 0, String(report.log.contexts));
  check('... nothing plays', report.log.notes.length === 0, JSON.stringify(report.log.notes));
  check('... and nothing vibrates', report.log.vibrations.length === 0, JSON.stringify(report.log.vibrations));
  check('... and the console stays clean (no "AudioContext was not allowed")', !warnings.some((w) => /AudioContext/.test(w)), warnings.join(' | '));

  await page.click('#act');
  await settle(page, 400);
  let l = await log(page);
  check('the dropped request does not play late, on the next click', l.notes.length === 0 && l.vibrations.length === 0);

  /* ---------- 2. after an interaction ---------- */
  await toast(page, { message: 'x', type: 'success', sound: true });
  await settle(page);
  check('success plays two rising notes', JSON.stringify(await notesAfter(page, 0)) === '[660,880]', JSON.stringify((await log(page)).notes));

  let n = (await log(page)).notes.length;
  await toast(page, { message: 'x', type: 'danger', sound: true });
  await settle(page);
  check('danger plays two falling low notes', JSON.stringify(await notesAfter(page, n)) === '[330,247]');

  n = (await log(page)).notes.length;
  await toast(page, { message: 'x', type: 'warning', sound: true });
  await settle(page);
  check('warning plays the same note twice', JSON.stringify(await notesAfter(page, n)) === '[587,587]');

  n = (await log(page)).notes.length;
  await toast(page, { message: 'x', type: 'no-such-type', sound: true });
  await settle(page);
  check('an unknown type sounds like info, as it looks like info', JSON.stringify(await notesAfter(page, n)) === '[740]');

  n = (await log(page)).notes.length;
  await toast(page, { message: 'x' });
  await toast(page, { message: 'x', sound: false });
  await settle(page);
  check('a toast without sound stays silent', (await log(page)).notes.length === n);

  n = (await log(page)).notes.length;
  await page.evaluate(() => {
    for (let i = 0; i < 5; i++) window.MoliqueToast.show({ message: 'error ' + i, type: 'danger', sound: true });
  });
  await settle(page);
  check('five toasts at once make one sound, not a chord', (await notesAfter(page, n)).length === 2, JSON.stringify(await notesAfter(page, n)));

  /* ---------- 3. own sounds ---------- */
  n = (await log(page)).notes.length;
  const registered = await page.evaluate(() => window.MoliqueSound.register('ping', { notes: [[1046, 80]] }));
  await toast(page, { message: 'x', sound: 'ping' });
  await settle(page);
  check('a registered sound plays by name', registered && JSON.stringify(await notesAfter(page, n)) === '[1046]');

  warnings.length = 0;
  const invalid = await page.evaluate(() => [
    window.MoliqueSound.register('bad', { notes: [[-5, 100]] }),
    window.MoliqueSound.register('bad', { notes: [] }),
    window.MoliqueSound.register('bad', { notes: [[440, 100]], wave: 'noise' }),
    window.MoliqueSound.register('a.b', { notes: [[440, 100]] }),
  ]);
  check('invalid definitions are refused, with a warning', invalid.every((v) => v === false) && warnings.length === 4, JSON.stringify(invalid) + ' ' + warnings.length);

  await toast(page, { message: 'x', sound: '/ding.wav' });
  await settle(page, 500);
  check('a URL plays the decoded file (100 ms)', JSON.stringify((await log(page)).buffers) === '[100]', JSON.stringify((await log(page)).buffers));

  warnings.length = 0;
  n = (await log(page)).notes.length;
  await toast(page, { message: 'x', sound: '/missing.wav' });
  await toast(page, { message: 'x', sound: 'nope' });
  await settle(page, 500);
  l = await log(page);
  check('a missing file or unknown name: a warning, no sound, no crash',
    l.buffers.length === 1 && l.notes.length === n && warnings.some((w) => /missing\.wav/.test(w)) && warnings.some((w) => /"nope"/.test(w)) && errors.length === 0,
    warnings.join(' | '));

  /* ---------- 4. vibration ---------- */
  await toast(page, { message: 'x', type: 'warning', vibrate: true });
  await settle(page);
  await toast(page, { message: 'x', vibrate: [10, 20, 30] });
  await settle(page);
  check('vibrate: true uses the pattern of the type, an array is used as is',
    JSON.stringify((await log(page)).vibrations) === '[[60,80,60],[10,20,30]]', JSON.stringify((await log(page)).vibrations));

  /* ---------- 5. mute ---------- */
  n = (await log(page)).notes.length;
  await page.evaluate(() => window.MoliqueSound.mute());
  await toast(page, { message: 'x', type: 'success', sound: true, vibrate: true });
  await settle(page);
  l = await log(page);
  check('muted: no sound and no vibration', l.notes.length === n && l.vibrations.length === 2);
  check('... the choice is stored and announced',
    (await page.evaluate(() => localStorage.getItem('molique-sound'))) === 'off' && l.events.at(-1) === true);

  await open(page, 'plain.html');
  await toast(page, { message: 'x', sound: true });
  await waitForModule(page);
  check('the mute survives a reload', await page.evaluate(() => window.MoliqueSound.isMuted()));
  await page.evaluate(() => window.MoliqueSound.unmute());
  check('unmute clears the stored choice', (await page.evaluate(() => localStorage.getItem('molique-sound'))) === null);

  /* ---------- 6. the module fetched AFTER an interaction (the usual case) ---------- */
  await open(page, 'plain.html');
  await page.click('#act');
  await toast(page, { message: 'Saved', type: 'success', sound: true });
  await waitForModule(page);
  await settle(page, 400);
  check('click, then the first sound toast: the lazily loaded module still plays it', JSON.stringify((await log(page)).notes) === '[660,880]', JSON.stringify((await log(page)).notes));

  /* ---------- 7. a module that arrives too late ---------- */
  moduleDelay = 2000;
  await open(page, 'plain.html');
  await page.click('#act');
  await toast(page, { message: 'x', type: 'success', sound: true });
  await waitForModule(page);
  await settle(page, 400);
  moduleDelay = 0;
  check('a sound whose module took 2 s is dropped, not played late', (await log(page)).notes.length === 0, JSON.stringify((await log(page)).notes));
  await toast(page, { message: 'x', type: 'info', sound: true });
  await settle(page);
  check('... the next one plays normally', JSON.stringify((await log(page)).notes) === '[740]');

  /* ---------- 8. toggles ---------- */
  await open(page, 'toggles.html');
  await waitForModule(page);
  check('a [data-sound-toggle] loads the module at the start', await loaded(page));
  check('checkbox and button show "sound on"',
    (await page.isChecked('#box')) && (await page.getAttribute('#btn', 'aria-pressed')) === 'true');

  await page.click('#box');
  await settle(page);
  check('unchecking mutes, and the other toggle follows',
    (await page.evaluate(() => window.MoliqueSound.isMuted())) && (await page.getAttribute('#btn', 'aria-pressed')) === 'false');

  n = (await log(page)).notes.length;
  await page.click('#btn');
  await settle(page);
  check('the button switches sound back on, and the checkbox follows',
    !(await page.evaluate(() => window.MoliqueSound.isMuted())) && (await page.isChecked('#box')));
  check('... with a short confirmation sound', JSON.stringify(await notesAfter(page, n)) === '[740]', JSON.stringify(await notesAfter(page, n)));

  await page.click('#box');
  await settle(page);
  n = (await log(page)).notes.length;
  await page.click('#box');
  await settle(page);
  // A checkbox fires click AND change; counting both would confirm twice.
  check('checking the box confirms once, not twice', JSON.stringify(await notesAfter(page, n)) === '[740]', JSON.stringify(await notesAfter(page, n)));

  await page.evaluate(() => {
    document.querySelector('#slot').insertAdjacentHTML('beforeend', '<input type="checkbox" id="late" data-sound-toggle>');
    window.MoliqueSound.refresh();
  });
  check('a toggle added later shows the state after refresh()', await page.isChecked('#late'));

  const other = watch(await context.newPage());
  await open(other, 'toggles.html');
  await waitForModule(other);
  await other.evaluate(() => window.MoliqueSound.mute());
  await settle(page);
  check('muting in another tab updates the toggles here', !(await page.isChecked('#box')) && (await page.getAttribute('#btn', 'aria-pressed')) === 'false');
  await other.evaluate(() => window.MoliqueSound.unmute());
  await other.close();

  /* ---------- 9. loaded by hand ---------- */
  await open(page, 'manual.html');
  await page.click('#act');
  await toast(page, { message: 'x', type: 'success', sound: true });
  await settle(page, 400);
  check('a module enqueued by hand is not loaded twice', (await copies(page)) === 1);
  check('... and plays the first sound', JSON.stringify((await log(page)).notes) === '[660,880]', JSON.stringify((await log(page)).notes));

  check('no page errors anywhere', errors.length === 0, errors.join(' | '));
} catch (err) {
  check('the run reached the end', false, err.message);
} finally {
  await Promise.race([browser.close(), new Promise((resolve) => setTimeout(resolve, 3000))]);
}

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);

/**
 * molique - Notification sounds (MoliqueSound)
 *
 *   MoliqueToast.show({ message: 'Saved', type: 'success', sound: true });
 *   MoliqueToast.show({ message: 'New order', sound: '/sounds/ding.mp3', vibrate: true });
 *   <label class="form-switch">
 *     <input type="checkbox" class="form-switch-input" data-sound-toggle>
 *     <span class="form-switch-label">Notification sounds</span>
 *   </label>
 *
 * OPT-IN, PER CALL. A toast is silent unless the call asks for sound. A
 * framework update must never make every existing page start beeping.
 *
 * NO AUDIO FILES. The four presets (one per toast type) are synthesised with
 * the Web Audio API, a few hundred bytes of code instead of four downloads. A
 * file of your own still works: pass a URL, or register it under a name.
 *
 * WHAT MAKES THEM SOUND FINISHED (since 1.7.59, measured against a reference
 * sample the designer picked). Not the timbre: the reference is an almost pure
 * sine, like 1.7.58 was. The differences were elsewhere, and each is now here:
 *   - register: around D4-A4 (294-440 Hz), an octave below the old 660-880;
 *   - shape: 15 ms attack, the tone HOLDS for most of its step, then fades
 *     softly (time constant 45 ms) instead of decaying from the first moment;
 *   - overlap: the next note starts while the previous one still rings;
 *   - accent: leading notes at half the level, the last one lands;
 *   - space: a short generated reverb (decaying stereo noise) and a faint echo
 *     after 580 ms. Without them the result is dry and reads as a "blip".
 * Rendered offline, the info preset matches the reference envelope within
 * 4.3 dB on average and its stereo width almost exactly (correlation 0.975 vs
 * 0.977).
 *
 * THE BROWSER DECIDES WHEN SOUND IS ALLOWED, and nothing here can change that.
 * Until the visitor has clicked, tapped or pressed a key on the page, an
 * AudioContext stays suspended. So this module does not even try: before the
 * first interaction a request is dropped quietly (Chrome would otherwise print
 * "The AudioContext was not allowed to start" on every toast). A sound must
 * also never arrive LATE - a suspended context resumes on the next click and
 * would then play a beep that belongs to a toast long gone - so a request that
 * could not start within STALE_MS is dropped instead of queued.
 *
 * Safari is stricter than Chromium and Firefox: there the context may need to
 * be started INSIDE a gesture, not merely after one. The module therefore
 * starts it on the first pointerup / keydown / touchend it sees (plus a
 * one-sample silent buffer, the documented iOS unlock). When this file is
 * fetched lazily by the first sound toast, that first gesture has already
 * happened, so on Safari the very first sound can be lost. Load the module
 * up front where that matters: a [data-sound-toggle] on the page does it, and
 * so does a plain <script src=".../molique-sound.js" defer>.
 *
 * MUTE IS THE VISITOR'S, and it covers vibration too. It is stored in
 * localStorage under "molique-sound" ("off" = muted; absent = sound allowed)
 * and synchronised across tabs. Every [data-sound-toggle] mirrors it: a
 * checkbox through `checked` (checked = sound on), any other element through
 * aria-pressed (pressed = sound on). Changes are announced on document as
 * CustomEvent('sound:change', { detail: { muted } }).
 *
 * Sound is an addition, never the only signal: the toast itself carries the
 * message for people who cannot hear it or have the sound off.
 *
 * Autoloaded by molique-script.js on [data-sound-toggle] (initSound), and by
 * MoliqueToast.show() the first time a call asks for sound or vibration.
 */

/* SCOPE. Modules are classic scripts sharing one global scope, so generic
   top-level names collide across modules and the second file dies on a
   SyntaxError. Everything lives in a closure; only the documented globals
   are published at the end. */
(function () {
const STORAGE_KEY = 'molique-sound';
const TOGGLE_SELECTOR = '[data-sound-toggle]';
const UNLOCK_EVENTS = ['pointerup', 'keydown', 'touchend'];
// Several toasts raised in one go (a form with five errors) make one sound,
// not a chord of five.
const MIN_GAP_MS = 100;
// A sound that could not start within this window is dropped, not delayed.
const STALE_MS = 1500;
const MAX_NOTES = 8;
const MAX_NOTE_MS = 2000;

// The voice: attack, hold until the next note is due, then a soft release.
const ATTACK_S = 0.015;
const RELEASE_TAU_S = 0.045;
const HOLD_SHORTER_S = 0.005; // the hold ends this long before the step does
// The room: reverb tail and one faint echo.
const REVERB_S = 0.9;
const REVERB_TAU_S = 0.09;
const REVERB_PREDELAY_S = 0.012;
const REVERB_WET = 0.15;
const ECHO_DELAY_S = 0.58;
const ECHO_GAIN = 0.012;

// [frequency in Hz, step in ms, level 0-1 (optional, default 1)]. The step is
// the distance to the next note; the tone itself rings past it.
const presets = {
  // D4 F#4 A4: a rising major triad.
  success: { wave: 'sine', notes: [[293.66, 110, 0.5], [369.99, 110, 0.5], [440, 110]] },
  // A4 down to D4: a falling fifth, the classic two-tone chime.
  info: { wave: 'sine', notes: [[440, 110, 0.5], [293.66, 110]] },
  warning: { wave: 'sine', notes: [[440, 110, 0.5], [440, 110]] },
  // A3 down a pure minor third (6:5), lower and darker than the others.
  // PHONES (1.7.60): a phone speaker barely moves air at 184-220 Hz, so as a
  // pure sine this was 16-19 dB quieter there than the other presets (and
  // 6.5 dB quieter even on good speakers: the ear is less sensitive down
  // there). Turning it up would clip long before it helps. The 2nd-4th
  // harmonics sit where the speaker does work, and the ear still hears the
  // low pitch from them (missing fundamental). With +2.3 dB on top it lands
  // within about 2 dB of the others on a flat speaker and on a phone model
  // (2nd-order high-pass at 400 or 800 Hz, A-weighted). Levels above 1 are
  // fine here: register() caps them for definitions of one's own.
  danger: { harmonics: [1, 0.7, 0.45, 0.25], notes: [[220, 110, 0.65], [183.5, 110, 1.3]] },
};
const WAVES = ['sine', 'triangle', 'square', 'sawtooth'];

const VIBRATION = {
  success: [40],
  info: [40],
  warning: [60, 80, 60],
  danger: [120, 60, 120],
};

let ctx = null;
let master = null;
let room = null;
let volume = 0.3;
let lastSound = -Infinity;
let lastVibration = -Infinity;
let bound = false;
const files = new Map();

/* ---------- 1. Mute state (the visitor's choice) ---------- */

// localStorage can throw (sandboxed iframe, blocked storage). Sound then
// simply stays allowed for this page view.
function readStored() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function isMuted() {
  return readStored() === 'off';
}

function setMuted(muted) {
  try {
    if (muted) localStorage.setItem(STORAGE_KEY, 'off');
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage unavailable: nothing to persist */
  }
  announce(muted);
}

function announce(muted) {
  syncToggles();
  document.dispatchEvent(new CustomEvent('sound:change', { detail: { muted } }));
}

function mute() {
  setMuted(true);
}

function unmute() {
  setMuted(false);
}

function toggle() {
  const muted = !isMuted();
  setMuted(muted);
  return !muted;
}

function syncToggles(root = document) {
  const on = !isMuted();
  root.querySelectorAll(TOGGLE_SELECTOR).forEach((el) => {
    if (el instanceof HTMLInputElement && el.type === 'checkbox') el.checked = on;
    else el.setAttribute('aria-pressed', String(on));
  });
}

/* ---------- 2. The audio context ---------- */

// navigator.userActivation is missing in older engines; there we try and let
// the context report its own state.
function hasInteracted() {
  const activation = navigator.userActivation;
  return !activation || activation.hasBeenActive;
}

function getContext() {
  if (ctx) return ctx;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx || !hasInteracted()) return null;
  ctx = new AudioCtx();
  master = ctx.createGain();
  master.gain.value = volume;
  master.connect(ctx.destination);
  room = buildRoom();
  return ctx;
}

// Built once per context. Voices go into the returned node; it reaches the
// master dry, through the echo and through the reverb. The echo comes before
// the reverb, so it sits in the same space instead of sounding pasted on.
function buildRoom() {
  const input = ctx.createGain();
  const mix = ctx.createGain();
  input.connect(mix);

  const delay = ctx.createDelay(1);
  delay.delayTime.value = ECHO_DELAY_S;
  const echo = ctx.createGain();
  echo.gain.value = ECHO_GAIN;
  input.connect(delay).connect(echo).connect(mix);

  const reverb = ctx.createConvolver();
  // Off BEFORE the buffer is set (the flag is read on assignment). The
  // built-in normalisation includes a -58 dB calibration, which left the
  // reverb inaudible (measured: L/R correlation 0.999 instead of ~0.975).
  reverb.normalize = false;
  reverb.buffer = impulse();
  const wet = ctx.createGain();
  wet.gain.value = REVERB_WET;
  mix.connect(master);
  mix.connect(reverb).connect(wet).connect(master);
  return input;
}

// Decaying stereo noise: different noise per channel gives the slight width
// of the reference (L/R correlation about 0.98). Scaled to unit energy per
// channel, which is what REVERB_WET was tuned against.
//
// SEEDED, NOT Math.random(). The level of the tail at one frequency depends on
// the particular noise, so a fresh draw per page load made a single-pitch
// sound (warning: A4 twice) ring up to ~10 dB louder or quieter from one load
// to the next. This generator and seed are the ones of the approved render,
// so at 44.1 kHz the room is the one that was listened to.
function impulse() {
  const rate = ctx.sampleRate;
  const length = Math.round(REVERB_S * rate);
  const pre = Math.round(REVERB_PREDELAY_S * rate);
  const buffer = ctx.createBuffer(2, length, rate);
  let seed = 12345;
  const noise = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;
  let energy = 0;
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = pre; i < length; i++) {
      data[i] = noise() * Math.exp(-(i - pre) / rate / REVERB_TAU_S);
      energy += data[i] * data[i];
    }
  }
  const scale = 1 / Math.sqrt(energy / 2);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) data[i] *= scale;
  }
  return buffer;
}

// Resolves true once the context runs, false if it cannot start in time.
// resume() without permission does not reject in Chromium, it waits for the
// next gesture - hence the race against STALE_MS.
function whenRunning() {
  const context = getContext();
  if (!context) return Promise.resolve(false);
  if (context.state === 'running') return Promise.resolve(true);
  const resumed = context.resume().then(() => context.state === 'running', () => false);
  const timeout = new Promise((resolve) => setTimeout(() => resolve(false), STALE_MS));
  return Promise.race([resumed, timeout]);
}

function unlock() {
  if (isMuted()) return;
  const context = getContext();
  if (!context) return;
  if (context.state !== 'running') context.resume().catch(() => {});
  // iOS starts the context only once something plays inside the gesture.
  const silent = context.createBufferSource();
  silent.buffer = context.createBuffer(1, 1, 22050);
  silent.connect(context.destination);
  silent.start(0);
  if (context.state === 'running') removeUnlock();
}

function removeUnlock() {
  UNLOCK_EVENTS.forEach((type) => window.removeEventListener(type, unlock, true));
}

/* ---------- 3. Playing ---------- */

// A tone made of sine harmonics with the given amplitudes (1st = the pitch
// itself). Web Audio normalises it to a peak of 1, so adding harmonics does
// not raise the peak level. One wave per context and set of amplitudes.
const waves = new Map();
function waveOf(harmonics) {
  const key = harmonics.join(',');
  if (!waves.has(key)) {
    const real = new Float32Array(harmonics.length + 1);
    const imag = new Float32Array(harmonics.length + 1);
    harmonics.forEach((amplitude, i) => { imag[i + 1] = amplitude; });
    waves.set(key, ctx.createPeriodicWave(real, imag));
  }
  return waves.get(key);
}

function playNotes(def) {
  const out = def.room === false ? master : room;
  let at = ctx.currentTime + 0.01;
  for (const [frequency, ms, level = 1] of def.notes) {
    const step = ms / 1000;
    const releaseAt = at + Math.max(ATTACK_S, step - HOLD_SHORTER_S);
    const oscillator = ctx.createOscillator();
    const envelope = ctx.createGain();
    if (def.harmonics) oscillator.setPeriodicWave(waveOf(def.harmonics));
    else oscillator.type = def.wave;
    oscillator.frequency.value = frequency;
    // The short attack avoids the click a hard start makes; setTargetAtTime
    // gives the natural exponential fade of a struck tone.
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(level, at + ATTACK_S);
    envelope.gain.setValueAtTime(level, releaseAt);
    envelope.gain.setTargetAtTime(0, releaseAt, RELEASE_TAU_S);
    oscillator.connect(envelope).connect(out);
    oscillator.start(at);
    // Ten time constants: about -87 dB, inaudible.
    oscillator.stop(releaseAt + RELEASE_TAU_S * 10);
    at += step;
  }
}

// The bytes are fetched as soon as a file is known (register() or the first
// play), the decoding waits for a context: decodeAudioData needs one.
function fetchFile(url) {
  let file = files.get(url);
  if (!file) {
    file = {
      bytes: fetch(url)
        .then((response) => {
          if (!response.ok) throw new Error('HTTP ' + response.status);
          return response.arrayBuffer();
        })
        .catch((error) => {
          console.warn('[molique] sound file could not be loaded: ' + url, error);
          return null;
        }),
      buffer: null,
    };
    files.set(url, file);
  }
  return file;
}

function decodeFile(url) {
  const file = fetchFile(url);
  if (!file.buffer) {
    file.buffer = file.bytes
      .then((bytes) => (bytes ? ctx.decodeAudioData(bytes) : null))
      .catch((error) => {
        console.warn('[molique] sound file could not be decoded: ' + url, error);
        return null;
      });
  }
  return file.buffer;
}

function playBuffer(buffer) {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(master);
  source.start(0);
}

const isUrl = (value) => /[./]/.test(value);

function resolve(name) {
  if (Object.prototype.hasOwnProperty.call(presets, name)) return presets[name];
  if (isUrl(name)) return name;
  return null;
}

// Resolves to true when the sound actually started.
function play(name = 'info') {
  if (isMuted() || typeof name !== 'string') return Promise.resolve(false);
  const def = resolve(name);
  if (!def) {
    console.warn('[molique] unknown sound "' + name + '" - use success, info, warning, danger, a registered name or a URL.');
    return Promise.resolve(false);
  }
  const requested = performance.now();
  if (requested - lastSound < MIN_GAP_MS) return Promise.resolve(false);
  lastSound = requested;

  return whenRunning().then((running) => {
    if (!running) return false;
    if (typeof def !== 'string') {
      playNotes(def);
      return true;
    }
    return decodeFile(def).then((buffer) => {
      if (!buffer || performance.now() - requested > STALE_MS) return false;
      playBuffer(buffer);
      return true;
    });
  });
}

/* ---------- 4. Vibration ---------- */

// Android only: iOS has no Vibration API. Chrome refuses (with a console
// warning) before the first interaction, so that case is skipped here.
function vibrate(pattern = 'info') {
  if (isMuted() || typeof navigator.vibrate !== 'function' || !hasInteracted()) return false;
  const now = performance.now();
  if (now - lastVibration < MIN_GAP_MS) return false;
  const steps = Array.isArray(pattern) ? pattern : VIBRATION[pattern] || VIBRATION.info;
  lastVibration = now;
  return navigator.vibrate(steps);
}

/* ---------- 5. Configuration ---------- */

function validNotes(def) {
  return (
    def &&
    Array.isArray(def.notes) &&
    def.notes.length > 0 &&
    def.notes.length <= MAX_NOTES &&
    def.notes.every(
      (note) =>
        Array.isArray(note) &&
        Number.isFinite(note[0]) && note[0] > 0 && note[0] < 20000 &&
        Number.isFinite(note[1]) && note[1] > 0 && note[1] <= MAX_NOTE_MS &&
        (note[2] === undefined || (Number.isFinite(note[2]) && note[2] >= 0 && note[2] <= 1))
    ) &&
    (def.wave === undefined || WAVES.includes(def.wave)) &&
    (def.room === undefined || typeof def.room === 'boolean')
  );
}

// register('ping', { wave: 'sine', notes: [[1046, 80]] }),
// register('chime', { notes: [[523, 110, 0.5], [659, 110]], room: false }) or
// register('order', '/sounds/order.mp3'). Overriding a preset is allowed:
// register('danger', ...) changes the sound of every danger toast. Files play
// as recorded, without the room.
function register(name, def) {
  if (typeof name !== 'string' || !name || isUrl(name)) {
    console.warn('[molique] a sound name cannot be empty or contain "." or "/".');
    return false;
  }
  if (typeof def === 'string' && def) {
    presets[name] = def;
    fetchFile(def);
    return true;
  }
  if (!validNotes(def)) {
    console.warn('[molique] sound "' + name + '" needs { notes: [[Hz, ms, level?], ...] } (1-' + MAX_NOTES + ' notes, up to ' + MAX_NOTE_MS + ' ms each, level 0-1), optionally wave: ' + WAVES.join(' | ') + ' and room: true | false.');
    return false;
  }
  presets[name] = {
    wave: def.wave || 'sine',
    room: def.room !== false,
    notes: def.notes.map((note) => (note[2] === undefined ? [note[0], note[1]] : [note[0], note[1], note[2]])),
  };
  return true;
}

function setVolume(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return volume;
  volume = Math.min(1, Math.max(0, number));
  if (master) master.gain.value = volume;
  return volume;
}

/* ---------- 6. Toggles and wiring ---------- */

function onToggleClick(event) {
  const el = event.target.closest && event.target.closest(TOGGLE_SELECTOR);
  // A checkbox reports through `change`; a click on it would count twice.
  if (!el || (el instanceof HTMLInputElement && el.type === 'checkbox')) return;
  if (toggle()) confirmOn();
}

function onToggleChange(event) {
  const el = event.target;
  if (!(el instanceof HTMLInputElement) || el.type !== 'checkbox' || !el.matches(TOGGLE_SELECTOR)) return;
  setMuted(!el.checked);
  if (el.checked) confirmOn();
}

// Switching sound on is itself a gesture, so it plays at once: the visitor
// hears what they just enabled, at the level it will have.
function confirmOn() {
  unlock();
  lastSound = -Infinity;
  play('info');
}

function onStorage(event) {
  if (event.key === STORAGE_KEY || event.key === null) announce(isMuted());
}

function initSound() {
  syncToggles();
  if (bound) return;
  bound = true;
  UNLOCK_EVENTS.forEach((type) => window.addEventListener(type, unlock, { capture: true, passive: true }));
  document.addEventListener('click', onToggleClick);
  document.addEventListener('change', onToggleChange);
  window.addEventListener('storage', onStorage);
}

window.initSound = initSound;

window.MoliqueSound = {
  play,
  vibrate,
  register,
  setVolume,
  mute,
  unmute,
  toggle,
  isMuted,
  refresh: syncToggles,
};
})();

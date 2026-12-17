/**
 * molique - Password strength (data-password-strength)
 *
 *   <div class="form-floating">
 *     <input type="password" class="input" id="pw" placeholder=" "
 *            autocomplete="new-password" minlength="12" data-password-strength>
 *     <label for="pw">Password</label>
 *   </div>
 *
 * A HINT, NOT A RULE. The bar tells the user how a password looks while it is
 * typed; it blocks nothing. What is required goes in minlength (the browser
 * enforces it) and in the server's own check. A meter that refused a submit
 * would only move the rule to a place the server cannot see.
 *
 * WHAT COUNTS. Length first - a long passphrase of lowercase words beats a
 * short mix of symbols, and that is what current guidance (NIST SP 800-63B)
 * says too. Variety helps a shorter password. A password from the list of the
 * most common ones, a keyboard or alphabet run ("qwerty", "12345678") or one
 * or two repeated characters is weak whatever its length. Five levels:
 * 0 empty, 1 weak, 2 fair, 3 good, 4 strong. It is a heuristic on purpose -
 * a full estimator with a dictionary weighs hundreds of kilobytes, which a
 * framework cannot push on every page with a password field.
 *
 * THE PASSWORD NEVER LEAVES THE FIELD. No request, no storage, no logging.
 *
 * The bar is a native <meter>, so its colour comes from the browser (low /
 * high / optimum) and the word next to it carries the meaning for whoever
 * cannot tell red from green. Linked through aria-describedby, not a live
 * region: a screen reader reads the strength when it reaches the field, not
 * after every key.
 *
 * Words follow <html lang> (pl / de / en, English by default), or come from
 * the attribute: data-password-strength="Weak|Fair|Good|Strong".
 * password:strength (bubbles, detail.score 0-4) fires on the field when the
 * level changes.
 *
 * Autoloaded by molique-script.js on [data-password-strength]
 * (initPasswordStrength). Delegated from document, so a field arriving later
 * works; MoliquePasswordStrength.update(field) after setting .value from code,
 * MoliquePasswordStrength.score(text) is the scoring function alone.
 */

/* SCOPE. Modules are classic scripts sharing the global scope (see
   molique-char-count.js for the collision this prevents). */
(function () {
const BOX = 'password-strength';
const bars = new WeakMap();
const last = new WeakMap();

const TEXT = {
  pl: { levels: ['Słabe', 'Średnie', 'Dobre', 'Bardzo dobre'], short: 'Za krótkie (min. {min})' },
  de: { levels: ['Schwach', 'Mittel', 'Gut', 'Sehr gut'], short: 'Zu kurz (mind. {min})' },
  en: { levels: ['Weak', 'Fair', 'Good', 'Strong'], short: 'Too short (min. {min})' },
};
// Read lazily, so a lang changed after load counts (as in molique-script.js).
const text = () => {
  const code = (document.documentElement.lang || '').slice(0, 2).toLowerCase();
  return TEXT[code] || TEXT.en;
};

/* ---------- 1. Scoring ---------- */

// The most common passwords and their local favourites. Short on purpose:
// it catches the obvious, the length rule does the rest.
const COMMON = new Set([
  'password', 'password1', 'passw0rd', 'qwerty', 'qwerty123', 'qwertyuiop', 'abc123', 'admin', 'admin123',
  'letmein', 'welcome', 'iloveyou', 'monkey', 'dragon', 'football', 'baseball', 'sunshine', 'princess',
  'haslo', 'haslo123', 'hasło', 'zaq12wsx', 'polska', 'kochanie', 'passwort', 'hallo123', 'schatz',
]);
const RUNS = ['0123456789', 'abcdefghijklmnopqrstuvwxyz', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm', 'qwertzuiop', 'yxcvbnm'];

function isPattern(lower) {
  if (new Set(lower).size <= 2) return true;
  if (/^[0-9]+$/.test(lower) && lower.length < 12) return true;
  return RUNS.some((run) => run.includes(lower) || [...run].reverse().join('').includes(lower));
}

function score(password) {
  const value = String(password || '');
  if (!value) return 0;
  const lower = value.toLowerCase();
  if (COMMON.has(lower) || isPattern(lower)) return 1;
  // Code points, not UTF-16 units: an emoji is one character to the user.
  const length = [...value].length;
  const variety = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^a-zA-Z0-9]/].filter((re) => re.test(value)).length;
  if (length < 8) return 1;
  if (length < 12) return variety >= 3 ? 3 : 2;
  if (length < 16) return variety >= 2 ? 4 : 3;
  return 4;
}

/* ---------- 2. The element ---------- */

let seq = 0;

function elementFor(field) {
  const known = bars.get(field);
  if (known && known.isConnected) return known;

  // A floating label: the bar goes under the whole .form-floating, not
  // between the field and its label.
  const anchor = field.closest('.form-floating') || field;
  // A hand-written element right after the field (or its wrapper) wins.
  let box = anchor.nextElementSibling && anchor.nextElementSibling.classList.contains(BOX) ? anchor.nextElementSibling : null;
  if (!box) {
    box = document.createElement('div');
    box.className = BOX;
    anchor.insertAdjacentElement('afterend', box);
  }
  let meter = box.querySelector('meter');
  if (!meter) {
    meter = document.createElement('meter');
    box.prepend(meter);
  }
  // 0-1 is the low region (danger), 2 the middle (warning), 3-4 the high one
  // where the optimum lies (success).
  meter.min = 0;
  meter.max = 4;
  meter.low = 1.5;
  meter.high = 2.5;
  meter.optimum = 4;
  meter.setAttribute('aria-hidden', 'true');
  let label = box.querySelector('.password-strength-label');
  if (!label) {
    label = document.createElement('span');
    label.className = 'password-strength-label';
    box.append(label);
  }
  if (!label.id) label.id = `molique-password-strength-${++seq}`;

  // The word, not the bar: the bar repeats it in colour.
  const described = (field.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
  if (!described.includes(label.id)) {
    described.push(label.id);
    field.setAttribute('aria-describedby', described.join(' '));
  }

  bars.set(field, box);
  return box;
}

/* ---------- 3. Updating ---------- */

function wordsOf(field) {
  const own = (field.dataset.passwordStrength || '').split('|').map((w) => w.trim());
  return own.length === 4 && own.every(Boolean) ? own : text().levels;
}

function update(field) {
  if (!field || field.dataset.passwordStrength === undefined) return;
  const box = elementFor(field);
  const meter = box.querySelector('meter');
  const label = box.querySelector('.password-strength-label');
  const value = field.value;
  const min = field.minLength > 0 ? field.minLength : 0;
  let level = score(value);
  let word = level ? wordsOf(field)[level - 1] : '';
  // Below minlength the browser will refuse it anyway - say why, and do
  // not show a green bar for a password that cannot be sent.
  if (value && min && [...value].length < min) {
    level = Math.min(level, 1);
    word = text().short.replace('{min}', String(min));
  }
  meter.value = level;
  label.textContent = word;
  box.dataset.score = String(level);
  if (last.get(field) !== level) {
    last.set(field, level);
    field.dispatchEvent(new CustomEvent('password:strength', { bubbles: true, detail: { score: level } }));
  }
}

function apply(root = document) {
  const scope = root instanceof Element || root instanceof Document ? root : document;
  const fields = [
    ...(scope instanceof Element && scope.matches('[data-password-strength]') ? [scope] : []),
    ...scope.querySelectorAll('[data-password-strength]'),
  ];
  fields.forEach(update);
}

/* ---------- 4. Delegated behaviour ---------- */

function onInput(event) {
  const field = event.target;
  if (field && field.dataset && field.dataset.passwordStrength !== undefined) update(field);
}

function initPasswordStrength() {
  apply(document);
  if (window.__moliquePasswordStrengthBound) return;
  window.__moliquePasswordStrengthBound = true;
  document.addEventListener('input', onInput, true);
}

window.initPasswordStrength = initPasswordStrength;

window.MoliquePasswordStrength = {
  apply,
  update,
  score,
};
})();

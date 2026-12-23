/**
 * molique - Email field with domains to pick and typos caught
 * (data-email-suggest, since 1.8.12)
 *
 *   <input type="email" class="input" name="email" autocomplete="email" data-email-suggest>
 *
 * AFTER "@" the field offers the most common mail domains, first those of the
 * page language. The user can go on typing and never touch the list.
 *
 * AFTER LEAVING THE FIELD it looks for a slip: "jan@gmial.com" gets "Did you
 * mean jan@gmail.com?" under it, and one click corrects the address. A HINT,
 * NOT A RULE: it blocks nothing, because an address that looks odd may well be
 * real. Only long, well-known domains are compared. One letter off "wp.pl" is
 * somebody's company, one letter off "gmail.com" almost never is - and the few
 * that are (mail.com, ymail.com) are listed below.
 *
 * Own domains: data-email-suggest="firma.pl, gmail.com" replaces the list
 * under the field. The address never leaves the page, nothing is looked up.
 *
 * The list itself is molique-suggest.js. A field added later (AJAX) works.
 * API: MoliqueEmailSuggest.correct(address) -> the corrected address or null.
 */

(function () {
const TEXT = { pl: 'Czy chodziło o {email}?', en: 'Did you mean {email}?', de: 'Meinten Sie {email}?' };
const DOMAINS = {
  pl: ['gmail.com', 'wp.pl', 'onet.pl', 'o2.pl', 'interia.pl', 'op.pl', 'outlook.com', 'icloud.com', 'poczta.onet.pl', 'vp.pl', 'tlen.pl', 'yahoo.com', 'hotmail.com'],
  en: ['gmail.com', 'outlook.com', 'yahoo.com', 'icloud.com', 'hotmail.com', 'proton.me', 'aol.com', 'live.com', 'hotmail.co.uk', 'yahoo.co.uk'],
  de: ['gmail.com', 'gmx.de', 'web.de', 't-online.de', 'outlook.de', 'icloud.com', 'freenet.de', 'outlook.com', 'gmx.net', 'posteo.de', 'yahoo.de', 'hotmail.de'],
};
const POPULAR = [...new Set(Object.values(DOMAINS).flat())];
// Real domains that look like a slip in one of the above.
const REAL = new Set(['mail.com', 'email.com', 'ymail.com', 'cloud.com']);
// Mail lives only under .com here, so gmail.pl is a slip as well.
const ONLY_COM = ['gmail', 'icloud'];
const MAX_SHOWN = 6;

const lang = () => {
  const code = String(document.documentElement.lang || '').split('-')[0];
  return TEXT[code] ? code : 'en';
};
const isField = (el) => el instanceof HTMLInputElement && el.matches('input[data-email-suggest]') && !el.multiple;

function ownDomains(field) {
  return (field?.dataset.emailSuggest || '').toLowerCase().split(/[\s,;]+/).map((d) => d.replace(/^@/, '')).filter(Boolean);
}

/** "jan@gm" -> ["jan@", "gm"]; null when there is no "@" yet, or something is wrong. */
function parts(address) {
  const value = String(address).trim();
  const at = value.lastIndexOf('@');
  return at < 1 || /\s/.test(value) ? null : [value.slice(0, at + 1), value.slice(at + 1).toLowerCase()];
}

/* ---------- 1. Slips ---------- */

/** One letter missing, extra, wrong, or two swapped. */
function isSlip(typed, known) {
  let i = 0;
  while (i < typed.length && typed[i] === known[i]) i += 1;
  const a = typed.slice(i);
  const b = known.slice(i);
  return a.slice(1) === b.slice(1) || a.slice(1) === b || a === b.slice(1)
    || (a[0] === b[1] && a[1] === b[0] && a.slice(2) === b.slice(2));
}

function isNear(typed, known) {
  const name = known.split('.')[0];
  if (name.length < 5) return false; // wp.pl, web.de: too close to real companies
  if (isSlip(typed, known)) return true;
  // One slip in the name and one after the dot: "gmial.con".
  const dot = typed.indexOf('.');
  return dot > 0 && isSlip(typed.slice(0, dot), name) && isSlip(typed.slice(dot), known.slice(name.length));
}

function correct(address, own = []) {
  const split = parts(address);
  if (!split) return null;
  const [user, domain] = split;
  const known = [...new Set([...own, ...DOMAINS[lang()], ...POPULAR])];
  if (domain.length < 2 || known.includes(domain) || REAL.has(domain)) return null;

  const found = known.find((d) => d.startsWith(domain)) // not finished: "gmail", "gmail.co"
    || (ONLY_COM.includes(domain.split('.')[0]) && `${domain.split('.')[0]}.com`)
    || known.find((d) => isNear(domain, d));
  return found ? user + found : null;
}

/* ---------- 2. The list ---------- */

function suggestions(field) {
  const split = parts(field.value);
  if (!split) return [];
  const [user, typed] = split;
  const own = ownDomains(field);
  return (own.length ? own : DOMAINS[lang()])
    .filter((domain) => domain.startsWith(typed) && domain !== typed)
    .slice(0, MAX_SHOWN)
    .map((domain) => user + domain);
}

function fill(field, address) {
  field.value = address;
  field.dispatchEvent(new Event('input', { bubbles: true }));
  field.dispatchEvent(new Event('change', { bubbles: true }));
}

function connect(field) {
  // Does nothing the second time.
  window.MoliqueSuggest?.attach(field, { items: () => suggestions(field), pick: (address) => fill(field, address) });
}

/* ---------- 3. The hint ---------- */

const hints = new WeakMap();
let pointerIsDown = false;
let waiting = null; // a field left with the pointer still pressed

function hintOf(field) {
  let hint = hints.get(field);
  if (hint?.isConnected) return hint;
  hint = document.createElement('p');
  hint.className = 'email-hint';
  hint.setAttribute('role', 'status');
  // Under the whole group, not between the field and its label or button.
  (field.closest('.form-floating, .input-group') || field).after(hint);
  hints.set(field, hint);
  return hint;
}

function show(field) {
  if (!field.isConnected || document.activeElement === field) return;
  const hint = hintOf(field);
  const address = correct(field.value, ownDomains(field));
  hint.replaceChildren();
  if (!address) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'email-hint-button';
  button.textContent = address; // as text, never HTML
  button.addEventListener('click', (e) => {
    hint.replaceChildren();
    fill(field, address);
    // The button is gone, so the focus needs a place to go. After a tap it would
    // only bring up the keyboard of the phone.
    if (e.detail === 0 || !window.matchMedia('(pointer: coarse)').matches) field.focus();
  });
  const [before, after] = TEXT[lang()].split('{email}');
  hint.append(before, button, after);
}

/**
 * The hint pushes down what is below. Shown at once, it would move "Save" away
 * from under the mouse between pressing and letting go, and the click would be
 * lost - so it waits until the button is released.
 */
function showLater(field) {
  if (pointerIsDown) waiting = field;
  else setTimeout(() => show(field), 50);
}

function onRelease() {
  pointerIsDown = false;
  if (waiting) showLater(waiting);
  waiting = null;
}

/* ---------- 4. Events ---------- */

function onInput(event) {
  const field = event.target;
  if (!isField(field) || event.isComposing) return;
  hints.get(field)?.replaceChildren();
  // Picking or autofill is not typing: the field may be left already.
  if (document.activeElement !== field) return;
  connect(field);
  window.MoliqueSuggest?.open(field);
}

function onKeydown(event) {
  if (!isField(event.target) || event.isComposing) return;
  connect(event.target);
  if (window.MoliqueSuggest?.key(event)) return;
  // Enter sends the form, as in any field; the list would cover its message.
  if (event.key === 'Enter') window.MoliqueSuggest?.close(event.target);
}

function initEmailSuggest() {
  if (window.__moliqueEmailSuggestBound) return;
  window.__moliqueEmailSuggestBound = true;
  document.addEventListener('focusin', (e) => {
    if (!isField(e.target)) return;
    connect(e.target);
    hintOf(e.target);
  });
  document.addEventListener('input', onInput);
  document.addEventListener('keydown', onKeydown);
  document.addEventListener('focusout', (e) => {
    if (isField(e.target)) showLater(e.target);
  });
  document.addEventListener('pointerdown', () => { pointerIsDown = true; }, true);
  for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, onRelease, true);
  if (isField(document.activeElement)) {
    connect(document.activeElement);
    hintOf(document.activeElement);
  }
}

window.initEmailSuggest = initEmailSuggest;
window.MoliqueEmailSuggest = { correct };
})();

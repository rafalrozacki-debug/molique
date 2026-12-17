/**
 * molique - One-time code field (.otp)
 *
 *   <label for="code">Code from the SMS</label>
 *   <div class="otp">
 *     <input id="code" class="input otp-input" name="code" type="text"
 *            inputmode="numeric" autocomplete="one-time-code"
 *            maxlength="6" pattern="[0-9]{6}" required>
 *   </div>
 *
 * ONE REAL FIELD. The cells are a drawing over a single input, not six
 * inputs. Six inputs break exactly what a code field is for: iOS fills a code
 * from an SMS into the focused field only (the first box gets all six digits
 * or one), a paste has to be split by hand, a screen reader announces six
 * unlabeled fields, and the form submits six values. One field does all of
 * that natively - this module only draws, keeps the caret at the end and
 * cleans what is pasted. Without it the field is a normal input that works.
 *
 * THE LENGTH IS maxlength, the alphabet is inputmode: "numeric" (or
 * "decimal") keeps digits only, anything else keeps letters and digits. No
 * attribute of our own for either - one number in two places drifts apart.
 *
 * WHAT IS PASTED IS CLEANED BEFORE maxlength CUTS IT. "123-456" pasted into
 * maxlength="6" would be cut by the browser to "123-45" and then lose the
 * dash: five digits. So the paste is taken over, cleaned, then cut.
 *
 * otp:complete (bubbles, detail.value) fires on .otp when the last character
 * goes in; data-otp-autosubmit on .otp submits the form at that moment
 * (requestSubmit, so validation and submit handlers run).
 *
 * Autoloaded by molique-script.js on .otp (initOtp). Delegated from document,
 * so a field arriving later works; MoliqueOtp.apply(root) draws its cells
 * right away, MoliqueOtp.update(input) after setting .value from code.
 */

/* SCOPE. Modules are classic scripts sharing the global scope (see
   molique-char-count.js for the collision this prevents). */
(function () {
const READY = 'is-ready';
const ready = new WeakSet();

/* ---------- 1. Reading the field ---------- */

const lengthOf = (input) => {
  const n = parseInt(input.getAttribute('maxlength'), 10);
  return n > 0 && n <= 12 ? n : 0;
};
const digitsOnly = (input) => /^(numeric|decimal)$/.test(input.getAttribute('inputmode') || '');
const clean = (input, text) => String(text).replace(digitsOnly(input) ? /[^0-9]/g : /[^0-9a-z]/gi, '');
const boxOf = (input) => (input.parentElement && input.parentElement.classList.contains('otp') ? input.parentElement : null);
const fieldOf = (box) => [...box.children].find((el) => el.classList.contains('otp-input')) || null;

/* ---------- 2. Drawing ---------- */

function render(box) {
  const input = fieldOf(box);
  const slots = box.querySelectorAll('.otp-slot');
  if (!input || !slots.length) return;
  const value = input.value;
  const focused = document.activeElement === input;
  const active = Math.min(value.length, slots.length - 1);
  slots.forEach((slot, i) => {
    slot.textContent = value[i] || '';
    slot.classList.toggle('is-filled', i < value.length);
    slot.classList.toggle('is-active', focused && i === active);
  });
}

function build(box) {
  if (ready.has(box)) return;
  const input = fieldOf(box);
  if (!input) {
    console.warn('[molique-otp] .otp needs a direct child input.otp-input.', box);
    return;
  }
  const n = lengthOf(input);
  if (!n) {
    console.warn('[molique-otp] the field has no maxlength (1-12), so there is no number of cells to draw. ' +
      'Add maxlength - it is also what limits the field without JavaScript.', input);
    return;
  }
  ready.add(box);
  const slots = document.createElement('div');
  slots.className = 'otp-slots';
  // The input is what a screen reader reads; the cells only repeat it.
  slots.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < n; i++) {
    const slot = document.createElement('span');
    slot.className = 'otp-slot';
    slots.append(slot);
  }
  box.append(slots);
  box.classList.add(READY);
  // A value from the server (or the browser restoring the form) is cleaned
  // like a typed one.
  const cleaned = clean(input, input.value).slice(0, n);
  if (cleaned !== input.value) input.value = cleaned;
  box.dataset.otpFull = String(cleaned.length === n);
  render(box);
}

function apply(root = document) {
  const scope = root instanceof Element || root instanceof Document ? root : document;
  const boxes = [
    ...(scope instanceof Element && scope.classList.contains('otp') ? [scope] : []),
    ...scope.querySelectorAll('.otp'),
  ];
  boxes.forEach(build);
}

/* ---------- 3. Behaviour ---------- */

const caretToEnd = (input) => {
  const end = input.value.length;
  if (input.selectionStart === input.selectionEnd && input.selectionStart !== end) {
    input.setSelectionRange(end, end);
  }
};

function complete(box, input) {
  const n = lengthOf(input);
  const full = input.value.length === n;
  const was = box.dataset.otpFull === 'true';
  box.dataset.otpFull = String(full);
  if (!full || was) return;
  box.dispatchEvent(new CustomEvent('otp:complete', { bubbles: true, detail: { value: input.value } }));
  if (box.hasAttribute('data-otp-autosubmit') && input.form) {
    // After the current input event has finished, so the last cell is drawn
    // before the page starts to leave.
    setTimeout(() => input.form.requestSubmit(), 0);
  }
}

function update(input) {
  const box = boxOf(input);
  if (!box) return;
  if (!ready.has(box)) build(box);
  const n = lengthOf(input);
  const cleaned = clean(input, input.value).slice(0, n);
  if (cleaned !== input.value) {
    input.value = cleaned;
    input.setSelectionRange(cleaned.length, cleaned.length);
  }
  render(box);
  complete(box, input);
}

const isOtp = (el) => el && el.classList && el.classList.contains('otp-input') && boxOf(el);

function onInput(event) {
  if (isOtp(event.target)) update(event.target);
}

function onPaste(event) {
  const input = event.target;
  if (!isOtp(input)) return;
  const text = event.clipboardData ? event.clipboardData.getData('text') : '';
  if (!text) return;
  event.preventDefault();
  const n = lengthOf(input);
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? input.value.length;
  const next = clean(input, input.value.slice(0, start) + text + input.value.slice(end)).slice(0, n);
  input.value = next;
  input.setSelectionRange(next.length, next.length);
  // An input event, so frameworks and listeners see the change as a paste.
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

// The code is typed from the start to the end. A caret in the middle would
// type into a cell the drawing does not show as active.
function onCaret(event) {
  const input = event.target;
  if (!isOtp(input)) return;
  requestAnimationFrame(() => {
    caretToEnd(input);
    render(boxOf(input));
  });
}

function onFocus(event) {
  const input = event.target;
  if (!isOtp(input)) return;
  if (!ready.has(boxOf(input))) build(boxOf(input));
  caretToEnd(input);
  render(boxOf(input));
}

function onReset(event) {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;
  // After the reset has restored the values.
  setTimeout(() => form.querySelectorAll('.otp > .otp-input').forEach((input) => update(input)), 0);
}

function initOtp() {
  apply(document);
  if (window.__moliqueOtpBound) return;
  window.__moliqueOtpBound = true;
  document.addEventListener('input', onInput, true);
  document.addEventListener('paste', onPaste, true);
  document.addEventListener('focusin', onFocus, true);
  document.addEventListener('focusout', onFocus, true);
  document.addEventListener('click', onCaret, true);
  document.addEventListener('keyup', onCaret, true);
  document.addEventListener('reset', onReset, true);
  // A field from a fetched fragment gets its cells when it arrives, not on
  // its first focus: otherwise it would show as a plain input and jump into
  // cells under the user's finger.
  new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType === 1 && (node.classList.contains('otp') || node.querySelector('.otp'))) apply(node);
      }
    }
  }).observe(document.body, { childList: true, subtree: true });
}

window.initOtp = initOtp;

window.MoliqueOtp = {
  apply,
  update,
};
})();

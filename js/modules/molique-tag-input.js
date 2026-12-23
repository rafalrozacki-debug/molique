/**
 * molique - Tag input (data-tag-input, since 1.8.12)
 *
 *   <input class="input" id="tags" name="tags" list="known" data-tag-input
 *          value="roof, facade">
 *   <datalist id="known"><option value="roof"><option value="windows"></datalist>
 *
 * THE FIELD IS AN ORDINARY TEXT FIELD WITH COMMAS, and that is also what the
 * server gets: "roof, facade". Without JavaScript the same form works, somebody
 * just types the commas. The script moves the name to a hidden field and keeps
 * the visible one for typing, so its id, label and placeholder stay valid.
 *
 * WHAT ADDS A TAG: Enter, a comma, a pasted list (commas, semicolons, new
 * lines), a click on a suggestion - and leaving the field. The last one matters
 * most: a word typed and followed straight by "Save" used to be the classic way
 * to lose it.
 *
 * SUGGESTIONS come from the <datalist>. We draw them ourselves (molique-suggest.js),
 * because the browser's own list cannot leave out the tags already added and
 * looks different in each browser. Options may be put there later (AJAX), an open
 * list follows. The first suggestion is NOT highlighted by itself: Enter means
 * "what I typed", or a new "roof" could not be added next to "roof window".
 *
 * Backspace in an empty field takes the last tag back into the field instead of
 * deleting it, so a slip of the finger costs nothing.
 *
 * API: MoliqueTagInput.get(field), .set(field, ['a', 'b']), .apply(root).
 * Listen for "change" on the hidden field; it bubbles to the form.
 */

(function () {
const TEXT = {
  pl: { remove: 'Usuń', added: 'Dodano', removed: 'Usunięto', exists: 'Już jest na liście' },
  en: { remove: 'Remove', added: 'Added', removed: 'Removed', exists: 'Already on the list' },
  de: { remove: 'Entfernen', added: 'Hinzugefügt', removed: 'Entfernt', exists: 'Bereits in der Liste' },
};
const text = (key) =>
  (TEXT[String(document.documentElement.lang || '').split('-')[0]] || TEXT.en)[key];

const SEPARATORS = /[,;\n\r\t]+/;
const fields = new WeakMap(); // field -> its state

const clean = (value) => String(value).replace(/\s+/g, ' ').trim();
const lower = (value) => value.toLocaleLowerCase();
/** For searching only: no case, no diacritics; ł has no combining form. */
const plain = (value) =>
  value.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/\p{M}/gu, '');
const split = (value) => String(value).split(SEPARATORS).map(clean).filter(Boolean);

const isField = (el) => el instanceof HTMLInputElement && fields.has(el);

/* ---------- 1. Tags ---------- */

function sync(state, { silent = false } = {}) {
  const { field, hidden, tags } = state;
  hidden.value = tags.map((tag) => tag.value).join(', ');
  hidden.disabled = field.disabled;
  // A filled list satisfies "required", though the field itself is empty.
  field.required = state.required && !tags.length;
  field.placeholder = tags.length ? '' : state.placeholder;
  if (!silent) hidden.dispatchEvent(new Event('change', { bubbles: true }));
}

function say(state, key, value) {
  state.status.textContent = `${text(key)}: ${value}`;
}

function pill(value) {
  const el = document.createElement('span');
  el.className = 'tag-input-tag';
  el.append(value); // as text, never HTML
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'tag-input-remove';
  button.setAttribute('aria-label', `${text('remove')}: ${value}`);
  button.textContent = '\u00d7';
  el.append(button);
  return el;
}

function add(state, raw, { silent = false } = {}) {
  let value = clean(raw);
  if (!value || state.field.disabled) return false;

  const twin = state.tags.find((tag) => lower(tag.value) === lower(value));
  if (twin) {
    if (silent) return false;
    twin.el.classList.remove('is-duplicate');
    void twin.el.offsetWidth; // the animation starts again
    twin.el.classList.add('is-duplicate');
    say(state, 'exists', twin.value);
    return false;
  }
  // The spelling from the list wins, so "ROOF" does not become a second roof.
  const known = suggestionsOf(state).find((option) => lower(option) === lower(value));
  if (known) value = known;

  const el = pill(value);
  state.field.before(el);
  state.tags.push({ value, el });
  if (!silent) say(state, 'added', value);
  return true;
}

function addAll(state, values) {
  if (values.map((value) => add(state, value)).some(Boolean)) sync(state);
}

function removeTag(state, tag) {
  state.tags.splice(state.tags.indexOf(tag), 1);
  tag.el.remove();
  sync(state);
  say(state, 'removed', tag.value);
}

/** Whatever is still in the field becomes a tag. */
function commit(state) {
  const values = split(state.field.value);
  state.field.value = '';
  window.MoliqueSuggest?.close(state.field);
  addAll(state, values);
}

/* ---------- 2. Suggestions ---------- */

function suggestionsOf(state) {
  return state.datalist ? [...state.datalist.options].map((option) => clean(option.value)).filter(Boolean) : [];
}

function found(state) {
  const query = plain(clean(state.field.value));
  const taken = new Set(state.tags.map((tag) => lower(tag.value)));
  return suggestionsOf(state).filter((option) => !taken.has(lower(option)) && plain(option).includes(query));
}

/** Until the list has loaded, the browser's own one works. */
function connect(state) {
  const { field, frame, datalist } = state;
  if (state.connected || !datalist || !window.MoliqueSuggest) return;
  state.connected = true;
  field.removeAttribute('list'); // or the browser shows its own list as well
  window.MoliqueSuggest.attach(field, {
    frame,
    items: () => found(state),
    pick(value) {
      field.value = '';
      addAll(state, [value]);
    },
  });
  new MutationObserver(() => {
    if (document.activeElement === field && clean(field.value)) window.MoliqueSuggest.open(field);
  }).observe(datalist, { childList: true });
}

/* ---------- 3. Building ---------- */

function build(field) {
  if (fields.has(field)) return;

  const frame = document.createElement('div');
  frame.className = ['input', 'tag-input', ...['input-sm', 'input-lg'].filter((size) => field.classList.contains(size))].join(' ');
  const hidden = document.createElement('input');
  hidden.type = 'hidden';
  if (field.name) hidden.name = field.name;
  if (field.hasAttribute('form')) hidden.setAttribute('form', field.getAttribute('form'));
  const status = document.createElement('span');
  status.className = 'sr-only';
  status.setAttribute('aria-live', 'polite');

  const state = {
    field, frame, hidden, status,
    tags: [],
    connected: false,
    datalist: field.list,
    required: field.required,
    placeholder: field.placeholder,
    initial: split(field.defaultValue),
  };
  fields.set(field, state);

  const values = split(field.value);
  field.value = '';
  field.removeAttribute('name');
  field.classList.remove('input', 'input-sm', 'input-lg');
  field.classList.add('tag-input-field');
  // Also keeps Firefox from putting the last typed word back after a reload.
  field.autocomplete = 'off';

  const focused = document.activeElement === field;
  field.before(frame);
  frame.append(field, hidden, status);
  if (focused) field.focus();
  connect(state);

  values.forEach((value) => add(state, value, { silent: true }));
  sync(state, { silent: true });

  frame.addEventListener('click', (e) => {
    const button = e.target.closest('.tag-input-remove');
    if (!button) {
      if (e.target === frame) field.focus();
      return;
    }
    const tag = state.tags.find((one) => one.el.contains(button));
    if (!tag) return;
    removeTag(state, tag);
    // From the keyboard the focus needs a place to go. After a tap it would only
    // bring up the keyboard of the phone.
    if (e.detail === 0 || !window.matchMedia('(pointer: coarse)').matches) field.focus();
  });
  new MutationObserver(() => sync(state, { silent: true })).observe(field, { attributes: true, attributeFilter: ['disabled'] });
}

const apply = (root) => {
  if (root instanceof HTMLInputElement && root.matches('input[data-tag-input]')) build(root);
  root.querySelectorAll?.('input[data-tag-input]').forEach(build);
};

/* ---------- 4. Events ---------- */

function onInput(event) {
  const field = event.target;
  if (!isField(field) || event.isComposing) return;
  const state = fields.get(field);
  // Not the key: a phone keyboard often does not say which key it was.
  if (SEPARATORS.test(field.value)) {
    const parts = field.value.split(SEPARATORS);
    field.value = parts.pop().trimStart();
    addAll(state, parts);
  }
  connect(state);
  if (clean(field.value)) window.MoliqueSuggest?.open(field);
  else window.MoliqueSuggest?.close(field);
}

function onPaste(event) {
  const field = event.target;
  if (!isField(field)) return;
  // A text field drops line breaks from a pasted column and glues the words
  // together, so the list is taken before that happens.
  const pasted = event.clipboardData?.getData('text') || '';
  if (!SEPARATORS.test(pasted.trim())) return;
  event.preventDefault();
  addAll(fields.get(field), split(pasted));
}

function onKeydown(event) {
  const field = event.target;
  if (!isField(field) || event.isComposing) return;
  const state = fields.get(field);
  connect(state);
  if (window.MoliqueSuggest?.key(event)) return;
  switch (event.key) {
    case 'Enter':
      // Never submits the form: one Enter too many after the last tag would
      // send it half filled.
      event.preventDefault();
      commit(state);
      break;
    case 'Backspace': {
      // A held key stops here, or it would eat the tags one after another.
      if (field.value || event.repeat || !state.tags.length) return;
      event.preventDefault();
      const last = state.tags[state.tags.length - 1];
      removeTag(state, last);
      field.value = last.value;
      break;
    }
    default:
  }
}

function onFocusIn(event) {
  if (isField(event.target)) connect(fields.get(event.target));
}

function onFocusOut(event) {
  if (isField(event.target)) commit(fields.get(event.target));
}

function onReset(event) {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;
  setTimeout(() => {
    [...form.elements].filter(isField).forEach((field) => set(field, fields.get(field).initial));
  }, 0);
}

function get(field) {
  return isField(field) ? fields.get(field).tags.map((tag) => tag.value) : split(field?.value || '');
}

function set(field, values) {
  if (field instanceof HTMLInputElement) build(field);
  const state = fields.get(field);
  if (!state) return;
  state.tags.splice(0).forEach((tag) => tag.el.remove());
  field.value = '';
  window.MoliqueSuggest?.close(field);
  // One item is one tag here, unless it carries a comma: the server could not
  // tell it apart from two anyway.
  values.flatMap(split).forEach((value) => add(state, value, { silent: true }));
  sync(state, { silent: true });
}

function initTagInput() {
  apply(document);
  if (window.__moliqueTagInputBound) return;
  window.__moliqueTagInputBound = true;
  document.addEventListener('input', onInput);
  document.addEventListener('paste', onPaste);
  document.addEventListener('keydown', onKeydown);
  document.addEventListener('focusin', onFocusIn);
  document.addEventListener('focusout', onFocusOut);
  document.addEventListener('reset', onReset);
  // Fields from a fetched fragment.
  new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) if (node.nodeType === 1) apply(node);
    }
  }).observe(document.body, { childList: true, subtree: true });
}

window.initTagInput = initTagInput;
window.MoliqueTagInput = { apply, get, set };
})();

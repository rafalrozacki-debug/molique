/**
 * molique - the list of suggestions under a text field
 *
 * Shared by data-tag-input and data-email-suggest; the autoloader brings it in
 * next to them, there is nothing to call. The two may load in any order, so
 * they ask for window.MoliqueSuggest when something happens in the field.
 *
 * ONE LIST FOR THE WHOLE PAGE. Only one field is typed in at a time, and a list
 * per field would stay behind when a fragment from AJAX is replaced. It moves
 * into the <dialog> or popover the field is in: whatever is outside an open
 * modal cannot be clicked.
 *
 * THE FOCUS STAYS IN THE FIELD (role="combobox", aria-activedescendant). Nothing
 * is highlighted by itself, so Enter means what was typed until somebody uses
 * the arrows.
 *
 *   MoliqueSuggest.attach(field, { frame, items, pick })
 *     frame  what the list hangs under (the field by default)
 *     items  () => ['one', 'two'] for what is in the field now
 *     pick   (text) => {} when one was chosen
 *   MoliqueSuggest.open(field)   shows or refreshes; closes when there is nothing
 *   MoliqueSuggest.close(field)
 *   MoliqueSuggest.key(event)    arrows, Enter on a highlighted one, Esc;
 *                                true when it was used
 */

(function () {
if (window.MoliqueSuggest) return;

const TEXT = { pl: 'Podpowiedzi', en: 'Suggestions', de: 'Vorschläge' };
const sources = new WeakMap(); // field -> { frame, items, pick }
let menu = null;
let current = null; // the field whose list is open
let lastId = 0;

const isOpen = (field) => !!field && current === field && menu.matches(':popover-open');
const active = () => menu.querySelector('.is-active');

function highlight(option) {
  active()?.classList.remove('is-active');
  if (!option) {
    current?.removeAttribute('aria-activedescendant');
    return;
  }
  option.classList.add('is-active');
  current.setAttribute('aria-activedescendant', option.id);
  option.scrollIntoView({ block: 'nearest' });
}

function choose(option) {
  const field = current;
  close(field);
  sources.get(field).pick(option.textContent);
}

function build() {
  menu = document.createElement('div');
  menu.className = 'suggest-menu';
  menu.id = 'molique-suggest';
  // "manual": an ordinary popover closes on a click outside it, and the field
  // somebody is typing in is outside.
  menu.setAttribute('popover', 'manual');
  menu.setAttribute('role', 'listbox');
  menu.setAttribute('aria-label', TEXT[String(document.documentElement.lang || '').split('-')[0]] || TEXT.en);
  // Pressing on the list must not take the focus from the field.
  menu.addEventListener('pointerdown', (e) => e.preventDefault());
  menu.addEventListener('mousedown', (e) => e.preventDefault());
  menu.addEventListener('click', (e) => {
    const option = e.target.closest('.suggest-option');
    if (option) choose(option);
  });
}

function place(field) {
  const { frame } = sources.get(field);
  const host = field.closest('dialog, [popover]') || document.body;
  if (menu.parentElement !== host) host.append(menu);
  menu.style.setProperty('position-anchor', frame.style.getPropertyValue('anchor-name'));
}

function open(field) {
  const source = sources.get(field);
  if (!source || field.disabled || field.readOnly) return false;
  const items = source.items();
  if (!items.length) {
    close(field);
    return false;
  }
  if (!menu) build();
  if (current !== field) {
    close(current);
    place(field);
    current = field;
  }
  highlight(null);
  menu.replaceChildren(...items.map((text, i) => {
    const option = document.createElement('div');
    option.className = 'suggest-option';
    option.id = `${menu.id}-${i}`;
    option.setAttribute('role', 'option');
    option.setAttribute('aria-selected', 'false');
    option.textContent = text; // as text, never HTML
    return option;
  }));
  if (!menu.matches(':popover-open')) menu.showPopover();
  field.setAttribute('aria-controls', menu.id);
  field.setAttribute('aria-expanded', 'true');
  // Browsers without anchor positioning: the place is worked out by hand.
  if (!window.CSS?.supports?.('top: anchor(bottom)')) {
    const box = source.frame.getBoundingClientRect();
    Object.assign(menu.style, { top: `${box.bottom}px`, left: `${box.left}px`, width: `${box.width}px` });
  }
  return true;
}

function close(field) {
  if (!field || current !== field) return;
  highlight(null);
  if (menu.matches(':popover-open')) menu.hidePopover();
  field.setAttribute('aria-expanded', 'false');
  current = null;
}

function step(delta) {
  const options = [...menu.children];
  const index = options.indexOf(active());
  const next = index < 0 ? (delta > 0 ? 0 : options.length - 1) : (index + delta + options.length) % options.length;
  highlight(options[next]);
}

function key(event) {
  const field = event.target;
  if (!sources.has(field)) return false;
  switch (event.key) {
    case 'ArrowDown':
    case 'ArrowUp':
      if (!isOpen(field) && !open(field)) return false;
      step(event.key === 'ArrowDown' ? 1 : -1);
      break;
    case 'Enter':
      if (!isOpen(field) || !active()) return false;
      choose(active());
      break;
    case 'Escape':
      if (!isOpen(field)) return false;
      // Closes the list and not the modal around it.
      event.stopPropagation();
      close(field);
      break;
    default:
      return false;
  }
  event.preventDefault();
  return true;
}

function attach(field, { frame = field, items, pick }) {
  if (sources.has(field)) return;
  sources.set(field, { frame, items, pick });
  if (!frame.style.getPropertyValue('anchor-name')) {
    frame.style.setProperty('anchor-name', `--molique-suggest-${++lastId}`);
  }
  field.setAttribute('role', 'combobox');
  field.setAttribute('aria-autocomplete', 'list');
  field.setAttribute('aria-expanded', 'false');
}

document.addEventListener('focusout', (e) => close(e.target));

window.MoliqueSuggest = { attach, open, close, key };
})();

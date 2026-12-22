/**
 * molique.dev - the part of a component page nobody writes by hand: the table
 * of its classes and its pitfalls. Both come from where they already live.
 *
 *   classes   rows of tools/cheatsheet.data.js, picked per component in
 *             tools/component-classes.data.js
 *   pitfalls  the numbered list on the reference pages (src/docs-*.html). An
 *             item with data-components="examples-buttons examples-badges" is
 *             shown on those pages too, in the same language
 *
 * A page with its own .site-doc-table under the examples (tabs) or its own
 * .site-doc-traps keeps them: see addReference() in tools/site-doc-frame.js.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import posthtml from 'posthtml';
import { CATEGORIES, CONNECTOR } from './cheatsheet.data.js';
import { COMPONENT_CLASSES, OWN_TABLE } from './component-classes.data.js';
import { el, elements, escapeText } from './site-doc-tree.js';

const srcDir = resolve(dirname(fileURLToPath(import.meta.url)), '../src');

const TEXT = {
  pl: { classes: 'Klasy', name: 'Nazwa', purpose: 'Do czego', traps: 'Pułapki' },
  en: { classes: 'Classes', name: 'Name', purpose: 'What it does', traps: 'Pitfalls' },
  de: { classes: 'Klassen', name: 'Name', purpose: 'Wofür', traps: 'Fallstricke' },
};

/* ---------- 1. Classes ---------- */

const ROWS = new Map(CATEGORIES.flatMap((category) => category.rows.map((row) => [row.id, row])));

function rowOf(id, page) {
  const row = ROWS.get(id);
  if (!row) throw new Error(`[site-doc-reference] "${page}" asks for the row "${id}", which is not in tools/cheatsheet.data.js`);
  return row;
}

/** Names only, without what stands between them in a row: "..", "/", "-". */
export function classNames(page) {
  const ids = COMPONENT_CLASSES[page] ?? OWN_TABLE[page];
  if (!ids) throw new Error(`[site-doc-reference] "${page}" has no classes listed in tools/component-classes.data.js`);
  return ids.flatMap((id) => rowOf(id, page).classes.flat()).filter((token) => /[a-z]/.test(token));
}

const code = (name) => el('code', {}, escapeText(name));

/**
 * The names of one line of a row. A plain list gives one name per line of the
 * cell; a range (".m-0 to .m-5") stays together, so it sits in a <span>.
 */
function names(tokens, lang) {
  if (!tokens.includes('..')) return tokens.filter((token) => token !== '/').flatMap((token) => [code(token), ' ']);
  return [el('span', {}, ...tokens.flatMap((token) => [token === '..' ? CONNECTOR[lang] : token === '/' ? '/' : code(token), ' ']))];
}

export function classesSection(page, lang) {
  const ids = COMPONENT_CLASSES[page];
  if (!ids) return null;
  const t = TEXT[lang];
  const rows = ids.map((id) => {
    const row = rowOf(id, page);
    return el(
      'tr',
      {},
      el('th', { scope: 'row' }, ...row.classes.flatMap((tokens) => names(tokens, lang))),
      el('td', {}, typeof row.desc === 'string' ? row.desc : row.desc[lang])
    );
  });
  return el(
    'section',
    {},
    el('h2', {}, t.classes),
    el(
      'div',
      { class: 'overflow-auto' },
      el(
        'table',
        { class: 'table site-doc-table' },
        el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, t.name), el('th', { scope: 'col' }, t.purpose))),
        el('tbody', {}, ...rows)
      )
    )
  );
}

/* ---------- 2. Pitfalls ---------- */

const cache = new Map();

/** Every pitfall of one language that names a component, in the order of the pages. Read once per build. */
function pitfalls(lang) {
  if (cache.has(lang)) return cache.get(lang);
  const ending = lang === 'pl' ? /^docs-[a-z-]+\.html$/ : new RegExp(`^docs-[a-z-]+\\.${lang}\\.html$`);
  const found = [];
  for (const file of readdirSync(srcDir).filter((name) => ending.test(name))) {
    const html = readFileSync(resolve(srcDir, file), 'utf8');
    if (!html.includes('data-components=')) continue;
    const { tree } = posthtml().process(html, { sync: true });
    for (const node of elements(tree)) {
      const components = node.attrs?.['data-components'];
      if (!components) continue;
      const text = JSON.stringify(node.content);
      // These would point nowhere, or stay unfilled, on another page.
      if (text.includes('{{') || text.includes('"href":"#')) throw new Error(`[site-doc-reference] src/${file}: a shared pitfall cannot use {{ }} or a link to "#..."`);
      found.push({ components: components.split(/\s+/), content: node.content, file });
    }
  }
  cache.set(lang, found);
  return found;
}

export function pitfallsSection(page, lang) {
  const own = pitfalls(lang).filter((item) => item.components.includes(page));
  if (!own.length) return null;
  // Copies: the page adds a bar to every code block, and the same item can go to more than one page.
  const items = own.map((item) => el('li', {}, ...structuredClone(item.content)));
  return el('section', {}, el('h2', {}, TEXT[lang].traps), el('ul', { class: 'site-doc-traps' }, ...items));
}

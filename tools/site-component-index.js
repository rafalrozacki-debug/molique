/**
 * molique.dev - the component index (src/components.html), filled in at build
 * time from tools/site-nav.data.js.
 *
 * The page writes the head only, in three languages:
 *   <main class="site-index">
 *     <div class="site-index-head"> h1, lead, search field </div>
 *   </main>
 *
 * Added here: the list of groups on the left and, under the head, a section per
 * group with a tile for every component. A tile is its drawing
 * (tools/component-thumbs.data.js), its name and the class it is known by.
 *
 * SEARCHING is the framework's own molique-table-search.js: it reads the text of
 * a tile and its data-tags. The tags hold the words from the navigation and the
 * names of all classes in the component's table, so ".row-title" finds the data
 * rows although the tile says .data-row.
 */

import { COMPONENTS, pageHref, searchTags } from './site-nav.data.js';
import { COMPONENT_THUMBS } from './component-thumbs.data.js';
import { classNames } from './site-doc-reference.js';
import { el, elements, escapeText, hasClass } from './site-doc-tree.js';

const TEXT = {
  pl: { groups: 'Grupy komponentów', more: ['Wszystkie klasy, także te bez własnej strony, znajdziesz w ', 'spisie klas'] },
  en: { groups: 'Component groups', more: ['Every class, also those without a page of their own, is in the ', 'class reference'] },
  de: { groups: 'Komponentengruppen', more: ['Alle Klassen, auch die ohne eigene Seite, stehen in der ', 'Klassenübersicht'] },
};

/* ---------- 1. Gate ---------- */

function checkThumbs() {
  const pages = new Set(COMPONENTS.flatMap((group) => group.items.map((item) => item.page)));
  const drawn = new Set(Object.keys(COMPONENT_THUMBS));
  const problems = [
    ...[...pages].filter((page) => !drawn.has(page)).map((page) => `"${page}" has no drawing`),
    ...[...drawn].filter((page) => !pages.has(page)).map((page) => `"${page}" is drawn, but it is not a component`),
  ];
  if (problems.length) throw new Error(`[site-component-index] tools/component-thumbs.data.js: ${problems.join('; ')}`);
}
checkThumbs();

/* ---------- 2. Words the search knows ---------- */

/**
 * Class names as stems. The search takes a tag that starts the typed word, so
 * "btn" stands for every .btn-*, and a number at the end only gets in the way
 * (.grid-cols-1 has to find .grid-cols-4). Left out: states, because .is-active
 * belongs to everything, and data-* attributes, because "data" would find them all.
 */
function classStems(page) {
  const stems = new Set(
    classNames(page)
      .filter((name) => /^\.(?!is-)/.test(name))
      .map((name) => name.slice(1).replace(/(\d+|\*)$/, ''))
  );
  return [...stems].filter((stem) => ![...stems].some((other) => other !== stem && other.length > 2 && stem.startsWith(other)));
}

/** With the dot and without it, because people type both. */
function tagsOf(item, group, lang) {
  const stems = classStems(item.page);
  return [searchTags(item, group, lang), ...stems, ...stems.map((stem) => `.${stem}`)].join(' ');
}

/* ---------- 3. Parts of the page ---------- */

function thumb(page) {
  const [surroundings, accent] = COMPONENT_THUMBS[page];
  return el(
    'svg',
    { class: 'site-thumb', viewBox: '0 0 120 64', 'aria-hidden': 'true' },
    el('path', { d: surroundings }, ''),
    el('path', { d: accent }, '')
  );
}

function tile(item, group, lang) {
  return el(
    'li',
    { 'data-tags': tagsOf(item, group, lang) },
    el(
      'a',
      { class: 'site-tile', href: pageHref(item.page, lang) },
      thumb(item.page),
      el('strong', {}, escapeText(item.title[lang])),
      ' ',
      el('code', {}, item.selector)
    )
  );
}

function section(group, lang) {
  return el(
    'section',
    { id: group.id, 'aria-labelledby': `${group.id}-title` },
    el('h2', { id: `${group.id}-title` }, escapeText(group.title[lang])),
    el('ul', { class: 'site-tiles', role: 'list' }, ...group.items.map((item) => tile(item, group, lang)))
  );
}

function rail(lang) {
  const links = COMPONENTS.map((group) =>
    el('a', { href: `#${group.id}` }, escapeText(group.title[lang]), ' ', el('span', {}, String(group.items.length)))
  );
  return el('div', { class: 'site-doc-side site-rail' }, el('nav', { 'aria-label': TEXT[lang].groups }, ...links));
}

/** Not everything has a tile. The site script carries the typed words over in the link. */
function classesLink(lang) {
  const [text, link] = TEXT[lang].more;
  return el('p', { class: 'site-index-more' }, text, el('a', { href: pageHref('docs-classes', lang) }, link), '.');
}

/* ---------- 4. The plugin ---------- */

/** Runs after addDocFrame(): from here on the page is a .site-doc too, for the look of its text. */
export function addComponentIndex({ __lang: lang }) {
  return (tree) => {
    const main = [...elements(tree)].find((node) => node.tag === 'main' && hasClass(node, 'site-index'));
    if (!main) return tree;

    const inner = {
      ...main,
      attrs: { ...main.attrs, class: 'site-doc site-index' },
      content: [
        ...main.content,
        el('div', { id: 'component-index' }, ...COMPONENTS.map((group) => section(group, lang))),
        classesLink(lang),
      ],
    };
    main.tag = 'div';
    main.attrs = { class: 'site-doc-layout' };
    main.content = [rail(lang), inner];
    return tree;
  };
}

/**
 * molique.dev - the frame of a documentation or component page, added at build
 * time around <main class="site-doc">.
 *
 * WHY: a page used to carry its own copy of everything around the content (the
 * sidebar include, wrappers, previous/next links), three languages each. Now
 * src/examples-tabs.html holds the content and nothing else, and the rest comes
 * from tools/site-nav.data.js:
 *
 *   - the sidebar: the component tree or the documentation tree
 *   - the breadcrumb above the h1 and, for a component, its class next to it
 *   - "On this page", from the page's own h2 headings
 *   - the previous and the next page
 *   - the bar above every code block that has a copy button
 *   - under the examples of a component: its classes and its pitfalls, see
 *     tools/site-doc-reference.js
 *
 * WHAT A PAGE WRITES
 *   <main class="site-doc">
 *     <h1>Tabs</h1>
 *     <p class="site-lead">...</p>
 *     <section><h2>Basic</h2> ... </section>
 *   </main>
 *
 * A heading without an id gets one from its text. Write the id by hand where a
 * changed heading must keep its old address. Headings inside .component-preview
 * belong to the demo, so they are left alone.
 *
 * The language in the bar above a code block is recognised from the code. Where
 * that goes wrong, write it: <div class="component-code" data-lang="CSS">.
 */

import { COMPONENTS, DOCS, SECTION_HOME, pageHref, searchTags, sectionOf } from './site-nav.data.js';
import { classesSection, pitfallsSection } from './site-doc-reference.js';
import { el, elements, escapeText, hasClass, textOf } from './site-doc-tree.js';

const TEXT = {
  pl: {
    change: 'Zmień', close: 'Zamknij',
    filter: 'Filtruj listę', filterComponents: 'Filtruj komponenty', filterDocs: 'Filtruj strony dokumentacji',
    components: 'Komponenty', docs: 'Dokumentacja', breadcrumb: 'Okruszki',
    toc: 'Na tej stronie', next: 'Dalej', prev: 'Wstecz', neighbours: 'Sąsiednie strony', code: 'Kod', shell: 'Terminal',
  },
  en: {
    change: 'Change', close: 'Close',
    filter: 'Filter the list', filterComponents: 'Filter components', filterDocs: 'Filter documentation pages',
    components: 'Components', docs: 'Documentation', breadcrumb: 'Breadcrumb',
    toc: 'On this page', next: 'Next', prev: 'Back', neighbours: 'Neighbouring pages', code: 'Code', shell: 'Terminal',
  },
  de: {
    change: 'Ändern', close: 'Schließen',
    filter: 'Liste filtern', filterComponents: 'Komponenten filtern', filterDocs: 'Dokumentationsseiten filtern',
    components: 'Komponenten', docs: 'Dokumentation', breadcrumb: 'Brotkrumen',
    toc: 'Auf dieser Seite', next: 'Weiter', prev: 'Zurück', neighbours: 'Benachbarte Seiten', code: 'Code', shell: 'Terminal',
  },
};

/* ---------- 1. Addresses of the headings ---------- */

/** "7. Sortowalna lista" -> "7-sortowalna-lista". The same rule for all three languages. */
export function slugify(text) {
  return text
    .replace(/&[a-z0-9#]+;/gi, ' ')
    .toLowerCase()
    .replace(/ł/g, 'l')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/* ---------- 2. Where the page stands ---------- */

function locate(page) {
  const isComponent = sectionOf(page) === 'components';
  const groups = isComponent ? COMPONENTS : DOCS;
  const all = groups.flatMap((group) => group.items);
  const index = all.findIndex((item) => item.page === page);
  if (index < 0) throw new Error(`[site-doc-frame] "${page}" is not in the ${isComponent ? 'component' : 'documentation'} tree (tools/site-nav.data.js)`);
  return {
    isComponent,
    groups,
    item: all[index],
    group: groups.find((group) => group.items.includes(all[index])),
    prev: all[index - 1],
    next: all[index + 1],
  };
}

/* ---------- 3. Parts of the frame ---------- */

/** Both labels are in the markup, aria-expanded picks one: the script needs no texts. */
function whereButton({ item, group }, lang, t) {
  return el(
    'button',
    { type: 'button', class: 'site-doc-where', 'aria-expanded': 'false', 'aria-controls': 'site-doc-nav' },
    el('span', {}, `${escapeText(group.title[lang])} /`),
    ` ${escapeText(item.title[lang])} `,
    el('b', { class: 'site-doc-where-open' }, t.change),
    el('b', { class: 'site-doc-where-close' }, t.close)
  );
}

function treeLink(item, group, page, lang) {
  const attrs = { href: pageHref(item.page, lang) };
  if (item.page === page) attrs['aria-current'] = 'page';
  // The class name finds the component too.
  const tags = [searchTags(item, group, lang), item.selector?.replace(/^\./, '')].filter(Boolean).join(' ');
  if (tags) attrs['data-tags'] = tags;
  return el('a', attrs, escapeText(item.title[lang]));
}

function sidebar({ isComponent, groups, group: current }, page, lang, t) {
  return el(
    'div',
    { class: 'site-doc-side site-doc-nav', id: 'site-doc-nav' },
    el('input', {
      type: 'search',
      class: 'input site-doc-filter',
      placeholder: t.filter,
      'aria-label': isComponent ? t.filterComponents : t.filterDocs,
      'data-search-target': '#site-doc-tree',
      'data-search-item': 'a',
    }),
    el(
      'nav',
      { class: 'site-doc-tree', id: 'site-doc-tree', 'aria-label': isComponent ? t.components : t.docs },
      ...groups.map((group) =>
        el(
          'details',
          group === current ? { open: '' } : {},
          el('summary', {}, escapeText(group.title[lang]), ' ', el('span', {}, String(group.items.length))),
          el('div', {}, ...group.items.map((item) => treeLink(item, group, page, lang)))
        )
      )
    )
  );
}

/** A group of components has its place in the component index, a group of documentation pages has none. */
function breadcrumb({ isComponent, group }, lang, t) {
  const home = pageHref(isComponent ? SECTION_HOME.components : SECTION_HOME.docs, lang);
  const title = escapeText(group.title[lang]);
  return el(
    'nav',
    { class: 'site-doc-breadcrumb', 'aria-label': t.breadcrumb },
    el(
      'ol',
      { class: 'breadcrumb' },
      el('li', { class: 'breadcrumb-item' }, el('a', { href: home }, isComponent ? t.components : t.docs)),
      el('li', { class: 'breadcrumb-item' }, isComponent ? el('a', { href: `${home}#${group.id}` }, title) : title)
    )
  );
}

/** ".tabs" is drawn as .tabs{}: the dot and the braces come from CSS, out of the h1 text. */
function selectorMark(selector) {
  return selector.startsWith('.')
    ? el('span', { class: 'site-selector' }, selector.slice(1))
    : el('span', { class: 'site-selector-attr' }, selector);
}

function neighbours({ prev, next }, lang, t) {
  const link = (item, rel, label) => item && el('a', { href: pageHref(item.page, lang), rel }, el('span', {}, label), ` ${escapeText(item.title[lang])}`);
  return el('nav', { class: 'site-doc-next', 'aria-label': t.neighbours }, ...[link(prev, 'prev', t.prev), link(next, 'next', t.next)].filter(Boolean));
}

function toc(headings, t) {
  return el(
    'aside',
    { class: 'site-doc-side site-doc-toc', 'aria-labelledby': 'site-doc-toc-title' },
    el('p', { id: 'site-doc-toc-title' }, t.toc),
    el('nav', { 'aria-labelledby': 'site-doc-toc-title' }, ...headings.map(({ id, text }) => el('a', { href: `#${id}` }, text)))
  );
}

/* ---------- 4. The page's own content ---------- */

/** Gives every h2 of the page an id and returns the list for "On this page". */
function collectHeadings(main, tree) {
  const taken = new Set([...elements(tree)].map((node) => node.attrs?.id).filter(Boolean));
  const headings = [];
  for (const node of elements(main.content, (item) => hasClass(item, 'component-preview'))) {
    if (node.tag !== 'h2') continue;
    const text = textOf(node.content);
    let id = node.attrs?.id;
    if (!id) {
      const base = slugify(text) || 'section';
      id = base;
      for (let n = 2; taken.has(id); n += 1) id = `${base}-${n}`;
      taken.add(id);
      node.attrs = { ...node.attrs, id };
    }
    headings.push({ id, text });
  }
  return headings;
}

/** What the reader is about to copy. Comments at the top say nothing about it, so they go first. */
function languageOf(code, t) {
  const text = code.replace(/^\s*((\/\*[\s\S]*?\*\/|\/\/[^\n]*|#[^\n{]*)\s+)+/, '').trimStart();
  if (text.startsWith('&lt;?php')) return 'PHP';
  if (text.startsWith('&lt;')) return 'HTML';
  if (/^(npm|npx|git|node|cd) /.test(text)) return t.shell;
  if (/^(import|export|const|let|var|function|async|await|if|new|module\.|Molique\w+)\b/.test(text) || /^\w+(\.\w+)+\(/.test(text)) return 'JavaScript';
  if (/^(@[a-z-]+|[.:#[*a-z][^;(=]*)[^;=]*\{/.test(text) || /^--[\w-]+:/.test(text)) return 'CSS';
  return t.code;
}

/** Source text of a code block with its line breaks: textOf() joins the lines. */
const rawText = (content) => [content].flat(Infinity).map((node) => (typeof node === 'string' ? node : rawText(node.content ?? []))).join('');

/** The copy button moves from the corner of the code to a bar above it. */
function addCodeBars(main, t) {
  for (const box of elements(main.content)) {
    if (!hasClass(box, 'component-code')) continue;
    const button = box.content.find((node) => hasClass(node, 'btn-copy'));
    const pre = box.content.find((node) => node.tag === 'pre');
    if (!button || !pre) continue;
    const language = box.attrs['data-lang'] ?? languageOf(rawText(pre.content), t);
    delete box.attrs['data-lang'];
    button.attrs = { type: 'button', ...button.attrs };
    box.content = [el('div', { class: 'site-code-bar' }, el('span', {}, language), button), ...box.content.filter((node) => node !== button)];
  }
}

/** Classes and pitfalls close a component page. What the page wrote itself has priority. */
function addReference(main, page, lang) {
  const own = [...elements(main.content, (node) => hasClass(node, 'component-preview'))];
  const classes = classesSection(page, lang);
  if (!classes && !own.some((node) => hasClass(node, 'site-doc-table'))) {
    throw new Error(`[site-doc-frame] "${page}" has no table of classes: list them in tools/component-classes.data.js`);
  }
  const traps = own.some((node) => hasClass(node, 'site-doc-traps')) ? null : pitfallsSection(page, lang);
  main.content.push(...[classes, traps].filter(Boolean));
}

/** The attribute did its job in tools/site-doc-reference.js, readers do not need it. */
function dropMarks(main) {
  for (const node of elements(main.content)) delete node.attrs?.['data-components'];
}

/** The breadcrumb goes above the h1, the class of the component into it. */
function addHead(main, place, lang, t) {
  const h1 = main.content.find((node) => node.tag === 'h1');
  if (!h1) throw new Error(`[site-doc-frame] "${place.item.page}": <main class="site-doc"> needs an <h1> as its direct child`);
  if (place.isComponent) h1.content = [...h1.content, ' ', selectorMark(place.item.selector)];
  main.content = [breadcrumb(place, lang, t), ...main.content];
}

/** A page without the frame (<main class="site-page">) has the same code blocks. */
function addPlainPage(tree, t) {
  const main = [...elements(tree)].find((node) => node.tag === 'main' && hasClass(node, 'site-page'));
  if (main) addCodeBars(main, t);
  return tree;
}

/* ---------- 5. The plugin ---------- */

export function addDocFrame({ __page: page, __lang: lang }) {
  return (tree) => {
    const main = [...elements(tree)].find((node) => node.tag === 'main' && hasClass(node, 'site-doc'));
    if (!main) return addPlainPage(tree, TEXT[lang]);

    const t = TEXT[lang];
    const place = locate(page);
    if (place.isComponent) addReference(main, page, lang);
    dropMarks(main);
    const headings = collectHeadings(main, tree);
    addCodeBars(main, t);
    addHead(main, place, lang, t);
    main.content.push(neighbours(place, lang, t));

    // The node stays the same object, so <main> turns into the frame around itself.
    const inner = { ...main };
    const parts = [whereButton(place, lang, t), sidebar(place, page, lang, t), inner];
    // One heading is not a table of contents.
    if (headings.length > 1) parts.push(toc(headings, t));
    main.tag = 'div';
    main.attrs = { class: headings.length > 1 ? 'site-doc-layout site-doc-layout-toc' : 'site-doc-layout' };
    main.content = parts;
    return tree;
  };
}

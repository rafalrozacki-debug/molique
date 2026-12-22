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
 */

import { COMPONENTS, DOCS, SECTION_HOME, pageHref, sectionOf } from './site-nav.data.js';

const TEXT = {
  pl: {
    change: 'Zmień', close: 'Zamknij',
    filter: 'Filtruj listę', filterComponents: 'Filtruj komponenty', filterDocs: 'Filtruj strony dokumentacji',
    components: 'Komponenty', docs: 'Dokumentacja', breadcrumb: 'Okruszki',
    toc: 'Na tej stronie', next: 'Dalej', prev: 'Wstecz', neighbours: 'Sąsiednie strony', code: 'Kod',
  },
  en: {
    change: 'Change', close: 'Close',
    filter: 'Filter the list', filterComponents: 'Filter components', filterDocs: 'Filter documentation pages',
    components: 'Components', docs: 'Documentation', breadcrumb: 'Breadcrumb',
    toc: 'On this page', next: 'Next', prev: 'Back', neighbours: 'Neighbouring pages', code: 'Code',
  },
  de: {
    change: 'Ändern', close: 'Schließen',
    filter: 'Liste filtern', filterComponents: 'Komponenten filtern', filterDocs: 'Dokumentationsseiten filtern',
    components: 'Komponenten', docs: 'Dokumentation', breadcrumb: 'Brotkrumen',
    toc: 'Auf dieser Seite', next: 'Weiter', prev: 'Zurück', neighbours: 'Benachbarte Seiten', code: 'Code',
  },
};

/* ---------- 1. Small helpers for the posthtml tree ---------- */

const el = (tag, attrs, ...content) => ({ tag, attrs, content });
const escapeText = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const hasClass = (node, name) => (node?.attrs?.class ?? '').split(/\s+/).includes(name);
const isElement = (node) => typeof node === 'object' && node !== null && !Array.isArray(node);

/** Every element below `content`, in order. `stop` keeps the walk out of a branch. */
function* elements(content, stop = () => false) {
  for (const node of [content].flat(Infinity)) {
    if (!isElement(node)) continue;
    yield node;
    if (!stop(node)) yield* elements(node.content ?? [], stop);
  }
}

/** Text as written in the source, entities included. Icons have none. */
function textOf(content) {
  return [content]
    .flat(Infinity)
    .map((node) => (typeof node === 'string' ? node : isElement(node) && node.tag !== 'svg' ? textOf(node.content ?? []) : ''))
    .join('')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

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

function treeLink(item, page, lang) {
  const attrs = { href: pageHref(item.page, lang) };
  if (item.page === page) attrs['aria-current'] = 'page';
  // The class name finds the component too.
  const tags = [item.tags[lang], item.selector?.replace(/^\./, '')].filter(Boolean).join(' ');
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
          el('div', {}, ...group.items.map((item) => treeLink(item, page, lang)))
        )
      )
    )
  );
}

function breadcrumb({ isComponent, group }, lang, t) {
  const home = isComponent ? SECTION_HOME.components : SECTION_HOME.docs;
  return el(
    'nav',
    { class: 'site-doc-breadcrumb', 'aria-label': t.breadcrumb },
    el(
      'ol',
      { class: 'breadcrumb' },
      el('li', { class: 'breadcrumb-item' }, el('a', { href: pageHref(home, lang) }, isComponent ? t.components : t.docs)),
      el('li', { class: 'breadcrumb-item' }, escapeText(group.title[lang]))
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

/** The copy button moves from the corner of the code to a bar above it. */
function addCodeBars(main, t) {
  for (const box of elements(main.content)) {
    if (!hasClass(box, 'component-code')) continue;
    const button = box.content.find((node) => hasClass(node, 'btn-copy'));
    const pre = box.content.find((node) => node.tag === 'pre');
    if (!button || !pre) continue;
    const language = box.attrs['data-lang'] ?? (textOf(pre.content).startsWith('&lt;') ? 'HTML' : t.code);
    button.attrs = { type: 'button', ...button.attrs };
    box.content = [el('div', { class: 'site-code-bar' }, el('span', {}, language), button), ...box.content.filter((node) => node !== button)];
  }
}

/** The breadcrumb goes above the h1, the class of the component into it. */
function addHead(main, place, lang, t) {
  const h1 = main.content.find((node) => node.tag === 'h1');
  if (!h1) throw new Error(`[site-doc-frame] "${place.item.page}": <main class="site-doc"> needs an <h1> as its direct child`);
  if (place.isComponent) h1.content = [...h1.content, ' ', selectorMark(place.item.selector)];
  main.content = [breadcrumb(place, lang, t), ...main.content];
}

/* ---------- 5. The plugin ---------- */

export function addDocFrame({ __page: page, __lang: lang }) {
  return (tree) => {
    const main = [...elements(tree)].find((node) => node.tag === 'main' && hasClass(node, 'site-doc'));
    if (!main) return tree;

    const t = TEXT[lang];
    const place = locate(page);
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

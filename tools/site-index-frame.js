/**
 * molique.dev - the frame shared by the index pages: the components
 * (tools/site-component-index.js), the classes (tools/site-class-index.js) and
 * the changelog (tools/site-changelog.js).
 *
 * They write <main class="site-index"> with a head: h1, lead, search field.
 * Around it goes the list of groups, a column on a computer and a strip under
 * the top bar on a phone. site/molique-site.js marks the group being read and,
 * while searching, counts the hits in each.
 */

import { el, elements, escapeText, hasClass } from './site-doc-tree.js';

export const findIndex = (tree) => [...elements(tree)].find((node) => node.tag === 'main' && hasClass(node, 'site-index'));

/** groups: [{ id, title, count }], where the id is the address of the section on the page. */
function rail(groups, label) {
  const links = groups.map(({ id, title, count }) => el('a', { href: `#${id}` }, escapeText(title), ' ', el('span', {}, String(count))));
  return el('div', { class: 'site-doc-side site-rail' }, el('nav', { 'aria-label': label }, ...links));
}

/**
 * The node stays the same object, so <main> turns into the frame around itself.
 * It becomes a .site-doc too, for the look of its text.
 */
export function frameIndex(main, { groups, label, content = [] }) {
  const inner = { ...main, attrs: { ...main.attrs, class: 'site-doc site-index' }, content: [...main.content, ...content] };
  main.tag = 'div';
  main.attrs = { class: 'site-doc-layout' };
  main.content = [rail(groups, label), inner];
}

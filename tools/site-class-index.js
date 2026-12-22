/**
 * molique.dev - the list of categories beside the class list
 * (src/docs-classes.html), added at build time.
 *
 * The sections with the classes are already on the page: they come from
 * src/partials/cheatsheet.html, which tools/gen-cheatsheet.js writes from the
 * same data.
 */

import { CATEGORIES } from './cheatsheet.data.js';
import { findIndex, frameIndex } from './site-index-frame.js';

const LABEL = { pl: 'Kategorie klas', en: 'Class categories', de: 'Klassenkategorien' };

export function addClassIndex({ __page: page, __lang: lang }) {
  return (tree) => {
    const main = page === 'docs-classes' && findIndex(tree);
    if (!main) return tree;
    frameIndex(main, {
      groups: CATEGORIES.map((category) => ({ id: `cat-${category.id}`, title: category.title[lang], count: category.rows.length })),
      label: LABEL[lang],
    });
    return tree;
  };
}

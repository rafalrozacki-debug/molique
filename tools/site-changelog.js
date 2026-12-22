/**
 * molique.dev - the frame of the changelog (src/changelog.html), added at build
 * time: the list of months beside it, a link to itself on every version and the
 * number of the version among the words each change is found by.
 *
 * WHAT A PAGE WRITES, newest first
 *   <section id="2026-12">
 *     <h2>December 2026</h2>
 *     <article class="site-release" id="v1.8.7">
 *       <h3>1.8.7</h3>
 *       <div class="site-change">
 *         <h4><span class="site-kind site-kind-new">New</span> Title</h4>
 *         <p>...</p>
 *         <ul>...</ul>
 *       </div>
 *     </article>
 *   </section>
 *
 * An address (#v1.8.7) that does not match its version FAILS THE BUILD: people
 * link to it, and a copied entry with the old id would lead them elsewhere.
 */

import { findIndex, frameIndex } from './site-index-frame.js';
import { el, elements, hasClass, textOf } from './site-doc-tree.js';

const LABEL = { pl: 'Miesiące', en: 'Months', de: 'Monate' };

/** Returns the number of changes in the version. */
function linkRelease(release, taken) {
  const parts = release.content.filter((node) => node.tag);
  const heading = parts.find((node) => node.tag === 'h3');
  const version = textOf(heading?.content ?? []);
  const { id } = release.attrs;
  if (id !== `v${version}`) throw new Error(`[site-changelog] version "${version}" has the address "#${id}", it should be "#v${version}"`);
  if (taken.has(id)) throw new Error(`[site-changelog] version ${version} is there twice`);
  taken.add(id);

  const changes = parts.filter((node) => hasClass(node, 'site-change'));
  if (!changes.length) throw new Error(`[site-changelog] version ${version} has no <div class="site-change">`);
  heading.content = [el('a', { href: `#${id}` }, version)];
  for (const change of changes) change.attrs['data-tags'] = version;
  return changes.length;
}

export function addChangelog({ __page: page, __lang: lang }) {
  return (tree) => {
    const main = page === 'changelog' && findIndex(tree);
    if (!main) return tree;
    const taken = new Set();
    const groups = [...elements(main.content)]
      .filter((node) => node.tag === 'section')
      .map((section) => ({
        id: section.attrs.id,
        title: textOf(section.content.find((node) => node.tag === 'h2').content),
        count: section.content.filter((node) => hasClass(node, 'site-release')).reduce((sum, release) => sum + linkRelease(release, taken), 0),
      }));
    frameIndex(main, { groups, label: LABEL[lang] });
    return tree;
  };
}

/**
 * molique.dev - small helpers for the posthtml tree, shared by the parts that
 * build a documentation page (tools/site-doc-frame.js, tools/site-doc-reference.js).
 */

export const el = (tag, attrs, ...content) => ({ tag, attrs, content });

export const escapeText = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export const hasClass = (node, name) => (node?.attrs?.class ?? '').split(/\s+/).includes(name);

const isElement = (node) => typeof node === 'object' && node !== null && !Array.isArray(node);

/** Every element below `content`, in order. `stop` keeps the walk out of a branch. */
export function* elements(content, stop = () => false) {
  for (const node of [content].flat(Infinity)) {
    if (!isElement(node)) continue;
    yield node;
    if (!stop(node)) yield* elements(node.content ?? [], stop);
  }
}

/** Text as written in the source, entities included. Icons have none, a badge is not part of a name. */
export function textOf(content) {
  return [content]
    .flat(Infinity)
    .map((node) => {
      if (typeof node === 'string') return node;
      return isElement(node) && node.tag !== 'svg' && !hasClass(node, 'badge') ? textOf(node.content ?? []) : '';
    })
    .join('')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

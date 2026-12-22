/**
 * molique.dev - index for the command palette, from tools/site-nav.data.js
 *
 * Run with:  node tools/gen-site-nav.js
 * Output:    site/palette.pl.json, site/palette.en.json, site/palette.de.json
 * Gitignored and rebuilt in predev/prebuild, like the class table partials.
 *
 * WHY A SEPARATE FILE: pages and components are ~90 links, the classes another
 * 400 rows. Written into the bar they would land in almost 300 pages. The site
 * script fetches the file when the palette is about to open.
 *
 * GATE: every page in src/ must be listed in the data (sections decide where)
 * and every listed page must exist in all three languages. Without it a new
 * page is live and nobody can get to it.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATEGORIES, TAGS } from './cheatsheet.data.js';
import { COMPONENTS, DOCS, LANGS, PAGES, PALETTE_LABELS, pageHref, searchTags } from './site-nav.data.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(root, 'src');
const outDir = path.join(root, 'site');

// An error page has no place in a navigation.
const UNLISTED = new Set(['404']);

/* ---------- 1. Gate ---------- */

function checkPages() {
  const listed = new Set([...DOCS, ...COMPONENTS, PAGES].flatMap((group) => group.items.map((item) => item.page)));
  const existing = new Set(
    fs
      .readdirSync(srcDir)
      .filter((file) => file.endsWith('.html'))
      .map((file) => file.replace(/(\.(en|de))?\.html$/, ''))
  );
  const problems = [];
  for (const page of existing) {
    if (!listed.has(page) && !UNLISTED.has(page)) problems.push(`src/${page}.html is not in the navigation`);
  }
  for (const page of listed) {
    for (const lang of LANGS) {
      const file = lang === 'pl' ? `${page}.html` : `${page}.${lang}.html`;
      if (!fs.existsSync(path.join(srcDir, file))) problems.push(`the navigation lists src/${file}, which does not exist`);
    }
  }
  if (!problems.length) return;
  console.error('\n[site-nav] ' + problems.join('\n[site-nav] '));
  console.error('Fix: tools/site-nav.data.js\n');
  process.exit(1);
}

/* ---------- 2. Rows ---------- */

const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&nbsp;': ' ', '&#39;': "'" };

/** Descriptions carry inline HTML, the palette prints plain text. */
function plainText(html) {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&(amp|lt|gt|quot|nbsp|#39);/g, (entity) => ENTITIES[entity])
    .replace(/\s+/g, ' ')
    .trim();
}

const localized = (value, lang) => (typeof value === 'string' ? value : value[lang]);

/** [href, label, note on the right, search tags] */
function pageRow(item, group, note, lang) {
  return [pageHref(item.page, lang), item.title[lang], note, searchTags(item, group, lang)];
}

/** [class names, description, search tags] */
function classRows(lang) {
  return CATEGORIES.flatMap((category) =>
    category.rows
      .filter((row) => !row.internal)
      .map((row) => {
        const names = row.classes.flat().filter((token) => token !== '..' && token !== '/');
        const tags = (row.tags || []).flatMap((key) => TAGS[key][lang]);
        return [names.join(' '), plainText(localized(row.desc, lang)), [...new Set(tags)].join(' ')];
      })
  );
}

function buildIndex(lang) {
  return {
    groups: [
      // Components first: the palette keeps this order, and Enter takes the top
      // hit. "Tabs" should open the component, not a chapter that mentions tabs.
      {
        label: PALETTE_LABELS.components[lang],
        items: COMPONENTS.flatMap((group) => group.items.map((item) => pageRow(item, group, item.selector, lang))),
      },
      {
        label: PALETTE_LABELS.docs[lang],
        items: DOCS.flatMap((group) => group.items.map((item) => pageRow(item, group, group.title[lang], lang))),
      },
      {
        label: PAGES.title[lang],
        items: PAGES.items.map((item) => pageRow(item, PAGES, '', lang)),
      },
    ],
    classes: {
      label: PALETTE_LABELS.classes[lang],
      page: pageHref('docs-classes', lang),
      items: classRows(lang),
    },
  };
}

checkPages();
fs.mkdirSync(outDir, { recursive: true });
for (const lang of LANGS) {
  const file = path.join(outDir, `palette.${lang}.json`);
  const index = buildIndex(lang);
  fs.writeFileSync(file, JSON.stringify(index), 'utf8');
  const pages = index.groups.reduce((sum, group) => sum + group.items.length, 0);
  console.log(
    `[site-nav] site/palette.${lang}.json - ${pages} pages, ${index.classes.items.length} class rows, ` +
      `${Math.round(fs.statSync(file).size / 1024)} KB`
  );
}

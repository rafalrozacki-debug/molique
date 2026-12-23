/**
 * molique.dev - the built site (_site/): what search engines read, the shared
 * frame of the pages, the component index and the class list with their search,
 * the home page with its demos and the weight of the CSS it shows, the changelog,
 * the download page and the package builder, links that lead somewhere, and no
 * content pushed off a phone screen.
 *
 * Run `npm run build` first. The search and the overflow need Playwright (see
 * interactions.test.js); without it only the parts that read the files run.
 *
 * NEGATIVE CONTROL: MOLIQUE_TEST_SITE=<dir> checks another build.
 * npm run test:site
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { CATEGORIES } from '../cheatsheet.data.js';
import { COMPONENTS, LANGS, pageHref } from '../site-nav.data.js';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SITE = path.resolve(process.env.MOLIQUE_TEST_SITE || path.join(REPO, '_site'));
const ORIGIN = 'https://molique.dev';

if (!fs.existsSync(path.join(SITE, 'index.html'))) {
  console.log('FAIL  no build in ' + SITE + ' - run npm run build');
  process.exit(1);
}

let failed = 0;
const check = (name, bad) => {
  if (bad.length) failed++;
  console.log((bad.length ? 'FAIL  ' : 'PASS  ') + name);
  bad.slice(0, 8).forEach((line) => console.log('        ' + line));
  if (bad.length > 8) console.log(`        ... and ${bad.length - 8} more`);
};

/* ---------- SEO ---------- */

const files = fs.readdirSync(SITE).filter((f) => f.endsWith('.html'));
// 404: noindex. starter: a template people copy, so it must not carry our address.
const isContent = (f) => !/^(404|starter)\./.test(f);
const pages = files.filter(isContent).map((file) => {
  const html = fs.readFileSync(path.join(SITE, file), 'utf8');
  const get = (re) => (html.match(re) || [])[1];
  return {
    file,
    url: `${ORIGIN}/${file === 'index.html' ? '' : file.replace(/\.html$/, '')}`,
    title: get(/<title>([^<]*)<\/title>/),
    description: get(/<meta\s+name="description"\s+content="([^"]*)"/),
    // The tags Facebook, LinkedIn and messengers read: title, image, image:alt and so on.
    og: Object.fromEntries([...html.matchAll(/<meta\s+property="og:([^"]+)"\s+content="([^"]*)"/g)].map((m) => [m[1], m[2]])),
    canonical: get(/<link\s+rel="canonical"\s+href="([^"]*)"/),
    alternates: [...html.matchAll(/hreflang="[^"]+"\s+href="([^"]*)"/g)].map((m) => m[1]),
    h1: (html.match(/<h1[\s>]/g) || []).length,
  };
});

check(`${pages.length} pages: canonical is the page's own pretty address`,
  pages.filter((p) => p.canonical !== p.url).map((p) => `${p.file}: ${p.canonical}`));
check('canonical is one of the hreflang addresses',
  pages.filter((p) => !p.alternates.includes(p.canonical)).map((p) => p.file));
check('every page has a description',
  pages.filter((p) => !p.description).map((p) => p.file));
// Google cuts a longer one, and the end is where the page says what is in it.
check('every description fits in 165 characters',
  pages.filter((p) => (p.description || '').length > 165).map((p) => `${p.file}: ${p.description.length}`));
const seen = new Map();
pages.forEach((p) => p.description && seen.set(p.description, [...(seen.get(p.description) || []), p.file]));
check('no two pages share a description',
  [...seen.values()].filter((list) => list.length > 1).map((list) => list.join(', ')));
/** Width and height of a PNG, or null when there is no such file. */
const pngSize = (file) => {
  if (!fs.existsSync(file)) return null;
  const bytes = fs.readFileSync(file);
  return `${bytes.readUInt32BE(16)} x ${bytes.readUInt32BE(20)}`;
};
check('a link to every page shows its title, description and a 1200 x 630 picture in its language', pages.flatMap((p) => {
  const lang = (p.file.match(/\.(en|de)\.html$/) || [])[1] || 'pl';
  const image = (p.og.image || '').split('?')[0];
  const wrong = [];
  if (!p.title || p.og.title !== p.title) wrong.push(`title "${p.og.title}"`);
  if (p.og.description !== p.description) wrong.push(`description "${p.og.description}"`);
  if (p.og.url !== p.url) wrong.push(`address "${p.og.url}"`);
  if (image !== `${ORIGIN}/site/share-${lang}.png`) wrong.push(`picture "${p.og.image}"`);
  else if (pngSize(path.join(SITE, image.slice(ORIGIN.length))) !== '1200 x 630') wrong.push(`no 1200 x 630 picture at ${image}`);
  if (!p.og['image:alt'] || !p.og.locale?.startsWith(lang)) wrong.push('no text of the picture or a wrong language');
  return wrong.map((what) => `${p.file}: ${what}`);
}));
check('every page has an h1', pages.filter((p) => !p.h1).map((p) => p.file));

const errorPages = files.filter((f) => f.startsWith('404.'));
check('404 pages: noindex, and styled under any address (<base>)',
  errorPages.filter((f) => {
    const html = fs.readFileSync(path.join(SITE, f), 'utf8');
    const base = html.indexOf('<base href="/"');
    return base < 0 || base > html.search(/<(link|script|img)\b/) || !/content="noindex/.test(html);
  }));

const robots = fs.readFileSync(path.join(SITE, 'robots.txt'), 'utf8');
check('robots.txt does not block css/...?v= and js/...?v=',
  robots.split('\n').filter((line) => /^Disallow:\s*\S*[?*]/.test(line)));

const sitemap = [...fs.readFileSync(path.join(SITE, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]*)/g)].map((m) => m[1]);
check('sitemap.xml lists every page',
  pages.filter((p) => !sitemap.includes(p.url)).map((p) => p.file));

/* ---------- the shared frame and the links ---------- */

// Comments and scripts out: the docs show markup in both.
const markup = new Map(files.map((file) => [
  file,
  fs.readFileSync(path.join(SITE, file), 'utf8').replace(/<!--[\s\S]*?-->|<script[\s\S]*?<\/script>/g, ''),
]));
const count = (html, re) => (html.match(re) || []).length;

check('every page has one top bar, one command palette and one footer',
  pages.flatMap(({ file }) => {
    const html = markup.get(file);
    const found = [/<nav class="navbar site-navbar navbar-sticky"/g, /<dialog[^>]* id="site-palette"/g, /<footer class="site-footer(-slim)?"/g]
      .map((re) => count(html, re));
    return found.every((n) => n === 1) ? [] : [`${file}: ${found.join(', ')}`];
  }));

const SECTION = /^(docs|examples-|builder|theme-editor|download|changelog|components)/;
check('the top bar marks the current section',
  pages.filter(({ file }) => {
    const [bar] = markup.get(file).match(/<nav class="navbar site-navbar navbar-sticky"[\s\S]*?<\/nav>/) || [''];
    return count(bar, / aria-current="/g) !== (SECTION.test(file) ? 1 : 0);
  }).map(({ file }) => file));

// These three stand in the same frame, but with a list of groups instead of a tree. Their own checks are below.
const isIndex = ({ file }) => /^(components|docs-classes|changelog)\./.test(file);
const framed = pages.filter((page) => markup.get(page.file).includes('class="site-doc-layout') && !isIndex(page));
check(`${framed.length} pages in the documentation frame: one h1, one open group with this page in it, neighbours, code bars, a table of classes`,
  framed.flatMap(({ file, h1 }) => {
    const html = markup.get(file);
    // The live examples may show a copy button or a panel of their own.
    const outside = html.replace(/<div\s+class="component-preview[\s\S]*?<div\s+class="component-code/g, '');
    const [tree] = html.match(/<nav class="site-doc-tree"[\s\S]*?<\/nav>/) || [''];
    const [open] = tree.match(/<details open[\s\S]*?<\/details>/) || [''];
    const [next] = html.match(/<nav class="site-doc-next"[\s\S]*?<\/nav>/) || [''];
    const problems = [
      h1 !== 1 && `${h1} h1`,
      (count(tree, /<details open/g) !== 1 || count(tree, / aria-current="page"/g) !== 1 || !open.includes(' aria-current="page"')) && 'current page in the tree',
      !next.includes(' rel="') && 'no neighbours',
      // A button left outside the bar would sit on the first line of the code.
      count(outside, /<button[^>]* class="btn-copy"/g) !== count(outside, /class="site-code-bar"/g) && 'copy button without a bar',
      /<main class="admin-main"/.test(outside) && 'the old frame is still there',
      file.startsWith('examples-') && !html.includes('site-doc-table') && 'no table of classes',
      / data-components="|class="component-code"[^>]* data-lang="/.test(outside) && 'a build mark left in the page',
    ].filter(Boolean);
    return problems.map((problem) => `${file}: ${problem}`);
  }));

/** The list of groups of an index page as "id count". */
const railOf = (html) => [...html.matchAll(/<a href="#([a-z-]+)"[^>]*>[^<]*<span>(\d+)<\/span>/g)].map(([, id, n]) => `${id} ${n}`).join();

check('the component index: every group and every component in the order of the navigation, each with a drawing',
  LANGS.flatMap((lang) => {
    const file = `${pageHref('components', lang)}.html`;
    const html = markup.get(file) || '';
    const sections = [...html.matchAll(/<section id="([a-z]+)"[\s\S]*?<\/section>/g)];
    const problems = [
      count(html, /<h1[\s>]/g) !== 1 && 'not one h1',
      railOf(html) !== COMPONENTS.map((group) => `${group.id} ${group.items.length}`).join() && `list of groups: ${railOf(html)}`,
      sections.map(([, id]) => id).join() !== COMPONENTS.map((group) => group.id).join() && 'sections',
      ...COMPONENTS.map((group, i) => {
        const [section = ''] = sections[i] || [];
        const links = [...section.matchAll(/<a class="site-tile" href="([^"]+)"/g)].map(([, href]) => href);
        const same = links.join() === group.items.map((item) => pageHref(item.page, lang)).join();
        return !(same && count(section, /<path d="M[^"]+"/g) === links.length * 2) && `tiles in "${group.id}"`;
      }),
    ].filter(Boolean);
    return problems.map((problem) => `${file}: ${problem}`);
  }));

// The addresses #cat-... are older than this look of the page, and people have links to them.
check('the class list: every category at its old address with all its rows and examples',
  LANGS.flatMap((lang) => {
    const file = `${pageHref('docs-classes', lang)}.html`;
    const html = markup.get(file) || '';
    const sections = new Map([...html.matchAll(/<section id="cat-([a-z-]+)"[\s\S]*?<\/section>/g)].map(([section, id]) => [id, section]));
    const hasDemo = (row) => (typeof row.demo === 'string' ? row.demo : row.demo[lang]).trim() !== '-';
    const problems = [
      count(html, /<h1[\s>]/g) !== 1 && 'not one h1',
      railOf(html) !== CATEGORIES.map((category) => `cat-${category.id} ${category.rows.length}`).join() && `list of categories: ${railOf(html)}`,
      [...sections.keys()].join() !== CATEGORIES.map(({ id }) => id).join() && 'sections',
      ...CATEGORIES.map(({ id, rows }) => {
        const section = sections.get(id) || '';
        const same = count(section, /<th scope="row">/g) === rows.length && count(section, /class="site-class-demo"/g) === rows.filter(hasDemo).length;
        return !same && `rows in "${id}"`;
      }),
    ].filter(Boolean);
    return problems.map((problem) => `${file}: ${problem}`);
  }));

check('the breadcrumb of a component leads to its group in the component index',
  LANGS.flatMap((lang) => COMPONENTS.flatMap((group) => group.items
    // The command palette has its page in the documentation.
    .filter((item) => item.page.startsWith('examples-'))
    .map((item) => `${pageHref(item.page, lang)}.html`)
    .filter((file) => {
      const [trail] = markup.get(file).match(/<nav class="site-doc-breadcrumb"[\s\S]*?<\/nav>/) || [''];
      const home = pageHref('components', lang);
      return !trail.includes(`href="${home}"`) || !trail.includes(`href="${home}#${group.id}"`);
    }))));

// dist/*.zip are built for a release only, so a missing one is not a dead link.
const leadsNowhere = (href) => {
  const file = href.split(/[?#]/)[0].replace(/^\.?\//, '');
  if (!file || /^([a-z][a-z0-9+.-]*:|\/\/|dist\/)/i.test(href)) return false;
  return !markup.has(file + '.html') && !fs.existsSync(path.join(SITE, file));
};
const missingAnchor = (file, href) => {
  const [address, id] = href.split('#');
  if (!id || /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(href)) return false;
  const name = address.split('?')[0].replace(/^\.?\//, '');
  const target = markup.get(name ? name + '.html' : address ? 'index.html' : file);
  return target ? !target.includes(` id="${id}"`) : false;
};
check('no internal link leads nowhere, to a page or to a place on it',
  [...markup].flatMap(([file, html]) =>
    [...html.matchAll(/<a\s[^>]*?href="([^"]*)"/g)]
      .filter(([, href]) => leadsNowhere(href) || missingAnchor(file, href))
      .map(([, href]) => `${file}: ${href}`)));

check('the command palette index lists existing pages only',
  ['pl', 'en', 'de'].flatMap((lang) => {
    const index = JSON.parse(fs.readFileSync(path.join(SITE, 'site', `palette.${lang}.json`), 'utf8'));
    return [...index.groups.flatMap((group) => group.items.map(([href]) => href)), index.classes.page]
      .filter(leadsNowhere)
      .map((href) => `${lang}: ${href}`);
  }));

check('the sheet of icon animations is loaded where an icon is animated, and only there',
  [...markup].flatMap(([file, html]) => {
    const [animated, loaded] = [/ class="[^"]*\bicon-anim/.test(html), html.includes('css/molique-style-icon-anim.css')];
    return animated === loaded ? [] : [`${file}: ${loaded ? 'loaded, not used' : 'used, not loaded'}`];
  }));

/* ---------- the home page: what the files say ---------- */

const homes = LANGS.map((lang) => ({ lang, file: `index${lang === 'pl' ? '' : `.${lang}`}.html` }));

const COUNTED = COMPONENTS.map(({ items }) => items.length).join();
check(
  'the home page shows every group of components with its number',
  homes.flatMap(({ file }) => {
    const [, list = ''] = markup.get(file).match(/<ul class="site-groups"[^>]*>([\s\S]*?)<\/ul>/) || [];
    const shown = [...list.matchAll(/<strong>[^<]*<span>(\d+)<\/span>/g)].map(([, n]) => n).join();
    return shown === COUNTED ? [] : [`${file}: ${shown || 'no groups'}, not ${COUNTED}`];
  })
);

const lighthouse = JSON.parse(fs.readFileSync(path.join(REPO, 'tools', 'lighthouse.data.json'), 'utf8'));
const SCORED = ['performance', 'accessibility', 'bestPractices', 'seo'].map((key) => lighthouse[key]).join();
check('the home page shows the measured Lighthouse scores, a line on the dial for each point',
  homes.flatMap(({ file }) => {
    const [, list = ''] = markup.get(file).match(/<ul class="site-dials"[^>]*>([\s\S]*?)<\/ul>/) || [];
    const said = [...list.matchAll(/<strong>(\d+)<\/strong>/g)].map(([, n]) => n).join();
    const drawn = [...list.matchAll(/class="site-dial-on"[^>]*pathLength="(\d+)"/gi)].map(([, n]) => n).join();
    return said === SCORED && drawn === SCORED ? [] : [`${file}: says ${said || 'nothing'}, draws ${drawn || 'nothing'}, measured ${SCORED}`];
  }));

// The server lets browsers keep a file for a year, so without the version in the address
// an icon added today is an empty square for everyone who has been here before.
const VERSIONED = `.svg?v=${JSON.parse(fs.readFileSync(path.join(REPO, 'package.json'), 'utf8')).version}#`;
check('every icon asks for the icon set of this version',
  [...markup].flatMap(([file, html]) => {
    const old = [...html.matchAll(/<use href="(img\/icons-[^"]+)"/g)].find(([, href]) => !href.includes(VERSIONED));
    return old ? [`${file}: ${old[1]}`] : [];
  }));

// A photo on somebody else's server disappeared one day and left grey boxes on twelve
// pages. Links may lead anywhere, but whatever a page shows has to be ours. Code to
// copy is written with &lt;, so it is not taken for a tag here.
check('no page loads a picture, a script or a style from another server',
  [...markup].flatMap(([file, html]) => [
    ...html.matchAll(/<(?!a\b)[a-z][^<>]*?\s(?:src|srcset|poster|data-[a-z-]+)\s*=\s*["']?(https?:)?\/\/[^"'\s>]+/gi),
    ...html.matchAll(/<link\b[^<>]*rel="(?:stylesheet|preload|icon)"[^<>]*href="https?:[^"]+/gi),
    ...html.matchAll(/<a\b[^<>]*href="https?:[^"]*(?:images\.unsplash\.com|\.(?:png|jpe?g|webp|avif|gif|mp4|webm))\b[^"]*/gi),
    ...html.matchAll(/style="[^"]*url\((?:&quot;|&#34;|')?https?:[^)]+/gi),
  ].map(([tag]) => tag.match(/https?:.*|\/\/.*/)[0]).filter((url) => !/^https:\/\/molique\.dev\//.test(url)).map((url) => `${file}: ${url.slice(0, 90)}`)));

// Typed in once by measure-css-weight.mjs, so they grow old quietly: 277 KB stood
// on the pages for a long time after the core had lost its icons.
const weight = JSON.parse(fs.readFileSync(path.join(REPO, 'tools', 'css-weight.data.json'), 'utf8'));
const SHEETS = { core: '', admin: '-admin', shop: '-shop', blog: '-blog', docs: '-docs' };
const heavy = Object.entries(SHEETS).flatMap(([key, name]) => {
  const now = fs.statSync(path.join(SITE, 'css', `molique-style${name}.css`)).size / 1000;
  return Math.abs(now - weight[key]) > 3 ? [`molique-style${name}.css is ${now.toFixed(1)} KB, not ${weight[key]}: run node tools/measure-css-weight.mjs`] : [];
});
const WEIGHT_TEXT = `${weight.core} KB → ${weight.purged} KB`;
for (const file of ['README.md', 'README.pl.md', 'README.de.md', 'llms.txt', 'docs-llms.html', 'docs-llms.en.html', 'docs-llms.de.html']) {
  if (!fs.readFileSync(path.join(SITE, file), 'utf8').includes(WEIGHT_TEXT)) heavy.push(`${file} does not say ${WEIGHT_TEXT}`);
}
check('the pages, the READMEs and llms.txt give the current weight of the CSS', heavy);

/* ---------- the changelog: what the files say ---------- */

/** The versions of a changelog in the order of the page: "1.8.7 Fix ... 4" (kinds, the number of points). */
const releases = (lang) => [...(markup.get(`${pageHref('changelog', lang)}.html`) || '').matchAll(/<article class="site-release" id="v([^"]+)">([\s\S]*?)<\/article>/g)]
  .map(([, version, body]) => `${version}: ${count(body, /class="site-change"/g)} changes, ${count(body, /class="site-kind site-kind-new"/g)} new, ${count(body, /<li>/g)} points`);
const VERSION = JSON.parse(fs.readFileSync(path.join(REPO, 'package.json'), 'utf8')).version;
check('the changelog: starts with the current version, and each version says the same in every language',
  LANGS.flatMap((lang) => {
    const [own, polish] = [releases(lang), releases('pl')];
    return [
      !own.length && `${lang}: no versions`,
      own.length && !own[0].startsWith(`${VERSION}:`) && `${lang}: the first version is ${own[0]}, package.json says ${VERSION}`,
      own.length !== polish.length && `${lang}: ${own.length} versions, not ${polish.length}`,
      ...own.map((line, i) => line !== polish[i] && `${lang}: ${line}, and in Polish ${polish[i]}`),
    ].filter(Boolean);
  }));

/* ---------- in a browser ---------- */

let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {
  console.log('SKIP  component search, class search, home page, changelog, download, builder and overflow: Playwright is not installed');
  process.exit(failed ? 1 : 0);
}

const TYPES = { '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.html': 'text/html', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const file = path.join(SITE, req.url.split('?')[0]);
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.writeHead(200, { 'content-type': (TYPES[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch();

/** An index page with its search ready, or null when the build does not have it (see NEGATIVE CONTROL). */
async function openIndex(name, lang, query = '') {
  const file = `${pageHref(name, lang)}.html`;
  if (!markup.has(file)) return null;
  const page = await browser.newPage();
  await page.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/${file}${query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.MoliqueTableSearch);
  return page;
}

/* ---------- the dials of the home page ---------- */

const stuck = [];
for (const reducedMotion of ['no-preference', 'reduce']) {
  const context = await browser.newContext({ reducedMotion, viewport: { width: 1200, height: 800 } });
  const page = await context.newPage();
  await page.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html`, { waitUntil: 'load' });
  const dials = () => page.evaluate(() => {
    const list = document.querySelector('.site-dials');
    return { state: list.className.replace('site-dials', '').trim(), first: getComputedStyle(list.children[0]).opacity };
  });
  const before = await dials();
  const waiting = reducedMotion === 'reduce' ? '' : 'is-waiting';
  if (before.state !== waiting) stuck.push(`${reducedMotion}: starts as "${before.state}", not "${waiting}"`);
  await page.locator('.site-dials').scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  await page.waitForFunction(() => document.querySelector('.site-dials').className.trim() === 'site-dials', null, { timeout: 8000 })
    .catch(() => stuck.push(`${reducedMotion}: the animation never ends`));
  const after = await dials();
  if (after.first !== '1') stuck.push(`${reducedMotion}: a dial stays at opacity ${after.first}`);
  await context.close();
}
check('the Lighthouse dials wait, wind up once and end as plain drawings, or stand still with reduced motion', stuck);

/* ---------- searching the component index ---------- */

// What people type, and the component it has to find: by name (in another form
// than on the tile), by a problem, by a class that no tile shows.
const SEARCHES = {
  pl: {
    'zakładka': 'examples-tabs', tabela: 'examples-tables', karta: 'examples-cards', animacja: 'examples-icon-anim',
    'usunąć': 'examples-modals', 'panel boczny': 'examples-modals', 'wysrodkowac': 'examples-layout', 'przeciągnij': 'examples-sortable-list', 'brak danych': 'examples-empty-states',
    'do góry': 'examples-misc-widgets', formularze: 'examples-switches', zadania: 'examples-data-rows', 'galeria zdjęć': 'examples-lightbox', tagi: 'examples-forms-basics', email: 'examples-forms-basics', telefon: 'examples-buttons', 'użytkownik': 'examples-select', osoba: 'examples-select', 'odhaczanie': 'examples-data-rows',
    '.row-title': 'examples-data-rows', 'tab-pane': 'examples-tabs', '.grid-cols-4': 'examples-layout', '.command-palette-item': 'docs-command-palette',
  },
  en: {
    tab: 'examples-tabs', tables: 'examples-tables', delete: 'examples-modals', centering: 'examples-layout', 'no results': 'examples-empty-states',
    loading: 'examples-progress-bars', forms: 'examples-switches', todo: 'examples-data-rows', '.btn-outline-primary': 'examples-buttons',
  },
  de: {
    Tabelle: 'examples-tables', 'löschen': 'examples-modals', zentrieren: 'examples-layout', Sprache: 'examples-language-switch',
    'Übersetzung': 'examples-language-switch', Formular: 'examples-switches', Aufgaben: 'examples-data-rows', '.swatch': 'examples-ratings-swatches',
  },
};
const ALL = COMPONENTS.reduce((sum, group) => sum + group.items.length, 0);
const missed = [];
for (const lang of LANGS) {
  const page = await openIndex('components', lang);
  if (!page) {
    missed.push(`${lang}: no component index in this build`);
    continue;
  }
  const state = () => page.evaluate(() => ({
    hits: [...document.querySelectorAll('.site-tiles li:not([hidden]) a')].map((a) => a.getAttribute('href')),
    counted: [...document.querySelectorAll('.site-rail a:not([hidden]) span')].reduce((sum, span) => sum + Number(span.textContent), 0),
    more: document.querySelector('.site-index-more a').getAttribute('href'),
  }));
  const field = page.locator('.site-index-search input');
  for (const [query, wanted] of Object.entries(SEARCHES[lang])) {
    await field.fill(query);
    const { hits, counted } = await state();
    if (!hits.includes(pageHref(wanted, lang)) || hits.length > 12) missed.push(`${lang} "${query}": ${hits.join(', ') || 'nothing'}`);
    if (counted !== hits.length) missed.push(`${lang} "${query}": the list of groups counts ${counted}, not ${hits.length}`);
  }
  await field.fill('zzz');
  const none = await state();
  if (none.hits.length || !none.more.endsWith('?q=zzz')) missed.push(`${lang}: a search without hits leads to ${none.more}`);
  await field.press('Escape');
  const all = await state();
  if (all.hits.length !== ALL || all.counted !== ALL) missed.push(`${lang}: ${all.hits.length} tiles after Esc, not ${ALL}`);
  await page.goto(`${page.url()}?q=modal`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.MoliqueTableSearch);
  const linked = await state();
  if (linked.hits.length !== 1 || linked.counted !== 1) missed.push(`${lang}: ?q=modal shows ${linked.hits.length} tiles`);
  await page.close();
}
check('the component index finds a component by its name, a problem and a class', missed);

/* ---------- searching the class list ---------- */

const CLASS_SEARCHES = {
  pl: { 'wyśrodkować': '.mx-auto', wysrodkowac: '.text-center', 'przycinanie': '.card', 'ładowanie': '.spinner', '.otp': '.otp', 'btn-glass': '.btn-glass' },
  en: { center: '.mx-auto', loading: '.spinner', accessibility: '.sr-only', '.stat-tile': '.stat-tile' },
  de: { zentrieren: '.mx-auto', laden: '.spinner', 'Barrierefreiheit': '.sr-only', '.timeline': '.timeline' },
};
const ROWS = CATEGORIES.reduce((sum, { rows }) => sum + rows.length, 0);
const lost = [];
for (const lang of LANGS) {
  const page = await openIndex('docs-classes', lang);
  if (!page || !(await page.$('#class-list'))) {
    lost.push(`${lang}: no class list in this build`);
    await page?.close();
    continue;
  }
  const state = () => page.evaluate(() => ({
    hits: [...document.querySelectorAll('#class-list tbody tr:not([hidden])')].map((row) => [...row.querySelectorAll('th code')].map((name) => name.textContent)),
    counted: [...document.querySelectorAll('.site-rail a:not([hidden]) span')].reduce((sum, span) => sum + Number(span.textContent), 0),
    empty: [...document.querySelectorAll('#class-list section')].filter((section) => section.checkVisibility() && !section.querySelector('tbody tr:not([hidden])')).length,
  }));
  const field = page.locator('.site-index-search input');
  for (const [query, wanted] of Object.entries(CLASS_SEARCHES[lang])) {
    await field.fill(query);
    const { hits, counted, empty } = await state();
    if (!hits.flat().includes(wanted) || hits.length > 40) lost.push(`${lang} "${query}": ${hits.length} rows, ${wanted} among them: ${hits.flat().includes(wanted)}`);
    if (counted !== hits.length || empty) lost.push(`${lang} "${query}": the list of categories counts ${counted}, not ${hits.length}, ${empty} empty categories`);
  }
  await field.press('Escape');
  const all = await state();
  if (all.hits.length !== ROWS || all.counted !== ROWS) lost.push(`${lang}: ${all.hits.length} rows after Esc, not ${ROWS}`);
  // The palette opens this page with all the names of a row typed in. That row has to be there.
  const { classes } = JSON.parse(fs.readFileSync(path.join(SITE, 'site', `palette.${lang}.json`), 'utf8'));
  const gone = await page.evaluate((queries) => {
    const input = document.querySelector('.site-index-search input');
    const rows = [...document.querySelectorAll('#class-list tbody tr')];
    return queries.filter((query, i) => {
      input.value = query;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return rows[i].hidden;
    });
  }, classes.items.map(([names]) => names));
  lost.push(...gone.map((names) => `${lang}: ?q=${names} from the palette does not show its row`));
  await page.close();

  const linked = await openIndex('docs-classes', lang, '#cat-formularze');
  const seen = await linked.waitForFunction(() => {
    const top = document.querySelector('#cat-formularze h2').getBoundingClientRect().top;
    return top > 0 && top < innerHeight / 2 && document.querySelector('.site-rail [aria-current]')?.hash === '#cat-formularze';
  }, null, { timeout: 5000 }).catch(() => null);
  if (!seen) lost.push(`${lang}: #cat-formularze does not open that category`);
  await linked.close();
}
check('the class list finds a class by its name and a problem, and opens from the palette and at a category', lost);

/* ---------- the home page: what can be chosen there ---------- */

const unchosen = [];
for (const { lang, file } of homes) {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 }, colorScheme: 'light' });
  await page.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/${file}`, { waitUntil: 'load' });
  if (!(await page.$('.site-home'))) {
    unchosen.push(`${lang}: no home page in this build`);
    await page.close();
    continue;
  }
  // These choices are made of CSS alone. A class or a color that has its button but
  // no rule in molique-site.css would do nothing, without any error.
  const bad = await page.evaluate(() => {
    const found = [];
    const shown = (selector) => [...document.querySelectorAll(selector)].filter((el) => el.checkVisibility());
    const each = (name, test) => document.getElementsByName(name).forEach((input) => {
      input.checked = true;
      const problem = test(input.value);
      if (problem) found.push(`${name} "${input.value}": ${problem}`);
    });
    each('site-part', (value) => {
      const about = shown('[data-about]').map((el) => el.dataset.about).join();
      const framed = shown('[data-part]').filter((el) => getComputedStyle(el).outlineStyle === 'solid').map((el) => el.dataset.part);
      return about !== value || !framed.length || framed.some((part) => part !== value) ? `describes ${about || 'nothing'}, frames ${framed.join() || 'nothing'}` : '';
    });
    each('site-demo', (value) => {
      const demos = shown('[data-demo]').map((el) => el.dataset.demo).join();
      return demos === `${value},${value}` ? '' : `shows ${demos || 'nothing'}`;
    });
    each('site-color', () => {
      const code = shown('[data-color]').map((el) => el.textContent).join('');
      const root = getComputedStyle(document.documentElement);
      const wrong = ['--primary', '--primary-hover', '--primary-rgb'].filter((name) => !code.includes(`  ${name}: ${root.getPropertyValue(name).trim().toUpperCase()};`));
      return wrong.length ? `${wrong.join()} on the page is not what the code says` : '';
    });
    const lit = document.querySelector('.navbar-menu .is-active');
    if (lit) found.push(`the top bar marks "${lit.textContent.trim()}" as the current page`);
    const table = document.querySelector('.site-show .table-wrapper');
    if (table.scrollWidth > table.clientWidth) found.push(`the table is ${table.scrollWidth - table.clientWidth} px too wide for a phone`);
    for (const label of shown('.site-show .stat-tile-label')) if (label.scrollWidth > label.clientWidth) found.push(`"${label.textContent}" is cut off on a phone`);
    return found;
  });
  const bell = page.locator('.site-bell');
  await bell.click();
  if ((await bell.innerText()).trim() !== '4' || !(await bell.getAttribute('aria-label')).endsWith('4')) bad.push('the bell does not count');
  await page.locator('#site-orders .table-sort').first().click();
  const names = await page.locator('#site-orders tbody td:first-child').allInnerTexts();
  if (names.join() !== [...names].sort((a, b) => a.localeCompare(b, lang)).join() || (await page.locator('#site-orders th').first().getAttribute('aria-sort')) !== 'ascending') bad.push(`the table does not sort: ${names.join(', ')}`);
  await page.setViewportSize({ width: 1440, height: 900 });
  const high = () => page.locator('.site-show-panel').evaluate((panel) => panel.offsetHeight);
  const [full, word] = [await high(), names[2].split(' ')[0]];
  await page.locator('.admin-topbar-search input').fill(word);
  const left = await page.locator('#site-orders tr:visible').count();
  if (left !== 2 || (await high()) !== full) bad.push(`searching the table for "${word}" leaves ${left} rows with the header, the panel is ${await high()} px high, not ${full}`);
  await page.locator('.site-client-toggle').click();
  if (await page.locator('.site-news .skeleton').first().isVisible()) bad.push('the skeleton stays when the content is there');
  await page.locator('.site-toast-show').click();
  if (!(await page.waitForSelector('.toast-container .toast', { timeout: 5000 }).catch(() => null))) bad.push('the button shows no notification');
  unchosen.push(...bad.map((line) => `${lang}: ${line}`));
  await page.close();
}
check('the home page: every choice does what it says, and the demos work', unchosen);

/* ---------- the changelog, the download page and the builder ---------- */

/** A page with everything but our own server cut off, or null when the build does not have it. */
async function openPage(name, lang, hash = '') {
  const file = `${pageHref(name, lang)}.html`;
  if (!markup.has(file)) return null;
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/${file}${hash}`, { waitUntil: 'load' });
  return page;
}

const unread = [];
for (const lang of LANGS) {
  // An address with a version is what people send each other. The search opens there too.
  const page = await openPage('changelog', lang, '#v1.7.33');
  if (!(await page?.$('#changelog-list'))) {
    unread.push(`${lang}: no changelog in this build`);
    await page?.close();
    continue;
  }
  // The page scrolls there smoothly, past fifty versions.
  const seen = await page.waitForFunction(() => {
    const { top } = document.getElementById('v1.7.33').getBoundingClientRect();
    return top > 0 && top < innerHeight / 2;
  }, null, { timeout: 8000 }).catch(() => null);
  if (!seen) unread.push(`${lang}: #v1.7.33 does not open at that version`);
  await page.waitForFunction(() => window.MoliqueTableSearch);
  const state = () => page.evaluate(() => ({
    versions: [...document.querySelectorAll('.site-release')].filter((el) => el.checkVisibility()).map((el) => el.id),
    changes: document.querySelectorAll('.site-change:not([hidden])').length,
    counted: [...document.querySelectorAll('.site-rail a:not([hidden]) span')].reduce((sum, span) => sum + Number(span.textContent), 0),
  }));
  const field = page.locator('.site-index-search input');
  const all = await state();
  if (all.counted !== all.changes) unread.push(`${lang}: the list of months counts ${all.counted} changes, not ${all.changes}`);
  for (const [query, wanted, most] of [['1.7.33', 'v1.7.33', 12], ['.stat-tile', 'v1.7.11', 12], ['zzz', '', 0]]) {
    await field.fill(query);
    const { versions, changes, counted } = await state();
    if ((wanted && !versions.includes(wanted)) || versions.length > most) unread.push(`${lang} "${query}": ${versions.join(', ') || 'nothing'}`);
    if (counted !== changes) unread.push(`${lang} "${query}": the list of months counts ${counted}, not ${changes}`);
  }
  await field.press('Escape');
  if ((await state()).versions.length !== all.versions.length) unread.push(`${lang}: Esc does not bring all the versions back`);
  await page.close();
}
check('the changelog finds a version and a class, and opens at a version', unread);

const SIZES = JSON.parse(fs.readFileSync(path.join(REPO, 'dist', 'package-sizes.json'), 'utf8').replace('\uFEFF', ''));
const undelivered = [];
for (const lang of LANGS) {
  const page = await openPage('download', lang);
  const cards = page ? await page.locator('[data-download-card]').all() : [];
  if (cards.length !== 2) undelivered.push(`${lang}: ${cards.length} packages to download`);
  for (const card of cards) {
    const source = (await card.getAttribute('data-tier')) === 'source';
    for (const format of source ? ['src'] : ['min', 'full']) {
      for (const fonts of [true, false]) {
        // Clicked as people do: the inputs lie under their labels.
        if (!source) await card.locator(`label:has([data-format-input][value="${format}"])`).click();
        await card.locator(`label:has([name$="-fonts"][value="${fonts ? 'poppins' : 'none'}"])`).click();
        const variant = (format === 'min' ? '' : `-${format}`) + (fonts ? '-fonts' : '');
        const [href, size] = [await card.locator('[data-download-link]').getAttribute('href'), await card.locator('[data-download-size]').innerText()];
        if (href !== `dist/molique-${VERSION}${lang === 'pl' ? '' : `-${lang}`}${variant}.zip` || size !== `${SIZES[lang][variant]} KB`) undelivered.push(`${lang} "${format}", fonts ${fonts}: ${href}, ${size}`);
      }
    }
  }
  await page?.close();
}
check('the download page: every choice leads to its own package and shows its size', undelivered);

const { chunks: MODULES } = JSON.parse(fs.readFileSync(path.join(SITE, 'dist', 'chunks', 'manifest.json'), 'utf8'));
const unbuilt = [];
for (const lang of LANGS) {
  const page = await openPage('builder', lang);
  const ready = await page?.waitForSelector('#builder-list li', { timeout: 5000 }).catch(() => null);
  if (!ready) {
    unbuilt.push(`${lang}: the list of modules does not appear`);
    await page?.close();
    continue;
  }
  const picked = () => page.locator('#builder-list input:checked').evaluateAll((boxes) => boxes.map((box) => box.dataset.id));
  // A tag named in a description would become a real element: <details> did.
  const strange = await page.locator('#builder-list li *').evaluateAll((all) => [...new Set(all.map((el) => el.localName))].filter((tag) => !['label', 'input', 'span', 'p'].includes(tag)));
  if (strange.length) unbuilt.push(`${lang}: a description of a module makes ${strange.join(', ')}`);
  const mute = await page.locator('#builder-list li').evaluateAll((items) => items.filter((li) => !li.querySelector('p')?.textContent.trim()).map((li) => li.querySelector('input').dataset.id));
  if (mute.length || (await page.locator('#builder-list li').count()) !== MODULES.length) unbuilt.push(`${lang}: ${await page.locator('#builder-list li').count()} modules, not ${MODULES.length}, without a description: ${mute.join(', ') || 'none'}`);
  const amounts = [];
  for (const preset of ['nano', 'landing', 'admin', 'shop', 'all']) {
    await page.locator(`[data-preset="${preset}"]`).click();
    const [ids, pressed] = [await picked(), await page.locator('[data-preset][aria-pressed="true"]').evaluateAll((all) => all.map((el) => el.dataset.preset).join())];
    amounts.push(ids.length);
    const lone = MODULES.filter(({ id, deps }) => ids.includes(id) && deps.some((dep) => !ids.includes(dep)));
    if (pressed !== preset || lone.length) unbuilt.push(`${lang} "${preset}": pressed ${pressed || 'nothing'}, without what they need: ${lone.map(({ id }) => id).join() || 'none'}`);
    if ((await page.locator('#sum-count').innerText()) !== `${ids.length} / ${MODULES.length}`) unbuilt.push(`${lang} "${preset}": the summary does not say ${ids.length} modules`);
  }
  if (new Set(amounts).size !== amounts.length || Math.max(...amounts) !== amounts.at(-1)) unbuilt.push(`${lang}: the sets have ${amounts.join(', ')} modules`);
  await page.locator('#btn-clear').click();
  await page.locator('label:has([data-id="modal-confirm"])').click();
  const ids = await picked();
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }).catch(() => null), page.locator('#btn-download').click()]);
  const css = download ? fs.readFileSync(await download.path(), 'utf8') : '';
  if (!ids.includes('cards') || !ids.includes('buttons') || !css.includes('.modal-confirm') || !css.includes('.card-body') || count(css, /@layer reset, ?base, ?layout/g) !== 1) unbuilt.push(`${lang}: the file for "${ids.join(', ')}" is not complete (${css.length} characters)`);
  // Anything may be unticked, but not in silence.
  const warning = page.locator('#sum-missing');
  await page.locator('label:has([data-id="cards"])').click();
  const warned = await warning.innerText();
  await page.locator('#btn-missing').click();
  if (!warned.includes('Cards') || !warned.includes('Modal confirm') || (await warning.innerText()) || (await picked()).join() !== ids.join()) unbuilt.push(`${lang}: without the cards the warning says "${warned}", and after its button "${await warning.innerText()}"`);
  // The number moves to the new weight and has to stop exactly there.
  const weight = (sizes) => `${(sizes.reduce((sum, { gzip }) => sum + gzip, 0) / 1024).toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} KB`;
  const settled = weight(MODULES.filter(({ id }) => ids.includes(id)));
  if (!(await page.waitForFunction((text) => document.querySelector('#sum-gzip').textContent === text, settled, { timeout: 3000 }).catch(() => null))) unbuilt.push(`${lang}: the summary says ${await page.locator('#sum-gzip').innerText()}, not ${settled}`);
  await page.close();
}
// A rule that keeps away from a class (:not(.carousel-dot)) does not need its module: the reset once brought in the carousel.
const heavyBase = MODULES.filter(({ mandatory, deps }) => mandatory && deps.length).map(({ id, deps }) => `"${id}" goes into every package and brings in ${deps.join(', ')}`);
check('the package builder: every module with its description, the sets, the modules they need, the warning and the file', [...unbuilt, ...heavyBase]);

/* ---------- overflow on phones ---------- */

// The page clips its overflow (overflow-x: clip), so there is no scrollbar to
// look for: content is simply cut off. Measured on the elements instead,
// leaving out what a scrolling or clipping parent takes care of.
const measure = () => {
  const width = document.documentElement.clientWidth;
  const handled = (el) => {
    for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) {
      const style = getComputedStyle(e);
      if (style.overflowX !== 'visible' || style.position === 'fixed') return true;
    }
    return false;
  };
  for (const el of document.body.querySelectorAll('*')) {
    const box = el.getBoundingClientRect();
    if (!box.width || box.right <= width + 1) continue;
    const style = getComputedStyle(el);
    if (style.position === 'fixed' || style.visibility === 'hidden' || handled(el)) continue;
    return `${Math.round(box.right - width)} px: <${el.tagName.toLowerCase()} class="${el.getAttribute('class') || ''}">`;
  }
  // A long word leaves its box without making the box any wider: "zusammenstellen" lost its last letter.
  const range = document.createRange();
  for (const el of document.body.querySelectorAll('h1, h2, h3, h4, a, button, label, legend')) {
    if (!el.checkVisibility({ visibilityProperty: true })) continue;
    for (const node of el.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE || !node.data.trim()) continue;
      range.selectNodeContents(node);
      const { right } = range.getBoundingClientRect();
      if (right > width + 1 && getComputedStyle(el).overflowX === 'visible' && !handled(el)) return `${Math.round(right - width)} px of text: "${node.data.trim().slice(0, 40)}"`;
    }
  }
  // The bar of the theme editor once stood on the title of its page.
  const title = document.querySelector('h1');
  const box = title?.getBoundingClientRect();
  if (box && box.width > 1 && box.bottom < innerHeight) {
    const on = document.elementFromPoint(box.left + 8, box.top + box.height / 2);
    if (!title.contains(on)) return `the title is under <${on?.tagName.toLowerCase()} class="${on?.getAttribute('class') || ''}">`;
  }
  return null;
};

const queue = files.flatMap((file) => [360, 390].map((width) => ({ file, width })));
const total = queue.length;
const wide = [];
// Twelve windows used again and again. A new one for every view meant new
// connections every time, and after a few runs in a row Windows had no free
// port left (ERR_ADDRESS_IN_USE): pages came without their CSS.
const worker = async () => {
  const context = await browser.newContext();
  await context.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
  const page = await context.newPage();
  let unstyled = '';
  const isSheet = (request) => request.resourceType() === 'stylesheet';
  page.on('requestfailed', (request) => { if (isSheet(request)) unstyled = `${request.url()} ${request.failure().errorText}`; });
  page.on('response', (response) => { if (isSheet(response.request()) && !response.ok()) unstyled = `${response.url()} ${response.status()}`; });
  for (let job = queue.shift(); job; job = queue.shift()) {
    unstyled = '';
    try {
      await page.setViewportSize({ width: job.width, height: 800 });
      await page.goto(`http://127.0.0.1:${server.address().port}/${job.file}`, { waitUntil: 'load' });
      await page.waitForTimeout(150);
      const found = unstyled ? `not measured - ${unstyled}` : await page.evaluate(measure);
      if (found) wide.push(`${job.file} @${job.width}: ${found}`);
      // Nothing one page remembers may change the next one.
      await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
    } catch (error) {
      wide.push(`${job.file} @${job.width}: not measured - ${error.message.split('\n')[0]}`);
    }
  }
  await context.close();
};
await Promise.all(Array.from({ length: 12 }, worker));
check(`${total} views at 360 and 390 px: nothing sticks out of the screen or stands on the title`, wide.sort());

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
await Promise.race([browser.close(), new Promise((resolve) => setTimeout(resolve, 3000))]);
process.exit(failed ? 1 : 0);

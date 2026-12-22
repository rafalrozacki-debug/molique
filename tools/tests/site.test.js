/**
 * molique.dev - the built site (_site/): what search engines read, the shared
 * frame of the pages, the component index and the class list with their search,
 * links that lead somewhere, and no content pushed off a phone screen.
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
    description: get(/<meta\s+name="description"\s+content="([^"]*)"/),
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
const seen = new Map();
pages.forEach((p) => p.description && seen.set(p.description, [...(seen.get(p.description) || []), p.file]));
check('no two pages share a description',
  [...seen.values()].filter((list) => list.length > 1).map((list) => list.join(', ')));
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

// These two stand in the same frame, but with a list of groups instead of a tree. Their own checks are below.
const isIndex = ({ file }) => /^(components|docs-classes)\./.test(file);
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

/* ---------- in a browser ---------- */

let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {
  console.log('SKIP  component search, class search and overflow: Playwright is not installed');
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

/* ---------- searching the component index ---------- */

// What people type, and the component it has to find: by name (in another form
// than on the tile), by a problem, by a class that no tile shows.
const SEARCHES = {
  pl: {
    'zakładka': 'examples-tabs', tabela: 'examples-tables', karta: 'examples-cards', animacja: 'examples-icon-anim',
    'usunąć': 'examples-modals', 'wysrodkowac': 'examples-layout', 'przeciągnij': 'examples-sortable-list', 'brak danych': 'examples-empty-states',
    'do góry': 'examples-misc-widgets', formularze: 'examples-switches',
    '.row-title': 'examples-data-rows', 'tab-pane': 'examples-tabs', '.grid-cols-4': 'examples-layout', '.command-palette-item': 'docs-command-palette',
  },
  en: {
    tab: 'examples-tabs', tables: 'examples-tables', delete: 'examples-modals', centering: 'examples-layout', 'no results': 'examples-empty-states',
    loading: 'examples-progress-bars', forms: 'examples-switches', '.btn-outline-primary': 'examples-buttons',
  },
  de: {
    Tabelle: 'examples-tables', 'löschen': 'examples-modals', zentrieren: 'examples-layout', Sprache: 'examples-language-switch',
    'Übersetzung': 'examples-language-switch', Formular: 'examples-switches', '.swatch': 'examples-ratings-swatches',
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
check(`${total} views at 360 and 390 px: nothing sticks out of the screen`, wide.sort());

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
await Promise.race([browser.close(), new Promise((resolve) => setTimeout(resolve, 3000))]);
process.exit(failed ? 1 : 0);

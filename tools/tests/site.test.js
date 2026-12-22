/**
 * molique.dev - the built site (_site/): what search engines read, the shared
 * frame of the pages, links that lead somewhere, and no content pushed off
 * a phone screen.
 *
 * Run `npm run build` first. The overflow part needs Playwright (see
 * interactions.test.js); without it only the SEO part runs.
 *
 * NEGATIVE CONTROL: MOLIQUE_TEST_SITE=<dir> checks another build.
 * npm run test:site
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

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

const framed = pages.filter(({ file }) => markup.get(file).includes('class="site-doc-layout'));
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

/* ---------- overflow on phones ---------- */

let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {
  console.log('SKIP  overflow: Playwright is not installed');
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
const worker = async () => {
  for (let job = queue.shift(); job; job = queue.shift()) {
    const context = await browser.newContext({ viewport: { width: job.width, height: 800 } });
    await context.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
    const page = await context.newPage();
    try {
      await page.goto(`http://127.0.0.1:${server.address().port}/${job.file}`, { waitUntil: 'load' });
      await page.waitForTimeout(150);
      const found = await page.evaluate(measure);
      if (found) wide.push(`${job.file} @${job.width}: ${found}`);
    } catch (error) {
      wide.push(`${job.file} @${job.width}: not measured - ${error.message.split('\n')[0]}`);
    }
    await context.close();
  }
};
await Promise.all(Array.from({ length: 12 }, worker));
check(`${total} views at 360 and 390 px: nothing sticks out of the screen`, wide.sort());

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
await Promise.race([browser.close(), new Promise((resolve) => setTimeout(resolve, 3000))]);
process.exit(failed ? 1 : 0);

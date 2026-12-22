/**
 * molique.dev - the pictures a link shows on Facebook, LinkedIn or in a messenger.
 *
 * Writes site/share-pl.png, share-en.png and share-de.png, 1200 x 630. The tags
 * that point at them are in src/partials/head.html (og:image).
 *
 * A picture is the built home page in that language, rearranged by STYLE below:
 * its own background, one of its headings and its panel, so it never drifts away
 * from how the site looks.
 *
 * Run by hand, after `npm run build`, when the look of the home page changes:
 *   node tools/make-share-images.mjs
 * then build again. Playwright is not a dependency of this repo: install it
 * anywhere and point NODE_PATH at that node_modules.
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, '_site');

const PAGES = { pl: 'index.html', en: 'index.en.html', de: 'index.de.html' };
/** The heading of the "code and its result" section says what molique is in one sentence. */
const HEADING = '.site-dark-head h2';
const SIZE = { width: 1200, height: 630 };
/** WhatsApp leaves out a picture that is much heavier. */
const MAX_KB = 300;

const STYLE = `
  *, *::before, *::after { animation: none !important; transition: none !important; }
  html { scrollbar-width: none; }
  body { overflow: hidden; }
  body > :not(main), main > :not(.site-hero, .site-show), .site-show-legend, .site-hero-side, .site-toasts { display: none !important; }
  .site-hero { position: fixed !important; inset: 0; }
  .site-hero-body { position: static !important; }
  .site-hero h1 {
    position: absolute; left: 64px; bottom: 56px; width: 500px;
    font-size: 62px !important; line-height: 1.06 !important; text-wrap: balance;
  }
  .site-layers i { left: 78% !important; top: 66% !important; }
  .share-logo { position: absolute; top: 56px; left: 64px; }
  .share-logo svg { display: block; width: auto; height: 50px; }
  .site-show { position: fixed !important; inset: 96px auto auto 610px; width: 860px !important; max-width: none !important; margin: 0 !important; padding: 0 !important; }
  .site-show-body { grid-template-columns: minmax(0, 1fr) !important; }
  .site-show-menu { display: none !important; }
  .site-show-main { padding: 32px 32px 0 !important; }
  .site-show-panel { height: 640px; }
`;

let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch (error) {
  console.error(`Playwright is not there (${error.code}). Install it anywhere and set NODE_PATH, see the top of this file.`);
  process.exit(1);
}
if (!fs.existsSync(path.join(site, PAGES.pl))) {
  console.error('No build in _site/. Run npm run build first.');
  process.exit(1);
}

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((request, response) => {
  const file = path.join(site, new URL(request.url, 'http://localhost').pathname);
  if (!file.startsWith(site) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return response.writeHead(404).end();
  response.writeHead(200, { 'content-type': `${TYPES[path.extname(file)] || 'application/octet-stream'}; charset=utf-8` });
  return fs.createReadStream(file).pipe(response);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

/** The white logo as markup: the one in the bar has a violet dot, which disappears on violet. */
const logo = fs.readFileSync(path.join(root, 'img', 'molique-logo-light.svg'), 'utf8')
  .replace(/<\?xml[^>]*>/, '')
  .replace('#4d4d4d', 'rgb(255 255 255 / 0.5)')
  .replace('#cbcbcb', '#fff')
  .replace('#5145e5', '#fff');

const browser = await chromium.launch();
let tooHeavy = false;
for (const [lang, file] of Object.entries(PAGES)) {
  const page = await browser.newPage({ viewport: SIZE, locale: lang, colorScheme: 'light' });
  await page.goto(`http://127.0.0.1:${server.address().port}/${file}`, { waitUntil: 'load' });
  await page.addStyleTag({ content: STYLE });
  const heading = await page.evaluate(({ markup, selector }) => {
    const text = document.querySelector(selector).textContent.trim();
    document.querySelector('.site-hero h1').textContent = text;
    // Without a chosen part nothing in the panel is outlined.
    document.querySelectorAll('[name="site-part"]').forEach((input) => { input.checked = false; });
    const box = document.createElement('div');
    box.className = 'share-logo';
    box.innerHTML = markup;
    document.querySelector('.site-hero').append(box);
    window.scrollTo(0, 0);
    return document.fonts.ready.then(() => text);
  }, { markup: logo, selector: HEADING });
  const target = path.join(root, 'site', `share-${lang}.png`);
  await page.screenshot({ path: target });
  await page.close();
  const kb = Math.round(fs.statSync(target).size / 1024);
  tooHeavy ||= kb > MAX_KB;
  console.log(`site/share-${lang}.png: ${kb} KB, "${heading}"`);
}
await browser.close();
server.close();

if (tooHeavy) {
  console.error(`A picture is heavier than ${MAX_KB} KB.`);
  process.exit(1);
}

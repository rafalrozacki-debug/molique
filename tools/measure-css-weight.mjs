/**
 * molique.dev - how much the CSS weighs, before and after PurgeCSS.
 *
 * Writes tools/css-weight.data.json, the only source of these numbers for the
 * pages (home, docs-purgecss, download) as {{ __cssWeight.core }} and so on.
 * The three READMEs and llms.txt go out as they are, so there the numbers are
 * typed in: `npm run test:site` compares them with this file.
 *
 * Run by hand, after `npm run build`, when test:site says the numbers are old:
 *   node tools/measure-css-weight.mjs
 * PurgeCSS is not a dependency of this repo. Install it anywhere and point
 * NODE_PATH at that node_modules, the same way as Playwright for the tests.
 *
 * WHAT IS MEASURED: the minified files from _site/css, in kilobytes of 1000
 * bytes, without gzip. The page is a small one: a navbar, a card and buttons.
 * The settings are those from docs-purgecss, the content is that page alone.
 * With the scripts of molique in `content` as well, PurgeCSS takes every word in
 * them for a class name and keeps more: that is `purgedWithScripts`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cssDir = path.join(root, '_site', 'css');
const target = path.join(root, 'tools', 'css-weight.data.json');

const PAGE = `
<nav class="navbar">
  <div class="navbar-container">
    <a class="navbar-brand" href="/">Logo</a>
    <div class="navbar-menu"><a class="navbar-item" href="/">Home</a></div>
  </div>
</nav>
<main class="container">
  <div class="card">
    <div class="card-header"><h3>Title</h3></div>
    <div class="card-body">
      <p>Text</p>
      <button class="btn btn-primary">Save</button>
      <button class="btn btn-outline-secondary btn-sm">Cancel</button>
    </div>
  </div>
</main>`;

const kb = (text) => Math.round(Buffer.byteLength(text) / 1000);
const read = (name) => fs.readFileSync(path.join(cssDir, `${name}.css`), 'utf8');

let PurgeCSS;
try {
  ({ PurgeCSS } = require('purgecss'));
} catch {
  console.error('measure-css-weight: PurgeCSS not found - install it outside the repo and set NODE_PATH');
  process.exit(1);
}
if (!fs.existsSync(cssDir)) {
  console.error('measure-css-weight: no _site/css - run npm run build first');
  process.exit(1);
}

const core = read('molique-style');
const { runtime } = require(path.join(root, 'purgecss.safelist.cjs'));

async function purged({ safelist, scripts = [] }) {
  const [result] = await new PurgeCSS().purge({
    content: [{ raw: PAGE, extension: 'html' }, ...scripts],
    css: [{ raw: core }],
    keyframes: true,
    variables: false,
    ...(safelist && { safelist }),
  });
  return kb(result.css);
}

const data = {
  version: require(path.join(root, 'package.json')).version,
  core: kb(core),
  admin: kb(read('molique-style-admin')),
  shop: kb(read('molique-style-shop')),
  blog: kb(read('molique-style-blog')),
  docs: kb(read('molique-style-docs')),
  purged: await purged({ safelist: runtime }),
  purgedNoSafelist: await purged({}),
  purgedWithScripts: await purged({ safelist: runtime, scripts: [path.join(root, 'js/**/*.js').replaceAll('\\', '/')] }),
};
data.saved = Math.round((1 - data.purged / data.core) * 100);

fs.writeFileSync(target, JSON.stringify(data, null, 2) + '\n');
console.log(data);

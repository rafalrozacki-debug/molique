/**
 * molique.dev - the Lighthouse scores of the home page.
 *
 * Writes tools/lighthouse.data.json, which tools/site-home.js draws as four
 * dials. A score there is the LOWEST of six runs: three languages, each on a
 * phone and on a computer, so nobody gets less than the page promises.
 *
 * Run by hand, after `npm run build`, before a release that touches the home page:
 *   node tools/measure-lighthouse.mjs
 * With names it only reads those pages out and writes nothing:
 *   node tools/measure-lighthouse.mjs components examples-tabs.en
 * Lighthouse is not a dependency of this repo. Install it anywhere and point
 * NODE_PATH at that node_modules. CHROME_PATH chooses the browser.
 *
 * The runs go one after another: two at a time take the processor from each other
 * and the performance score drops. Together about a minute.
 *
 * The page is served the way the hosting does it: compressed, under its pretty
 * address and with the script of stats/, which `npm run build` leaves out. Without
 * that script the browser reports a 404 and "best practices" loses points.
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, '_site');
const target = path.join(root, 'tools', 'lighthouse.data.json');

const require = createRequire(import.meta.url);
const load = (name) => import(pathToFileURL(require.resolve(name)).href);
let lighthouse;
let desktopConfig;
let launch;
try {
  ({ default: lighthouse, desktopConfig } = await load('lighthouse'));
  ({ launch } = await load('chrome-launcher'));
} catch (error) {
  console.error(`Lighthouse is not there (${error.code}). Install it anywhere and set NODE_PATH, see the top of this file.`);
  process.exit(1);
}

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.woff2': 'font/woff2' };

const server = http.createServer((request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  if (pathname === '/stats/collect.php') return response.writeHead(204).end();
  const base = pathname === '/stats/molique-stats.js' ? root : site;
  const file = [pathname, `${pathname}.html`, `${pathname}index.html`]
    .map((name) => path.join(base, name))
    .find((name) => name.startsWith(base) && fs.existsSync(name) && fs.statSync(name).isFile());
  if (!file) return response.writeHead(404).end();
  const type = TYPES[path.extname(file)] || 'application/octet-stream';
  const packed = /text|json|svg|javascript/.test(type);
  response.writeHead(200, { 'content-type': `${type}; charset=utf-8`, 'cache-control': 'max-age=31536000', ...(packed && { 'content-encoding': 'gzip' }) });
  return response.end(packed ? zlib.gzipSync(fs.readFileSync(file)) : fs.readFileSync(file));
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

const asked = process.argv.slice(2);
const CATEGORIES = { performance: 'performance', accessibility: 'accessibility', bestPractices: 'best-practices', seo: 'seo' };
const scores = Object.fromEntries(Object.keys(CATEGORIES).map((key) => [key, 100]));
let version = '';

const chrome = await launch({ chromeFlags: ['--headless=new'] });
try {
  for (const page of asked.length ? asked : ['', 'index.en', 'index.de']) {
    for (const [device, config] of [['phone', undefined], ['computer', desktopConfig]]) {
      const url = `http://127.0.0.1:${server.address().port}/${page}`;
      const { lhr } = await lighthouse(url, { port: chrome.port, onlyCategories: Object.values(CATEGORIES), logLevel: 'silent' }, config);
      if (lhr.runtimeError) throw new Error(lhr.runtimeError.message);
      version = lhr.lighthouseVersion;
      const run = Object.entries(CATEGORIES).map(([key, id]) => {
        const score = Math.round(lhr.categories[id].score * 100);
        scores[key] = Math.min(scores[key], score);
        return `${id} ${score}`;
      });
      console.log(`${page || 'index'}, ${device}: ${run.join(', ')}, LCP ${lhr.audits['largest-contentful-paint'].displayValue}`);
      for (const id of Object.values(CATEGORIES)) {
        for (const ref of lhr.categories[id].auditRefs) {
          const audit = lhr.audits[ref.id];
          if (ref.weight && audit.score !== null && audit.score < 0.9) console.log(`   ${audit.id}: ${audit.title}`);
        }
      }
    }
  }
} finally {
  chrome.kill();
  server.close();
}

if (asked.length) process.exit(0);

const data = {
  lighthouse: version.split('.')[0],
  version: JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version,
  measured: new Date().toISOString().slice(0, 10),
  ...scores,
};
fs.writeFileSync(target, `${JSON.stringify(data, null, 2)}\n`);
console.log(data);
process.exit(0);

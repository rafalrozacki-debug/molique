/**
 * molique - jeden kompletny arkusz dla wtyczki WordPress rozacki-molique
 *
 * Wtyczka-biblioteka rozacki-molique rejestruje JEDEN arkusz pod uchwytem
 * 'rozacki-molique' (plik wgrywany w jej panelu trafia do
 * uploads/rozacki-molique/molique-active.css). Repo buduje natomiast osobne
 * bundle: rdzeń (molique-style.css) i moduły (admin, shop, blog...). Ten
 * skrypt skleja rdzeń ze WSZYSTKIMI modułami w jeden plik, kompilując prosto
 * ze źródeł SCSS - nie zależy więc od tego, czy css/*.css są aktualne.
 *
 * Moduły wykrywa sam: każdy css/scss/molique-style-<nazwa>.scss poza listą
 * EXCLUDED. Z jego bloku `@layer modules { ... }` bierze linie
 * `@include meta.load-css(...)` i wstawia je do warstwy modules rdzenia,
 * w tej samej kolejności warstw co przy osobnych plikach. Plik wejściowy
 * o innym kształcie przerywa build, zamiast zostać po cichu pominięty.
 *
 * Wynik (katalog build/ jest w .gitignore, nie trafia do _site/ ani ZIP-ów):
 *   build/rozacki-molique/molique-complete.css      czytelny
 *   build/rozacki-molique/molique-complete.min.css  do wgrania we wtyczce
 *
 * Uruchom:  npm run build:rozacki-molique   (odpala się też w postbuild)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as sass from 'sass';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const scssDir = path.join(root, 'css', 'scss');
const outDir = path.join(root, 'build', 'rozacki-molique');

// molique-style-docs.scss to wygląd samej strony molique.dev (docs, edytor
// motywu) - w projektach klienckich nie ma czego stylować.
const EXCLUDED = new Set(['docs']);

const CORE_ENTRY = 'molique-style.scss';
const MODULES_BLOCK = /@layer modules\s*\{[^{}]*\}/g;
const LOAD_CSS_LINE = /@include\s+meta\.load-css\(\s*["'][^"']+["']\s*\)\s*;/g;

function fail(message) {
  console.error('build-rozacki-molique: ' + message);
  process.exit(1);
}

function readEntry(fileName) {
  return fs.readFileSync(path.join(scssDir, fileName), 'utf8');
}

function findModuleEntries() {
  return fs.readdirSync(scssDir)
    .map((fileName) => {
      const match = /^molique-style-(.+)\.scss$/.exec(fileName);
      return match ? { name: match[1], fileName } : null;
    })
    .filter((entry) => entry && !EXCLUDED.has(entry.name))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function extractModuleIncludes(entry) {
  const blocks = readEntry(entry.fileName).match(MODULES_BLOCK) || [];
  if (blocks.length !== 1) {
    fail(`${entry.fileName}: oczekiwany dokładnie jeden blok "@layer modules { ... }", znaleziono ${blocks.length}.`);
  }
  const includes = blocks[0].match(LOAD_CSS_LINE) || [];
  if (includes.length === 0) {
    fail(`${entry.fileName}: blok "@layer modules" nie zawiera żadnego "@include meta.load-css(...)".`);
  }
  return includes;
}

function buildSource(version, modules) {
  const core = readEntry(CORE_ENTRY);
  const blocks = core.match(MODULES_BLOCK) || [];
  if (blocks.length !== 1) {
    fail(`${CORE_ENTRY}: oczekiwany dokładnie jeden blok "@layer modules { ... }", znaleziono ${blocks.length}.`);
  }

  const body = modules
    .map((module) => `  // ${module.fileName}\n` + module.includes.map((line) => '  ' + line).join('\n'))
    .join('\n');
  const banner = `/*! molique ${version} | rozacki-molique: rdzeń + moduły ${modules.map((m) => m.name).join(', ')} | Apache-2.0 */`;

  return core
    .replace(MODULES_BLOCK, `@layer modules {\n${body}\n}`)
    .replace(/^(@use[^\n]*\n)/m, `$1\n${banner}\n`);
}

function compile(source, style) {
  // URL wirtualnego pliku w css/scss/ - względne load-css("root") itd.
  // rozwiązują się tak samo jak w molique-style.scss.
  const result = sass.compileString(source, {
    url: pathToFileURL(path.join(scssDir, 'molique-rozacki-complete.scss')),
    loadPaths: [scssDir],
    style,
    // Odpowiednik --quiet z minify-css.js i build-packages.ps1: ostrzeżenia
    // o przestarzałej składni Sassa dotyczą źródeł, nie tego sklejenia.
    logger: sass.Logger.silent,
  });
  if (!result.css.includes('@layer')) {
    fail('wynik nie zawiera @layer - wtyczka rozacki-molique odrzuci taki plik.');
  }
  return result.css + '\n';
}

const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
const modules = findModuleEntries().map((entry) => ({ ...entry, includes: extractModuleIncludes(entry) }));
const source = buildSource(version, modules);

fs.mkdirSync(outDir, { recursive: true });
const outputs = [
  ['molique-complete.css', compile(source, 'expanded')],
  ['molique-complete.min.css', compile(source, 'compressed')],
];
for (const [fileName, css] of outputs) {
  fs.writeFileSync(path.join(outDir, fileName), css);
  const kb = (Buffer.byteLength(css) / 1024).toFixed(1);
  console.log(`build-rozacki-molique: build/rozacki-molique/${fileName} (${kb} KB)`);
}
console.log(`build-rozacki-molique: molique ${version}, moduły: ${modules.map((m) => m.name).join(', ')}`);

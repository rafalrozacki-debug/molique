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
 * Z katalogiem wtyczki (--plugin=<katalog> albo zmienna środowiskowa
 * ROZACKI_MOLIQUE_PLUGIN_DIR) skrypt odświeża w niej też pliki pochodzące
 * z frameworka i pakuje ją do ZIP-a gotowego do wgrania na stronę:
 *   assets/css/molique-bundled.css   kopia wbudowana (= molique-complete.min.css)
 *   assets/fonts/*.woff2             Poppins, na które wskazuje "../fonts/"
 *   assets/js/molique-char-count.js  moduł licznika znaków, 1:1 z js/modules/
 *   build/rozacki-molique/rozacki-molique-<wersja wtyczki>.zip
 *
 * Uruchom:  npm run build:rozacki-molique   (odpala się też w postbuild)
 *           npm run build:rozacki-molique -- --plugin=C:/xampp/htdocs/<strona>/wp-content/plugins/rozacki-molique
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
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

/* ---------- Opcjonalnie: odświeżenie wtyczki i ZIP ---------- */

function pluginDirFromArgs() {
  const arg = process.argv.slice(2).find((a) => a.startsWith('--plugin='));
  const dir = arg ? arg.slice('--plugin='.length) : process.env.ROZACKI_MOLIQUE_PLUGIN_DIR;
  return dir ? path.resolve(dir) : null;
}

function copyInto(pluginDir, rel, from) {
  const target = path.join(pluginDir, rel);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(from, target);
}

function syncPlugin(pluginDir) {
  const mainFile = path.join(pluginDir, 'rozacki-molique.php');
  if (!fs.existsSync(mainFile)) {
    fail(`${pluginDir} nie wygląda na wtyczkę rozacki-molique (brak rozacki-molique.php).`);
  }

  copyInto(pluginDir, 'assets/css/molique-bundled.css', path.join(outDir, 'molique-complete.min.css'));
  copyInto(pluginDir, 'assets/js/molique-char-count.js', path.join(root, 'js', 'modules', 'molique-char-count.js'));
  const fonts = fs.readdirSync(path.join(root, 'fonts')).filter((name) => name.endsWith('.woff2'));
  for (const name of fonts) {
    copyInto(pluginDir, path.join('assets', 'fonts', name), path.join(root, 'fonts', name));
  }

  const pluginVersion = (/^\s*\*\s*Version:\s*(\S+)/m.exec(fs.readFileSync(mainFile, 'utf8')) || [])[1] || 'dev';
  const zip = path.join(outDir, `rozacki-molique-${pluginVersion}.zip`);
  fs.rmSync(zip, { force: true });
  // tar.exe z Windows (bsdtar), NIE Compress-Archive: PowerShell 5.1 zapisuje
  // ścieżki w ZIP-ie z backslashami, a WordPress na Linuksie rozpakowuje je
  // jako pliki o nazwach "rozacki-molique\assets\..." zamiast folderów.
  // -C rodzic + nazwa katalogu: w ZIP-ie leży folder rozacki-molique/,
  // tak jak oczekuje "Wgraj wtyczkę".
  const tarExe = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe');
  execFileSync(tarExe, ['-a', '-c', '-f', zip, '-C', path.dirname(pluginDir), path.basename(pluginDir)], { stdio: 'inherit' });

  console.log(`build-rozacki-molique: wtyczka ${pluginVersion} odświeżona (${fonts.length} fontów), ZIP: build/rozacki-molique/${path.basename(zip)}`);
}

const pluginDir = pluginDirFromArgs();
if (pluginDir) {
  syncPlugin(pluginDir);
}

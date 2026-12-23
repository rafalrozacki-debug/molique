/**
 * molique-jit - words that every JavaScript object already has
 *
 * "constructor", "toString" and friends turn up in any scanned file with an
 * inline script. Until 0.2.13 the class dictionaries were read without an own-
 * property check, so such a word "matched" and the build died with "function
 * is not iterable", leaving no CSS at all.
 *
 * Needs the compiled package (tools/jit/package/dist).
 * Run:  npm run test:jit-lookup
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build } from '../package/dist/index.js';

async function buildFrom(html) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'molique-jit-'));
  try {
    fs.writeFileSync(path.join(cwd, 'index.html'), html);
    return await build({ content: ['*.html'], cwd, outFile: path.join(cwd, 'out.css') });
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
}

const MARKUP = '<div class="card p-3"></div>';

test('every Object.prototype name is an ordinary word', async () => {
  const plain = await buildFrom(MARKUP);
  const names = Object.getOwnPropertyNames(Object.prototype);
  assert.ok(names.includes('constructor'));
  const withNames = await buildFrom(MARKUP + '<script>' + names.join(' ') + '</script>');

  assert.equal(withNames.css, plain.css);
  assert.deepEqual(withNames.matchedComponents, plain.matchedComponents);
});

test('real classes still match', async () => {
  const { matchedUtilityClasses, matchedComponents } = await buildFrom(MARKUP);
  assert.ok(matchedUtilityClasses.includes('p-3'));
  assert.ok(matchedComponents.includes('cards'));
});

// A class rule can sit in several modules: ".btn" has more of them in the
// input groups than some modules have in total. Counting occurrences alone
// gave ".btn" to "form-groups", and since our own scripts use buttons, every
// project got the input groups too: 6 KB nobody asked for (until 0.2.17).
test('a class brings the module it is named after', async () => {
  const components = async (html) => (await buildFrom(html)).matchedComponents;
  const button = await components('<a class="btn">Go</a>');
  assert.ok(button.includes('buttons'));
  assert.ok(!button.includes('form-groups'));
});

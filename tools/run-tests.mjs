/**
 * molique - runs every "test:*" script from package.json
 *
 * The list is read from package.json, so a new test joins by getting its
 * script, and nothing has to be repeated here. The suites are independent of
 * each other and run a few at a time: one after another they take several
 * minutes.
 *
 * A suite that could not run (no Playwright on this machine) exits with 0 and
 * prints a SKIP line. That is not a pass, so the summary lists it separately.
 *
 * Run with:  npm test                     everything
 *            npm test -- toast modal      suites with "toast" or "modal" in the name
 *            npm test -- --jobs=2         fewer at a time
 *
 * "test:site" checks the built site, so run "npm run build" first.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { scripts } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

const args = process.argv.slice(2);
const jobsArg = args.find((arg) => arg.startsWith('--jobs='));
const wanted = args.filter((arg) => !arg.startsWith('--'));
const unknown = args.filter((arg) => arg.startsWith('--') && arg !== jobsArg);
// Most suites start a whole browser. More than six of them at once slows every
// one down, and timing checks begin to fail for that reason alone.
const jobs = jobsArg ? Number(jobsArg.slice('--jobs='.length)) : Math.min(6, Math.max(1, Math.floor(os.cpus().length / 2)));
const LIMIT_MS = 10 * 60 * 1000;

if (unknown.length || !Number.isInteger(jobs) || jobs < 1) {
  console.error(`Unknown option: ${unknown.join(' ') || jobsArg}. Use: npm test -- [names] [--jobs=N]`);
  process.exit(1);
}

// The two longest go first, otherwise everything else waits for them at the end.
const SLOW = ['test:icon-catalog', 'test:site'];
const names = Object.keys(scripts)
  .filter((name) => name.startsWith('test:') && (!wanted.length || wanted.some((word) => name.includes(word))))
  .sort((a, b) => SLOW.includes(b) - SLOW.includes(a));

if (!names.length) {
  console.error(`No test matches: ${wanted.join(', ')}`);
  process.exit(1);
}

/** Stops the suite with everything it started: a browser outlives its parent on Windows. */
function stop(child) {
  if (process.platform === 'win32') spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore' });
  else child.kill('SIGKILL');
}

function run(name) {
  return new Promise((resolve) => {
    const started = Date.now();
    // Through the shell, because a script may be two commands joined with &&.
    const child = spawn(scripts[name], { cwd: root, shell: true });
    let output = '';
    let timedOut = false;
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });
    const timer = setTimeout(() => { timedOut = true; stop(child); }, LIMIT_MS);
    child.on('close', (code) => {
      clearTimeout(timer);
      if (timedOut) output += `\nStopped after ${LIMIT_MS / 60000} minutes.`;
      const failed = timedOut || code !== 0;
      const skipped = !failed && /^\s*SKIP\b/m.test(output);
      resolve({ name, output, state: failed ? 'FAIL' : skipped ? 'SKIP' : 'ok', seconds: (Date.now() - started) / 1000 });
    });
  });
}

const started = Date.now();
const queue = [...names];
const results = [];
await Promise.all(Array.from({ length: Math.min(jobs, names.length) }, async () => {
  while (queue.length) {
    const result = await run(queue.shift());
    results.push(result);
    console.log(`${result.state.padEnd(4)}  ${result.name.slice('test:'.length).padEnd(20)} ${result.seconds.toFixed(1)} s`);
  }
}));

const failed = results.filter((result) => result.state === 'FAIL');
const skipped = results.filter((result) => result.state === 'SKIP');

for (const { name, output } of failed) {
  const lines = output.trim().split(/\r?\n/);
  const wrong = lines.filter((line) => /^\s*(FAIL|not ok|✖)/.test(line));
  console.log(`\n----- ${name}\n${(wrong.length ? wrong : lines).slice(-30).join('\n')}\nAll of it: npm run ${name}`);
}

console.log(`\n${results.length} suites in ${((Date.now() - started) / 1000).toFixed(0)} s: ` +
  `${results.length - failed.length - skipped.length} passed, ${failed.length} failed, ${skipped.length} skipped in whole or in part`);
if (skipped.length) {
  console.log(`Skipped: ${skipped.map((result) => result.name.slice('test:'.length)).join(', ')}. ` +
    'These need Playwright: npm i --no-save playwright, or NODE_PATH to a folder that has it.');
}
process.exitCode = failed.length ? 1 : 0;

/**
 * molique.dev - the parts of the home page that are counted, not written:
 *
 *   <ul class="site-groups"></ul>      a tile for every component group, with the
 *                                      number of components, from tools/site-nav.data.js
 *   <div class="site-weight"></div>    a square per kilobyte of CSS, filled for
 *                                      what is left after PurgeCSS, from
 *                                      tools/css-weight.data.json
 *   <ul class="site-dials"></ul>       a dial for every Lighthouse score, a line per
 *                                      point, from tools/lighthouse.data.json
 *   <fieldset class="site-swatches">   the main colors to choose from
 *   <pre class="site-root-code"></pre> what to paste into a project for each of them
 *
 * The page writes them empty, in all three languages. A new group without a
 * drawing and a note below FAILS THE BUILD. The colors are set by
 * site/molique-site.css (section 9), so they stand there too: test:site compares.
 */

import fs from 'node:fs';
import { COMPONENTS, pageHref } from './site-nav.data.js';
import { thumb } from './site-component-index.js';
import { el, elements, escapeText, hasClass } from './site-doc-tree.js';

export const CSS_WEIGHT = JSON.parse(fs.readFileSync(new URL('./css-weight.data.json', import.meta.url), 'utf8'));

/** drawing: the component whose drawing stands for the group. plane: on the brand color. */
const GROUPS = {
  layout: {
    drawing: 'examples-layout',
    note: { pl: 'Grid, hero, typografia, oś czasu', en: 'Grid, hero, typography, timeline', de: 'Grid, Hero, Typografie, Zeitachse' },
  },
  navigation: {
    drawing: 'docs-command-palette',
    plane: true,
    note: { pl: 'Navbar, zakładki, paleta poleceń', en: 'Navbar, tabs, command palette', de: 'Navbar, Tabs, Befehlspalette' },
  },
  cards: {
    drawing: 'examples-pricing-tables',
    note: { pl: 'Przyciski, alerty, cenniki', en: 'Buttons, alerts, pricing', de: 'Buttons, Alerts, Preistabellen' },
  },
  data: {
    drawing: 'examples-charts-basic',
    note: { pl: 'Tabele, wykresy, lejki, KPI', en: 'Tables, charts, funnels, KPIs', de: 'Tabellen, Diagramme, Funnels, KPIs' },
  },
  forms: {
    drawing: 'examples-switches',
    note: { pl: 'Pola, przełączniki, upload', en: 'Fields, switches, upload', de: 'Felder, Schalter, Upload' },
  },
  overlays: {
    drawing: 'examples-modals',
    note: { pl: 'Modale, toasty, tooltipy', en: 'Modals, toasts, tooltips', de: 'Modale, Toasts, Tooltips' },
  },
  motion: {
    drawing: 'examples-icon-anim',
    plane: true,
    note: { pl: 'Animowane ikony, karuzela, hover', en: 'Animated icons, carousel, hover', de: 'Animierte Icons, Karussell, Hover' },
  },
  modules: {
    drawing: 'examples-admin-layout',
    note: { pl: 'Panel admina, sklep, blog', en: 'Admin panel, shop, blog', de: 'Admin-Panel, Shop, Blog' },
  },
};

const known = Object.keys(GROUPS).sort().join();
if (known !== COMPONENTS.map(({ id }) => id).sort().join()) {
  throw new Error(`[site-home] GROUPS do not match the groups in tools/site-nav.data.js: ${known}`);
}

function groupTile({ id, title, items }, lang) {
  const { drawing, plane, note } = GROUPS[id];
  return el(
    'li',
    {},
    el(
      'a',
      { class: plane ? 'site-group site-group-plane' : 'site-group', href: `${pageHref('components', lang)}#${id}` },
      thumb(drawing),
      el('strong', {}, escapeText(title[lang]), ' ', el('span', {}, String(items.length))),
      ' ',
      el('small', {}, escapeText(note[lang]))
    )
  );
}

/** Light theme. The one for the dark theme is in the sheet only. */
const COLORS = [
  { id: 'indigo', value: '#4F46E5', name: { pl: 'Indygo', en: 'Indigo', de: 'Indigo' } },
  { id: 'teal', value: '#0F766E', name: { pl: 'Morski', en: 'Teal', de: 'Petrol' } },
  { id: 'blue', value: '#1D4ED8', name: { pl: 'Niebieski', en: 'Blue', de: 'Blau' } },
  { id: 'pink', value: '#BE185D', name: { pl: 'Malinowy', en: 'Raspberry', de: 'Himbeere' } },
  { id: 'amber', value: '#9A4408', name: { pl: 'Bursztynowy', en: 'Amber', de: 'Bernstein' } },
];

function swatch({ id, value, name }, lang) {
  const input = { type: 'radio', name: 'site-color', value: id, ...(id === 'indigo' && { checked: '' }) };
  return el(
    'label',
    { class: 'site-swatch', style: `--swatch: ${value}` },
    { tag: 'input', attrs: input },
    el('span', { class: 'sr-only' }, escapeText(name[lang]))
  );
}

/** All three, because the framework cannot work out the other two on its own. */
function colorCode({ id, value }) {
  const channels = value.match(/[\dA-F]{2}/g).map((hex) => parseInt(hex, 16));
  const hover = '#' + channels.map((c) => Math.round(c * 0.88).toString(16).padStart(2, '0')).join('').toUpperCase();
  return el(
    'span',
    { 'data-color': id },
    '  --primary: ',
    el('mark', {}, value),
    `;\n  --primary-hover: ${hover};\n  --primary-rgb: ${channels.join(', ')};\n`
  );
}

const PER_ROW = 28;
const [STEP_X, STEP_Y] = [14, 17];

/** Whole rows, then the started one: the outline that holds the first `count` squares. */
function squares(count) {
  const [full, rest] = [Math.floor(count / PER_ROW) * STEP_Y, (count % PER_ROW) * STEP_X];
  return `M0 0H${PER_ROW * STEP_X}V${full}${rest ? `H${rest}V${full + STEP_Y}` : ''}H0z`;
}

const WEIGHT_LABEL = {
  pl: (all, left) => `${all} kratek, z tego ${left} wypełnione`,
  en: (all, left) => `${all} squares, ${left} of them filled`,
  de: (all, left) => `${all} Kästchen, davon ${left} ausgefüllt`,
};

/** Two patterns instead of a path per square: 255 of them would weigh 7 KB. */
function weightDrawing(lang) {
  const { core, purged } = CSS_WEIGHT;
  const pattern = (id) =>
    el(
      'pattern',
      { id, width: STEP_X, height: STEP_Y, patternUnits: 'userSpaceOnUse' },
      el('rect', { class: id, x: '1', y: '1', width: STEP_X - 3, height: STEP_Y - 4 }, '')
    );
  return el(
    'svg',
    {
      viewBox: `0 0 ${PER_ROW * STEP_X - 1} ${Math.ceil(core / PER_ROW) * STEP_Y - 2}`,
      role: 'img',
      'aria-label': WEIGHT_LABEL[lang](core, purged),
    },
    el('defs', {}, pattern('site-weight-off'), pattern('site-weight-on')),
    el('path', { d: squares(core), fill: 'url(#site-weight-off)' }, ''),
    el('path', { class: 'site-weight-left', d: squares(purged) }, ''),
    el('path', { d: squares(purged), fill: 'url(#site-weight-on)' }, '')
  );
}

const SCORES = JSON.parse(fs.readFileSync(new URL('./lighthouse.data.json', import.meta.url), 'utf8'));
const SCORE_NAMES = {
  performance: { pl: 'Wydajność', en: 'Performance', de: 'Leistung' },
  accessibility: { pl: 'Dostępność', en: 'Accessibility', de: 'Barrierefreiheit' },
  bestPractices: { pl: 'Dobre praktyki', en: 'Best practices', de: 'Best Practices' },
  seo: { pl: 'SEO', en: 'SEO', de: 'SEO' },
};
if (Object.keys(SCORE_NAMES).some((key) => SCORES[key] !== 100)) {
  throw new Error('[site-home] The heading on the home page promises 100 four times, but tools/lighthouse.data.json has less. Find the cause or change the heading in src/index*.html and this check.');
}

/** The arc over the first `points` of a hundred, from the top. Two halves, because one arc cannot be a whole circle. */
function dialArc(points) {
  const at = (share) => {
    const angle = (points / 100) * share * 2 * Math.PI;
    return `${(100 + 88 * Math.sin(angle)).toFixed(2)} ${(100 - 88 * Math.cos(angle)).toFixed(2)}`;
  };
  return `M${at(0)}A88 88 0 0 1 ${at(0.5)}A88 88 0 0 1 ${at(1)}`;
}

/** A dial of a hundred lines, one for each point. The dashes are the lines, pathLength counts them. */
function scoreDial(key, lang) {
  const score = SCORES[key];
  return el(
    'li',
    { style: `--site-score: ${score}` },
    el(
      'svg',
      { viewBox: '0 0 200 200', 'aria-hidden': 'true' },
      el('path', { class: 'site-dial-off', d: dialArc(100), pathLength: '100' }, '')
    ),
    // A drawing of its own: the animation uncovers it line by line with a mask.
    el(
      'svg',
      { class: 'site-dial-lit', viewBox: '0 0 200 200', 'aria-hidden': 'true' },
      el('path', { class: 'site-dial-on', d: dialArc(score), pathLength: score }, '')
    ),
    el('strong', {}, String(score)),
    ' ',
    el('span', {}, escapeText(SCORE_NAMES[key][lang]))
  );
}

/** "22 grudnia 2026", as the reader writes it. */
const measuredOn = (lang) => new Date(SCORES.measured).toLocaleDateString(lang === 'en' ? 'en-GB' : lang, { dateStyle: 'long', timeZone: 'UTC' });
export const LIGHTHOUSE = { version: SCORES.lighthouse, measuredOn };

export function addHomeParts({ __page: page, __lang: lang }) {
  return (tree) => {
    if (page !== 'index') return tree;
    for (const node of [...elements(tree)]) {
      if (hasClass(node, 'site-groups')) node.content = COMPONENTS.map((group) => groupTile(group, lang));
      if (hasClass(node, 'site-weight')) node.content = [weightDrawing(lang)];
      if (hasClass(node, 'site-dials')) node.content = Object.keys(SCORE_NAMES).map((key) => scoreDial(key, lang));
      if (hasClass(node, 'site-swatches')) node.content = [...(node.content ?? []), ...COLORS.map((color) => swatch(color, lang))];
      if (hasClass(node, 'site-root-code')) node.content = [el('code', {}, ':root {\n', ...COLORS.map(colorCode), '}')];
    }
    return tree;
  };
}

/**
 * molique - konfigurator paczki CSS
 *
 * Czyta dist/chunks/manifest.json, renderuje wybór modułów i skleja zaznaczone
 * chunki po stronie klienta (Blob -> pobranie). Zero backendu.
 *
 * Dlaczego sklejanie w dowolnej kolejności jest bezpieczne: molique deklaruje
 * kolejność warstw z góry (@layer reset, base, …), więc o precedencji decyduje
 * ta deklaracja, a nie kolejność wklejenia bloków.
 */

const MANIFEST_URL = 'dist/chunks/manifest.json';
const CHUNK_DIR = 'dist/chunks/';

// Ten sam plik JS lada na stronie PL/EN/DE - komunikaty i etykiety czytaja
// jezyk z <html lang> (ten sam wzorzec co molique-lang-suggest.js). Etykiety
// i opisy POSZCZEGOLNYCH modulow (label/desc/cat) nie sa tlumaczone tutaj -
// przychodza juz przetlumaczone w manifest.json (labelEn/descEn/catEn, patrz
// tools/builder-i18n.data.js + gen-chunks.js), bo to jedyne miejsce, gdzie
// obie strony (generator manifestu i ten skrypt) widza te same dane.
const BUILDER_LANG = document.documentElement.lang;
const BUILDER_STRINGS = {
  done: {
    pl: (kb) => 'Gotowe - paczka pobrana (' + kb + ').',
    en: (kb) => 'Done - package downloaded (' + kb + ').',
    de: (kb) => 'Fertig - Paket heruntergeladen (' + kb + ').',
  },
  error: {
    pl: (msg) => 'Błąd: ' + msg,
    en: (msg) => 'Error: ' + msg,
    de: (msg) => 'Fehler: ' + msg,
  },
  toggleAll: { pl: 'Przełącz wszystkie', en: 'Toggle all', de: 'Alle umschalten' },
  cssHeader: {
    pl: (n, ids) => '/*! molique - paczka złożona konfiguratorem\n *  Moduły (' + n + '): ' + ids + '\n *  Kolejność warstw deklarowana niżej - nie usuwaj tej linii.\n */\n',
    en: (n, ids) => '/*! molique - package assembled with the configurator\n *  Modules (' + n + '): ' + ids + '\n *  Layer order is declared below - do not remove this line.\n */\n',
    de: (n, ids) => '/*! molique - mit dem Konfigurator zusammengestelltes Paket\n *  Module (' + n + '): ' + ids + '\n *  Layer-Reihenfolge wird unten deklariert - diese Zeile nicht entfernen.\n */\n',
  },
  requires: { pl: 'wymaga: ', en: 'requires: ', de: 'erfordert: ' },
  missing: {
    pl: (lack, users) => 'Brakuje: ' + lack + '. Potrzebne w: ' + users + '.',
    en: (lack, users) => 'Missing: ' + lack + '. Needed by: ' + users + '.',
    de: (lack, users) => 'Es fehlt: ' + lack + '. Benötigt von: ' + users + '.',
  },
  alwaysIncluded: { pl: 'zawsze w paczce', en: 'always included', de: 'immer enthalten' },
  optInNote: {
    pl: 'dodatkowy - poza presetem „Wszystko"',
    en: 'opt-in - outside the "Everything" preset',
    de: 'optional - außerhalb des Presets „Alles"',
  },
  fetchFailed: { pl: 'Nie udało się pobrać ', en: 'Failed to fetch ', de: 'Abruf fehlgeschlagen: ' },
  assembling: { pl: 'Składam…', en: 'Assembling…', de: 'Wird zusammengestellt…' },
  loadingModules: { pl: 'Pobieram listę modułów…', en: 'Fetching module list…', de: 'Modulliste wird geladen…' },
  manifestLoadFailedTitle: {
    pl: 'Nie udało się wczytać manifestu.',
    en: 'Failed to load the manifest.',
    de: 'Manifest konnte nicht geladen werden.',
  },
  manifestLoadFailedBody: {
    pl: 'Uruchom <code>npm run build</code> (generuje <code>dist/chunks/</code>). Szczegóły: ',
    en: 'Run <code>npm run build</code> (it generates <code>dist/chunks/</code>). Details: ',
    de: 'Führen Sie <code>npm run build</code> aus (erzeugt <code>dist/chunks/</code>). Details: ',
  },
};
const builderT = (key, ...args) => {
  const entry = BUILDER_STRINGS[key][BUILDER_LANG] || BUILDER_STRINGS[key].en;
  return typeof entry === 'function' ? entry(...args) : entry;
};

// label()/desc()/cat() czytaja odpowiednie pole z manifestu (patrz wyzej) -
// domyslnie polskie, na PL nie ma nic do wyboru.
const label = (c) => (BUILDER_LANG === 'en' ? c.labelEn : BUILDER_LANG === 'de' ? c.labelDe : c.label);
// Opisy wymieniaja znaczniki po nazwie (<details>, <dialog>), a trafiaja do innerHTML.
const desc = (c) => (BUILDER_LANG === 'en' ? c.descEn : BUILDER_LANG === 'de' ? c.descDe : c.desc).replaceAll('<', '&lt;');
const catOf = (c) => (BUILDER_LANG === 'en' ? c.catEn : BUILDER_LANG === 'de' ? c.catDe : c.cat);

const LAYER_DECL = /@layer\s+reset\s*,\s*base\s*,\s*layout\s*,\s*components\s*,\s*modules\s*,\s*utilities\s*;/g;

const PRESETS_I18N = {
  nano: {
    pl: { label: 'Nano', desc: 'Sam fundament: zmienne, reset, grid, przyciski.' },
    en: { label: 'Nano', desc: 'Just the foundation: variables, reset, grid, buttons.' },
    de: { label: 'Nano', desc: 'Nur das Fundament: Variablen, Reset, Grid, Buttons.' },
  },
  landing: {
    pl: { label: 'Landing page', desc: 'Strona ofertowa: nawigacja, hero, karty, cennik, formularz.' },
    en: { label: 'Landing page', desc: 'A marketing page: navigation, hero, cards, pricing, form.' },
    de: { label: 'Landing Page', desc: 'Eine Marketing-Seite: Navigation, Hero, Karten, Preise, Formular.' },
  },
  admin: {
    pl: { label: 'Panel admina', desc: 'Dashboard B2B: sidebar, tabele, formularze, modale, wykresy.' },
    en: { label: 'Admin panel', desc: 'B2B dashboard: sidebar, tables, forms, modals, charts.' },
    de: { label: 'Admin-Panel', desc: 'B2B-Dashboard: Sidebar, Tabellen, Formulare, Modale, Diagramme.' },
  },
  shop: {
    pl: { label: 'Sklep', desc: 'E-commerce: karty produktów, koszyk, oceny, galeria.' },
    en: { label: 'Shop', desc: 'E-commerce: product cards, cart, ratings, gallery.' },
    de: { label: 'Shop', desc: 'E-Commerce: Produktkarten, Warenkorb, Bewertungen, Galerie.' },
  },
};

const PRESETS = {
  nano: {
    ...PRESETS_I18N.nano[BUILDER_LANG] || PRESETS_I18N.nano.en,
    ids: ['root', 'fonts', 'base', 'a11y', 'grid', 'layout', 'buttons'],
  },
  landing: {
    ...PRESETS_I18N.landing[BUILDER_LANG] || PRESETS_I18N.landing.en,
    ids: ['root', 'fonts', 'base', 'a11y', 'grid', 'layout', 'buttons', 'utilities',
      'navbar', 'dropdown', 'hero', 'cards', 'accordion', 'pricing-table', 'pricing-list',
      'testimonials', 'form-base', 'form-groups', 'form-check', 'badges', 'alerts',
      'timeline', 'scroll-to-top'],
  },
  admin: {
    ...PRESETS_I18N.admin[BUILDER_LANG] || PRESETS_I18N.admin.en,
    ids: ['root', 'fonts', 'base', 'a11y', 'grid', 'layout', 'buttons', 'utilities',
      'navbar', 'dropdown', 'admin-nav', 'admin-sidebar', 'dashboard', 'tables',
      'data-rows', 'data-row-compact', 'form-base', 'form-groups', 'form-check',
      'form-switch', 'form-select-search', 'modal', 'modal-confirm', 'toasts',
      'badges', 'status-dots', 'tooltips', 'tabs', 'charts', 'stepper', 'progress'],
  },
  shop: {
    ...PRESETS_I18N.shop[BUILDER_LANG] || PRESETS_I18N.shop.en,
    ids: ['root', 'fonts', 'base', 'a11y', 'grid', 'layout', 'buttons', 'utilities',
      'navbar', 'mega-menu', 'dropdown', 'cards', 'badges', 'alerts', 'toasts',
      'form-base', 'form-groups', 'form-check', 'modal', 'lightbox', 'carousel',
      'tabs', 'accordion', 'pricing-table', 'stock-bar', 'breadcrumbs', 'pagination'],
  },
};

let manifest = null;
let selected = new Set();

const $ = (sel) => document.querySelector(sel);
const kb = (n) => (n / 1024).toLocaleString(BUILDER_LANG, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' KB';

/** Zaznaczenie, które daje zestaw. "Wszystko" nie ma listy: to każdy moduł poza optIn, które są ciężkie i rzadko potrzebne. */
const presetIds = (name) => withDeps(PRESETS[name]?.ids ?? manifest.chunks.filter((c) => !c.optIn).map((c) => c.id));

/* ---------- Zależności ---------- */

// Domknięcie tranzytywne: zaznaczenie modułu dociąga to, czego on potrzebuje.
function withDeps(ids) {
  const out = new Set(ids);
  let changed = true;
  while (changed) {
    changed = false;
    for (const id of [...out]) {
      const c = manifest.chunks.find((x) => x.id === id);
      if (!c) continue;
      for (const d of c.deps) {
        if (!out.has(d)) {
          out.add(d);
          changed = true;
        }
      }
    }
  }
  for (const c of manifest.chunks) if (c.mandatory) out.add(c.id);
  return out;
}

/** Odznaczyć wolno wszystko, więc paczka może stracić coś, na czym stoi inny jej moduł. */
function findMissing() {
  const users = manifest.chunks.filter((c) => selected.has(c.id) && c.deps.some((d) => !selected.has(d)));
  const lack = manifest.chunks.filter((c) => !selected.has(c.id) && users.some((u) => u.deps.includes(c.id)));
  return { users, lack };
}

/* ---------- Render ---------- */

// Lista budowana JEDEN RAZ. Przebudowywanie jej przy każdym kliknięciu
// (innerHTML) gubiło pozycję przewijania i fokus - wyglądało to, jakby sekcja
// się zwijała. Zmiany stanu nanosi syncUI(), które tylko odświeża checkboxy.
function renderOnce() {
  const cats = {};
  // Grupujemy po PRZETLUMACZONEJ nazwie kategorii - dwie kategorie z tym samym
  // polskim "cat" maja to samo catEn/catDe, wiec grupowanie zostaje spojne.
  for (const c of manifest.chunks) {
    const cat = catOf(c);
    (cats[cat] = cats[cat] || []).push(c);
  }

  $('#builder-list').innerHTML = Object.entries(cats)
    .map(([cat, items]) => `
      <section class="site-build-group">
        <div>
          <h2>${cat}</h2>
          <button type="button" class="site-build-all" data-cat="${items[0].cat}" aria-label="${builderT('toggleAll')}: ${cat}">${builderT('toggleAll')}</button>
        </div>
        <ul>${items.map(itemHtml).join('')}</ul>
      </section>`)
    .join('');

  syncUI();
}

// Klikalny jest TYLKO checkbox z etykietą modułu. Opis i lista zależności
// leżą poza <label>, żeby dało się je przeczytać (i zaznaczyć myszą) bez
// przypadkowego przełączania modułu.
function itemHtml(c) {
  const notes = [
    desc(c),
    c.deps.length && builderT('requires') + manifest.chunks.filter((d) => c.deps.includes(d.id)).map(label).join(', '),
    c.mandatory ? builderT('alwaysIncluded') : c.optIn && builderT('optInNote'),
  ].filter(Boolean);
  return `
    <li class="site-module">
      <label>
        <input type="checkbox" class="form-check-input" data-id="${c.id}" ${c.mandatory ? 'disabled' : ''} />
        ${label(c)}
        <span>${kb(c.gzip)}</span>
      </label>
      ${notes.map((note) => `<p>${note}</p>`).join('')}
    </li>`;
}

// Nanosi aktualny stan na istniejący DOM - bez przebudowy listy.
function syncUI() {
  for (const box of document.querySelectorAll('#builder-list input[data-id]')) box.checked = selected.has(box.dataset.id);
  const same = (ids) => ids.size === selected.size && [...ids].every((id) => selected.has(id));
  for (const btn of document.querySelectorAll('[data-preset]')) btn.setAttribute('aria-pressed', String(same(presetIds(btn.dataset.preset))));
  updateSummary();
}

function updateSummary() {
  const chosen = manifest.chunks.filter((c) => selected.has(c.id));
  $('#sum-count').textContent = chosen.length + ' / ' + manifest.chunks.length;
  $('#btn-download').disabled = chosen.length === 0;

  const { users, lack } = findMissing();
  const names = (modules) => modules.map(label).join(', ');
  $('#sum-missing').textContent = lack.length ? builderT('missing', names(lack), names(users)) : '';
  $('#btn-missing').hidden = !lack.length;

  moveWeight({ gzip: sum(chosen, 'gzip'), bytes: sum(chosen, 'bytes') });
}

/* ---------- Waga: liczby i rysunek dochodzą do nowej wartości ---------- */

const sum = (modules, key) => modules.reduce((total, c) => total + c[key], 0);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let shown = null; // to, co widać teraz, także w połowie ruchu
let frame = 0;

function showWeight(weight) {
  shown = weight;
  $('#sum-gzip').textContent = kb(weight.gzip);
  $('#sum-size').textContent = kb(weight.bytes);
  $('#sum-saved').textContent = Math.round((1 - weight.gzip / sum(manifest.chunks, 'gzip')) * 100) + '%';
  drawWeight(weight.bytes, sum(manifest.chunks, 'bytes'));
}

// Kolejny klik zaczyna od tego, co akurat widać, więc szybkie klikanie nie szarpie.
function moveWeight(target) {
  cancelAnimationFrame(frame);
  const from = shown;
  if (!from || from.gzip === target.gzip) return showWeight(target);
  showChange(target.gzip - from.gzip);
  if (calm.matches) return showWeight(target);
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(Math.max(now - start, 0) / 450, 1);
    const at = (key) => from[key] + (target[key] - from[key]) * (1 - (1 - t) ** 3);
    showWeight(t === 1 ? target : { gzip: at('gzip'), bytes: at('bytes') });
    if (t < 1) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
}

/** Obok liczby na chwilę staje różnica: na telefonie lista zasłania rysunek, a 0,3 KB łatwo przeoczyć. */
function showChange(diff) {
  const el = $('#sum-change');
  el.textContent = (diff > 0 ? '+' : '−') + kb(Math.abs(diff));
  el.getAnimations().forEach((animation) => animation.cancel());
  const rise = calm.matches ? '0 0' : diff > 0 ? '0 8px' : '0 -8px';
  el.animate(
    [{ opacity: 0, translate: rise }, { opacity: 1, translate: '0 0', offset: 0.12 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }],
    { duration: 1800, easing: 'ease-out' }
  );
}

/* ---------- Rysunek wagi: kratka na każdy kilobajt pliku ---------- */

const PER_ROW = 24;
const STEP = 12;

/** Obrys pierwszych `count` kratek: pełne rzędy i zaczęty rząd pod nimi. */
function squares(count) {
  const [full, rest] = [Math.floor(count / PER_ROW) * STEP, (count % PER_ROW) * STEP];
  return `M0 0H${PER_ROW * STEP}V${full}${rest ? `H${rest}V${full + STEP}` : ''}H0z`;
}

function drawWeight(bytes, allBytes) {
  const svg = $('#sum-drawing');
  const [count, all] = [bytes, allBytes].map((n) => Math.round(n / 1024));
  if (!svg.firstElementChild) {
    const pattern = (id) =>
      `<pattern id="${id}" width="${STEP}" height="${STEP}" patternUnits="userSpaceOnUse"><rect class="${id}" x="1" y="1" width="${STEP - 3}" height="${STEP - 3}"></rect></pattern>`;
    svg.setAttribute('viewBox', `0 0 ${PER_ROW * STEP - 1} ${Math.ceil(all / PER_ROW) * STEP}`);
    svg.innerHTML = `<defs>${pattern('site-weight-off')}${pattern('site-build-on')}</defs>
      <path d="${squares(all)}" fill="url(#site-weight-off)"></path><path fill="url(#site-build-on)"></path>`;
  }
  svg.lastElementChild.setAttribute('d', count ? squares(count) : '');
}

/* ---------- Sklejanie ---------- */

async function buildCss() {
  const chosen = manifest.chunks.filter((c) => selected.has(c.id));
  // Kolejność warstw z manifestu, a w obrębie warstwy - kolejność z manifestu.
  const order = manifest.layerOrder;
  chosen.sort((a, b) => order.indexOf(a.layer) - order.indexOf(b.layer));

  const texts = await Promise.all(
    chosen.map((c) => fetch(CHUNK_DIR + c.file).then((r) => {
      if (!r.ok) throw new Error(builderT('fetchFailed') + c.file);
      return r.text();
    }))
  );

  const bodies = texts.map((t) =>
    t
      .replace(/^﻿/, '')   // BOM - w środku sklejonego pliku to śmieć
      .replace(LAYER_DECL, '')  // deklaracja warstw zostaje TYLKO raz, na górze
      .trim()
  );

  const header = builderT('cssHeader', chosen.length, chosen.map((c) => c.id).join(', '));

  return header + '@layer ' + order.join(', ') + ';\n' + bodies.join('\n');
}

/* ---------- Zdarzenia ---------- */

function bind() {
  // Delegacja: lista jest przerysowywana, więc nasłuch na kontenerze.
  $('#builder-list').addEventListener('change', (e) => {
    const box = e.target.closest('input[data-id]');
    if (!box) return;
    if (box.checked) selected = withDeps([...selected, box.dataset.id]);
    else selected.delete(box.dataset.id);
    syncUI();
  });

  $('#builder-list').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-cat]');
    if (!btn) return;
    // optIn pomijamy tak samo jak w presecie "Wszystko" - moduł dodatkowy ma
    // wejść do paczki wyłącznie przez świadome kliknięcie w jego checkbox.
    const ids = manifest.chunks
      .filter((c) => c.cat === btn.dataset.cat && !c.mandatory && !c.optIn)
      .map((c) => c.id);
    const allOn = ids.every((id) => selected.has(id));
    if (allOn) ids.forEach((id) => selected.delete(id));
    else selected = withDeps([...selected, ...ids]);
    syncUI();
  });

  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selected = presetIds(btn.dataset.preset);
      syncUI();
    });
  });

  $('#btn-clear').addEventListener('click', () => {
    selected = withDeps([]);
    syncUI();
  });

  $('#btn-missing').addEventListener('click', () => {
    selected = withDeps(selected);
    syncUI();
    $('#btn-download').focus(); // ten przycisk właśnie zniknął
  });

  $('#btn-download').addEventListener('click', async () => {
    const btn = $('#btn-download');
    const originalLabel = btn.textContent;
    btn.disabled = true;
    btn.textContent = builderT('assembling');
    try {
      const css = await buildCss();
      const url = URL.createObjectURL(new Blob([css], { type: 'text/css;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'molique-custom.css';
      a.click();
      URL.revokeObjectURL(url);
      if (window.MoliqueToast) {
        MoliqueToast.show({ message: builderT('done', kb(new Blob([css]).size)), type: 'success' });
      }
    } catch (err) {
      if (window.MoliqueToast) MoliqueToast.show({ message: builderT('error', err.message), type: 'danger' });
      else alert(builderT('error', err.message));
    } finally {
      btn.disabled = false;
      btn.textContent = originalLabel;
    }
  });
}

/* ---------- Start ---------- */

// Ślad, że skrypt w ogóle wystartował. Bez tego strona z zablokowanym
// modułem wygląda identycznie jak strona, która wciąż się ładuje.
const loadingEl = $('#builder-loading');
if (loadingEl) loadingEl.querySelector('p').textContent = builderT('loadingModules');

// Uwaga: ostrzeżenia o file:// NIE ma tutaj celowo. Ten plik jest modułem ES,
// a przeglądarka blokuje moduły na file:// przez CORS - kod stąd nigdy by się
// nie wykonał. Ostrzeżenie siedzi jako skrypt klasyczny inline w builder.html.

fetch(MANIFEST_URL)
  .then((r) => {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  })
  .then((m) => {
    manifest = m;
    selected = withDeps(PRESETS.landing.ids);
    renderOnce();
    bind();
    $('#builder-loading').remove();
  })
  .catch((err) => {
    $('#builder-loading').innerHTML =
      '<div class="alert alert-danger m-0"><strong>' + builderT('manifestLoadFailedTitle') + '</strong> ' +
      builderT('manifestLoadFailedBody') +
      err.message + '</div>';
  });

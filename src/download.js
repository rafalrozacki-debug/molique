/**
 * molique - przelacznik wariantu paczki na download.html
 *
 * Zero fetch, zero zaleznosci: warianty zipa sa budowane STATYCZNIE przez
 * tools/build-packages.ps1 (bo reczne pisanie kontenera ZIP w przegladarce
 * to niepotrzebne ryzyko), a ten skrypt tylko przelacza, do ktorego pliku
 * wskazuje przycisk - na podstawie wybranego formatu CSS
 * (pelna/zminifikowana), fontow ORAZ jezyka strony (<html lang>) -
 * paczka EN/DE ma komentarze w kodzie przetlumaczone (patrz
 * tools/i18n-comments/), zeby ktos z download.en.html/download.de.html nie
 * dostal po cichu kodu skomentowanego wylacznie po polsku.
 *
 * Numer wersji i rozmiary pochodza z __MOLIQUE_VERSION__ i
 * __MOLIQUE_PACKAGE_SIZES__ - stalych wstrzykiwanych przez Vite (patrz
 * `define` w vite.config.js), czytanych z package.json i z
 * dist/package-sizes.json (zapisywanego przez tools/build-packages.ps1 na
 * podstawie realnych rozmiarow zbudowanych zipow).
 *
 * Ladowany jako <script type="module"> (jak builder.js) - to jedyny sposob,
 * zeby Vite w ogole zauwazyl i skopiowal ten plik do builda; zwykly
 * <script src> bez type="module" jest przez Vite ignorowany.
 */
const DOWNLOAD_VERSION = __MOLIQUE_VERSION__;
const PACKAGE_SIZES = __MOLIQUE_PACKAGE_SIZES__;

// <html lang="pl|en|de"> jest ustawiane na kazdej stronie przez
// computeI18nLocals() w vite.config.js - zadny dodatkowy atrybut nie jest
// tu potrzebny. "pl" (domyslny) nie dostaje sufiksu w nazwie pliku paczki
// (wsteczna zgodnosc z istniejacymi linkami), ale W SLOWNIKU rozmiarow ma
// wlasny klucz "pl" jak kazdy inny jezyk.
const LANG_SUFFIX = { pl: '', en: '-en', de: '-de' };
const lang = document.documentElement.lang in LANG_SUFFIX ? document.documentElement.lang : 'pl';
const langSuffix = LANG_SUFFIX[lang];
const sizesForLang = PACKAGE_SIZES[lang] || {};

function initDownloadCard(card) {
  const full = card.querySelector('[data-format-input][value="full"]');
  const fonts = card.querySelector('[data-fonts-input]');
  const link = card.querySelector('[data-download-link]');
  const size = card.querySelector('[data-download-size]');
  const isSource = card.dataset.tier === 'source'; // zawsze pelny CSS, bez wyboru

  function update() {
    const suffix = (isSource ? '-src' : full.checked ? '-full' : '') + (fonts.checked ? '-fonts' : '');
    link.href = `dist/molique-${DOWNLOAD_VERSION}${langSuffix}${suffix}.zip`;
    if (sizesForLang[suffix]) size.textContent = `${sizesForLang[suffix]} KB`;
  }

  card.addEventListener('change', update);
  // Po powrocie na strone przegladarka przywraca wybor, ale nie wysyla zdarzenia.
  update();
}

document.querySelectorAll('[data-download-card]').forEach(initDownloadCard);

/**
 * molique.dev - the site's navigation, once, for all three languages.
 *
 * Everything that lists pages reads from here: the command palette, the active
 * item in the top bar, the sidebars with their counters, the breadcrumb and the
 * previous/next links (tools/site-doc-frame.js). A page added
 * to src/ and forgotten here FAILS THE BUILD, see tools/gen-site-nav.js.
 *
 * ITEM SHAPE
 *   page    file name in src/ without the language suffix and .html
 *   title   { pl, en, de }
 *   selector  components only: the class (or attribute) the component is known by
 *   tags    { pl, en, de } words people type when they do not know the name.
 *           STEMS, not words, without diacritics: the matcher accepts a hit when
 *           the tag is a prefix of the typed word or the other way round (see
 *           TAGS in cheatsheet.data.js). A stem under 5 letters catches strangers.
 */

export const LANGS = ['pl', 'en', 'de'];

const same = (text) => ({ pl: text, en: text, de: text });

/** Address of a page as the site links to it: docs, docs.en, docs.de. */
export function pageHref(page, lang) {
  const file = lang === 'pl' ? page : `${page}.${lang}`;
  return file === 'index' ? './' : file;
}

/* =========================================
   DOCUMENTATION
   ========================================= */

export const DOCS = [
  {
    id: 'start',
    title: same('Start'),
    items: [
      {
        page: 'docs',
        title: { pl: 'Pierwsze kroki', en: 'Getting started', de: 'Erste Schritte' },
        tags: { pl: 'instalacj npm start', en: 'install npm start', de: 'installation npm start' },
      },
      {
        page: 'starter',
        title: { pl: 'Szablon startowy', en: 'Starter template', de: 'Startvorlage' },
        tags: same('boilerplate'),
      },
      {
        page: 'docs-variables',
        title: { pl: 'Zmienne CSS', en: 'CSS variables', de: 'CSS-Variablen' },
        tags: { pl: 'kolory motyw tokeny', en: 'colors theme tokens', de: 'farben theme tokens' },
      },
      {
        page: 'docs-llms',
        title: { pl: 'Instrukcja dla AI', en: 'Instructions for AI', de: 'Anleitung für KI' },
        tags: same('llms claude chatgpt'),
      },
      {
        page: 'docs-license',
        title: { pl: 'Licencja', en: 'License', de: 'Lizenz' },
        tags: same('apache'),
      },
    ],
  },
  {
    id: 'guides',
    title: { pl: 'Przewodniki', en: 'Guides', de: 'Leitfäden' },
    items: [
      {
        page: 'docs-admin',
        title: { pl: 'Panel admina', en: 'Admin panel', de: 'Admin-Panel' },
        tags: same('dashboard sidebar'),
      },
      {
        page: 'docs-eshop',
        title: { pl: 'Sklep internetowy', en: 'Online store', de: 'Online-Shop' },
        tags: { pl: 'koszyk produkt', en: 'cart product ecommerce', de: 'warenkorb produkt' },
      },
      {
        page: 'docs-blog',
        title: { pl: 'Blog i artykuły', en: 'Blog and articles', de: 'Blog und Artikel' },
        tags: { pl: 'wpisy', en: 'posts', de: 'beitrag' },
      },
      {
        page: 'docs-onboarding',
        title: same('Onboarding'),
        tags: { pl: 'spotlight przewodnik slajdy', en: 'spotlight walkthrough slides', de: 'spotlight rundgang slides' },
      },
    ],
  },
  {
    id: 'build',
    title: { pl: 'Budowanie', en: 'Building', de: 'Build' },
    items: [
      {
        page: 'builder',
        title: same('Builder'),
        tags: { pl: 'paczka moduly', en: 'package modules', de: 'paket module' },
      },
      {
        page: 'theme-editor',
        title: same('Theme Editor'),
        tags: { pl: 'kolory motyw', en: 'colors theme', de: 'farben' },
      },
      {
        page: 'docs-purgecss',
        title: { pl: 'PurgeCSS i safelista', en: 'PurgeCSS and safelist', de: 'PurgeCSS und Safelist' },
        tags: { pl: 'rozmiar waga', en: 'size weight', de: 'grosse größe gewicht' },
      },
      {
        page: 'docs-jit',
        title: same('molique JIT'),
        tags: { pl: 'kompilacj', en: 'compiler', de: 'compiler kompilier' },
      },
      {
        page: 'docs-cli',
        title: same('CLI molique-jit'),
        tags: { pl: 'terminal generator', en: 'terminal generator', de: 'terminal generator' },
      },
    ],
  },
  {
    id: 'reference',
    title: { pl: 'Referencja', en: 'Reference', de: 'Referenz' },
    items: [
      {
        page: 'docs-layout',
        title: { pl: 'Layout i siatka', en: 'Layout and grid', de: 'Layout und Grid' },
        tags: { pl: 'kolumny kontener', en: 'columns container', de: 'spalten container' },
      },
      {
        page: 'docs-navbar',
        title: { pl: 'Nawigacja i menu', en: 'Navigation and menus', de: 'Navigation und Menüs' },
        tags: { pl: 'navbar pasek offcanvas', en: 'navbar offcanvas', de: 'navbar offcanvas leiste' },
      },
      {
        page: 'docs-sections',
        title: { pl: 'Sekcje, hero i oś czasu', en: 'Sections, hero and timeline', de: 'Abschnitte, Hero und Zeitleiste' },
        tags: same('timeline'),
      },
      {
        page: 'docs-typography',
        title: { pl: 'Typografia i kolory', en: 'Typography and colors', de: 'Typografie und Farben' },
        tags: { pl: 'tekst czcionk naglowk', en: 'text fonts headings', de: 'text schrift uberschrift' },
      },
      {
        page: 'docs-buttons',
        title: { pl: 'Przyciski i badges', en: 'Buttons and badges', de: 'Buttons und Badges' },
        tags: { pl: 'plakietk etykiet', en: 'label', de: 'schaltflache' },
      },
      {
        page: 'docs-cards',
        title: { pl: 'Karty', en: 'Cards', de: 'Karten' },
        tags: { pl: 'kafelek kafelk', en: 'tile', de: 'kachel' },
      },
      {
        page: 'docs-tables',
        title: { pl: 'Tabele i listy', en: 'Tables and lists', de: 'Tabellen und Listen' },
        tags: { pl: 'wiersz sortowani', en: 'rows sorting', de: 'zeilen sortier' },
      },
      {
        page: 'docs-interactive',
        title: { pl: 'Modale, zakładki i akordeony', en: 'Modals, tabs and accordions', de: 'Modale, Tabs und Akkordeons' },
        tags: { pl: 'dialog tabs toast', en: 'dialog toast', de: 'dialog toast' },
      },
      {
        page: 'docs-components-extra',
        title: { pl: 'Karuzele i lightbox', en: 'Carousels and lightbox', de: 'Karussells und Lightbox' },
        tags: { pl: 'spinner galeri szkielet', en: 'spinner gallery skeleton', de: 'spinner galerie skeleton' },
      },
      {
        page: 'docs-charts',
        title: { pl: 'Wykresy', en: 'Charts', de: 'Diagramme' },
        tags: same('dataviz'),
      },
      {
        page: 'docs-forms',
        title: { pl: 'Pola i walidacja', en: 'Inputs and validation', de: 'Eingaben und Validierung' },
        tags: { pl: 'formularz input haslo maska', en: 'form password mask', de: 'formular passwort maske' },
      },
      {
        page: 'docs-select',
        title: { pl: 'Searchable select i przełączniki', en: 'Searchable select and switches', de: 'Durchsuchbares Select und Schalter' },
        tags: { pl: 'lista wybor switch', en: 'dropdown toggle', de: 'auswahl switch' },
      },
      {
        page: 'docs-command-palette',
        title: { pl: 'Paleta poleceń', en: 'Command palette', de: 'Befehlspalette' },
        tags: { pl: 'wyszukiwark ctrl', en: 'search ctrl', de: 'suche ctrl' },
      },
      {
        page: 'docs-animations',
        title: { pl: 'Animacje i mikrointerakcje', en: 'Animations and micro-interactions', de: 'Animationen und Mikrointeraktionen' },
        tags: same('hover reveal scroll'),
      },
      {
        page: 'docs-widgets',
        title: { pl: 'Widgety', en: 'Widgets', de: 'Widgets' },
        tags: { pl: 'speed-dial share udostepni', en: 'speed-dial share', de: 'speed-dial share teilen' },
      },
      {
        page: 'docs-icon-anim',
        title: { pl: 'Animowane ikony', en: 'Animated icons', de: 'Animierte Icons' },
        tags: same('phosphor'),
      },
    ],
  },
  {
    id: 'project',
    title: { pl: 'Projekt', en: 'Project', de: 'Projekt' },
    items: [
      {
        page: 'changelog',
        title: same('Changelog'),
        tags: { pl: 'wersje zmiany nowosci', en: 'versions changes news', de: 'versionen anderungen neuigkeiten' },
      },
      {
        page: 'docs-roadmap',
        title: { pl: 'Roadmapa', en: 'Roadmap', de: 'Roadmap' },
        tags: { pl: 'plany', en: 'plans', de: 'plane' },
      },
    ],
  },
];

/* =========================================
   COMPONENTS
   ========================================= */

export const COMPONENTS = [
  {
    id: 'layout',
    title: { pl: 'Układ', en: 'Layout', de: 'Layout' },
    items: [
      {
        page: 'examples-layout',
        selector: '.grid-auto',
        title: { pl: 'Grid i layout', en: 'Grid and layout', de: 'Grid und Layout' },
        tags: { pl: 'siatk kolumn uklad', en: 'columns', de: 'spalten raster' },
      },
      {
        page: 'examples-hero-sections',
        selector: '.hero-with-cutout',
        title: { pl: 'Hero i sekcje specjalne', en: 'Hero and special sections', de: 'Hero und Sonderabschnitte' },
        tags: { pl: 'naglowek uklad', en: 'header banner', de: 'header banner' },
      },
      {
        page: 'examples-typography',
        selector: '.text-9',
        title: { pl: 'Typografia i kolory', en: 'Typography and colors', de: 'Typografie und Farben' },
        tags: { pl: 'tekst czcionk naglowk', en: 'text fonts headings', de: 'text schrift uberschrift' },
      },
      {
        page: 'examples-timeline',
        selector: '.timeline',
        title: { pl: 'Oś czasu', en: 'Timeline', de: 'Zeitleiste' },
        tags: { pl: 'histori etapy', en: 'history stages', de: 'verlauf etappen' },
      },
      {
        page: 'examples-background-video',
        selector: '.bg-video-container',
        title: { pl: 'Wideo w tle', en: 'Background video', de: 'Hintergrundvideo' },
        tags: same('film'),
      },
    ],
  },
  {
    id: 'navigation',
    title: { pl: 'Nawigacja', en: 'Navigation', de: 'Navigation' },
    items: [
      {
        page: 'examples-navbar',
        selector: '.navbar',
        title: same('Navbar'),
        tags: { pl: 'menu pasek', en: 'menu header', de: 'menu leiste' },
      },
      {
        page: 'examples-mega-menu',
        selector: '.mega-menu',
        title: { pl: 'Mega menu', en: 'Mega menu', de: 'Mega Menu' },
        tags: same('menu'),
      },
      {
        page: 'examples-dropdown',
        selector: '.dropdown-menu',
        title: same('Dropdown'),
        tags: { pl: 'lista rozwijan', en: 'menu', de: 'menu aufklapp' },
      },
      {
        page: 'examples-tabs',
        selector: '.tabs',
        title: { pl: 'Zakładki', en: 'Tabs', de: 'Tabs' },
        tags: { pl: 'taby segmented', en: 'segmented', de: 'registerkarte segmented' },
      },
      {
        page: 'examples-accordions',
        selector: '.accordion-item',
        title: { pl: 'Akordeony', en: 'Accordions', de: 'Akkordeons' },
        tags: { pl: 'faq rozwijan', en: 'faq collapse', de: 'faq aufklapp' },
      },
      {
        page: 'examples-pagination',
        selector: '.pagination',
        title: { pl: 'Paginacja', en: 'Pagination', de: 'Paginierung' },
        tags: { pl: 'strony', en: 'pages', de: 'seiten' },
      },
      {
        page: 'examples-stepper',
        selector: '.stepper',
        title: same('Stepper'),
        tags: { pl: 'kroki etapy', en: 'steps wizard', de: 'schritt' },
      },
      {
        page: 'docs-command-palette',
        selector: '.command-palette',
        title: { pl: 'Paleta poleceń', en: 'Command palette', de: 'Befehlspalette' },
        tags: { pl: 'wyszukiwark ctrl', en: 'search ctrl', de: 'suche ctrl' },
      },
      {
        page: 'examples-language-switch',
        selector: '.language-switch',
        title: { pl: 'Language switch', en: 'Language switch', de: 'Sprachumschalter' },
        tags: { pl: 'jezyk tlumaczen', en: 'translation', de: 'ubersetz' },
      },
    ],
  },
  {
    id: 'cards',
    title: { pl: 'Przyciski i karty', en: 'Buttons and cards', de: 'Buttons und Karten' },
    items: [
      {
        page: 'examples-buttons',
        selector: '.btn-primary',
        title: { pl: 'Przyciski', en: 'Buttons', de: 'Buttons' },
        tags: { pl: 'cta', en: 'cta', de: 'cta schaltflache' },
      },
      {
        page: 'examples-badges',
        selector: '.badge',
        title: same('Badges'),
        tags: { pl: 'plakietk etykiet', en: 'label', de: 'etikett' },
      },
      {
        page: 'examples-alerts',
        selector: '.alert',
        title: { pl: 'Alerty', en: 'Alerts', de: 'Alerts' },
        tags: { pl: 'komunikat blad bledy', en: 'message error', de: 'meldung fehler' },
      },
      {
        page: 'examples-cards',
        selector: '.card',
        title: { pl: 'Karty', en: 'Cards', de: 'Karten' },
        tags: { pl: 'kafelek kafelk', en: 'tile', de: 'kachel' },
      },
      {
        page: 'examples-testimonials',
        selector: '.testimonial',
        title: { pl: 'Referencje', en: 'Testimonials', de: 'Referenzen' },
        tags: { pl: 'opinie', en: 'reviews quote', de: 'bewertung zitat' },
      },
      {
        page: 'examples-pricing-tables',
        selector: '.pricing-table',
        title: { pl: 'Tabele cenowe', en: 'Pricing tables', de: 'Preistabellen' },
        tags: { pl: 'cennik', en: 'price plans', de: 'preise tarif' },
      },
    ],
  },
  {
    id: 'data',
    title: { pl: 'Dane', en: 'Data', de: 'Daten' },
    items: [
      {
        page: 'examples-tables',
        selector: '.table',
        title: { pl: 'Tabele B2B', en: 'B2B tables', de: 'B2B-Tabellen' },
        tags: { pl: 'sortowani lista', en: 'sorting list', de: 'sortier liste' },
      },
      {
        page: 'examples-data-rows',
        selector: '.data-row',
        title: { pl: 'Data rows', en: 'Data rows', de: 'Datenzeilen' },
        tags: { pl: 'wiersz crm', en: 'crm list', de: 'crm liste' },
      },
      {
        page: 'examples-sortable-list',
        selector: 'data-sortable',
        title: { pl: 'Sortowalna lista', en: 'Sortable list', de: 'Sortierbare Liste' },
        tags: { pl: 'przeciagani kolejnosc drag', en: 'drag drop order', de: 'ziehen reihenfolge drag' },
      },
      {
        page: 'examples-stats-cards',
        selector: '.stat-card',
        title: { pl: 'Karty statystyk', en: 'Stat cards', de: 'Statistikkarten' },
        tags: { pl: 'kpi licznik', en: 'kpi counter', de: 'kpi zahler' },
      },
      {
        page: 'examples-charts-basic',
        selector: '.chart-area',
        title: { pl: 'Wykresy podstawowe', en: 'Basic charts', de: 'Einfache Diagramme' },
        tags: { pl: 'dataviz slupk', en: 'dataviz graph bars', de: 'dataviz balken' },
      },
      {
        page: 'examples-funnels',
        selector: '.chart-funnel',
        title: { pl: 'Lejki', en: 'Funnels', de: 'Trichter' },
        tags: { pl: 'funnel sprzedaz', en: 'sales pipeline', de: 'funnel vertrieb' },
      },
      {
        page: 'examples-progress-bars',
        selector: '.progress',
        title: { pl: 'Paski postępu', en: 'Progress bars', de: 'Fortschrittsbalken' },
        tags: { pl: 'ladowani procent', en: 'loading percent', de: 'laden prozent' },
      },
      {
        page: 'examples-status-dots',
        selector: '.status-dot',
        title: { pl: 'Kropki statusu', en: 'Status dots', de: 'Statuspunkte' },
        tags: { pl: 'stany', en: 'state', de: 'zustand' },
      },
      {
        page: 'examples-empty-states',
        selector: '.empty-state',
        title: { pl: 'Puste stany', en: 'Empty states', de: 'Leere Zustände' },
        tags: { pl: 'brak wynikow', en: 'no results', de: 'keine ergebnisse' },
      },
    ],
  },
  {
    id: 'forms',
    title: { pl: 'Formularze', en: 'Forms', de: 'Formulare' },
    items: [
      {
        page: 'examples-forms-basics',
        selector: '.form-floating',
        title: { pl: 'Podstawy formularzy', en: 'Form basics', de: 'Formular-Grundlagen' },
        tags: { pl: 'input pole walidacj', en: 'input field validation', de: 'input feld validierung' },
      },
      {
        page: 'examples-checkboxes-radio',
        selector: '.form-check',
        title: { pl: 'Checkboxy i radio', en: 'Checkboxes and radio', de: 'Checkboxen und Radio' },
        tags: { pl: 'zaznaczani', en: 'select options', de: 'auswahl' },
      },
      {
        page: 'examples-input-groups',
        selector: '.input-group',
        title: { pl: 'Input groups', en: 'Input groups', de: 'Input Groups' },
        tags: { pl: 'pole przycisk', en: 'field button', de: 'feld button' },
      },
      {
        page: 'examples-file-upload',
        selector: '.file-upload',
        title: { pl: 'File upload', en: 'File upload', de: 'Datei-Upload' },
        tags: { pl: 'pliki zalacznik', en: 'attachment', de: 'anhang' },
      },
      {
        page: 'examples-select',
        selector: '.select-search',
        title: { pl: 'Searchable select', en: 'Searchable select', de: 'Durchsuchbares Select' },
        tags: { pl: 'wybor lista', en: 'choice list', de: 'auswahl liste' },
      },
      {
        page: 'examples-switches',
        selector: '.form-switch',
        title: { pl: 'Przełączniki', en: 'Switches', de: 'Schalter' },
        tags: { pl: 'switch toggle', en: 'toggle', de: 'switch toggle' },
      },
    ],
  },
  {
    id: 'overlays',
    title: { pl: 'Okna i komunikaty', en: 'Dialogs and messages', de: 'Fenster und Meldungen' },
    items: [
      {
        page: 'examples-modals',
        selector: '.modal-dialog',
        title: { pl: 'Modale', en: 'Modals', de: 'Modale' },
        tags: { pl: 'dialog popup okno', en: 'dialog popup window', de: 'dialog popup fenster' },
      },
      {
        page: 'examples-toasts',
        selector: '.toast',
        title: { pl: 'Powiadomienia', en: 'Toasts', de: 'Toasts' },
        tags: { pl: 'toast komunikat', en: 'notification message', de: 'benachrichtigung meldung' },
      },
      {
        page: 'examples-tooltips',
        selector: '.tooltip-element',
        title: { pl: 'Tooltipy', en: 'Tooltips', de: 'Tooltips' },
        tags: { pl: 'dymek dymki podpowiedz', en: 'hint', de: 'hinweis' },
      },
      {
        page: 'examples-context-menu',
        selector: '.popover-context',
        title: { pl: 'Menu kontekstowe', en: 'Context menu', de: 'Kontextmenü' },
        tags: { pl: 'prawy przycisk', en: 'right click', de: 'rechtsklick' },
      },
      {
        page: 'examples-lightbox',
        selector: 'data-lightbox',
        title: same('Lightbox'),
        tags: { pl: 'galeri zdjeci', en: 'gallery photos', de: 'galerie bilder' },
      },
      {
        page: 'examples-status-feedback',
        selector: '.status-icon-toggle',
        title: { pl: 'Statusy i feedback', en: 'Status and feedback', de: 'Status und Feedback' },
        tags: { pl: 'potwierdzeni', en: 'confirmation', de: 'bestatigung' },
      },
    ],
  },
  {
    id: 'motion',
    title: { pl: 'Ruch i widgety', en: 'Motion and widgets', de: 'Bewegung und Widgets' },
    items: [
      {
        page: 'examples-reveal-animations',
        selector: '.fade-in-up',
        title: { pl: 'Animacje wejścia', en: 'Entrance animations', de: 'Eintrittsanimationen' },
        tags: same('reveal scroll'),
      },
      {
        page: 'examples-hover-microinteractions',
        selector: '.hover-spring',
        title: { pl: 'Mikrointerakcje hover', en: 'Hover micro-interactions', de: 'Hover-Mikrointeraktionen' },
        tags: { pl: 'najechani', en: 'pointer', de: 'mauszeiger' },
      },
      {
        page: 'examples-icon-anim',
        selector: '.icon-anim',
        title: { pl: 'Animowane ikony', en: 'Animated icons', de: 'Animierte Icons' },
        tags: { pl: 'phosphor dzwonek', en: 'phosphor bell', de: 'phosphor glocke' },
      },
      {
        page: 'examples-text-effects',
        selector: '.word-rotator',
        title: { pl: 'Efekty tekstowe', en: 'Text effects', de: 'Texteffekte' },
        tags: { pl: 'typewriter maszyn', en: 'typewriter', de: 'typewriter schreibmaschine' },
      },
      {
        page: 'examples-border-effects',
        selector: '.hover-border-draw',
        title: { pl: 'Animacje ramek', en: 'Border animations', de: 'Rahmenanimationen' },
        tags: { pl: 'obramowani', en: 'outline', de: 'border' },
      },
      {
        page: 'examples-blobs-glassmorphism',
        selector: '.bg-glass',
        title: { pl: 'Blobs i glassmorphism', en: 'Blobs and glassmorphism', de: 'Blobs und Glassmorphism' },
        tags: { pl: 'rozmyci szklo', en: 'blur', de: 'unscharf' },
      },
      {
        page: 'examples-carousel',
        selector: '.carousel',
        title: { pl: 'Karuzela', en: 'Carousel', de: 'Karussell' },
        tags: same('slider'),
      },
      {
        page: 'examples-before-after',
        selector: '.before-after-slider',
        title: { pl: 'Przed i po', en: 'Before and after', de: 'Vorher und nachher' },
        tags: { pl: 'porownani zdjec', en: 'compare photos', de: 'vergleich bilder' },
      },
      {
        page: 'examples-speed-dial',
        selector: '.speed-dial',
        title: { pl: 'Speed dial', en: 'Speed dial', de: 'Speed Dial' },
        tags: { pl: 'plywajac', en: 'floating', de: 'schweben' },
      },
      {
        page: 'examples-share-widget',
        selector: '.share-bar',
        title: { pl: 'Udostępnianie', en: 'Sharing', de: 'Teilen' },
        tags: same('social share'),
      },
      {
        page: 'examples-misc-widgets',
        selector: '.scroll-to-top',
        title: { pl: 'Magnetic i scroll to top', en: 'Magnetic and scroll to top', de: 'Magnetic und nach oben' },
        tags: { pl: 'gory powrot', en: 'back', de: 'zuruck' },
      },
    ],
  },
  {
    id: 'modules',
    title: { pl: 'Gotowe moduły', en: 'Ready-made modules', de: 'Fertige Module' },
    items: [
      {
        page: 'examples-admin-layout',
        selector: '.admin-layout',
        title: { pl: 'Layout admina', en: 'Admin layout', de: 'Admin-Layout' },
        tags: same('panel sidebar topbar'),
      },
      {
        page: 'examples-product-cards',
        selector: '.product-card',
        title: { pl: 'Karta produktu', en: 'Product card', de: 'Produktkarte' },
        tags: { pl: 'sklep', en: 'shop store', de: 'shop' },
      },
      {
        page: 'examples-cart',
        selector: '.cart-item',
        title: { pl: 'Koszyk', en: 'Cart', de: 'Warenkorb' },
        tags: { pl: 'sklep zakup', en: 'shop checkout', de: 'shop einkauf' },
      },
      {
        page: 'examples-selection-tiles',
        selector: '.selection-tile',
        title: { pl: 'Kafelki wyboru', en: 'Selection tiles', de: 'Auswahlkacheln' },
        tags: { pl: 'wariant', en: 'variant', de: 'variante' },
      },
      {
        page: 'examples-ratings-swatches',
        selector: '.star-rating',
        title: { pl: 'Oceny i kolory', en: 'Ratings and colors', de: 'Bewertungen und Farben' },
        tags: { pl: 'gwiazdk probki', en: 'stars swatches', de: 'sterne farbmuster' },
      },
      {
        page: 'examples-portfolio-filters',
        selector: '.nav-filters',
        title: { pl: 'Filtry portfolio', en: 'Portfolio filters', de: 'Portfolio-Filter' },
        tags: { pl: 'galeri', en: 'gallery', de: 'galerie' },
      },
      {
        page: 'examples-blog-posts',
        selector: '.post-card',
        title: { pl: 'Wpisy blogowe', en: 'Blog posts', de: 'Blogbeiträge' },
        tags: { pl: 'artykul', en: 'article', de: 'artikel' },
      },
      {
        page: 'examples-blog-sidebar',
        selector: '.simple-post-list',
        title: { pl: 'Sidebar bloga', en: 'Blog sidebar', de: 'Blog-Sidebar' },
        tags: same('widget'),
      },
      {
        page: 'examples-author-box',
        selector: '.author-box',
        title: { pl: 'Sekcja autora', en: 'Author section', de: 'Autor-Bereich' },
        tags: { pl: 'biogram', en: 'bio profile', de: 'biografie profil' },
      },
    ],
  },
];

/* =========================================
   PAGES OUTSIDE BOTH LISTS
   ========================================= */

export const PAGES = {
  title: { pl: 'Strony', en: 'Pages', de: 'Seiten' },
  items: [
    {
      page: 'docs-classes',
      title: { pl: 'Spis klas', en: 'Class reference', de: 'Klassenübersicht' },
      tags: same('cheatsheet'),
    },
    {
      page: 'download',
      title: { pl: 'Pobierz molique', en: 'Download molique', de: 'molique herunterladen' },
      tags: { pl: 'zip npm instalacj', en: 'zip npm install', de: 'zip npm download installation' },
    },
    { page: 'blog', title: same('Blog'), tags: { pl: 'artykul', en: 'articles', de: 'artikel' } },
    { page: 'index', title: { pl: 'Strona główna', en: 'Home page', de: 'Startseite' }, tags: same('molique') },
    {
      page: 'polityka-prywatnosci',
      title: { pl: 'Polityka prywatności', en: 'Privacy policy', de: 'Datenschutzerklärung' },
      tags: { pl: 'rodo', en: 'gdpr', de: 'dsgvo' },
    },
  ],
};

/** Headings of the palette groups. */
export const PALETTE_LABELS = {
  docs: { pl: 'Dokumentacja', en: 'Documentation', de: 'Dokumentation' },
  components: { pl: 'Komponenty', en: 'Components', de: 'Komponenten' },
  classes: { pl: 'Klasy', en: 'Classes', de: 'Klassen' },
};

/**
 * Where the first link of the breadcrumb leads. The component index does not
 * exist yet: until it does, the same page as "Components" in the top bar.
 */
export const SECTION_HOME = { docs: 'docs', components: 'examples-layout' };

/* =========================================
   TOP BAR
   ========================================= */

/**
 * Which item of the top bar a page belongs to, or null. The bar marks it at
 * build time: molique-navbar-active.js compares whole addresses, so it would
 * never light up "Components" on a component's own page.
 */
export function sectionOf(page) {
  if (page === 'docs-classes') return 'classes';
  if (page === 'components' || page.startsWith('examples-')) return 'components';
  if (page === 'builder' || page === 'theme-editor') return 'tools';
  if (page === 'download') return 'download';
  if (page === 'docs' || page.startsWith('docs-') || page === 'changelog') return 'docs';
  return null;
}

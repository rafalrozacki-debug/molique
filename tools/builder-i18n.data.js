/**
 * molique - package configurator UI translations (builder.html)
 *
 * The descriptions of ALL chunks live here in three languages. Do not take
 * them from the SCSS headers: those are English notes for whoever edits the
 * file, and the Polish page used to show them. "Core" module labels are
 * Polish in tools/gen-chunks.js, their EN/DE variants are here. gen-chunks.js
 * attaches it all to manifest.json. Component module labels (Cards, Modal, Dropdown...) are
 * auto-generated from the English file names (labelOf()) and need NO
 * translation - they read fine in all three languages unchanged.
 */

// "Core" module labels (core[] in gen-chunks.js) - the only hand-written
// labels in the whole manifest, everything else comes from labelOf().
export const CORE_LABELS = {
  root: {
    en: 'Theme variables (:root)',
    de: 'Theme-Variablen (:root)',
  },
  fonts: {
    en: 'Fonts (@font-face)',
    de: 'Schriftarten (@font-face)',
  },
  base: {
    en: 'Base reset and typography',
    de: 'Basis-Reset und Typografie',
  },
  native: {
    en: 'Native tags without classes',
    de: 'Native Tags ohne Klassen',
  },
  a11y: {
    en: 'Accessibility (focus, reduced-motion)',
    de: 'Barrierefreiheit (Fokus, Reduced-Motion)',
  },
  eink: {
    en: 'E-ink / print mode',
    de: 'E-Ink-/Druckmodus',
  },
  grid: {
    en: 'Grid and containers',
    de: 'Grid und Container',
  },
  layout: {
    en: 'Layout: sections, flex, positioning',
    de: 'Layout: Abschnitte, Flex, Positionierung',
  },
  buttons: {
    en: 'Buttons',
    de: 'Buttons',
  },
  utilities: {
    en: 'Utility classes',
    de: 'Utility-Klassen',
  },
  'utilities-extended': {
    en: 'Spacing at every breakpoint (sm/lg/xl)',
    de: 'Abstände auf allen Breakpoints (sm/lg/xl)',
  },
};

// Descriptions - one entry per chunk (core + components), what the visitor gets, in plain words.
export const DESCRIPTIONS = {
  root: {
    pl: 'Zmienne CSS, z których korzysta cała reszta: kolory, odstępy, zaokrąglenia.',
    en: 'The CSS variables everything else uses: colors, spacing, rounding.',
    de: 'Die CSS-Variablen, die alles andere nutzt: Farben, Abstände, Rundungen.',
  },
  fonts: {
    pl: 'Krój Poppins z plików w paczce (@font-face).',
    en: 'The Poppins typeface from files in the package (@font-face).',
    de: 'Die Schrift Poppins aus Dateien im Paket (@font-face).',
  },
  base: {
    pl: 'Reset przeglądarki i podstawowe style tekstu.',
    en: 'Browser reset and basic text styles.',
    de: 'Browser-Reset und grundlegende Textstile.',
  },
  native: {
    pl: 'Znaczniki bez klas: fieldset, progress, meter, blockquote, dl, zwykły dialog i popover.',
    en: 'Tags without classes: fieldset, progress, meter, blockquote, dl, a plain dialog and popover.',
    de: 'Tags ohne Klassen: fieldset, progress, meter, blockquote, dl, ein einfaches dialog und popover.',
  },
  a11y: {
    pl: 'Dostępność: widoczny fokus, link „przejdź do treści”, ograniczony ruch.',
    en: 'Accessibility: visible focus, a skip link, reduced motion.',
    de: 'Barrierefreiheit: sichtbarer Fokus, Sprunglink zum Inhalt, reduzierte Bewegung.',
  },
  eink: {
    pl: 'Wygląd na ekranach e-ink i czarno-białych oraz na wydruku.',
    en: 'The look on e-ink and black-and-white screens, and in print.',
    de: 'Darstellung auf E-Ink- und Schwarz-Weiß-Displays und im Druck.',
  },
  grid: {
    pl: 'Siatka kolumn na natywnym CSS Grid.',
    en: 'A column grid on native CSS Grid.',
    de: 'Ein Spaltenraster mit nativem CSS Grid.',
  },
  layout: {
    pl: 'Sekcje, kontenery, flex i pozycjonowanie.',
    en: 'Sections, containers, flex and positioning.',
    de: 'Abschnitte, Container, Flex und Positionierung.',
  },
  buttons: {
    pl: 'Przyciski we wszystkich wariantach.',
    en: 'Buttons in every variant.',
    de: 'Buttons in allen Varianten.',
  },
  utilities: {
    pl: 'Klasy narzędziowe: odstępy, tekst, kolory, widoczność.',
    en: 'Utility classes: spacing, text, colors, visibility.',
    de: 'Utility-Klassen: Abstände, Text, Farben, Sichtbarkeit.',
  },
  'utilities-extended': {
    pl: 'Odstępy (padding i margin) osobno dla progów sm, lg i xl.',
    en: 'Spacing (padding and margin) separately for sm, lg and xl.',
    de: 'Abstände (Padding und Margin) getrennt für sm, lg und xl.',
  },
  accordion: {
    pl: 'Akordeon na natywnym <details>, z płynnym rozwijaniem.',
    en: 'An accordion on native <details> that opens smoothly.',
    de: 'Ein Akkordeon mit nativem <details>, das sich sanft öffnet.',
  },
  'admin-nav': {
    pl: 'Nawigacja panelu: podmenu, przechodzenie w głąb na telefonie, dolny pasek.',
    en: 'Panel navigation: submenus, drilling down on a phone, a bottom bar.',
    de: 'Navigation im Panel: Untermenüs, Ebenen auf dem Smartphone, untere Leiste.',
  },
  'admin-sidebar': {
    pl: 'Boczne menu panelu: warianty szerokości i małe logo.',
    en: 'The side menu of a panel: widths and a small logo.',
    de: 'Das Seitenmenü eines Panels: Breiten und ein kleines Logo.',
  },
  'admin-topbar': {
    pl: 'Górny pasek panelu: logo, wyszukiwarka, szybkie akcje.',
    en: 'The top bar of a panel: logo, search, quick actions.',
    de: 'Die obere Leiste eines Panels: Logo, Suche, Schnellaktionen.',
  },
  alerts: {
    pl: 'Komunikaty wewnątrz strony.',
    en: 'Messages inside the page.',
    de: 'Hinweise innerhalb der Seite.',
  },
  avatar: {
    pl: 'Awatar i osoba: zdjęcie albo inicjały, obok imię i dopisek.',
    en: 'An avatar and a person: a photo or initials, with a name and a note next to it.',
    de: 'Avatar und Person: ein Foto oder Initialen, daneben Name und Zusatz.',
  },
  badges: {
    pl: 'Małe etykiety, na przykład ze statusem.',
    en: 'Small labels, for example with a status.',
    de: 'Kleine Etiketten, zum Beispiel mit einem Status.',
  },
  breadcrumbs: {
    pl: 'Okruszki, czyli ścieżka do bieżącej strony.',
    en: 'The path to the current page.',
    de: 'Der Pfad zur aktuellen Seite.',
  },
  cards: {
    pl: 'Karty i ich części.',
    en: 'Cards and their parts.',
    de: 'Karten und ihre Teile.',
  },
  carousel: {
    pl: 'Karuzele, ich warianty i sterowanie.',
    en: 'Carousels, their variants and controls.',
    de: 'Karussells, ihre Varianten und die Steuerung.',
  },
  'chart-funnel': {
    pl: 'Lejki danych: pionowy, poziomy i trapezowy.',
    en: 'Data funnels: vertical, horizontal and trapezoid.',
    de: 'Datentrichter: vertikal, horizontal und trapezförmig.',
  },
  charts: {
    pl: 'Wykresy i prezentacja danych.',
    en: 'Charts and data display.',
    de: 'Diagramme und Darstellung von Daten.',
  },
  'code-preview': {
    pl: 'Podgląd elementu razem z jego kodem.',
    en: 'A preview of an element with its code.',
    de: 'Vorschau eines Elements mit seinem Code.',
  },
  'context-menu': {
    pl: 'Menu kontekstowe przy klikniętym elemencie, a na telefonie panel od dołu.',
    en: 'A context menu next to the clicked element, a bottom sheet on a phone.',
    de: 'Ein Kontextmenü am angeklickten Element, auf dem Smartphone ein Panel von unten.',
  },
  counters: {
    pl: 'Liczniki, które dobiegają do podanej liczby.',
    en: 'Numbers that count up to a given value.',
    de: 'Zahlen, die bis zu einem Wert hochzählen.',
  },
  dashboard: {
    pl: 'Układ panelu administracyjnego.',
    en: 'The layout of an admin panel.',
    de: 'Das Layout eines Admin-Panels.',
  },
  'data-row-compact': {
    pl: 'Zwarty wiersz listy z ikoną i akcjami.',
    en: 'A compact list row with an icon and actions.',
    de: 'Eine kompakte Listenzeile mit Icon und Aktionen.',
  },
  'sortable-list': {
    pl: 'Lista do układania: przeciąganiem albo przyciskami góra i dół.',
    en: 'A list you reorder: by dragging or with up and down buttons.',
    de: 'Eine Liste zum Umsortieren: per Ziehen oder mit den Buttons Auf und Ab.',
  },
  'data-rows': {
    pl: 'Wiersze danych w postaci kart.',
    en: 'Rows of data drawn as cards.',
    de: 'Datenzeilen als Karten.',
  },
  dropdown: {
    pl: 'Menu rozwijane: w nawigacji (<details>) i w dowolnym miejscu strony (Popover API).',
    en: 'A dropdown menu: in the navigation (<details>) and anywhere on the page (Popover API).',
    de: 'Ein Dropdown-Menü: in der Navigation (<details>) und überall auf der Seite (Popover API).',
  },
  footer: {
    pl: 'Stopka strony.',
    en: 'The page footer.',
    de: 'Der Footer der Seite.',
  },
  'form-base': {
    pl: 'Pola tekstowe, listy wyboru, pływające etykiety i walidacja.',
    en: 'Text fields, selects, floating labels and validation.',
    de: 'Textfelder, Auswahllisten, schwebende Labels und Validierung.',
  },
  'form-check': {
    pl: 'Pola wyboru i pola opcji z własnym wyglądem.',
    en: 'Checkboxes and radios with their own look.',
    de: 'Checkboxen und Radios mit eigenem Aussehen.',
  },
  'form-file-upload': {
    pl: 'Wgrywanie plików, także w wariancie z animacją.',
    en: 'File upload, with an animated variant.',
    de: 'Datei-Upload, auch in einer animierten Variante.',
  },
  'form-groups': {
    pl: 'Pole połączone z przyciskiem albo dopiskiem.',
    en: 'A field joined with a button or a prefix.',
    de: 'Ein Feld, verbunden mit einem Button oder Zusatz.',
  },
  'form-input-range': {
    pl: 'Pola specjalne: suwak, data, kolor, liczba.',
    en: 'Special fields: slider, date, color, number.',
    de: 'Spezielle Felder: Schieberegler, Datum, Farbe, Zahl.',
  },
  'command-palette': {
    pl: 'Paleta poleceń: pole wyszukiwania i lista wyników w natywnym oknie.',
    en: 'A command palette: a search field and a list of results in a native dialog.',
    de: 'Eine Befehlspalette: Suchfeld und Ergebnisliste in einem nativen Dialog.',
  },
  'form-select-custom': {
    pl: 'Lista wielokrotnego wyboru z kategoriami.',
    en: 'A multiple choice list with categories.',
    de: 'Eine Mehrfachauswahl mit Kategorien.',
  },
  'form-char-count': {
    pl: 'Licznik znaków przy polu z natywnym maxlength.',
    en: 'A character counter for a field with a native maxlength.',
    de: 'Ein Zeichenzähler für ein Feld mit nativem maxlength.',
  },
  'form-otp': {
    pl: 'Kod jednorazowy: jedno natywne pole narysowane jako osobne kratki.',
    en: 'A one-time code: one native field drawn as separate cells.',
    de: 'Ein Einmalcode: ein natives Feld, als einzelne Zellen gezeichnet.',
  },
  'form-tag-input': {
    pl: 'Pole na tagi: wpisane słowa zamieniają się w pastylki.',
    en: 'A tag input: typed words turn into pills.',
    de: 'Ein Tag-Eingabefeld: Getippte Wörter werden zu Pillen.',
  },
  'form-suggest': {
    pl: 'Lista podpowiedzi pod polem, używana przez pole na tagi i pole e-mail.',
    en: 'A list of suggestions under a field, used by the tag input and the email field.',
    de: 'Eine Vorschlagsliste unter einem Feld, für das Tag-Eingabefeld und das E-Mail-Feld.',
  },
  'form-email-hint': {
    pl: 'Pole e-mail: podpowiedzi domen i wyłapywanie literówek w adresie.',
    en: 'An email field: domain suggestions and typos caught in the address.',
    de: 'Ein E-Mail-Feld: Domainvorschläge und erkannte Tippfehler in der Adresse.',
  },
  'form-password-strength': {
    pl: 'Siła hasła: natywny wskaźnik i słowny opis pod polem.',
    en: 'Password strength: a native meter and a word under the field.',
    de: 'Passwortstärke: eine native Anzeige und ein Wort unter dem Feld.',
  },
  'form-select-search': {
    pl: 'Lista wyboru z wyszukiwaniem.',
    en: 'A select you can search.',
    de: 'Eine Auswahlliste mit Suche.',
  },
  'form-switch': {
    pl: 'Przełączniki, także kwadratowe i z samym obrysem.',
    en: 'Switches, also square and outlined.',
    de: 'Schalter, auch eckig und nur mit Kontur.',
  },
  'grid-expand': {
    pl: 'Płynne rozwijanie i zwijanie treści bez JavaScriptu.',
    en: 'Content that opens and closes smoothly without JavaScript.',
    de: 'Inhalt, der sich ohne JavaScript sanft öffnet und schließt.',
  },
  hero: {
    pl: 'Duża sekcja na początek strony i nakładki na zdjęcia.',
    en: 'A large opening section and overlays for photos.',
    de: 'Ein großer Abschnitt für den Seitenanfang und Overlays für Fotos.',
  },
  icons: {
    pl: 'Ikony Phosphor w jednym pliku SVG.',
    en: 'Phosphor icons in one SVG file.',
    de: 'Phosphor-Icons in einer SVG-Datei.',
  },
  indicator: {
    pl: 'Liczba, ikona albo kropka na rogu przycisku lub awatara. Bez JavaScriptu.',
    en: 'A number, an icon or a dot on the corner of a button or avatar. No JavaScript.',
    de: 'Zahl, Icon oder Punkt an der Ecke eines Buttons oder Avatars. Ohne JavaScript.',
  },
  'lang-suggest': {
    pl: 'Pasek z propozycją zmiany języka.',
    en: 'A bar that offers another language.',
    de: 'Eine Leiste, die eine andere Sprache anbietet.',
  },
  'language-switch': {
    pl: 'Przełącznik języka.',
    en: 'A language switch.',
    de: 'Ein Sprachumschalter.',
  },
  'gallery-grid': {
    pl: 'Siatka zdjęć w równych kafelkach, otwierana w Lightboksie.',
    en: 'A grid of photos in equal tiles, opened in the Lightbox.',
    de: 'Ein Raster gleich großer Fotokacheln, geöffnet in der Lightbox.',
  },
  lightbox: {
    pl: 'Galeria zdjęć na cały ekran.',
    en: 'A full-screen photo gallery.',
    de: 'Eine Fotogalerie im Vollbild.',
  },
  'list-group': {
    pl: 'Listy w ramce, z podziałem na pozycje.',
    en: 'Framed lists divided into items.',
    de: 'Listen im Rahmen, in Einträge geteilt.',
  },
  'list-icons': {
    pl: 'Listy z ikonami: ptaszek, strzałka, krzyżyk.',
    en: 'Lists with icons: a check, an arrow, a cross.',
    de: 'Listen mit Icons: Haken, Pfeil, Kreuz.',
  },
  checklist: {
    pl: 'Lista z odhaczaniem: zadania, podzadania, kroki.',
    en: 'A list to tick off: tasks, subtasks, steps.',
    de: 'Eine Liste zum Abhaken: Aufgaben, Unteraufgaben, Schritte.',
  },
  'mega-menu': {
    pl: 'Szerokie menu z kolumnami, które na telefonie zmienia się w akordeon.',
    en: 'A wide menu with columns that becomes an accordion on a phone.',
    de: 'Ein breites Menü mit Spalten, auf dem Smartphone ein Akkordeon.',
  },
  modal: {
    pl: 'Okno na natywnym <dialog>, z tłem i animacją wejścia.',
    en: 'A window on native <dialog>, with a backdrop and an entrance animation.',
    de: 'Ein Fenster mit nativem <dialog>, Hintergrund und Einblendung.',
  },
  'modal-confirm': {
    pl: 'Małe okno z prośbą o potwierdzenie.',
    en: 'A small window that asks for confirmation.',
    de: 'Ein kleines Fenster, das um Bestätigung bittet.',
  },
  'modal-context': {
    pl: 'Wąski panel wysuwany z boku albo od dołu.',
    en: 'A narrow panel that slides in from the side or the bottom.',
    de: 'Ein schmales Panel, das seitlich oder von unten einfährt.',
  },
  'modal-half': {
    pl: 'Panel na pół ekranu, z boku albo od dołu.',
    en: 'A half-screen panel, from the side or the bottom.',
    de: 'Ein Panel auf halbem Bildschirm, von der Seite oder von unten.',
  },
  'nav-filters': {
    pl: 'Filtry portfolio.',
    en: 'Portfolio filters.',
    de: 'Filter für ein Portfolio.',
  },
  navbar: {
    pl: 'Górna nawigacja: przezroczysta, przyklejona albo w kształcie pigułki, z menu na telefon.',
    en: 'Top navigation: transparent, sticky or a pill, with a menu for phones.',
    de: 'Obere Navigation: transparent, fixiert oder als Pille, mit Menü fürs Smartphone.',
  },
  'onboarding-slides': {
    pl: 'Slajdy powitalne na cały ekran.',
    en: 'Full-screen welcome slides.',
    de: 'Willkommensfolien im Vollbild.',
  },
  pagination: {
    pl: 'Numery stron pod listą.',
    en: 'Page numbers under a list.',
    de: 'Seitenzahlen unter einer Liste.',
  },
  'pricing-list': {
    pl: 'Cennik w postaci listy z kropkami między nazwą a ceną.',
    en: 'A price list with dots between the name and the price.',
    de: 'Eine Preisliste mit Punkten zwischen Name und Preis.',
  },
  'pricing-table': {
    pl: 'Tabele z cenami i wariant wyróżniony.',
    en: 'Pricing tables and a featured variant.',
    de: 'Preistabellen und eine hervorgehobene Variante.',
  },
  progress: {
    pl: 'Paski postępu.',
    en: 'Progress bars.',
    de: 'Fortschrittsbalken.',
  },
  'reading-progress': {
    pl: 'Pasek pokazujący, ile artykułu zostało do końca.',
    en: 'A bar that shows how much of the article is left.',
    de: 'Ein Balken, der zeigt, wie viel vom Artikel noch bleibt.',
  },
  'scroll-to-top': {
    pl: 'Przycisk powrotu na górę strony.',
    en: 'A button back to the top of the page.',
    de: 'Ein Button zurück an den Seitenanfang.',
  },
  skeleton: {
    pl: 'Szare miejsca na treść, zanim się wczyta. Bez JavaScriptu.',
    en: 'Gray places for content before it loads. No JavaScript.',
    de: 'Graue Platzhalter, bis der Inhalt geladen ist. Ohne JavaScript.',
  },
  spinner: {
    pl: 'Kółko ładowania i nakładka na zajęty element. Bez JavaScriptu i obrazków.',
    en: 'A loading ring and an overlay for a busy element. No JavaScript, no images.',
    de: 'Ein Ladekreis und ein Overlay für ein beschäftigtes Element. Ohne JavaScript und Bilder.',
  },
  'spotlight-tour': {
    pl: 'Przewodnik, który po kolei podświetla elementy strony.',
    en: 'A guide that highlights parts of the page one by one.',
    de: 'Eine Tour, die Teile der Seite nacheinander hervorhebt.',
  },
  'stat-tile': {
    pl: 'Kafelek z liczbą: ikona, podpis, wartość i zmiana. Do użycia z kartą.',
    en: 'A tile with a number: icon, label, value and change. Use it with a card.',
    de: 'Eine Kachel mit einer Zahl: Icon, Beschriftung, Wert und Veränderung. Für den Einsatz mit einer Karte.',
  },
  'status-dots': {
    pl: 'Kropki statusu, także pulsujące.',
    en: 'Status dots, also pulsing.',
    de: 'Statuspunkte, auch pulsierend.',
  },
  'status-icons': {
    pl: 'Ikony statusu: nieruchome, animowane i plus zmieniający się w ptaszek.',
    en: 'Status icons: still, animated and a plus that turns into a check.',
    de: 'Status-Icons: ruhig, animiert und ein Plus, das zum Haken wird.',
  },
  stepper: {
    pl: 'Kroki formularza i postęp między nimi.',
    en: 'The steps of a form and the progress between them.',
    de: 'Die Schritte eines Formulars und der Fortschritt dazwischen.',
  },
  'stock-bar': {
    pl: 'Stan magazynowy pokazany segmentami. Bez JavaScriptu.',
    en: 'Stock level shown in segments. No JavaScript.',
    de: 'Lagerbestand in Segmenten. Ohne JavaScript.',
  },
  tables: {
    pl: 'Tabele: rozmiary, nagłówki i układ kart na telefonie.',
    en: 'Tables: sizes, headers and a card layout on a phone.',
    de: 'Tabellen: Größen, Kopfzeilen und Karten auf dem Smartphone.',
  },
  tabs: {
    pl: 'Zakładki, także w kształcie pigułki.',
    en: 'Tabs, also as a pill.',
    de: 'Tabs, auch als Pille.',
  },
  testimonials: {
    pl: 'Opinie klientów.',
    en: 'Customer opinions.',
    de: 'Kundenstimmen.',
  },
  'theme-editor': {
    pl: 'Edytor motywu, czyli podgląd zmian w zmiennych CSS.',
    en: 'A theme editor: a preview of changes to CSS variables.',
    de: 'Ein Theme-Editor: Vorschau von Änderungen an CSS-Variablen.',
  },
  'theme-switch': {
    pl: 'Przełącznik jasnego i ciemnego motywu.',
    en: 'A switch between the light and the dark theme.',
    de: 'Ein Umschalter zwischen hellem und dunklem Theme.',
  },
  timeline: {
    pl: 'Oś czasu: duża, z numerami albo z etykietami.',
    en: 'A timeline: large, numbered or labeled.',
    de: 'Eine Zeitleiste: groß, nummeriert oder mit Beschriftung.',
  },
  toasts: {
    pl: 'Powiadomienia w rogu ekranu z paskiem odliczania.',
    en: 'Notifications in the corner of the screen with a countdown bar.',
    de: 'Benachrichtigungen in der Bildschirmecke mit ablaufendem Balken.',
  },
  tooltips: {
    pl: 'Dymki z podpowiedzią, w samym CSS.',
    en: 'Hints on hover, in CSS alone.',
    de: 'Hinweise beim Überfahren, nur mit CSS.',
  },
  topbar: {
    pl: 'Pasek nad nawigacją.',
    en: 'A bar above the navigation.',
    de: 'Eine Leiste über der Navigation.',
  },
  'word-rotator': {
    pl: 'Zmieniające się słowo w zdaniu.',
    en: 'A word that changes inside a sentence.',
    de: 'Ein wechselndes Wort im Satz.',
  },
};

// Category names from CAT[] in gen-chunks.js (+ core 'Podstawy'/'Layout'/
// 'Utilities' and the 'Inne' fallback).
export const CATEGORIES = {
  Podstawy: { en: 'Basics', de: 'Grundlagen' },
  Layout: { en: 'Layout', de: 'Layout' },
  Utilities: { en: 'Utilities', de: 'Utilities' },
  Nawigacja: { en: 'Navigation', de: 'Navigation' },
  Formularze: { en: 'Forms', de: 'Formulare' },
  Feedback: { en: 'Feedback', de: 'Feedback' },
  Dane: { en: 'Data', de: 'Daten' },
  Biznes: { en: 'Business', de: 'Business' },
  'Okna i media': { en: 'Windows and media', de: 'Fenster und Medien' },
  Prezentacja: { en: 'Presentation', de: 'Präsentation' },
  'Panel admina': { en: 'Admin panel', de: 'Admin-Panel' },
  Narzędzia: { en: 'Tools', de: 'Werkzeuge' },
  Inne: { en: 'Other', de: 'Sonstiges' },
};

// PRESETS from builder.js.
export const PRESETS_I18N = {
  nano: {
    en: { label: 'Nano', desc: 'Just the foundation: variables, reset, grid, buttons.' },
    de: { label: 'Nano', desc: 'Nur das Fundament: Variablen, Reset, Grid, Buttons.' },
  },
  landing: {
    en: { label: 'Landing page', desc: 'A marketing page: navigation, hero, cards, pricing, form.' },
    de: { label: 'Landing Page', desc: 'Eine Marketing-Seite: Navigation, Hero, Karten, Preise, Formular.' },
  },
  admin: {
    en: { label: 'Admin panel', desc: 'B2B dashboard: sidebar, tables, forms, modals, charts.' },
    de: { label: 'Admin-Panel', desc: 'B2B-Dashboard: Sidebar, Tabellen, Formulare, Modale, Diagramme.' },
  },
  shop: {
    en: { label: 'Shop', desc: 'E-commerce: product cards, cart, ratings, gallery.' },
    de: { label: 'Shop', desc: 'E-Commerce: Produktkarten, Warenkorb, Bewertungen, Galerie.' },
  },
};

// Small UI strings in builder.js.
export const UI_STRINGS = {
  toggleAll: { pl: 'Przełącz wszystkie', en: 'Toggle all', de: 'Alle umschalten' },
  requires: { pl: 'wymaga: ', en: 'requires: ', de: 'erfordert: ' },
  alwaysIncluded: { pl: 'zawsze w paczce', en: 'always included', de: 'immer enthalten' },
  optInNote: {
    pl: 'dodatkowy - poza presetem „Wszystko"',
    en: 'opt-in - outside the "Everything" preset',
    de: 'optional - außerhalb des Presets "Alles"',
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

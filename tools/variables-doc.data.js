/**
 * molique - CSS variable descriptions for docs-variables.html
 *
 * ONLY descriptions live here. Values (light + dark), source files, and
 * usage locations are read from SCSS by the generator
 * tools/gen-variables-doc.js - that's what keeps the table from drifting
 * out of sync after a theme change.
 *
 * NOTE (currently PL-only content, unlike this file's own code comments):
 * the description/title/intro strings below are Polish product text
 * rendered into partials/variables-*.html, which docs-variables.html AND
 * its .en/.de siblings all currently <include> as-is - i.e. the EN/DE
 * variable-docs pages show these Polish descriptions today. That's a
 * pre-existing i18n gap, not something this pass (English-only CODE
 * comments) is meant to fix - translating these values would need a real
 * PL/EN/DE data structure (like tools/builder-i18n.data.js has), which is
 * a separate piece of work.
 *
 * The generator ABORTS the build when:
 *   - a variable exists in SCSS but has no entry here (missing description),
 *   - an entry exists here for a variable no longer in SCSS (dead entry).
 * That's the whole mechanism that keeps the docs from drifting out of sync.
 */

/* ---------- Global variable groups (order = order on the page) ---------- */

export const GROUPS = [
  { id: 'fonts',      title: 'Fonty i wagi',                 intro: 'Rodziny fontów i skala grubości. Podmiana obu rodzin to najszybszy sposób na zmianę charakteru całego interfejsu.' },
  { id: 'palette',    title: 'Paleta kolorów',               intro: 'Kolory semantyczne. Każdy ma wariant <code>-hover</code> używany przez przyciski, linki i stany aktywne.' },
  { id: 'surfaces',   title: 'Tła, tekst i obramowania',     intro: 'Warstwy interfejsu: podkład strony, powierzchnia kart, kolory tekstu. To one odwracają się w dark mode.' },
  { id: 'rgb',        title: 'Kanały RGB (przezroczystość)', intro: 'Same kanały, bez <code>rgb()</code> dookoła. Działają WYŁĄCZNIE wewnątrz <code>rgba()</code> - patrz pułapka nr 2.' },
  { id: 'typography', title: 'Skala typografii',             intro: 'Płynne rozmiary na <code>clamp()</code> - skalują się z szerokością okna bez media queries.' },
  { id: 'spacing',    title: 'Odstępy i wymiary',            intro: 'Cały rytm pionowy stoi na <code>--spacing-unit</code>. Zmiana tej jednej wartości przeskalowuje odstępy w całym frameworku.' },
  { id: 'radius',     title: 'Zaokrąglenia, cienie i ruch',  intro: 'Kształt i głębia. Cienie są celowo miękkie - molique nie animuje <code>box-shadow</code> (reflow), tylko <code>transform</code>.' },
  { id: 'a11y',       title: 'Dostępność i cele dotykowe',   intro: 'Minimalne rozmiary klikalne wg WCAG 2.2 AAA oraz wygląd obwódki focusa.' },
  { id: 'sidebar',    title: 'Sidebar panelu admina',        intro: 'Sidebar jest ZAWSZE ciemny - te zmienne nie odwracają się w dark mode. Patrz pułapka nr 4.' },
  { id: 'zindex',     title: 'Warstwy (z-index)',            intro: 'Ustalona hierarchia nakładania. Trzymaj się tych wartości zamiast wpisywać własne liczby - inaczej modal wyląduje pod navbarem.' },
];

/* ---------- Global variables (:root) ---------- */

export const GLOBAL = {
  /* --- fonts --- */
  '--font-family-base':    ['fonts', 'Font tekstu ciągłego: akapity, tabele, formularze, przyciski.'],
  '--font-family-heading': ['fonts', 'Font nagłówków H1-H6 i logo w navbarze.'],
  '--fw-light':            ['fonts', 'Waga dla klasy <code>.fw-light</code> - podpisy, tekst drugoplanowy.'],
  '--fw-normal':           ['fonts', 'Waga domyślna tekstu (<code>.fw-normal</code>).'],
  '--fw-medium':           ['fonts', 'Lekkie wyróżnienie (<code>.fw-medium</code>) - etykiety, aktywne pozycje menu.'],
  '--fw-semibold':         ['fonts', 'Poziom pośredni używany wewnętrznie przez nagłówki tabel i karty. Brak osobnej klasy narzędziowej.'],
  '--fw-bold':             ['fonts', 'Nagłówki i <code>.fw-bold</code>.'],
  '--fw-black':            ['fonts', 'Maksymalna waga (<code>.fw-black</code>) - tytuły hero, duże liczby w dashboardzie.'],

  /* --- palette --- */
  '--primary':         ['palette', 'Kolor marki. Przyciski główne, linki, aktywne pozycje nawigacji, obwódka focusa.'],
  '--primary-hover':   ['palette', 'Primary po najechaniu i w stanie <code>:active</code>.'],
  '--secondary':       ['palette', 'Kolor drugoplanowy. Źródło dla <code>--text-muted</code>.'],
  '--secondary-hover': ['palette', 'Secondary po najechaniu.'],
  '--success':         ['palette', 'Potwierdzenia: toasty sukcesu, badge, status „done”, pasek zapasu.'],
  '--success-hover':   ['palette', 'Success po najechaniu.'],
  '--success-text':    ['palette', 'Przyciemniony wariant <code>--success</code> do WŁASNEGO koloru tekstu (<code>.text-success</code>, <code>.bg-success-subtle</code>) - baza jest za jasna na własnym 10% tle (4.45:1 przy wymaganych 4.5:1). Liczony z <code>--success</code>, więc idzie za Twoim kolorem. Tła/badge/status-dot zostają przy zwykłym <code>--success</code>.'],
  '--danger':          ['palette', 'Błędy i akcje destrukcyjne: walidacja formularzy, przycisk Usuń.'],
  '--danger-hover':    ['palette', 'Danger po najechaniu.'],
  '--danger-text':     ['palette', 'Przyciemniony wariant <code>--danger</code> do własnego koloru tekstu, w dark mode rozjaśniony - patrz <code>--success-text</code>.'],
  '--warning':         ['palette', 'Ostrzeżenia i stany oczekujące.'],
  '--warning-hover':   ['palette', 'Warning po najechaniu.'],
  '--warning-text':    ['palette', 'Przyciemniony wariant <code>--warning</code> do własnego koloru tekstu - patrz <code>--success-text</code>.'],
  '--info':            ['palette', 'Komunikaty neutralne, podpowiedzi.'],
  '--info-hover':      ['palette', 'Info po najechaniu.'],
  '--info-text':       ['palette', 'Przyciemniony wariant <code>--info</code> do własnego koloru tekstu - patrz <code>--success-text</code>.'],
  '--light':           ['palette', 'Kolor jasny <strong>względny</strong> - w dark mode staje się ciemny. Używaj na tekst leżący na tle <code>--dark</code>.'],
  '--dark':            ['palette', 'Kolor kontrastowy do tła, NIE „ciemny” - w dark mode staje się jasny. Źródło dla <code>--text-main</code>. Patrz pułapka nr 1.'],
  '--bg-dark-fixed':   ['palette', 'Tło powierzchni ZAWSZE ciemnych: <code>.bg-dark</code>, hero, stopka, <code>.navbar-pill</code>, <code>.bg-gradient-corners</code>. Celowo NIE odwraca się w dark mode - inaczej rozjaśniłoby sekcję, na której w HTML leży biały tekst. To ta zmienna, nie <code>--dark</code>, jest miejscem na rebranding takich sekcji: nadpisywanie klasy <code>.bg-dark</code> nie zadziała, bo ma <code>!important</code> wewnątrz warstwy.'],
  '--text-on-dark-fixed': ['palette', 'Kolor tekstu na <code>--bg-dark-fixed</code>. Też stały w obu motywach.'],

  /* --- surfaces --- */
  '--bg-body':        ['surfaces', 'Podkład całej strony. Ciemniejszy od powierzchni kart, żeby karty się odcinały.'],
  '--bg-surface':     ['surfaces', 'Powierzchnia elementów wyniesionych: karty, modale, dropdowny, nagłówki tabel.'],
  '--text-main':      ['surfaces', 'Domyślny kolor tekstu. Pochodna <code>--dark</code>, więc odwraca się razem z nim.'],
  '--text-muted':     ['surfaces', 'Tekst drugoplanowy: opisy, metadane, daty (<code>.text-muted</code>).'],
  '--border-color':   ['surfaces', 'Wszystkie obramowania i separatory: karty, wiersze tabel, inputy.'],
  '--card-bg-subtle': ['surfaces', 'Ledwie widoczne tło (3% koloru kontrastowego) - nagłówki tabel, stopki kart, bloki kodu.'],
  '--btn-text-light': ['surfaces', 'Kolor napisu na przyciskach z ciemnym/nasyconym tłem (<code>.btn-primary</code>, <code>.btn-secondary</code>, <code>.btn-dark</code>). Odwraca się w dark mode.'],
  '--btn-text-dark':  ['surfaces', 'Literalny ciemny kolor napisu, <strong>NIE</strong> odwraca się w dark mode. Budulec dla <code>--semantic-fg</code> (jego wartość w dark mode) - sam bezpośrednio nie jest już używany przez komponenty.'],
  '--semantic-fg':    ['surfaces', 'Kolor napisu NA tle success/danger/warning/info (przyciski, badge, <code>.bg-success</code> itd.). Mode-aware - w przeciwieństwie do <code>--btn-text-dark</code>: w light mode te kolory są ciemne/nasycone (jasny tekst, <code>--btn-text-light</code>), w dark mode jasne/neonowe (ciemny tekst, <code>--btn-text-dark</code>).'],
  '--code-bg':        ['surfaces', 'Tło bloków kodu (<code>.component-code</code>). Ciemne w obu motywach, ale w dark mode schodzi <strong>poniżej</strong> <code>--bg-surface</code> - inaczej blok zlewałby się z tłem strony.'],
  '--code-text':      ['surfaces', 'Kolor tekstu w blokach kodu.'],
  '--code-border':    ['surfaces', 'Obramowanie bloku kodu. Potrzebne, gdy <code>.component-code</code> stoi samodzielnie, bez otoczki <code>.component-showcase</code>.'],

  /* --- rgb --- */
  '--primary-rgb':   ['rgb', 'Kanały <code>--primary</code>. Używane m.in. przez <code>--focus-ring-color</code> i tła <code>-subtle</code>.'],
  '--secondary-rgb': ['rgb', 'Kanały <code>--secondary</code>.'],
  '--success-rgb':   ['rgb', 'Kanały <code>--success</code>.'],
  '--danger-rgb':    ['rgb', 'Kanały <code>--danger</code>.'],
  '--warning-rgb':   ['rgb', 'Kanały <code>--warning</code>.'],
  '--info-rgb':      ['rgb', 'Kanały <code>--info</code>.'],
  '--dark-rgb':      ['rgb', 'Kanały <code>--dark</code> - odwracają się w dark mode. Baza dla <code>--card-bg-subtle</code> i delikatnych cieni.'],
  '--light-rgb':     ['rgb', 'Kanały <code>--light</code> - odwracają się w dark mode. NIE używaj ich w sidebarze (pułapka nr 4).'],
  '--body-rgb':      ['rgb', 'Kanały <code>--bg-body</code> - gradienty zanikania (<code>.fade-bottom</code>), nakładki.'],
  '--bg-surface-rgb':['rgb', 'Kanały <code>--bg-surface</code> - warstwa barwiąca w <code>.bg-glass</code> (glassmorphism).'],
  '--sidebar-rgb':   ['rgb', 'Kanały tła sidebara - cienie i gradienty w panelu admina.'],
  '--backdrop-rgb':  ['rgb', 'Kanały nakładek pełnoekranowych (lightbox, offcanvas, popover). Zawsze czarne, niezależnie od motywu - każdy komponent dobiera własną przezroczystość.'],

  /* --- typography --- */
  '--text-base-size': ['typography', 'Rozmiar akapitu i punkt odniesienia dla <code>.text-3</code>. 14px na mobile, 15px na desktopie - celowo mało, pod gęste interfejsy B2B.'],
  '--h1-size':        ['typography', 'H1 oraz <code>.text-8</code>. Główny tytuł strony.'],
  '--h2-size':        ['typography', 'H2 oraz <code>.text-7</code>. Tytuły sekcji.'],
  '--h3-size':        ['typography', 'H3 oraz <code>.text-6</code>. Tytuły dużych kart i widgetów.'],
  '--h4-size':        ['typography', 'H4 oraz <code>.text-5</code>. Standardowe tytuły kart.'],
  '--h5-size':        ['typography', 'H5 oraz <code>.text-4</code>. Wyróżniony tekst, etykiety.'],
  '--h6-size':        ['typography', 'H6 - rozmiar bazowy, ale pogrubiony. Równy <code>--text-base-size</code>.'],
  '--text-sm':        ['typography', 'Mikrocopy: podpisy, dopiski prawne (<code>.text-sm</code>).'],
  '--text-xs':        ['typography', 'Najmniejszy rozmiar (<code>.text-xs</code>). Poniżej tego progu tekst przestaje być czytelny.'],

  /* --- spacing --- */
  '--spacing-unit':        ['spacing', '<strong>Jednostka bazowa całego frameworka.</strong> Wszystkie <code>.m-*</code>, <code>.p-*</code> i <code>.gap-*</code> to jej wielokrotności.'],
  '--grid-gap':            ['spacing', 'Domyślna przerwa między kolumnami i wierszami siatki (3 jednostki).'],
  '--scroll-padding':      ['spacing', 'Zapas nad celem kotwicy (<code>scroll-padding-top</code>) - nagłówek nie chowa się pod sticky navbarem.'],
  '--container-max-width': ['spacing', 'Maksymalna szerokość <code>.container</code>. Powyżej tej wartości treść przestaje się rozciągać.'],
  '--post-thumb-size':     ['spacing', 'Bok miniatury w listach wpisów bloga (<code>.simple-post-list</code>).'],
  '--navbar-h':            ['spacing', 'Wysokość globalnego navbara. Używana do odsuwania treści spod navbarów nakładkowych i do startu sidebara admina.'],

  /* --- radius --- */
  '--corner-shape':        ['radius', 'Kształt każdego zaokrąglenia molique (natywne <code>corner-shape</code>). Od 1.7.56 domyślnie <code>squircle</code>; <code>round</code> to klasyczny łuk. Koła i pigułki zawsze zostają okrągłe. Poza Chromium deklaracja odpada i zostaje łuk.'],
  '--corner-radius-scale': ['radius', 'Mnożnik promieni: 1.6 tam, gdzie przeglądarka rysuje squircle (sięga on w narożnik o połowę płycej niż łuk), wszędzie indziej 1. Powrót do łuków: na <code>:root</code> OBA - <code>--corner-shape: round</code> i <code>--corner-radius-scale: 1</code>. Własny promień z tokenu: <code>calc(8px * var(--corner-radius-scale))</code>.'],
  '--border-radius':    ['radius', 'Domyślne zaokrąglenie: przyciski, inputy, karty, badge. 14px razy <code>--corner-radius-scale</code> (22,4px tam, gdzie działa squircle). Nadpisując, zachowaj mnożnik, inaczej squircle wyjdzie ostrzejszy niż reszta.'],
  '--border-radius-lg': ['radius', 'Większe zaokrąglenie: modale, hero, kontenery wyróżnione. 28px razy <code>--corner-radius-scale</code>.'],
  '--transition-speed':        ['radius', 'Czas trwania przejść hover/focus. Baza - spójne tempo interfejsu.'],
  '--transition-speed-fast':   ['radius', 'Krótsze przejścia - mikrointerakcje typu hover na małych elementach.'],
  '--transition-speed-slow':   ['radius', 'Dłuższe przejścia - akordeony, wysuwane panele, chowane szuflady.'],
  '--transition-speed-slower': ['radius', 'Jeszcze dłuższe przejście - animacja ikony hamburgera w sidebarze admina.'],
  '--transition-speed-chart':  ['radius', 'Animacja „rośnięcia” wykresów (sparkline, słupki) - celowo dużo dłuższa niż reszta interfejsu.'],
  '--shadow-sm':        ['radius', 'Delikatne uniesienie: inputy, małe karty.'],
  '--shadow-md':        ['radius', 'Standardowe uniesienie: dropdowny, popovery, karty po najechaniu.'],
  '--shadow-lg':        ['radius', 'Mocne uniesienie: modale, przyklejony navbar po scrollu.'],

  /* --- a11y --- */
  '--target-size-min':      ['a11y', '<strong>Minimalny cel dotykowy 44×44px (WCAG 2.2 AAA).</strong> Wysokość przycisków, inputów i pozycji menu. Wyjątek: <code>.btn-action</code> w gęstych tabelach.'],
  '--hamburger-size':       ['a11y', 'Bok przycisku menu mobilnego. Domyślnie równy celowi dotykowemu.'],
  '--hamburger-bar-width':  ['a11y', 'Szerokość kreski w ikonie hamburgera.'],
  '--hamburger-bar-height': ['a11y', 'Grubość kreski w ikonie hamburgera.'],
  '--focus-ring-width':     ['a11y', 'Grubość obwódki focusa klawiaturowego.'],
  '--focus-ring-color':     ['a11y', 'Kolor obwódki focusa - primary z kryciem 25%.'],
  '--focus-ring-radius':    ['a11y', 'Zaokrąglenie obwódki focusa. Domyślnie zgodne z zaokrągleniem elementu.'],

  /* --- sidebar --- */
  '--sidebar-bg':            ['sidebar', 'Tło sidebara. <strong>Nie zmienia się w dark mode</strong> - sidebar jest ciemny zawsze.'],
  '--sidebar-submenu-bg':    ['sidebar', 'Tło rozwiniętego submenu - jaśniejsze od sidebara, żeby oddzielić poziomy.'],
  '--sidebar-text':          ['sidebar', 'Kolor nieaktywnych pozycji nawigacji.'],
  '--sidebar-text-active':   ['sidebar', 'Kolor pozycji aktywnej i najechanej.'],
  '--sidebar-highlight-rgb': ['sidebar', 'Kanały jasnego akcentu sidebara (hover, separatory, scrollbar). Celowo literalne, a nie <code>--light-rgb</code> - patrz pułapka nr 4.'],
  '--sidebar-active-accent': ['sidebar', 'Kolor marki na aktywnej pozycji w wariancie <code>.sidebar-sm</code> (ikony bez tła). Celowo literalne (wariant <code>--primary</code> z dark mode) - <code>var(--primary)</code> w light mode daje tylko 2.3:1 na zawsze ciemnym tle sidebara.'],
  '--sidebar-width-lg':      ['sidebar', 'Szerokość sidebara pełnego (domyślna, z etykietami).'],
  '--sidebar-width-md':      ['sidebar', 'Szerokość wariantu <code>.sidebar-md</code> - ikona z podpisem.'],
  '--sidebar-width-sm':      ['sidebar', 'Szerokość wariantu <code>.sidebar-sm</code> - same ikony.'],

  /* --- zindex --- */
  '--z-index-dropdown':       ['zindex', 'Rozwijane menu w navbarze.'],
  '--z-index-sticky':         ['zindex', 'Elementy przyklejone przy scrollu.'],
  '--z-index-fixed':          ['zindex', 'Navbar przypięty na stałe.'],
  '--z-index-modal-backdrop': ['zindex', 'Przyciemnione tło pod modalem.'],
  '--z-index-modal':          ['zindex', 'Okno modalne. Natywny <code>&lt;dialog&gt;</code> i tak trafia do top layer - ta wartość obsługuje fallbacki.'],
  '--z-index-popover':        ['zindex', 'Popovery: select z wyszukiwarką, menu kontekstowe.'],
  '--z-index-toast':          ['zindex', 'Powiadomienia - muszą być nad modalem, bo potwierdzają akcję wykonaną w modalu.'],
  '--z-index-tooltip':        ['zindex', 'Dymki podpowiedzi - najwyżej w normalnej hierarchii.'],
  '--z-index-skip-link':      ['zindex', 'Link „przejdź do treści” - zawsze na wierzchu, inaczej przestaje działać dla czytników ekranu.'],
};

/* ---------- Component variables ----------
   kind: 'api'      - you set these in markup (style="--x: …")
         'internal' - the framework computes these itself; documented
                       because they're visible in DevTools */

export const COMPONENT = {
  '--btn-border-width':      ['Przyciski', 'api', 'Grubość ramki przycisków. Podnieś dla wariantów <code>.btn-outline-*</code>.'],
  '--btn-3d-shadow':         ['Przyciski', 'internal', 'Kolor „podstawy” przycisku 3D. Ustawiany per wariant koloru.'],
  '--btn-icon-size':         ['Przyciski', 'api', 'Szerokość i wysokość przycisku <code>.btn-icon</code> (kwadrat/koło). Domyślnie 36px; <code>.btn-icon-sm</code>/<code>.btn-icon-lg</code> ją nadpisują - można też ustawić własną wartość inline.'],

  '--input-border-width':     ['Formularze', 'api', 'Grubość ramki pól formularza.'],
  '--input-padding-y':        ['Formularze', 'internal', 'Pionowy padding inputa. Warianty <code>-sm</code>/<code>-lg</code> nadpisują go same.'],
  '--textarea-rows-expanded': ['Formularze', 'api', 'Docelowa liczba wierszy, do której rozwija się textarea po kliknięciu. Domyślnie 6.'],

  '--navbar-pill-bg':                ['Navbar', 'api', 'Tło navbara-pastylki nad hero. Zawsze ciemne, także w motywie jasnym.'],
  '--navbar-pill-color':             ['Navbar', 'api', 'Kolor linków pastylki nad hero.'],
  '--navbar-pill-bg-scrolled':       ['Navbar', 'api', 'Tło pastylki po zescrollowaniu. <strong>Osobna zmienna</strong> - inaczej styl inline zablokowałby drugi stan.'],
  '--navbar-pill-color-scrolled':    ['Navbar', 'api', 'Kolor linków pastylki po zescrollowaniu.'],
  '--navbar-pill-padding-x':         ['Navbar', 'api', 'Odsunięcie pastylki od krawędzi okna nad hero.'],
  '--navbar-pill-padding-x-scrolled':['Navbar', 'api', 'Odsunięcie pastylki po zescrollowaniu - mniejsze, pasek dochodzi do krawędzi.'],

  '--current-sidebar-width': ['Panel admina', 'internal', 'Aktualnie obowiązująca szerokość sidebara. Przełączana klasami <code>.sidebar-md</code> / <code>.sidebar-sm</code>.'],
  '--sidebar-radius':        ['Panel admina', 'api', 'Zaokrąglenie sidebara w wariancie <code>.admin-layout-floating</code>.'],
  '--layout-gap':            ['Panel admina', 'api', 'Przerwa między sidebarem a treścią w wariancie floating.'],
  '--layout-padding':        ['Panel admina', 'api', 'Odsunięcie całego layoutu od krawędzi okna w wariancie floating.'],
  '--main-bg':               ['Panel admina', 'api', 'Tło kolumny z treścią.'],
  '--main-radius':           ['Panel admina', 'api', 'Zaokrąglenie kolumny z treścią w wariancie floating.'],
  '--admin-rail-width':      ['Panel admina', 'api', 'Szerokość drugiej kolumny <code>.admin-rail</code>. Działa tylko wtedy, gdy taka kolumna faktycznie jest w layoucie (reguła <code>:has()</code>).'],
  '--_admin-topbar-offset': ['Panel admina', 'internal', 'Ile miejsca u góry zajmuje <code>.admin-topbar</code> razem z odstępem pod nim; 0, gdy layout nie ma paska. Czytają go sidebar i rail, żeby przyklejać się POD paskiem.'],
  '--main-offset':           ['Panel admina', 'internal', 'Odległość kolumny z treścią od lewej krawędzi okna. Liczona raz, bo <code>.fade-bottom</code> pozycjonuje gradient przez <code>position: fixed</code> i musi trafić w tę samą kolumnę.'],
  '--drilldown-bar-h':       ['Panel admina', 'internal', 'Wysokość paska „Cofnij” w pełnoekranowym submenu na mobile.'],
  '--fade-color':            ['Panel admina', 'api', 'Kolor gradientu zanikania <code>.fade-bottom</code>. Ustaw na kolor tła kontenera.'],
  '--fade-height':           ['Panel admina', 'api', 'Wysokość gradientu zanikania.'],
  '--cutout-bg':             ['Panel admina', 'api', 'Kolor iluzji wycięcia w <code>.dashboard-header</code>. Musi równać się tłu za nagłówkiem.'],
  '--cutout-radius':         ['Panel admina', 'api', 'Promień łuku wycięcia.'],

  '--table-padding-x':        ['Tabele', 'internal', 'Poziomy padding komórek. Nadpisywany przez <code>.table-sm</code> / <code>.table-lg</code>.'],
  '--table-padding-y':        ['Tabele', 'internal', 'Pionowy padding komórek.'],
  '--table-font-size':        ['Tabele', 'internal', 'Rozmiar tekstu w komórkach.'],
  '--table-header-font-size': ['Tabele', 'internal', 'Rozmiar tekstu w nagłówku tabeli.'],
  '--table-sort-active-color': ['Tabele', 'api', 'Kolor strzałki aktywnej kolumny i nagłówka pod kursorem w <code>.table-sort</code>, domyślnie <code>--primary</code> (od 1.7.62). Ustawiasz na <code>:root</code> albo na tabeli. W <code>.thead-dark</code> i <code>.thead-primary</code> framework ustawia go na <code>currentColor</code>, bo primary na tle primary znika - własny kolor dla takiego nagłówka ustaw na samym <code>thead</code>.'],

  '--timeline-spacing':     ['Timeline', 'api', 'Odstęp pionowy między wydarzeniami.'],
  '--timeline-dot-size':    ['Timeline', 'api', 'Średnica kropki na osi.'],
  '--timeline-dot-color':   ['Timeline', 'api', 'Kolor kropki - do oznaczania statusu wydarzenia.'],
  '--timeline-line-color':  ['Timeline', 'api', 'Kolor pionowej linii osi.'],
  '--timeline-label-width': ['Timeline', 'api', 'Szerokość kolumny z datą w wariancie <code>.timeline-labeled</code>.'],

  '--rating':     ['Sklep', 'api', 'Ocena 0-5 dla <code>.star-rating</code>. Wartości ułamkowe wypełniają gwiazdkę częściowo.'],
  '--star-size':  ['Sklep', 'api', 'Rozmiar gwiazdki.'],
  '--star-color': ['Sklep', 'api', 'Kolor gwiazdki wypełnionej.'],
  '--star-bg':    ['Sklep', 'api', 'Kolor gwiazdki pustej.'],

  '--stock-filled':    ['Stock bar', 'api', 'Liczba wypełnionych segmentów (0-5). <strong>Jedyne wejście z backendu</strong> dla <code>.stock-bar</code>.'],
  '--stock-segments':  ['Stock bar', 'api', 'Łączna liczba segmentów paska. Domyślnie 5.'],
  '--stock-color':     ['Stock bar', 'internal', 'Kolor wypełnienia - ustawiany przez warianty <code>.stock-bar-success/-warning/-danger</code>.'],
  '--stock-color-rgb': ['Stock bar', 'internal', 'Kanały koloru wypełnienia, do przygaszonego tła segmentów pustych.'],

  '--ping-color': ['Status', 'internal', 'Kolor pulsowania <code>.status-ping</code>. Dziedziczy po wariancie statusu.'],

  '--chart-val':  ['Wykresy', 'internal', 'Animowana kopia <code>--val</code>, zarejestrowana przez <code>@property</code>. Bez niej procent nie da się animować.'],
  '--stage-bg':   ['Wykresy', 'api', 'Tło pojedynczego etapu lejka.'],
  '--stage-text': ['Wykresy', 'api', 'Kolor tekstu na etapie lejka.'],

  '--tab-count': ['Zakładki', 'api', 'Liczba zakładek - od niej zależy szerokość podkreślenia aktywnej. Ustaw per instancja.'],

  '--footer-muted-rgb': ['Stopka', 'internal', 'Kanały przygaszonego tekstu stopki. Celowo literalne, nie <code>--light-rgb</code> - stopka jest zawsze ciemna, niezależnie od motywu.'],
  '--footer-white-rgb': ['Stopka', 'internal', 'Kanały bieli w stopce - separatory i drobne akcenty. Ten sam powód co wyżej: stopka nie odwraca się w dark mode.'],
  '--footer-primary': ['Stopka', 'internal', 'Odcień primary dobrany pod zawsze ciemne tło stopki (kontrast 4.5:1). Celowo nie <code>var(--primary)</code> - jego jasny wariant na tym tle daje tylko 2.82:1.'],
  '--footer-primary-hover': ['Stopka', 'internal', 'Stan hover/focus powyższego - jaśniejszy odcień dla dodatkowego kontrastu przy interakcji.'],

  '--position': ['Before/After', 'internal', 'Pozycja suwaka w procentach. Ustawiana przez <code>js/modules/molique-before-after.js</code>.'],

  '--tooltip-tx':     ['Tooltips', 'internal', 'Poziome przesunięcie dymku (X w <code>translate()</code>). Domyślnie <code>-50%</code> (wyśrodkowany na wyzwalaczu), <code>.tooltip-element-end</code> ustawia <code>0</code>.'],
  '--tooltip-ty-rest': ['Tooltips', 'internal', 'Pionowe przesunięcie spoczynkowe (przed hover). Rozdzielone od <code>--tooltip-tx</code> na osobną zmienną, żeby <code>.tooltip-element-bottom</code> i <code>.tooltip-element-end</code> mogły nadpisywać każdy swoją oś niezależnie, bez wzajemnego kasowania się w pojedynczej deklaracji <code>transform</code>.'],

  '--blobs-deep-bg':    ['Animacje', 'api', 'Tło wariantu <code>.bg-blobs-deep</code>. Literalna wartość, bo ten wariant jest ciemny <strong>zawsze</strong> - także w motywie jasnym, żeby biały tekst był na nim czytelny bez sprawdzania motywu.'],
  '--blob-1':           ['Animacje', 'api', 'Kolor pierwszej plamy w <code>.bg-blobs</code> (lewy górny róg). Domyślnie primary z kryciem 50%.'],
  '--blob-2':           ['Animacje', 'api', 'Kolor drugiej plamy (prawy dolny róg). Domyślnie info z kryciem 40%.'],
  '--blob-speed':       ['Animacje', 'api', 'Czas pełnego cyklu pierwszej plamy. Druga liczy swój jako <code>×1.3</code>, więc zmiana tej jednej wartości przyspiesza obie i <strong>zachowuje rozjazd cykli</strong> - bez niego ruch szybko zacząłby się powtarzać.'],
  '--cinema-1':         ['Animacje', 'api', 'Kolor światła w lewym górnym rogu <code>.bg-cinema</code>. Pełny kolor (działa też hex) - wygaszenie ku krawędzi liczy <code>color-mix</code>. Domyślnie chłodny niebieski <code>rgb(34 92 150 / 0.7)</code>.'],
  '--cinema-2':         ['Animacje', 'api', 'Kolor światła w prawym dolnym rogu <code>.bg-cinema</code>. Domyślnie bursztyn <code>rgb(230 136 58 / 0.55)</code>.'],
  '--cinema-bg':        ['Animacje', 'api', 'Tło pod łunami <code>.bg-cinema</code>. Literał (<code>#0A0E16</code>), nie zmienna motywu - to tło jest ciemne <strong>zawsze</strong>, jak <code>.bg-blobs-deep</code>.'],
  '--cinema-speed':     ['Animacje', 'api', 'Cykl pierwszej łuny <code>.bg-cinema</code> (16s). Druga liczy swój jako <code>×1.25</code> z ujemnym opóźnieniem, więc łuny nie oddychają w takt.'],
  '--cinema-grain':     ['Animacje', 'api', 'Ziarno filmowe <code>.bg-cinema</code>: kafelek SVG w <code>url()</code>, zaszyty w CSS. Maskuje też pasmowanie ciemnych gradientów. <code>none</code> wyłącza.'],
  '--blob-opacity':     ['Animacje', 'internal', 'Bazowe krycie plam w <code>.bg-blobs</code>. Klatki animacji pulsują <strong>względem</strong> tej wartości (<code>calc()</code>), dzięki czemu wariant <code>.bg-blobs-deep</code> może podnieść poziom bazowy bez przepisywania animacji.'],
  '--hover-scale':      ['Animacje', 'api', 'Docelowe powiększenie dla <code>.hover-scale</code>.'],
  '--hover-y':          ['Animacje', 'api', 'Docelowe uniesienie w pionie dla efektów hover.'],
  '--gradient-color-1': ['Animacje', 'api', 'Pierwszy przystanek gradientu animowanego.'],
  '--gradient-color-2': ['Animacje', 'api', 'Drugi przystanek gradientu animowanego.'],
  '--gradient-color-3': ['Animacje', 'api', 'Trzeci przystanek gradientu animowanego.'],
  '--t-top':            ['Animacje', 'internal', 'Postęp rysowania górnej krawędzi w <code>.hover-border-draw-2</code>. Zarejestrowana przez <code>@property</code> - bez tego procentu nie da się animować.'],
  '--t-right':          ['Animacje', 'internal', 'Postęp rysowania prawej krawędzi. Opóźniona względem górnej, żeby ramka rysowała się po kolei.'],
  '--t-bottom':         ['Animacje', 'internal', 'Postęp rysowania dolnej krawędzi.'],
  '--t-left':           ['Animacje', 'internal', 'Postęp rysowania lewej krawędzi - domyka obrys.'],
  '--trace-angle':      ['Animacje', 'internal', 'Kąt gradientu stożkowego w <code>.hover-border-spin</code>. Animowany dzięki rejestracji w <code>@property</code>.'],
  '--icon-anim-speed':      ['Animowane ikony', 'api', 'Mnożnik tempa animacji ikony, domyślnie <code>1</code> (<code>2</code> = dwa razy szybciej). Dziedziczy się, więc działa na ikonie i na przodku. Skróty: <code>.icon-anim-fast</code>, <code>.icon-anim-slow</code>.'],
  '--icon-anim-iterations': ['Animowane ikony', 'api', 'Liczba okrążeń animacji ikony, domyślnie <code>1</code>. <code>.icon-anim-loop</code> ustawia <code>infinite</code>.'],
  '--icon-anim-fill':       ['Animowane ikony', 'api', '<code>animation-fill-mode</code> ikony, domyślnie <code>none</code> (wraca do spoczynku). <code>.icon-anim-persist</code> ustawia <code>forwards</code>.'],
  '--_icon-anim-name':      ['Animowane ikony', 'internal', 'Keyframes całej ikony. Ustawiają je presety i <code>data-icon-anim</code>; czyta jedna reguła wyzwalaczy. Dzięki temu długa lista wyzwalaczy nie powtarza się w każdym presecie.'],
  '--_icon-anim-duration':  ['Animowane ikony', 'internal', 'Czas trwania animacji całej ikony przed podzieleniem przez <code>--icon-anim-speed</code>.'],
  '--_icon-anim-easing':    ['Animowane ikony', 'internal', 'Krzywa animacji całej ikony.'],
  '--_icon-anim-part-name': ['Animowane ikony', 'internal', 'Keyframes jednej części ikony (<code>[data-part]</code>, <code>[data-layer]</code>). Osobna zmienna od tej dla całej ikony, żeby część nie odziedziczyła animacji rodzica.'],
  '--_icon-anim-part-duration': ['Animowane ikony', 'internal', 'Czas trwania animacji części.'],
  '--_icon-anim-part-easing': ['Animowane ikony', 'internal', 'Krzywa animacji części.'],
  '--_icon-anim-part-stagger': ['Animowane ikony', 'internal', 'Dodatkowe opóźnienie części, np. przy rysowaniu kresek po kolei. Dzielone przez <code>--icon-anim-speed</code>.'],
  '--_icon-anim-part-fill': ['Animowane ikony', 'internal', 'Fill-mode części. Rysowanie ustawia <code>backwards</code>, żeby kreska była ukryta, zanim przyjdzie jej kolej.'],
  '--_icon-anim-x':         ['Animowane ikony', 'internal', 'Przesunięcie w poziomie dla <code>iconAnimNudge</code> / <code>iconAnimPartShift</code> / <code>iconAnimPartRecoil</code> oraz punkt startu kawałka w <code>iconAnimPartBurst</code> (confetti) - procent pudełka ikony albo jednostki siatki 256.'],
  '--_icon-anim-y':         ['Animowane ikony', 'internal', 'Przesunięcie w pionie, jak wyżej.'],
  '--_icon-anim-part-x':    ['Animowane ikony', 'internal', 'Przesunięcie części w <code>iconAnimPartNudge</code>, w jednostkach siatki 256. Reguły kierunków ustawiają je na ikonie, a części dziedziczą.'],
  '--_icon-anim-part-y':    ['Animowane ikony', 'internal', 'Przesunięcie części w pionie, jak wyżej.'],
  '--_icon-anim-r':         ['Animowane ikony', 'internal', 'Kąt uniesienia części w <code>iconAnimPartLift</code> (pokrywa kosza).'],
  '--_icon-anim-turn':      ['Animowane ikony', 'internal', 'Kąt obrotu w <code>iconAnimTurn</code>, dobrany do symetrii kształtu (90deg dla x i słońca, 180deg dla klepsydry).'],
  '--_icon-anim-origin':    ['Animowane ikony', 'internal', 'Punkt obrotu całej ikony. Zmienna, a nie zwykły <code>transform-origin</code>, bo ustawia ją każda reguła: inaczej węższa rodzina dziedziczyłaby punkt obrotu po szerszej (<code>fire</code> i <code>fire-truck</code>).'],
  '--_icon-anim-zoom':      ['Animowane ikony', 'internal', 'Skala w <code>iconAnimZoom</code>: powyżej 1 powiększa, poniżej pomniejsza.'],
  '--_icon-anim-dash-from': ['Animowane ikony', 'internal', 'Początkowy <code>stroke-dashoffset</code> w <code>iconAnimPartDraw</code>, domyślnie <code>1</code> (kreska rysuje się od początku). <code>-1</code> rysuje ją od końca - tak linia <code>pencil-line</code> wychodzi spod grafitu.'],
  '--_icon-anim-opacity':   ['Animowane ikony', 'internal', 'Docelowe krycie w <code>draw-loop</code>: 1 dla kropek, 0.2 dla tła duotone.'],
  '--_spinner-size':        ['Spinner', 'internal', 'Rozstrzygnięta średnica <code>.spinner</code>: <code>--spinner-size</code> albo domyślne <code>1.25em</code>. Osobna zmienna, bo wartość czytają trzy deklaracje (szerokość, wysokość, maska) i jedna domyślna w trzech miejscach rozjechałaby się przy pierwszej zmianie.'],
  '--_spinner-thickness':   ['Spinner', 'internal', 'Rozstrzygnięta grubość kreski pierścienia, domyślnie <code>0.125em</code>. Liczona od wielkości OTACZAJĄCEGO tekstu, nie od średnicy spinnera - dzięki temu mały spinner dostaje proporcjonalnie grubszą kreskę i zostaje czytelny.'],
  '--_btn-spinner-size':    ['Spinner', 'internal', 'Średnica pierścienia w przycisku w stanie <code>.is-loading</code>, domyślnie <code>1.15em</code>. Wejście publiczne to <code>--btn-spinner-size</code>.'],
  '--_cp-spinner-size':     ['Spinner', 'internal', 'Średnica pierścienia w wierszu wyszukiwania palety poleceń podczas pobierania wyników.'],

  '--_stat-tile-gap':       ['Stat Tile', 'internal', 'Odstęp między ikoną a tekstem kafelka KPI; w <code>.stat-tile-sm</code> mniejszy.'],
  '--_stat-tile-padding':   ['Stat Tile', 'internal', 'Padding kafelka KPI; w <code>.stat-tile-sm</code> mniejszy.'],
  '--_stat-tile-icon':      ['Stat Tile', 'internal', 'Bok ikony kafelka: 30px, w <code>.stat-tile-sm</code> 22px.'],
  '--_stat-tile-value':     ['Stat Tile', 'internal', 'Wielkość liczby: <code>--h2-size</code>, w <code>.stat-tile-sm</code> <code>--h4-size</code>. Jedna na cały wariant - nie zmieniaj jej per kafelek, to sedno komponentu.'],

  '--_modal-half-away':     ['Panel na pół ekranu', 'internal', 'Skąd wjeżdża <code>.modal-half</code>: z prawej na komputerze, od dołu na telefonie i w <code>.modal-half-bottom</code>. Przy ograniczonym ruchu znika.'],

  '--_btn-expand-size':     ['Przyciski', 'internal', 'Bok zwiniętego <code>.btn-expand</code>: <code>--btn-expand-size</code> albo 44px. Z niego liczy się też odstęp za tekstem.'],
  '--_avatar-size':         ['Awatar', 'internal', 'Średnica <code>.avatar</code>: <code>--avatar-size</code> albo 36px. Z niej liczy się wielkość inicjałów.'],
  '--_tag-extra':           ['Pole na tagi', 'internal', 'O ile pastylka jest wyższa od linii tekstu, 6px. Rama <code>.tag-input</code> oddaje tyle w paddingu, więc z jednym wierszem ma wysokość zwykłego pola.'],

  '--_gallery-gap':         ['Galeria', 'internal', 'Odstęp między kafelkami <code>.gallery-grid</code>: <code>--gallery-gap</code> albo 8px. Potrzebny też do policzenia, ile zajmuje połowa siatki.'],

  '--_checklist-size':      ['Lista z odhaczaniem', 'internal', 'Bok checkboxa w <code>.checklist</code>: <code>--form-check-size</code> albo 1.5rem. Z niego liczy się wyrównanie do pierwszej linii i wcięcie podzadań.'],
  '--_checklist-gap':       ['Lista z odhaczaniem', 'internal', 'Odstęp między checkboxem, treścią i akcjami w <code>.checklist</code>.'],
  '--_checklist-padding':   ['Lista z odhaczaniem', 'internal', 'Odstęp nad i pod pozycją: <code>--checklist-padding</code> albo 8px, a na ekranie dotykowym tyle, żeby wiersz miał co najmniej 44px.'],

  '--_skeleton-lines':      ['Szkielety', 'internal', 'Rozstrzygnięta liczba linii <code>.skeleton</code>: <code>--skeleton-lines</code> albo 1.'],
  '--_skeleton-bar':        ['Szkielety', 'internal', 'Wysokość jednego paska, <code>0.8em</code> otaczającego tekstu - mniej więcej wysokość liter.'],
  '--_skeleton-pitch':      ['Szkielety', 'internal', 'Odstęp kolejnych linii: <code>--skeleton-line-height</code> albo <code>1.5em</code>. Z niego i z paska liczy się wysokość elementu, żeby zajmował tyle co prawdziwy tekst.'],
  '--_skeleton-bg':         ['Szkielety', 'internal', 'Kolor plam: <code>--skeleton-bg</code> albo 10% koloru tekstu (działa w obu motywach). Czytają go też <code>.skeleton-block</code> i <code>.skeleton-circle</code>.'],
  '--_skeleton-last':       ['Szkielety', 'internal', 'Szerokość ostatniej linii: <code>--skeleton-last-line</code> przy co najmniej dwóch liniach, 100% przy jednej (wylicza to <code>clamp()</code>, bez drugiej klasy).'],

  '--_otp-size':            ['Kod jednorazowy', 'internal', 'Bok jednej kratki <code>.otp-slot</code>: <code>--otp-size</code> albo <code>3rem</code>. Z niego liczy się też wielkość cyfry (45%).'],
  '--_otp-gap':             ['Kod jednorazowy', 'internal', 'Odstęp między kratkami: <code>--otp-gap</code> albo jedna jednostka odstępu.'],

  '--_indicator-bg':        ['Wskaźnik', 'internal', 'Tło <code>.indicator</code> (i jego pierścienia <code>-ping</code>): klasa koloru albo <code>--indicator-bg</code>, domyślnie <code>--primary</code>.'],
  '--_indicator-fg':        ['Wskaźnik', 'internal', 'Kolor liczby albo ikony we wskaźniku, w parze z tłem - te same pary co w <code>.badge-*</code>; bez klasy koloru <code>--indicator-color</code>.'],
  '--_indicator-size':      ['Wskaźnik', 'internal', 'Rozstrzygnięta wysokość (i minimalna szerokość): <code>--indicator-size</code> dla liczby, <code>--indicator-dot-size</code> dla kropki.'],
  '--_indicator-inset':     ['Wskaźnik', 'internal', 'Odsunięcie punktu zaczepienia od rogu rodzica: 0, a na <code>.rounded-circle</code> 14,645% (punkt okręgu pod 45°). Wejście publiczne to <code>--indicator-inset</code>.'],
  '--_indicator-ring':      ['Wskaźnik', 'internal', 'Kolor pierścienia wokół wskaźnika: <code>--indicator-ring-color</code> albo powierzchnia karty; w sidebarze tło sidebara, na aktywnej pozycji primary.'],
  '--_indicator-tx':        ['Wskaźnik', 'internal', 'Przesunięcie w poziomie (50% w prawy róg, -50% z <code>.indicator-start</code>). Osobno od pionu, żeby warianty rogów dało się łączyć.'],
  '--_indicator-ty':        ['Wskaźnik', 'internal', 'Przesunięcie w pionie (-50% w górny róg, 50% z <code>.indicator-bottom</code>).'],
  '--_indicator-edge':      ['Wskaźnik', 'internal', 'Cienka ramka <code>.indicator-light</code>, żeby jasny wskaźnik nie zginął na jasnej powierzchni. W pozostałych kolorach nieustawiona.'],

  '--_toast-dir':           ['Toasty', 'internal', 'Kierunek wysuwania starszych kart: <code>1</code> w dół (górne rogi), <code>-1</code> w górę (dolne rogi). Ustawiany przez klasę pozycji kontenera.'],
};

/* ---------- Pure inputs from markup ----------
   Variables the framework NEVER declares itself - it only reads them.
   You set them yourself, usually via style="--x: …". The generator reads
   the fallback value (if any) from var(--x, FALLBACK) in SCSS. */

export const INPUT = {
  '--val':                 ['Wykresy', 'Wartość wykresu - procent dla <code>.chart-radial</code> i <code>.chart-area</code>, waga etapu w lejkach. <strong>Jedyny sposób podania danych z backendu.</strong>'],
  '--offset':              ['Wykresy', 'Przesunięcie początku wycinka w <code>.chart-pie</code> - suma poprzednich wycinków. Bez niej wszystkie wycinki startują z tego samego miejsca.'],
  '--grid-min':            ['Layout', 'Minimalna szerokość kolumny w <code>.grid-auto</code>. Poniżej niej siatka zwija się do mniejszej liczby kolumn.'],
  '--hover-border-color':  ['Animacje', 'Kolor rysowanej ramki dla efektów <code>.hover-border-*</code>. Domyślnie <code>--primary</code>.'],
  '--border-radius-pill':  ['Nawigacja', 'Zaokrąglenie elementów w kształcie pastylki (language switch, mega menu). Domyślnie <code>999px</code>.'],
  '--clip-img':            ['Typografia', 'Obraz lub gradient przycinany do kształtu liter w <code>.text-clip-bg</code>. Bez niej tekst zostaje bez wypełnienia.'],
  '--onboarding-card-width': ['Onboarding', 'Szerokość karty powitalnej (<code>max-width</code>), domyślnie 440px. Ustaw ją na <code>:root</code> - kartę buduje JS, więc nie ma markupu, w który dałoby się wstawić <code>style=""</code>. Celowo NIE dociera do gałęzi mobilnej, która rozciąga kartę na pełny ekran, więc poszerzenie nie zdejmuje tamtego trybu.'],
  '--tour-tooltip-width':    ['Onboarding', 'Szerokość dymku Spotlight Tour, domyślnie 320px. Ustawiana na <code>:root</code> z tego samego powodu co wyżej. Ogranicznik <code>min(…, 100vw - 2rem)</code> zostaje, więc szerszy dymek nadal nie wyjdzie poza wąski ekran.'],
  '--pricing-ribbon':        ['Biznes', 'Napis na wstążce <code>.pricing-table.is-featured</code>, domyślnie <code>&#39;Popularne&#39;</code>. Cudzysłowy są CZĘŚCIĄ wartości, bo trafia do <code>content:</code>. Ustaw na <code>:root</code> albo per karta: <code>style="--pricing-ribbon: &#39;Best value&#39;"</code>.'],
  '--footer-accent':         ['Nawigacja', 'Kolor akcentu w stopce (linki po najechaniu, obwódka focusa, wyróżnienie w logo). Domyślnie <code>#8B84FF</code>. Stopka jest zawsze ciemna, więc dobierz odcień o kontraście min. 4,5:1 na <code>--bg-dark-fixed</code> - kolor marki z trybu jasnego zwykle go nie osiąga.'],
  '--footer-accent-hover':   ['Nawigacja', 'Jaśniejszy wariant <code>--footer-accent</code> dla stanu hover przycisku „więcej” w stopce.'],
  '--admin-main-padding':    ['Panel admina', 'Margines wewnętrzny <code>.admin-main</code> poza dołem, od 769 px. Ustaw na <code>:root</code>.'],
  '--admin-topbar-height':   ['Panel admina', 'Wysokość <code>.admin-topbar</code>, domyślnie <code>3.5rem</code> (od 1.8.5). Stała, nie „ile treść potrzebuje”: od niej zależy, gdzie przykleja się sidebar. Treść wyższa od paska zostanie przycięta, więc przy większym logo podnieś token.'],
  '--admin-topbar-bg':       ['Panel admina', 'Tło <code>.admin-topbar</code>, domyślnie <code>--bg-surface</code>. Ciemny pasek: ustaw tło i dodaj kolory tekstu u siebie (np. <code>.text-white</code> na treści).'],
  '--admin-main-padding-mobile': ['Panel admina', 'To samo do 768 px, domyślnie 12 px. Dolny margines zostaje większy, bo leży nad nim pasek nawigacji.'],
  '--command-palette-width': ['Nawigacja', 'Szerokość <code>.command-palette</code>, domyślnie 640px. Na telefonie paleta zajmuje cały ekran (od 1.7.42).'],
  '--dropdown-max-height':   ['Nawigacja', 'Limit wysokości <code>.dropdown-menu[popover]</code>, domyślnie <code>45dvh</code>. Dłuższa lista przewija się w środku (od 1.7.41).'],
  '--tooltip-max-width':     ['Tooltips', 'Szerokość, przy której zawija się tekst dymku <code>.tooltip-element</code> (od 1.7.34 każdego, nie tylko <code>-wide</code>) i <code>.tooltip-popover</code>, domyślnie 280px. Ogranicznik <code>min(…, 100vw - 2rem)</code> zostaje, więc szerszy dymek nie wyjdzie poza wąski ekran. Ustaw na <code>:root</code> albo przez <code>style=""</code>: przy <code>.tooltip-element</code> na wyzwalaczu, przy <code>.tooltip-popover</code> na samym dymku (dziedziczy po swoim miejscu w drzewie, nie po wyzwalaczu).'],
  '--icon-anim-delay':       ['Animowane ikony', 'Opóźnienie startu animacji ikony, domyślnie <code>0s</code>. Dziedziczy się: ustaw na ikonie albo na przodku.'],
  '--icon-part':             ['Animowane ikony', 'Numer części ikony od zera. Ustawia go <code>molique-icon-anim.js</code> przy rozwijaniu ikony, CSS używa go do rozłożenia w czasie rysowania kresek.'],
  '--form-check-size':       ['Formularze', 'Bok checkboxa i radia (<code>.form-check-input</code>), domyślnie <code>1.5rem</code> = 24px. Kontrolka jest świadomie wyłączona z reguły 44px, ale 24px to minimum wymagane przez audyt Lighthouse - zmniejszaj tylko świadomie.'],
  '--spinner-size':          ['Spinner', 'Średnica <code>.spinner</code>, domyślnie <code>1.25em</code> otaczającego tekstu. Zwykle nie trzeba jej ustawiać - od tego są <code>.spinner-sm</code>, <code>-lg</code> i <code>-xl</code>; sięgnij po zmienną, gdy potrzebujesz wartości spoza tej trójki.'],
  '--spinner-thickness':     ['Spinner', 'Grubość kreski pierścienia, domyślnie <code>0.125em</code>. Liczy się od wielkości tekstu wokół, a nie od średnicy spinnera, więc przy własnym <code>--spinner-size</code> w pikselach ustaw ją razem z nim - inaczej proporcja kreski do koła przestanie się trzymać.'],
  '--spinner-speed':         ['Spinner', 'Czas jednego obrotu, domyślnie <code>0.7s</code>. Steruje TRZEMA spinnerami naraz: samodzielnym <code>.spinner</code>, pierścieniem w przycisku i tym w palecie poleceń - ustawiona na <code>:root</code> zmienia tempo w całym projekcie.'],
  '--spinner-overlay-bg':    ['Spinner', 'Tło warstwy <code>.spinner-overlay</code>, domyślnie powierzchnia karty z kryciem 92%. Celowo prawie nieprzezroczyste: przy niższych wartościach tekst spod spodu przebijał na tyle, że mieszał się z podpisem nakładki. Obniżaj świadomie i sprawdź podpis na tle realnej treści.'],
  '--spinner-overlay-z':     ['Spinner', 'Warstwa <code>z-index</code> nakładki ładowania, domyślnie <code>3</code>. Podnieś, gdy w kontenerze stoi coś przyklejonego (nagłówek tabeli, pasek akcji), co ma zostać pod spodem.'],
  '--btn-spinner-size':      ['Spinner', 'Średnica pierścienia w przycisku <code>.is-loading</code>, domyślnie <code>1.15em</code>. Większa wartość nie zmieni szerokości przycisku - pierścień leży poza przepływem - ale może wyjść poza jego wysokość.'],
  '--btn-spinner-thickness': ['Spinner', 'Grubość kreski pierścienia w przycisku, domyślnie <code>0.11em</code> - nieco cieńsza niż w samodzielnym spinnerze, bo pierścień stoi na kolorowym tle, gdzie kontrast jest wyższy.'],
  '--btn-disabled-opacity':  ['Przyciski', 'Krycie przycisku z <code>disabled</code> albo <code>aria-disabled="true"</code>, domyślnie <code>0.5</code> (od 1.7.54). Nie dotyczy przycisku w trakcie ładowania (<code>.is-loading</code>, <code>aria-busy</code>) - ten zostaje w pełnym kolorze, żeby pierścień był wyraźny.'],
  '--indicator-size':        ['Wskaźnik', 'Wysokość wskaźnika z liczbą albo ikoną, domyślnie <code>1.125rem</code> = 18px (od 1.7.63). Jest też minimalną szerokością, więc jedna cyfra daje koło, a „12” pigułkę. W remach, nie w em: ten sam rozmiar na przycisku 28 i 48 px.'],
  '--modal-half-size':       ['Panel na pół ekranu', 'Szerokość <code>.modal-half</code>, a w <code>.modal-half-bottom</code> wysokość, domyślnie <code>50%</code> (od 1.8.12). Na telefonie nie działa: tam panel zajmuje prawie cały ekran.'],
  '--gallery-min':           ['Galeria', 'Najmniejsza szerokość kafelka w <code>.gallery-grid</code>, domyślnie <code>10rem</code> (od 1.8.12). Z niej wynika liczba kolumn, a poniżej dwóch siatka nie schodzi.'],
  '--gallery-ratio':         ['Galeria', 'Kadr <code>.gallery-tile</code>, domyślnie <code>4 / 3</code>. Na przykład <code>1</code> daje kwadraty.'],
  '--gallery-gap':           ['Galeria', 'Odstęp między kafelkami <code>.gallery-grid</code>, domyślnie 8px.'],
  '--btn-expand-size':       ['Przyciski', 'Bok zwiniętego <code>.btn-expand</code>, domyślnie 44px (od 1.8.12).'],
  '--avatar-size':           ['Awatar', 'Średnica <code>.avatar</code>, domyślnie 36px (od 1.8.12). Można ustawić na rodzicu, na przykład na całej liście. Inicjały rosną razem z nią.'],
  '--avatar-bg':             ['Awatar', 'Tło pod inicjałami, domyślnie jasny odcień <code>--primary</code> (od 1.8.12). Ustawiając własny kolor, ustaw też <code>--avatar-color</code>.'],
  '--avatar-color':          ['Awatar', 'Kolor inicjałów, domyślnie <code>--text-main</code> (od 1.8.12).'],
  '--checklist-padding':     ['Lista z odhaczaniem', 'Odstęp nad i pod pozycją <code>.checklist</code>, domyślnie 8px (od 1.8.12). Mniejsza wartość daje gęstszą listę. Na ekranie dotykowym wiersz i tak ma co najmniej 44px.'],
  '--skeleton-lines':        ['Szkielety', 'Ile linii tekstu rysuje jeden <code>.skeleton</code>, domyślnie 1 (od 1.7.64). Ustawiasz w <code>style</code> na elemencie: <code>style="--skeleton-lines: 3"</code> to akapit.'],
  '--skeleton-last-line':    ['Szkielety', 'Szerokość ostatniej linii akapitu, domyślnie <code>60%</code>. Przy jednej linii nie działa - pojedyncza linia zostaje pełna.'],
  '--skeleton-line-height':  ['Szkielety', 'Odstęp linii szkieletu, domyślnie <code>1.5em</code>. Ustaw na <code>line-height</code> projektu, jeśli jest inny, inaczej podmiana szkieletu na tekst przesunie stronę.'],
  '--skeleton-bg':           ['Szkielety', 'Kolor plam, domyślnie 10% koloru tekstu na przezroczystym - ten sam odcień w obu motywach bez drugiej wartości.'],
  '--skeleton-shine':        ['Szkielety', 'Kolor przesuwającego się połysku, domyślnie powierzchnia karty w 70%. Na kolorowym tle ustaw kolor tego tła.'],
  '--skeleton-speed':        ['Szkielety', 'Czas jednego przejścia połysku, domyślnie <code>1.6s</code>.'],
  '--skeleton-height':       ['Szkielety', 'Wysokość <code>.skeleton-block</code>, domyślnie <code>8rem</code>. Zamiast niej można dać <code>aspect-ratio</code>.'],
  '--skeleton-size':         ['Szkielety', 'Średnica <code>.skeleton-circle</code>, domyślnie <code>2.5rem</code> - dopasuj do awatara, który przyjdzie.'],
  '--otp-size':              ['Kod jednorazowy', 'Bok kratki pola <code>.otp</code>, domyślnie <code>3rem</code> (od 1.8.2). Na wąskim telefonie kratki i tak się zwężają, żeby sześć zmieściło się w 320 px.'],
  '--otp-gap':               ['Kod jednorazowy', 'Odstęp między kratkami <code>.otp</code>, domyślnie jedna jednostka odstępu (8px).'],
  '--indicator-bg':          ['Wskaźnik', 'Tło wskaźnika BEZ klasy koloru, domyślnie <code>--primary</code> (od 1.7.63). Własny kolor projektu (np. „czerwień powiadomień” marki) ustaw na <code>:root</code> albo kontenerze. Klasa <code>.indicator-danger</code> itd. na elemencie wygrywa z tokenem - to wybór zapisany w markupie.'],
  '--indicator-color':       ['Wskaźnik', 'Kolor liczby albo ikony we wskaźniku bez klasy koloru, domyślnie <code>--btn-text-light</code>. Ustaw razem z <code>--indicator-bg</code>, żeby para miała kontrast.'],
  '--indicator-dot-size':    ['Wskaźnik', 'Średnica <code>.indicator-dot</code>, domyślnie <code>0.625rem</code> = 10px.'],
  '--indicator-inset':       ['Wskaźnik', 'O ile punkt zaczepienia wskaźnika leży w głąb rodzica od jego rogu. Domyślnie 0, a na <code>.rounded-circle</code> 14,645%, czyli dokładnie na okręgu. Ustaw na rodzicu albo wskaźniku, gdy kształt jest inny (pigułka, mocno zaokrąglony kwadrat).'],
  '--indicator-ring-color':  ['Wskaźnik', 'Kolor pierścienia, który oddziela wskaźnik od tego, co przykrywa. Domyślnie <code>--bg-surface</code> - ustaw na kolor tła wokół, jeśli przycisk stoi na innym (np. na zdjęciu albo kolorowym pasku).'],
  '--indicator-ring-width':  ['Wskaźnik', 'Grubość pierścienia, domyślnie <code>2px</code>. <code>0</code> wyłącza pierścień.'],
  '--toast-stack-offset':    ['Toasty', 'O ile każda starsza karta wystaje spod poprzedniej w stosie toastów, domyślnie <code>10px</code> (od 1.7.61). Ustaw na <code>:root</code> - toasty buduje JS, więc nie ma markupu na <code>style=""</code>.'],
  '--toast-stack-scale':     ['Toasty', 'O ile każda starsza karta jest mniejsza od poprzedniej, domyślnie <code>0.05</code> (5% na krok). <code>0</code> daje karty równej szerokości.'],
  '--toast-stack-visible':   ['Toasty', 'Ile kart stosu widać naraz, łącznie z przednią, domyślnie <code>3</code>. Dalsze znikają z widoku, ale zostają w kolejce i wysuną się, gdy przyjdzie ich kolej.'],
  '--_toast-depth':          ['Toasty', 'Miejsce toastu w stosie: 0 to przedni, 1 i dalsze leżą za nim. Ustawia je <code>molique-script.js</code> na każdym toaście (nie ustawiaj sam); z niej liczone jest przesunięcie, pomniejszenie, kolejność warstw i wygaszanie kart poza widoczną głębią.'],
  '--_toast-front-h':        ['Toasty', 'Wysokość przedniego toastu, mierzona przez <code>molique-script.js</code> przy każdej zmianie stosu (nie ustawiaj sama). Karty za nim ją przejmują, żeby dłuższy komunikat schowany z tyłu nie wystawał spod przedniego.'],
  '--_toast-front-w':        ['Toasty', 'Szerokość przedniego toastu, mierzona razem z wysokością (nie ustawiaj sama). Toast ma szerokość od treści (280-350px), więc bez niej dłuższy komunikat z tyłu wystawał bokiem spod krótszego przedniego.'],
};

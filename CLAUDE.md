# molique - zasady pracy nad frameworkiem (ten plik, nie klient WP)

Ten plik dotyczy pracy nad **samym frameworkiem molique** (to repo:
silnik CSS, komponenty, strona molique.dev, pakiety npm, JIT/CLI).
Globalne zasady WordPress (namespaces, Service Locator, bezpieczeństwo
PHP itd. z `~/.claude/CLAUDE.md` / `c:\Praca\CLAUDE.md`) dotyczą
projektów *klienckich korzystających z* molique - większość z nich nie
ma tu zastosowania, bo to nie jest wtyczka WordPress.

Design-system dictionary (`~/.claude/molique.md`) obowiązuje też tutaj -
to źródło prawdy dla nazw klas przy pisaniu HTML/CSS w tym repo, dokładnie
tak samo jak w projektach klienckich.

## Definition of Done - każda nowa klasa/komponent publiczny

Ustalone 2026-07-28 po tym, jak `.stat-tile` (v1.7.11) trafił wszędzie
poza `llms.txt` i wymagał osobnego, drugiego wydania (v1.7.12) tylko po
to, żeby domknąć lukę. Poniższa tabela to lista kontrolna, nie
sugestia - przed uznaniem zmiany za skończoną, przejdź ją całą.

| # | Miejsce | Kiedy dotyczy |
|---|---|---|
| 1 | SCSS komponentu + rejestracja w `_components.scss` (lub właściwym aggregatorze) | zawsze |
| 2 | `tools/builder-i18n.data.js` - opis PL/EN/DE dla nowego pliku komponentu, prostym językiem, bo czyta go odwiedzający konfigurator (nagłówek SCSS już tam nie trafia) | zawsze (nowy plik `.scss` w `components/`) - **build się nie zbuduje bez tego**, to pierwsza z TRZECH bramek na liście (pozostałe: punkty 4 i 4a) |
| 3 | `src/docs-*.html` (PL/EN/DE) - żywy przykład + tabela klas na właściwej stronie referencyjnej | zawsze (nowa klasa publiczna) |
| 4 | `tools/cheatsheet.data.js` - wpis w spisie klas (PL/EN/DE naraz) | zawsze (nowa klasa publiczna) - **drugi punkt-bramka na liście**: `tools/gen-cheatsheet.js` przerywa build, gdy w skompilowanym CSS jest klasa bez wpisu ALBO gdy wpis wskazuje klasę, której już nie ma. `src/docs-classes.*.html` NIE edytujesz - to `<include>` partiala generowanego do `.gitignore`. Bramka sprawdza też klasy użyte w `demo`: `.status-dot` miało podgląd z nieistniejącą `.status-success` i był niewidoczny. Klasa będąca wyłącznie hakiem dla JS (bez reguły CSS, jak `.btn-magnetic`) dostaje `cssless: true`. `tags` to NIE dowolne słowa, tylko klucze ze słownika `TAGS` na górze tego pliku - nieznany klucz wywala build; nowy problem do wyszukania = najpierw nowy klucz z rdzeniami PL/EN/DE |
| 4b | `tools/component-classes.data.js` - do której strony `examples-*` należy wiersz ze spisu klas | gdy klasa ma swoją stronę komponentu: z tych `id` build składa tabelę „Klasy” pod przykładami w trzech językach. **Bramka:** nieznane `id` albo strona komponentu bez wpisu i bez własnej tabeli przerywa build |
| 4a | `tools/variables-doc.data.js` - opis każdej nowej zmiennej CSS | zawsze (nowa `--zmienna` w SCSS) - **trzecia bramka**, odkryta 2026-11-25 przy spinnerach (lista mówiła wtedy o dwóch): `tools/gen-variables-doc.js` przerywa build, gdy w SCSS jest zmienna bez opisu. Dwie mapy: `COMPONENT` dla prywatnych `--_nazwa` (format `['Grupa', 'internal', 'opis']`), `INPUT` dla tokenów, które ustawia integrator (`['Grupa', 'opis']`). Grupa to dowolna etykieta tekstowa - `GROUPS` na górze pliku dotyczy wyłącznie zmiennych globalnych z `:root` |
| 5 | `llms.txt` (jeden plik, PL) | zawsze (nowa klasa publiczna) - `docs-llms.html` regeneruje się z niego automatycznie, nic więcej nie trzeba ręcznie edytować |
| 6 | `~/.claude/molique.md` (globalny słownik użytkownika, poza tym repo) | zawsze (nowa klasa publiczna) - inaczej Claude pracujący nad projektem klienckim nie wie, że klasa istnieje |
| 7 | `src/examples-*.html` | TYLKO gdy komponent wchodzi w skład większej, realistycznej kompozycji (dashboard, strona ofertowa). Pojedyncze atomy (jak `.stat-tile`) NIE dostają własnej strony examples. |
| 8 | `src/docs-roadmap.html` (PL/EN/DE) | gdy zmiana zamyka istniejący punkt roadmapy (usuń jego `<li>`, a pustą sekcję razem z nagłówkiem) LUB rodzi nowy pomysł na przyszłość (dopisz `<li><h3>…</h3><p>…</p></li>`). Liczników już tam nie ma |
| 9 | `src/changelog.html` (PL/EN/DE) | zawsze - patrz zasada wersjonowania niżej i „Changelog” w „Pozostałe strony” |
| 10 | `src/index.html` (PL/EN/DE) | TYLKO dla zmian "na afiszu" (nowa strona, duży nowy moduł jak JIT/CLI). Pojedynczy komponent tego nie dostaje. |
| 11 | `tools/site-nav.data.js` (PL/EN/DE naraz) | TYLKO przy nowej stronie (nie przy dopisce do istniejącej). **Bramka:** `tools/gen-site-nav.js` przerywa build, gdy strony z `src/` nie ma w nawigacji albo nawigacja wskazuje plik, którego brakuje w którymś języku. Z tych danych powstaje indeks palety `Ctrl K`. Nowa strona komponentu potrzebuje też rysunku i klas do szukania, patrz „Spis komponentów” niżej |

## Rama strony dokumentacji i komponentu (`<main class="site-doc">`)

Strona zapisuje tylko treść: `<main class="site-doc">` z `<h1>` jako bezpośrednim
dzieckiem, `<p class="site-lead">` i `<section>` z `<h2>`. Resztę dokłada
w buildzie `tools/site-doc-frame.js` z danych `tools/site-nav.data.js`: sidebar,
okruszki, klasę komponentu przy `h1`, `id` nagłówków, „Na tej stronie”,
Wstecz/Dalej i pasek nad kodem z `.btn-copy`. Wygląd siedzi w `site/molique-site.css`.

- Stary adres `#kotwica` ma działać dalej? Wpisz `id` na `<h2>` ręcznie, inaczej
  powstaje z tekstu nagłówka i zmieni się razem z nim.
- Styl tekstu strony kończy się na `.component-preview`
  (`@scope (.site-doc) to (.component-preview)`), więc demo pokazuje czysty
  framework. Nie dopisuj reguł, które wchodzą do środka podglądu.
- Etykietę paska nad kodem zgaduje `languageOf()` (HTML, PHP, CSS, JavaScript,
  Terminal, w ostateczności „Kod”). Gdy się myli, wpisz `data-lang="CSS"` na
  `.component-code`.
- **Tabela „Klasy” i „Pułapki” na stronie komponentu są generowane**
  (`tools/site-doc-reference.js`). Opisy klas żyją tylko w `cheatsheet.data.js`.
  Pułapka żyje tylko na stronie `docs-*`: `<li data-components="examples-buttons">`
  w `ol.site-doc-traps` pokazuje ją też na stronie przycisków, w tym samym języku.
  Taka pułapka musi być zrozumiała poza swoją stroną: bez „sekcja 5”, bez
  `href="#..."` (to przerywa build), z linkiem `docs-...#kotwica`.
- Klocki treści: `div.site-doc-note` (ramka z uwagą), `div.overflow-auto >
  table.table.site-doc-table` (nazwa w `<th scope="row">`, od trzech kolumn
  `data-label` na komórkach, bo na telefonie wiersz układa się w stos),
  `ul.site-doc-links` (odsyłacze). Bez klas ozdobnych: utilities mają
  `!important` i wygrają ze stylem strony.
- **Pasek strony ma `.navbar-sticky`, choć się nie chowa.** `molique-script.js`
  steruje PIERWSZYM paskiem `.navbar-sticky/-transparent/-pill` na stronie. Bez tej
  klasy było nim demo na `examples-navbar` i po przewinięciu wyrywało się z ramki.
- Demo potrzebujące całego okna (panel admina) stoi w `iframe srcdoc`:
  `src/partials/demo-admin-layout.html`, a pasek reagujący na przewijanie strony:
  `src/partials/demo-navbar.html`. Drugi `h1` w demie zamień na `h2`
  z tym samym wyglądem, `test:site` liczy je na stronie.
- **Zdjęcia do przykładów leżą u nas**, w `site/photos/<nazwa>-<szerokość>.webp` (200, 400, 800, 1200).
  Zdjęcie z Unsplash zniknęło kiedyś z 12 plików naraz i nikt tego nie zauważył. `test:site` nie
  przepuszcza niczego, co strona wczytuje z cudzego serwera.
- Partiali `docs-sidebar` i `examples-sidebar` już nie ma: listę stron rysuje
  rama z `tools/site-nav.data.js`.

## Spis komponentów (`src/components.html`)

Strona zapisuje nagłówek, lead i pole szukania. Grupy, kafelki i listę grup dokłada
w buildzie `tools/site-component-index.js`.

- **Nowy komponent to wpis w trzech plikach**, każdy brak przerywa build:
  `tools/site-nav.data.js` (nazwa, klasa, słowa), `tools/component-classes.data.js`
  (klasy do tabeli, a gdy strona ma własną tabelę, to w `OWN_TABLE`)
  i `tools/component-thumbs.data.js` (dwie ścieżki SVG, 120×64: szare otoczenie
  i element w kolorze marki).
- **Słowa do szukania sprawdź w obu liczbach.** Kafelek „Tabele B2B” nie znajdował
  się po wpisaniu „tabela”, bo tekst kafelka to podciąg, a nie odmiana. Rdzeń
  (`tabel`) idzie do `tags`. Dopisuj też problem („usun” przy modalach), ale tylko
  to, co strona komponentu naprawdę pokazuje. Te same słowa czyta paleta i sidebar.
- Szukanie po klasie bierze klasy z tabeli komponentu, więc `.row-title` znajduje
  „Data rows”. Atrybuty `data-*` są pominięte, bo „data” łapało je wszystkie.
- Liczba komponentów w tekście: `{{ __componentCount }}` (z odmianą), nigdy z ręki.
- Pilnuje tego `npm run test:site`: kolejność kafelków, okruszki
  `components#<grupa>` i lista haseł `SEARCHES`. Nowe hasło dopisz tam.

## Spis klas (`src/docs-classes.html`)

Tabele robi `tools/gen-cheatsheet.js` z `tools/cheatsheet.data.js` (sekcja na każdą
kategorię), a listę kategorii dokłada w buildzie `tools/site-class-index.js`.

- **Adresy `#cat-<id>` są publiczne.** Zmiana `id` kategorii psuje cudze linki.
- `demo` stoi pod opisem, wyrównane do lewej, w polu 280 px. `'-'` znaczy, że nie ma
  czego pokazać. Styl tekstu strony tam nie sięga (granica `@scope` w arkuszu).
- Pole szukania musi być pierwszym `data-search-target` na stronie, bo paleta i spis
  komponentów linkują tu z `?q=`.
- Oba spisy mają wspólną ramę: `tools/site-index-frame.js` i `initIndex`
  w `site/molique-site.js` (liczniki grup, zaznaczanie bieżącej).
- Pilnuje tego `test:site` (adresy, wiersze, podglądy, hasła, każdy link z palety)
  i `test:cheatsheet` (słownik rdzeni).
- **`ERR_ADDRESS_IN_USE` w teście z przeglądarką to brak wolnych portów**, a nie
  usterka strony: nowe okno na każdy widok otwiera nowe połączenia i po kilku
  uruchomieniach strony wczytują się bez CSS. Używaj tych samych okien wielokrotnie.

## Strona główna (`src/index.html`)

Kafelki grup, kratki wagi, tarcze Lighthouse, próbki koloru i blok `:root` dokłada w buildzie
`tools/site-home.js`. Reszta to zwykły HTML w trzech językach.

- **Wybór działa bez JavaScriptu.** Część panelu, przykład i kolor to `<input type="radio">`,
  a skutek robi `:has()` w sekcji 9 `site/molique-site.css`. Nowa pozycja to pole
  w trzech plikach i dopisany selektor w arkuszu. Bez niego klik nic nie robi i nie ma błędu,
  łapie to dopiero `test:site`.
- Kolory próbek stoją w dwóch miejscach: `COLORS` w `site-home.js` (kod na ekranie)
  i na końcu sekcji 9 (strona). Każdy ma jaśniejszą wersję na ciemny motyw.
- **„Ostatnio doszło” aktualizuje się ręcznie** (cztery karty, trzy języki), gdy wchodzi
  komponent, który warto pokazać. To jedyne takie miejsce, liczby liczą się same.
- **Waga CSS** (`{{ __cssWeight.core }}` itd.) pochodzi z `tools/css-weight.data.json`. Gdy
  `test:site` powie, że się zestarzała, uruchom po buildzie `node tools/measure-css-weight.mjs`,
  a trzy README, `llms.txt` i `llms-content.en/de.html` popraw ręcznie: tam liczby są wpisane.
- **Tarcze Lighthouse** (jedna kreska to jeden punkt) biorą wyniki z `tools/lighthouse.data.json`,
  a zapisuje go `node tools/measure-lighthouse.mjs`: najsłabszy wynik z trzech języków na
  telefonie i komputerze. Uruchom go po każdej zmianie tej strony i nie wpisuj liczb ręcznie.
  Z nazwami stron (`node tools/measure-lighthouse.mjs builder examples-tabs.en`) tylko wypisuje
  wyniki i niczego nie zapisuje.
  Nagłówek obiecuje cztery setki, więc przy niższym wyniku build się zatrzyma.
- „Narzędzia” w pasku prowadzą do sekcji na tej stronie (`#narzedzia`, `#tools`).
- `css/molique-style-icon-anim.css` build zostawia tylko na stronach, które mają
  `.icon-anim*` w atrybucie `class`, i przenosi go tam z `<head>` na koniec strony
  (`placeIconAnim` w `vite.config.js`). Dlatego animowanych ikon nie ma w pasku strony: arkusz
  108 KB ładowałby się wszędzie.
- Adres zestawu ikon dostaje w buildzie `?v=<wersja>` (`versionIcons`). Serwer trzyma pliki rok,
  więc bez tego nowa ikona jest pusta u każdego, kto już był na stronie. W źródle pisz zwykły adres.
- Warstwy tła przycina `overflow: hidden` na `.site-layers`, nie na sekcji. `clip` Lighthouse
  pomija i zgłasza zły kontrast tekstu pod spodem.
- Tarcze Lighthouse napełniają się raz: `initDials()` w `site/molique-site.js` daje `.is-waiting`,
  potem `.is-winding`, a po animacji zdejmuje obie. Kreski i liczbę rusza jedna zmienna `--site-score`.
  Bez JavaScriptu i przy ograniczonym ruchu tarcze są od razu pełne.

## Pozostałe strony (changelog, pobieranie, konfigurator, edytor, polityka, blog, 404)

- **Changelog.** Nowa wersja to `<article class="site-release" id="vX.Y.Z">` na początku sekcji
  bieżącego miesiąca, wzór stoi w nagłówku `tools/site-changelog.js`. Miesiąc zaczyna się od
  `<section id="RRRR-MM">` z `<h2>`. Listę miesięcy, liczniki, link na numerze i szukanie po
  numerze dokłada build, a zły albo powtórzony `id` go zatrzymuje. `test:site` pilnuje, że
  na górze jest wersja z `package.json` i że trzy języki mają tyle samo zmian i punktów.
- Adresy `#vX.Y.Z` w changelogu i `#nawigacja`, `#formularze` itd. w roadmapie są publiczne.
- **Strona bez ramy dokumentacji** to `<main class="site-page">`: `.site-page-head` z tytułem,
  dalej sekcje `.site-space`. Kolumna tekstu to `.site-prose`, dwa albo trzy teksty obok
  siebie `.site-cols`, wybór rysowany jak przyciski `.site-chips`. Pasek nad kodem dokłada
  build, tak jak w dokumentacji.
- **Pobieranie:** wybory to pola radio, adres ZIP-a i rozmiar ustawia `src/download.js`.
- **Konfigurator:** listę rysuje `src/builder.js` z `dist/chunks/manifest.json`. Opisy trafiają
  do `innerHTML`, więc `<` jest tam zamieniane: `<details>` z opisu robił się kiedyś elementem.
- **Zależności modułów** liczy `tools/gen-chunks.js` z klas w SCSS. Klasa wewnątrz `:not(...)`
  się nie liczy, bo to klasa pominięta: `_base.scss` wymienia tak tabele i karuzelę, i kiedyś
  każda paczka była przez to o 5 KB większa. Odznaczenie modułu, którego potrzebuje inny
  zaznaczony, pokazuje `#sum-missing` i przycisk, który go przywraca.
- Waga w podsumowaniu dochodzi do nowej wartości w 450 ms (`moveWeight()`). Czytając ją w teście,
  poczekaj na koniec ruchu.
- Lista modułów powstaje w skrypcie, więc `#builder-loading` trzyma wysokość ekranu. Bez tego
  stopka skacze przy starcie, a Lighthouse na telefonie spada do 90.
- **Edytor motywu** to komponent frameworka, a wygląd strony dają reguły `.te-page` w arkuszu
  strony. Na telefonie `.theme-editor` i `.te-controls` muszą mieć `overflow: visible`, inaczej
  przyklejony pasek zjeżdża na tytuł.
- **Podgląd linku** (`og:*`) dokłada `partials/head.html`: tytuł i opis strony, a do tego obrazek
  w jej języku, `site/share-pl.png`, `-en`, `-de` (1200 × 630). Obrazek to przestawiona strona
  główna. Gdy zmieni się jej wygląd albo nagłówek nad „kodem i wynikiem”, po buildzie uruchom
  `node tools/make-share-images.mjs` (Playwright przez `NODE_PATH`) i zbuduj stronę jeszcze raz.
- **Blog** to przykład w ramce `.site-sample`, zbudowany tylko z klas molique.
- **404** ma `<base href="/">` i `noindex`, a stoi na samych klasach molique, bez `site-`.
- **Długie niemieckie słowa w tytułach** potrzebują `&shy;` („Datenschutz&shy;erklärung”).
  Tekst wychodzi wtedy z pudełka, a pudełko się mieści, więc `test:site` mierzy też sam tekst.

## Kiedy wersjonować, a kiedy batchować

Nie każda zmiana dostaje własny bump wersji + osobny deploy. Rozróżnienie:

- **Realna zmiana (wersjonuj i wdróż od razu):** nowy komponent, nowa
  klasa, zmiana zachowania/wyglądu, poprawka buga, nowa strona. Pełny
  cykl: bump `package.json` → `node tools/sync-version.js` →
  `npm install --package-lock-only` → `powershell -File
  tools/build-packages.ps1` (+ usuń stare ZIP-y) → `npm run build` →
  commit → push → deploy → `curl` weryfikacja na żywo.
- **Domknięcie/porządek (batchuj):** brakujący wpis w cheat-sheecie/
  llms.txt/roadmapie do czegoś, co już jest live; literówka w docsach;
  drobna redakcja opisu. NIE rób dla tego osobnego wydania - zostaw
  zmianę w working tree (lub zwykły commit bez bumpa wersji, bez
  deployu) i dolicz ją do NASTĘPNEJ realnej zmiany, kiedy i tak trzeba
  będzie robić pełny cykl. Jeśli nie wiadomo, kiedy nastąpi następna
  realna zmiana, a poprawka jest publicznie widoczna (np. zła informacja
  w dokumentacji) - zapytaj, zamiast zgadywać.

## Arkusz dla wtyczki WordPress rozacki-molique

Wtyczka-biblioteka `rozacki-molique` (kopie w `C:\xampp\htdocs\*\wp-content\plugins\`)
przyjmuje JEDEN plik CSS, a repo buduje rdzeń i moduły osobno. Kompletny plik
(rdzeń + wszystkie `molique-style-*.scss` poza `docs`) składa
`tools/build-rozacki-molique.mjs` prosto ze źródeł SCSS, w `postbuild`, do
`build/rozacki-molique/` (w `.gitignore`). Do wgrania w panelu wtyczki
(Ustawienia → Molique) idzie `molique-complete.min.css`. Nowy moduł trafia tam
sam; moduł, który ma zostać poza wtyczką, dopisz do `EXCLUDED` w skrypcie.

Źródłem wtyczki jest kopia w `C:\xampp\htdocs\rozacki-com\wp-content\plugins\rozacki-molique`
(jedyna w gicie, repo rozacki-com). Pozostałe instalacje są jej kopiami.
`npm run build:rozacki-molique -- --plugin=<ta ścieżka>` (albo zmienna
`ROZACKI_MOLIQUE_PLUGIN_DIR`, wtedy także w `postbuild`) odświeża w niej pliki
z frameworka (`molique-bundled.css`, `assets/fonts/`, `molique-char-count.js`)
i pakuje `build/rozacki-molique/rozacki-molique-<wersja>.zip`. ZIP robi
`tar.exe`, a nie `Compress-Archive`: PowerShell 5.1 zapisuje ścieżki
z backslashami, które WordPress na Linuksie rozpakowuje jako nazwy plików.

## Pakiety npm - łatwo o dryf, bo publish jest ręczny

Odkryte 2026-07-29, gdy `molique` na npm okazał się zamrożony na 1.7.7,
mimo że molique.dev było już przy 1.7.18 (11 wersji różnicy) - nikt nie
zauważył, bo `npm run build`/deploy strony **nigdy nie dotyka npm**, to
osobna, ręczna ścieżka.

- **`molique` (framework CSS)** - `npm/molique/` jest w `.gitignore`
  (generowany na nowo za każdym razem). Przed publikacją zawsze:
  `node tools/build-npm-molique.mjs` (synchronizuje wersję z korzeniem
  `package.json`, kopiuje CSS/SCSS/JS/img/flags, tłumaczy komentarze na
  EN). Zwróć uwagę na log `[en] Brakujące wpisy` - jeśli >0, część
  nowych komentarzy PL w SCSS nie ma jeszcze tłumaczenia w
  `tools/i18n-comments/dict.en.json`/`dict.de.json` (workflow: patrz
  `tools/i18n-comments/extract-worklist.mjs` + `apply-translations.mjs` -
  Claude odpowiada za jakość tłumaczeń, nie olewaj tego przy realnej
  publikacji, ale to osobny,
  większy krok niż sam release strony, więc nie musi blokować KAŻDEGO
  bumpa wersji, jeśli akurat nic nowego nie doszło w komentarzach).
- **`molique-jit` (silnik JIT + CLI)** - źródło w `tools/jit/package/`,
  wersjonowane bezpośrednio w jego `package.json` (osobna numeracja od
  frameworka, np. `0.2.1` - nie synchronizuj jej z wersją strony).
- **Publikacja wymaga 2FA/OTP z przeglądarki użytkownika - Claude NIE
  MOŻE tego zrobić samodzielnie.** Po przygotowaniu paczki (krok wyżej)
  zawsze kończy się na: "gotowe do `npm publish` - potrzebuję Twojego
  OTP, uruchom `cd npm/molique && npm publish` (lub `cd
  tools/jit/package && npm publish`) i podaj kod, albo zrób to sam".
- **Kiedy o tym pamiętać:** nie przy KAŻDYM bumpie `package.json` (byłoby
  to nadgorliwe dla drobnych poprawek), ale zawsze gdy zmiana dotyczy
  czegoś, co realnie trafia do paczki npm (CSS/SCSS/JS rdzenia, nie
  strona molique.dev) LUB gdy minęło kilka wersji odkąd ktoś ostatnio
  sprawdzał `npm view molique version` / `npm view molique-jit version`
  względem `package.json` w repo.

## Dyscyplina gita - repo bywa współdzielone przez równoległe sesje

W praktyce w tym repo działa czasem więcej niż jedna sesja Claude Code
naraz (ten sam katalog roboczy). Konsekwencje:

- Przed `git add` zawsze rób `git status --short` i staguj **wyłącznie
  pliki, które sam zmieniłeś** - nigdy `git add -A` / `git add .`.
  W tej sesji wielokrotnie w `tools/jit/` leżała nieukończona praca
  innej sesji (nowe generatory `make:*`, testy) - zostawiona nietknięta.
- Przed `git push` rób `git fetch origin` i sprawdź `git status --short
  --branch` - jeśli `ahead N` bez `diverged`, push będzie czystym
  fast-forwardem nawet jeśli ktoś inny scommitował coś pomiędzy Twoimi
  krokami. Jeśli jest `diverged`, zatrzymaj się i zapytaj, zanim
  cokolwiek zrobisz - nie rozwiązuj konfliktu samodzielnie bez pytania.
- Nigdy nie usuwaj/nie nadpisuj plików w `.claude/` - to lokalna
  konfiguracja narzędzia, nie część projektu.

## Testy: `npm test`

`npm test` puszcza wszystkie skrypty `test:*` z `package.json`, po sześć naraz (`tools/run-tests.mjs`),
ok. 2,5 minuty. Nowy zestaw dołącza sam, wystarczy jego skrypt. Tylko część: `npm test -- toast modal`.

- Zestawy przeglądarkowe potrzebują Playwrighta przez `NODE_PATH`. Bez niego kończą się kodem 0, więc podsumowanie
  liczy je osobno jako SKIP: to nie jest zaliczony test.
- `test:site` sprawdza zbudowaną stronę, więc najpierw `npm run build`.

## Znane pułapki (żeby nie powtarzać tych samych błędów)

- **Opis strony (`description` w `locals`) ma najwyżej 165 znaków**, bo Google ucina dłuższy. Pilnuje tego `test:site`.
- **`.htaccess` nie trafia do `_site`.** Po jego zmianie trzeba go wgrać na serwer osobno. Tam jest też przekierowanie
  z `www.molique.dev`.

- **Apostrof w `locals='{"..."}'`:** atrybut `locals` na
  `<include src="partials/head.html">` jest w pojedynczym cudzysłowie -
  angielski apostrof dzierżawczy ("molique's...") albo skrót ("it's",
  "don't") wewnątrz tego atrybutu łamie parsowanie JSON-a
  (`ReferenceError: 'x' is not defined` przy buildzie). Przed
  commitowaniem nowego `locals='...'` sprawdź, że w środku nie ma
  apostrofu - albo przeformułuj zdanie, nie próbuj escapować.
- **`css/molique-style.css` (i pozostałe bundle) nie kompilują się same
  z `npm run build`** - trzeba je ręcznie przekompilować po zmianie w
  `css/scss/**` przez `node node_modules/sass/sass.js
  css/scss/molique-style.scss css/molique-style.css --style=expanded
  --no-source-map` (a dla bundli modułowych analogicznie z właściwym
  plikiem wejściowym), ZANIM odpalisz `npm run build` - inaczej Vite
  skopiuje starą, nieaktualną wersję do `_site/`.
- **Kolor ikon/statusów:** zawsze warianty `-text` (`--success-text`,
  `--warning-text`, `--danger-text`, `--info-text`) dla tekstu/ikon na
  jasnym tle, nigdy gołe `--success`/`--warning` itd. - te drugie są
  dobrane pod tła, nie pod kontrast tekstu.
  Tekst na 10% tle z WŁASNEGO koloru (`.bg-*-subtle`, `.btn-outline-soft` pod
  kursorem) ma mniejszy kontrast niż na białym: niebieski spadał tam do 3,78.
  Od v1.8.9 wszystkie cztery `-text` są liczone przez `color-mix` z bazy,
  a `npm run test:interactions` mierzy je na stronie i na karcie, w obu motywach.
- **ŻADEN plik częściowy nie owija się we własny `@layer` - stan od
  v1.7.32, egzekwuj to przy każdym nowym pliku.** Warstwę nadaje
  WYŁĄCZNIE entry point (`molique-style*.scss`), owijając cały import.
  Dodatkowe owinięcie W ŚRODKU pliku tworzy podwarstwę
  (`components.components`) i psuje kaskadę w obie strony, zależnie od
  `!important`:
  - deklaracje zwykłe: podwarstwa PRZEGRYWA z nieowiniętymi regułami tej
    samej warstwy, niezależnie od kolejności i specyficzności (realny bug:
    `.stat-tile` ustawiało `flex-direction: row`, ale wygrywało `column`
    z nieowiniętego `.card` - ikona lądowała nad tekstem; v1.7.14);
  - deklaracje `!important`: kolejność warstw jest ODWRÓCONA, więc
    podwarstwa WYGRYWA - a przy okazji `!important` spoza jakiejkolwiek
    warstwy jest najsłabszy w całej kaskadzie autora. To drugie zgłosił
    użytkownik, któremu nadpisanie `.bg-dark` z własnego arkusza cicho
    przegrywało: różnica granatu #14162B vs #16233C, nie do wychwycenia
    okiem, znaleziona dopiero pomiarem pikseli.
  W v1.7.32 zdjęto owinięcie z 36 plików (skrypt + weryfikacja: wszystkie
  8 bundli identycznych po spłaszczeniu warstw, zero selektorów, dla
  których zmienił się zwycięzca). Nie przywracaj tego wzorca.
- **Konsekwencja dla projektów klienckich:** utilities molique mają
  `!important` wewnątrz warstwy, więc nadpisanie klasy narzędziowej ze
  zwykłego, bezwarstwowego arkusza NIE ZADZIAŁA - i to niezależnie od
  spłaszczenia. Właściwa droga to zmiana zmiennej (`--bg-dark-fixed`,
  `--footer-accent`, `--pricing-ribbon`, `--form-check-size`), a nie
  walka z kaskadą. Nowe utilities z zaszytą wartością zawsze wystawiaj
  jako token.
- **Keyframe NAZYWAJ PO KOMPONENCIE i definiuj W JEGO PLIKU.** Chunki
  (`dist/chunks/molique-*.css`) buduje `tools/gen-chunks.js` PER KOMPONENT,
  więc `@keyframes` o nazwie generycznej nie należy do żadnego chunka - a
  w praktyce nie trafiał nigdzie. Zdarzyło się to DWA razy: `fadeInDown`
  (`.dropdown-menu`, `.custom-select-dropdown`, `.select-search-menu`)
  i `fadeIn` (`.radial-value`, `.feedback-invalid`, `.tab-pane`) - sześć
  martwych referencji, zero efektu, zero ostrzeżenia (Sass kompiluje,
  przeglądarka ignoruje nieznaną nazwę, konsola czysta). Wzorzec jest
  w repo od dawna: `toastEnter`, `adminDrilldownPanelIn`, `pingDot`.
  Pilnuje tego `npm run test:css` - wywala się, gdy animacja odwołuje się
  do `@keyframes` spoza TEGO SAMEGO pliku.
- **Popover kotwiczony niejawnie MUSI mieć `position-anchor: auto`.**
  Wartość początkowa to `normal`, a `normal` zachowuje się jak `none`,
  dopóki nie użyjesz `position-area` - poleganie na domyślce zostawia
  `anchor()` bez kotwicy (wartość nieprawidłowa na etapie wartości
  obliczonej → `top: auto` → element w pozycji statycznej). Brakowało tego
  w `.dropdown-menu[popover]` i `.popover-context`. Osobno: sama niejawna
  kotwica to Chrome/Edge 133+, a `anchor()` jest starsze (Chrome 125), więc
  `@supports not (top: anchor(bottom))` NIE łapie przedziału 125-132 i
  żadne zapytanie o cechę tego nie wykryje - dlatego przedział domyka
  `js/modules/molique-popover-anchor.js` (jawna `anchor-name` na triggerze
  + `position-anchor` na menu, na kliknięciu, delegowane z `document`),
  a wymóg jest postawiony wprost w README, `docs.html` i `llms.txt`:
  z JS Chrome/Edge 125+, na samym CSS 133+. Testy:
  `npm run test:popover-anchor`.
- **Wejście `.modal-dialog` NIE animuje `opacity` (stan od v1.7.33).**
  `opacity: 0` w `@starting-style` + przejście `display`/`overlay`
  `allow-discrete` dawało na iOS Safari przyciemnienie bez okna (trzy
  zgłoszenia z produkcji Briko): `::backdrop` nie ma animacji, więc gdy
  przejście nie ruszyło, tło było, a okno zostawało przezroczyste, przy
  całkowicie nieaktywnej stronie pod spodem. Wejście animuje tylko
  `transform`, wyjście może wygaszać. Karta trzyma limit przez łańcuch
  flex (`min-height: 0`), nie `max-height: 100%` od rodzica bez `height`.
  Siatką bezpieczeństwa jest `js/modules/molique-modal-guard.js`
  (`.is-fallback`, testy: `npm run test:modal-guard`) - symulator Blinka
  usterki nie odtwarza, a guard na maszynie deweloperskiej sam się nie
  odpala, więc przy zmianach testuj z wymuszeniem klasy (kontrola ujemna).
- **Środkowanie w przewijanym kontenerze gubi GÓRĘ treści.**
  `justify-content: center` przy przepełnieniu wypycha treść poza oba
  końce, a części nad górną krawędzią nie da się przewinąć. Wzorzec:
  dwa rosnące odstępniki `::before`/`::after` (`flex: 1 0 0`, ujemny
  margines równy `gap`) - patrz `.onboarding-slide` w gałęzi mobilnej.
- **Goły `1fr` w CSS Grid to `minmax(auto, 1fr)`, nie `minmax(0, 1fr)`:**
  minimum toru liczy się z min-content potomków (dowolnie głęboko
  zagnieżdżonych), NIE z zera - `min-width: 0` + `overflow-x: hidden` na
  elemencie w tym torze tego NIE gwarantują (to inny mechanizm). Efekt
  bywa niewidoczny bez narzędzi deweloperskich, bo `html`/`body` w tym
  projekcie mają celowo `overflow-x: clip` (nie `scroll`, żeby nie psuć
  `position: sticky`) - więc zamiast scrollbara dostajesz ciche obcięcie
  treści. Zawsze `minmax(0, 1fr)` (albo `repeat(N, minmax(0, 1fr))`),
  gdy tor może zawierać cokolwiek o nieprzewidywalnej szerokości
  wewnętrznej (tabela, długa etykieta, pigułka zakładek). Naprawione w
  `.admin-layout` (v1.7.13) i `.tabs-pill` - sprawdź oba jako wzorzec.
- **Domyślna jedna kolumna przegrywa z `.grid-cols-*`** (v1.7.48). Reguła
  `[class*="grid-md-cols-"]` stała po `.grid-cols-N` i ważyła tyle samo, więc
  `grid-cols-2 grid-md-cols-4` dawało jedną kolumnę na telefonie, bez błędu. Warunek
  siedzi w `:where(:not(...))`, bo zwykłe `:not()` podnosi wagę i ten domyślny układ
  pokonałby media query: `grid-md-cols-4` miałby jedną kolumnę także na komputerze.
  Pilnuje tego `npm run test:components` na trzech szerokościach.
- **Klasa, która ma zmienić kierunek flexa, musi leżeć w `utilities`.**
  Warstwa `layout` przegrywa z `components`, więc `.flex-row` obok
  `.flex-column` w `_layout.scss` nic by nie zrobił na `.card-body`, po cichu.
  Stąd `.flex-row`, `.flex-md-row` i `.flex-md-column` w `utilities/_helpers.scss`.
  Pozostałe `.flex-*` w `_layout.scss` mają to samo ograniczenie.
- **Autoloader obserwuje DOM (od v1.7.41).** Moduł może przyjść po starcie, więc
  nie zakładaj w nim, że strona jest kompletna. Nowy moduł, który sam coś
  uruchamia (jak przewodnik), dostaje `atStartOnly: true`, inaczej odpali go
  fragment z AJAX-a. Testy z własną makietą przeglądarki (`toast.test.js`) muszą
  mieć stub `MutationObserver`.
- **Moduły ładują się w dowolnej kolejności.** Autoloader wstawia je
  dynamicznie, więc `molique-select.js` i `molique-combobox.js` mogą przyjść
  w obu porządkach. Stąd API drugiego modułu wołaj w chwili zdarzenia, z warunkiem
  (`window.MoliqueCombobox?`), a nie przy ładowaniu. Integrator nie powinien czekać
  na moduł: dane z serwera idą przez zdarzenie (`command:search`, `sortable:update`),
  które można podpiąć zawsze.
- **Lista podpowiedzi pod polem jest jedna na stronę** (`molique-suggest.js`, `.suggest-menu`), wspólna dla
  `data-tag-input` i `data-email-suggest`. Kolejne pole z podpowiedziami ma jej użyć (`attach`, `open`, `key`),
  a nie rysować własną. Zależność, której nie widać w klasach SCSS, wpisz w `SCRIPT_DEPS` w `tools/gen-chunks.js`.
- **Element dokładany po wyjściu z pola przesuwa stronę** między wciśnięciem a puszczeniem myszy i klik w „Zapisz”
  przepada. Czekaj na `pointerup`, wzór: `showLater()` w `molique-email-suggest.js`.
- **Menu kotwiczone do pola potrzebuje `position-try-fallbacks: flip-block`**, inaczej nisko na ekranie wychodzi
  poza okno (select miał to do 1.8.12).
- **Test nie może otwierać widocznego okna przeglądarki** (`headless: false`): przejmuje klawiaturę Rafała, nawet
  gdy stoi poza ekranem. Natywnej listy `<datalist>` w trybie ukrytym nie da się sprawdzić.
- **Klawiatura listy: dwa wzorce, nie jeden** (`molique-combobox.js`). Combobox
  (`aria-activedescendant`, fokus w polu) dla `.select-search` i `.command-palette`.
  `.custom-select` ma prawdziwe checkboxy, więc strzałki przenoszą fokus, a rola
  `option` by je zepsuła. Nowe zapytanie wraca na górę listy (`restart`), ale wyniki
  dochodzące z serwera nie mogą ruszać podświetlenia. Testując, używaj markupu
  z dokumentacji: `.select-search-option` to `<div>`, a pomiar na `<button>` pokazał
  obsługę Tabem, której w prawdziwym markupie nie ma.
- **Moduł `icon-anim` (od v1.7.38): presety ustawiają TYLKO zmienne.**
  `--_icon-anim-name`/`-duration`/`-easing` (cała ikona) i
  `--_icon-anim-part-*` (części) czytają dwie reguły wyzwalaczy na końcu
  `_icon-anim.scss`. Nie wpisuj `animation-*` do presetu - wersja z
  wyzwalaczami w każdej regule ważyła 120 KB po minifikacji. Nowa ikona =
  jedna krótka reguła; numer części (`data-part`) sprawdź w źródle `raw/`
  phosphor-icons/core we WSZYSTKICH grubościach thin/light/regular/bold/
  duotone - jeśli kolejność elementów się różni (info, hammer, chat-dots w
  bold), wybieraj po typie elementu (`> circle`, `> line`), nie po numerze.
  Sprite generujesz z tego samego `raw/`: `MOLIQUE_PHOSPHOR_DIR=<raw>`
  (wynik jest bajt w bajt zgodny z dotychczasowym). Testy w prawdziwej
  przeglądarce: `npm run test:icon-anim` (Playwright spoza repo, bez niego
  SKIP). `npm run test:css` łapie też nazwy keyframes w `--*-anim-name`
  i (od v1.7.39) w `--*-anim-part-name`.
- **`icon-anim`: przerwa w pętli zdejmuje animację, nie pauzuje jej.**
  `animationiteration` przychodzi na klatce 0 następnego okrążenia, a klatka 0
  nie musi być spoczynkiem: w 1.7.39 pauza zostawiała ptaszek nienarysowany
  przez 84% czasu. Moduł ustawia na czas przerwy `animation-name: none` inline,
  a po niej zdejmuje styl i pomija stagger (`currentTime = lead`). Nie wracaj do
  `cancel()` + `play()` na zapamiętanym obiekcie: gdy wyzwalacz zniknie i wróci
  w trakcie przerwy, a świeża animacja akurat też pauzuje, stary obiekt zostaje
  wskrzeszony jako zombie, którego CSS już nie zgasi (złapał to test
  `prefers-reduced-motion`).
- **`icon-anim`: części wybieraj po typie i kształcie, gdy kolejność się
  różni** (v1.7.39): `> polyline`, `> line:nth-of-type(2)`, zamknięta
  ścieżka `[d$="Z"]`, a w ostateczności atrybut geometrii
  (`line[y1="216"][y2="216"]`) - JS kopiuje atrybuty bez zmian. Dwie
  pułapki: wspólna reguła z `:is(a, b)` waży tyle, co jej NAJCIĘŻSZY
  argument, więc przebija reguły pojedynczych części (`line:nth-of-type(2)`)
  - wspólna reguła nie może ustawiać tego, co nadpisują one. W teście NIE
  czytaj `effect.getTiming().easing`: dla animacji CSS zawsze zwraca
  `linear` (funkcja czasu siedzi w keyframes) - bierz
  `getComputedStyle(el).animationTimingFunction`. Sprawdzaj wszystko
  kontrolą ujemną na CSS sprzed zmiany - ten drugi błąd wyszedł tylko
  dzięki niej.
- **Galeria ikon jest generowana** (v1.7.44): `src/partials/icon-gallery*.html` są
  w `.gitignore`, a `tools/gen-icon-gallery.js` musi iść PRZED `gen-icon-sprite.js`,
  bo sprite `img/icons-anim-all.svg` powstaje z odwołań w tych partialach. Słowa PL/DE
  dopisuj w `tools/icon-tags.data.js`. Dopasowanie działa w obie strony, więc krótki
  rdzeń po cichu łapie cudze słowa: `logo` dawało 78 marek na hasło „logowanie”,
  `kolo` wszystkie koła na „kolor”, `hand` dłonie na „Handy”. Liczby nie pokażą tego
  same, stąd lista „stays out” w `npm run test:icon-gallery`.
- **`icon-anim`: rodziny działają przez kolejność** (v1.7.45). Wszystkie reguły sekcji 2
  ważą tyle samo, więc wygrywa ostatnia: szersza rodzina przed węższą, neutralne na końcu,
  presety po nich. `[data-icon|="file"]` zatrzymuje się na myślniku, `^=` nie, więc
  `car` przez `^=` złapałby `card`. Wzorzec po całym słowie potrafi pochłonąć
  podrodzinę: `shield` zabrał wszystkie `shield-*`, `cigarette` także
  `cigarette-slash`. `--_icon-anim-origin` jest zmienną, bo zwykły `transform-origin`
  przeżywał swoją regułę i `fire-truck` obracał się jak `fire`. `data-icon` nadaje
  dopiero JS, więc PurgeCSS nie widzi go w HTML: bez `greedy: /data-icon/` wycinał
  wszystkie presety. `npm run test:icon-catalog` pilnuje 1512 ikon, migawki presetów
  i listy neutralnych; `--update-*` tylko po świadomej zmianie.
- **`icon-anim`: reguła części ma dwa bezpieczniki** (v1.7.46, mixin `_parts-of`). Zwykłe
  `_parts()` gasi ruch całości zawsze, gdy ikona ma części, nawet jeśli selektor nic nie
  złapał: `wifi-high` w duotone to jedna ścieżka, bez `:has(> część)` 230 kombinacji
  stało nieruchomo, bez błędu. Reguła części jest też ADDYTYWNA, inaczej niż ruch całości,
  więc tabela „pierwsze dopasowanie wygrywa" nie działa: bez `_except()` `circle` złapał
  `circle-notch`, a kosz ruszał ścianą razem z pokrywą. Selekcję oglądaj na arkuszu
  z zaznaczonymi na czerwono częściami, we wszystkich grubościach: `battery-empty`
  przechodził spis 5/5 i ruszał tylko końcówką baterii. Alternatywy w `$parts` tylko
  w `:is()`: goły przecinek kończy selektor i reszta działa na każdą ikonę na stronie,
  tak `hammer` dostał kiedyś ruch termometru. `:nth-of-type` to też numer: warstwa
  duotone jest kształtem tego samego typu i przesuwa liczenie, więc `film-slate` ruszał
  w tej jednej grubości czymś innym niż klapą. Wybieraj po geometrii, a `[data-part]`
  dopisuj, gdy reguła ma ominąć wypełnienie. Takie decyzje zapisuj w `MUST_STAY`
  i `MUST_MOVE`.
- **`icon-anim`: atrybut `transform` to przebrana właściwość CSS** (v1.7.43).
  Phosphor obraca nim 57 ikon (`<rect transform="translate(256 0) rotate(90)">`).
  `transform-box: fill-box` zmienia też jego punkt odniesienia, więc kształt
  odlatywał poza ikonę W SPOCZYNKU, a żadna z testowanych wtedy 118 ikon tego
  nie miała. Keyframes z `transform` nadpisują ten atrybut, więc reguła ruszająca
  częścią musi omijać `[transform]`; rysowanie i wygaszanie są bezpieczne.

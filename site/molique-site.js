/**
 * molique.dev - behavior of the website itself
 *
 * Only what the molique modules do not do. Theme, language menu, list filters,
 * code copying and the palette's own keyboard come from the framework. Every
 * function checks by itself whether the page has anything for it.
 */
(() => {
  'use strict';

  const palette = document.getElementById('site-palette');

  /* =========================================
     COMMAND PALETTE
     The index comes from tools/gen-site-nav.js and is fetched when the palette
     is about to open: pages and components become ordinary items, classes only
     answer a query.
     ========================================= */

  const MAX_CLASSES = 8;
  let pending = null;

  /** The index, fetched once. After a failure the next opening tries again. */
  function loadIndex() {
    pending ??= fetch(palette.dataset.index)
      .then((response) => {
        if (!response.ok) throw new Error(`palette index: ${response.status}`);
        return response.json();
      })
      .then((index) => {
        renderPages(index.groups);
        return index;
      })
      .catch((error) => {
        pending = null;
        throw error;
      });
    return pending;
  }

  function buildItem([href, label, note, tags]) {
    const item = document.createElement('a');
    item.className = 'command-palette-item';
    item.href = href;
    item.dataset.tags = tags;
    for (const [className, text] of [['command-palette-item-label', label], ['command-palette-item-meta', note]]) {
      if (!text) continue;
      const part = document.createElement('span');
      part.className = className;
      part.textContent = text;
      item.append(part);
    }
    return item;
  }

  function renderPages(groups) {
    const nodes = groups.map(({ label, items }, i) => {
      const group = document.createElement('div');
      const heading = document.createElement('div');
      heading.className = 'command-palette-group-label';
      heading.id = `site-palette-group-${i}`;
      heading.textContent = label;
      group.className = 'command-palette-group';
      group.setAttribute('role', 'group');
      group.setAttribute('aria-labelledby', heading.id);
      group.append(heading, ...items.map(buildItem));
      return group;
    });
    palette.querySelector('.command-palette-list').prepend(...nodes);
    // The module filtered the list while it was still empty: ask it to look again.
    if (palette.open) palette.querySelector('.command-palette-input').dispatchEvent(new Event('input', { bubbles: true }));
  }

  /** 0: the class itself, 1: starts like it, 2: contains it, 3: about it, 4: mentions it, -1: no. */
  function rank([names, text, tags], query, terms, { normalize, matches }) {
    const classes = normalize(names).split(' ').map((name) => name.replace(/^\./, ''));
    const wanted = query.replace(/^\./, '');
    if (classes.includes(wanted)) return 0;
    if (classes.some((name) => name.startsWith(wanted))) return 1;
    if (classes.some((name) => name.includes(wanted))) return 2;
    const topics = normalize(tags).split(' ').filter(Boolean);
    if (matches({ text: '', tags: topics }, terms)) return 3;
    return matches({ text: normalize(`${names} ${text}`), tags: topics }, terms) ? 4 : -1;
  }

  function findClasses({ classes }, typed) {
    const matcher = window.MoliqueCombobox;
    if (!matcher) return [];
    const query = matcher.normalize(typed).trim();
    const terms = query.split(/\s+/).filter(Boolean);
    return classes.items
      .map((row) => ({ row, order: rank(row, query, terms, matcher) }))
      .filter(({ order }) => order >= 0)
      .sort((a, b) => a.order - b.order)
      .slice(0, MAX_CLASSES)
      .map(({ row: [names, text] }) => ({
        label: names,
        meta: text,
        group: classes.label,
        href: `${classes.page}?q=${encodeURIComponent(names)}`,
      }));
  }

  function initPalette() {
    if (!palette) return;
    const warmUp = () => loadIndex().catch(() => {}); // the failure shows up on the first query
    palette.addEventListener('beforetoggle', (event) => {
      if (event.newState === 'open') warmUp();
    });
    for (const opener of document.querySelectorAll('[data-command-palette-open="#site-palette"]')) {
      opener.addEventListener('pointerenter', warmUp, { once: true });
    }
    document.addEventListener('command:search', ({ target, detail }) => {
      // Other palettes (the demo in the docs) have their own answers.
      if (target === palette) detail.respond(loadIndex().then((index) => findClasses(index, detail.query)));
    });
  }

  /** The shortcut works with both keys, the hint shows the one on the keyboard. */
  function initShortcutHint() {
    if (!/Mac|iPhone|iPad/.test(navigator.platform)) return;
    for (const hint of document.querySelectorAll('.site-search kbd')) hint.textContent = '⌘ K';
  }

  /** "Tools" leads to a place on the home page: from there the phone menu would stay open over it. */
  function initMenu() {
    const toggle = document.getElementById('site-nav-toggle');
    toggle?.parentElement.querySelector('.navbar-menu').addEventListener('click', ({ target }) => {
      if (target.closest('a[href*="#"]')) toggle.checked = false;
    });
  }

  /* =========================================
     DOCUMENTATION FRAME
     Markup from tools/site-doc-frame.js.
     ========================================= */

  /** On a phone the bar with the name of the page opens the whole tree. */
  function initWhere() {
    const button = document.querySelector('.site-doc-where');
    if (!button) return;
    const tree = document.getElementById('site-doc-nav');
    const isOpen = () => tree.classList.contains('is-open');
    const toggle = (open) => {
      tree.classList.toggle('is-open', open);
      button.setAttribute('aria-expanded', String(open));
      if (open) revealCurrent();
    };
    button.addEventListener('click', () => toggle(!isOpen()));
    document.addEventListener('keydown', (event) => {
      // Esc in the filter clears it first (molique-table-search.js).
      if (event.key !== 'Escape' || !isOpen() || event.target.value) return;
      toggle(false);
      button.focus();
    });
    // Tab must not walk away into the page behind the list.
    document.addEventListener('focusin', ({ target }) => {
      if (isOpen() && target !== button && !tree.contains(target)) toggle(false);
    });
  }

  /** The current page is on screen from the start, also in a long tree. */
  function revealCurrent() {
    const side = document.getElementById('site-doc-nav');
    const current = side?.querySelector('[aria-current="page"]');
    if (!current) return;
    const overflow = current.getBoundingClientRect().bottom - side.getBoundingClientRect().bottom;
    if (overflow > 0) side.scrollTop += overflow + side.clientHeight / 3;
  }

  /** Filtering opens every group, an empty field gives back the state from before. */
  function initTreeFilter() {
    const input = document.querySelector('.site-doc-filter');
    if (!input) return;
    const groups = [...document.querySelectorAll('.site-doc-tree details')];
    let before = null;
    const sync = () => {
      const active = input.value.trim() !== '';
      if (active && !before) before = groups.map((group) => group.open);
      if (active) for (const group of groups) group.open = true;
      if (!active && before) {
        groups.forEach((group, i) => { group.open = before[i]; });
        before = null;
      }
    };
    input.addEventListener('input', sync);
    // Esc clears the field from code, and that sends no input event.
    input.addEventListener('keyup', sync);
  }

  /** Links of a list beside the text, each with the place on the page it leads to. */
  function pairsOf(selector) {
    return [...document.querySelectorAll(selector)]
      .map((link) => [link, document.getElementById(decodeURIComponent(link.hash.slice(1)))])
      .filter(([, place]) => place);
  }

  /**
   * Keeps the current group in view: on a phone the groups stand in a strip that
   * scrolls sideways, and 21 categories are taller than a laptop screen.
   */
  function revealInRail(link) {
    const rail = link.closest('.site-rail');
    if (!rail) return;
    if (rail.scrollWidth > rail.clientWidth) rail.scrollLeft = link.offsetLeft - 16;
    if (rail.scrollHeight <= rail.clientHeight) return;
    const [box, own] = [rail.getBoundingClientRect(), link.getBoundingClientRect()];
    if (own.top < box.top || own.bottom > box.bottom) rail.scrollTop += own.top - box.top - rail.clientHeight / 2;
  }

  /**
   * Marks the part of the page being read in "On this page" or in the list of
   * groups. Returns a function for the moment the page changes without scrolling.
   */
  function initSpy() {
    const pairs = pairsOf('.site-doc-toc a, .site-rail a');
    if (!pairs.length) return () => {};
    let current = null;

    const update = () => {
      const line = innerHeight * 0.3;
      const atEnd = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
      // A search hides whole groups.
      const visible = pairs.filter(([, place]) => place.getClientRects().length);
      const passed = visible.filter(([, place]) => place.getBoundingClientRect().top <= line);
      const [active] = (atEnd ? visible : passed).at(-1) ?? visible[0] ?? [null];
      if (active === current) return;
      current?.removeAttribute('aria-current');
      active?.setAttribute('aria-current', 'true');
      current = active;
      if (active) revealInRail(active);
    };

    let queued = false;
    const schedule = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        update();
      });
    };
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule, { passive: true });
    update();
    return schedule;
  }

  /* =========================================
     COMPONENT INDEX AND CLASS LIST
     Markup from tools/site-component-index.js and tools/gen-cheatsheet.js. The
     search itself is molique-table-search.js.
     ========================================= */

  /**
   * While searching, the list of groups counts the hits and drops the groups
   * without any. The link from the components to the class list takes the typed
   * words along.
   */
  function initIndex(refreshSpy) {
    const input = document.querySelector('.site-index-search input');
    if (!input) return;
    const { searchTarget, searchItem } = input.dataset;
    const classes = document.querySelector('.site-index-more a');
    const classList = classes?.getAttribute('href');
    const pairs = pairsOf('.site-rail a');
    // Watching the result, not the field: a query can also come from the address (?q=).
    new MutationObserver(() => {
      for (const [link, group] of pairs) {
        const hits = group.querySelectorAll(`${searchItem}:not([hidden])`).length;
        link.hidden = hits === 0;
        link.querySelector('span').textContent = hits;
      }
      const query = input.value.trim();
      classes?.setAttribute('href', query ? `${classList}?q=${encodeURIComponent(query)}` : classList);
      refreshSpy();
    }).observe(document.querySelector(searchTarget), { attributes: true, attributeFilter: ['hidden'], subtree: true });
  }

  /* =========================================
     HOME PAGE
     What can be chosen there (a part of the panel, an example, a color) works
     without a script, see section 9 of molique-site.css.
     ========================================= */

  /** The planes behind the title follow the mouse a little. */
  function initLayers() {
    const hero = document.querySelector('.site-hero');
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    hero?.addEventListener('pointermove', ({ clientX, clientY, pointerType }) => {
      if (calm.matches || pointerType !== 'mouse') return;
      const box = hero.getBoundingClientRect();
      const layers = hero.querySelector('.site-layers');
      layers.style.setProperty('--dx', ((clientX - box.left) / box.width - 0.5).toFixed(3));
      layers.style.setProperty('--dy', ((clientY - box.top) / box.height - 0.5).toFixed(3));
    });
  }

  /**
   * The dials of Lighthouse wind up once, when half of them is on screen. The sheet
   * does the moving. Classes only from here: without a script the dials are full.
   */
  function initDials() {
    const dials = document.querySelector('.site-dials');
    if (!dials || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    dials.classList.add('is-waiting');
    new IntersectionObserver(([entry], observer) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      dials.classList.replace('is-waiting', 'is-winding');
      // Back to plain drawings and real text. Settled also when an animation is cut short.
      Promise.allSettled(dials.getAnimations({ subtree: true }).map(({ finished }) => finished))
        .then(() => dials.classList.remove('is-winding'));
    }, { threshold: 0.5 }).observe(dials);
  }

  /** A click adds a notification, and the legend moves to the class that shows it. */
  function initBell() {
    const bell = document.querySelector('.site-bell');
    let count = 3;
    bell?.addEventListener('click', () => {
      count += 1;
      const old = bell.querySelector('.indicator');
      const fresh = old.cloneNode();
      fresh.textContent = count > 9 ? '9+' : count;
      fresh.classList.add('indicator-pop');
      old.replaceWith(fresh); // a new element, because only that one plays .indicator-pop
      bell.setAttribute('aria-label', bell.dataset.label + count);
      document.querySelector('[name="site-part"][value="indicator"]').checked = true;
    });
  }

  /** .table-sort draws the arrow from aria-sort, the order of the rows is up to the page. */
  function initSort() {
    const table = document.getElementById('site-orders');
    table?.tHead.addEventListener('click', ({ target }) => {
      const head = target.closest('.table-sort')?.closest('th');
      if (!head) return;
      const down = head.getAttribute('aria-sort') === 'ascending';
      for (const cell of head.parentElement.cells) cell.removeAttribute('aria-sort');
      head.setAttribute('aria-sort', down ? 'descending' : 'ascending');
      const value = (row) => row.cells[head.cellIndex].dataset.sort ?? row.cells[head.cellIndex].textContent;
      const [body] = table.tBodies;
      body.append(...[...body.rows].sort((a, b) => (down ? -1 : 1) * value(a).localeCompare(value(b), document.documentElement.lang)));
    });
  }

  /** The skeleton and the content take turns, the sheet reads aria-busy. */
  function initSkeleton() {
    document.querySelector('.site-client-toggle')?.addEventListener('click', ({ currentTarget }) => {
      const client = currentTarget.previousElementSibling;
      client.setAttribute('aria-busy', String(client.getAttribute('aria-busy') !== 'true'));
    });
  }

  /** Real notifications, with the words of the picture beside the button. */
  function initToasts() {
    const button = document.querySelector('.site-toast-show');
    if (!button) return;
    const messages = [...button.parentElement.querySelectorAll('.toast')].map((toast) => toast.textContent).reverse();
    let next = 0;
    button.addEventListener('click', () => {
      window.MoliqueToast?.show({ message: messages[next++ % messages.length], type: 'success', position: 'bottom-right' });
    });
  }

  initPalette();
  initShortcutHint();
  initMenu();
  initWhere();
  revealCurrent();
  initTreeFilter();
  initIndex(initSpy());
  initLayers();
  initDials();
  initBell();
  initSort();
  initSkeleton();
  initToasts();
})();

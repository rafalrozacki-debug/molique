/**
 * molique - Główny plik skryptów (Core & Autoloader)
 * Zawiera niezbędne fundamenty oraz dynamicznie ładuje opcjonalne moduły.
 */

// Katalog, w którym leży ten plik (js/) - autoloader niżej buduje z niego
// ABSOLUTNE adresy modułów. document.currentScript działa tylko podczas
// synchronicznego wykonania TEGO pliku, dlatego stała jest na najwyższym
// poziomie, a nie w handlerze DOMContentLoaded (tam byłby już null).
// Bez tego script.src = 'modules/x.js' rozwiązywałby się względem adresu
// BIEŻĄCEJ STRONY (np. /clock/), a nie lokalizacji tego skryptu - moduł
// 404-owałby na każdej podstronie poza katalogiem, w którym akurat
// przypadkiem zgadzała się głębokość ścieżki.
const MOLIQUE_JS_BASE = document.currentScript
  ? document.currentScript.src.replace(/[^/]*$/, '')
  : '';

// Ten sam ?v=... z <script src="js/molique-script.js?v=..."> doklejamy do
// KAŻDEGO modułu ładowanego przez autoloader niżej (sekcja 9) - inaczej
// cache-busting działałby tylko na tym pliku, a moduły (np.
// molique-theme-editor.js) i tak zostałyby na rok w cache przeglądarki po
// każdym kolejnym wydaniu, mimo że sam rdzeń by się odświeżył. Jedno
// źródło prawdy: wersja w URL-u TEGO tagu, nic nie trzeba synchronizować
// osobno w tym pliku JS.
const MOLIQUE_JS_VERSION_QS = document.currentScript && document.currentScript.src.includes('?')
  ? '?' + document.currentScript.src.split('?')[1]
  : '';

// USER-FACING TEXT FOLLOWS <html lang>, and English is the fallback - this
// framework ships on npm, so a hardcoded Polish label is simply wrong for
// most of the people installing it.
//
// SPLIT ON '-'. WordPress, and BCP 47 generally, often renders the full tag
// with a region ("pl-PL"); comparing the whole tag against 'pl' fails on
// every such site and silently falls back to English. Same reasoning as
// CAROUSEL_LANG in molique-carousel.js.
//
// Read LAZILY, not once at load: the attribute can be set by a script after
// this file runs (SPA shells, a CMS preview switching locale). The palette
// module already does it this way; the eager constant in the carousel is the
// older pattern.
const MOLIQUE_TEXT = {
  pl: { copied: 'Skopiowano!', copyError: 'Błąd!', toast: 'Powiadomienie', close: 'Zamknij' },
  de: { copied: 'Kopiert!', copyError: 'Fehler!', toast: 'Benachrichtigung', close: 'Schließen' },
  en: { copied: 'Copied!', copyError: 'Error!', toast: 'Notification', close: 'Close' },
};
const moliqueText = () =>
  MOLIQUE_TEXT[String(document.documentElement.lang || '').split('-')[0]] || MOLIQUE_TEXT.en;

// localStorage can THROW, not just come back empty: blocked site data, a
// sandboxed iframe. Everything below runs in one handler, so a single
// unguarded read used to take down the toasts and every module with it.
// Without storage the choice simply lasts until the page is left.
const moliqueStorage = {
  get(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key, value) {
    try { localStorage.setItem(key, value); } catch { /* storage unavailable */ }
  },
  remove(key) {
    try { localStorage.removeItem(key); } catch { /* storage unavailable */ }
  },
};

document.addEventListener('DOMContentLoaded', () => {

  // =========================================
  // 1. SYSTEM MOTYWÓW (DARK MODE)
  // =========================================
  const themeToggle = document.getElementById('theme-toggle');
  const rootEl = document.documentElement;
  const savedTheme = moliqueStorage.get('molique-theme');
  const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const currentTheme = savedTheme ? savedTheme : (systemPrefersDark ? 'dark' : 'light');

  rootEl.setAttribute('data-theme', currentTheme);

  if (themeToggle) {
    if (currentTheme === 'dark' && themeToggle.type === 'checkbox') {
      themeToggle.checked = true;
    }

    themeToggle.addEventListener('change', (e) => {
      let newTheme;
      if (e.target.type === 'checkbox') {
        newTheme = e.target.checked ? 'dark' : 'light';
      } else {
        let theme = rootEl.getAttribute('data-theme');
        newTheme = theme === 'dark' ? 'light' : 'dark';
      }

      const applyTheme = () => rootEl.setAttribute('data-theme', newTheme);

      // Płynna zmiana motywu: View Transitions API robi cross-fade dwóch
      // migawek całej strony na GPU (czysta opacity) - zero animowania
      // kolorów per element, więc koszt jest pomijalny. Czas trwania
      // steruje CSS (::view-transition-old/new w _animations.scss).
      // Fallback: starsze przeglądarki oraz prefers-reduced-motion
      // przełączają natychmiast, jak dotychczas.
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (document.startViewTransition && !prefersReducedMotion) {
        document.startViewTransition(applyTheme);
      } else {
        applyTheme();
      }

      moliqueStorage.set('molique-theme', newTheme);
    });
  }

  // =========================================
  // 2. TOAST NOTIFICATIONS (Globalny Obiekt)
  // =========================================
  // Mapy literałów zamiast sklejania nazw klas z szablonu. Dzięki temu nazwy
  // istnieją w źródle jako pełne literały, więc widzą je PurgeCSS, generator
  // safelisty i wyszukiwarka IDE. Nieznany klucz => bezpieczny fallback.
  const TOAST_TYPE = {
    success: 'toast-success',
    danger: 'toast-danger',
    warning: 'toast-warning',
    info: 'toast-info'
  };
  const TOAST_POSITION = {
    'top-left': 'toast-top-left',
    'top-center': 'toast-top-center',
    'top-right': 'toast-top-right',
    'bottom-left': 'toast-bottom-left',
    'bottom-center': 'toast-bottom-center',
    'bottom-right': 'toast-bottom-right'
  };

  // SOUND AND VIBRATION (since 1.7.58) live in modules/molique-sound.js. A
  // toast has no element on the page the autoloader could spot, so the first
  // call that asks for them loads the module itself. Requests made while it is
  // on its way wait here, and a request older than 1.5 s is dropped: a beep
  // that arrives after its toast is gone is worse than none.
  const toastFeedbackQueue = [];
  const playToastFeedback = (request) => {
    if (request.sound) window.MoliqueSound.play(request.sound);
    if (request.vibrate) window.MoliqueSound.vibrate(request.vibrate);
  };
  const flushToastFeedback = () => {
    const fresh = toastFeedbackQueue.splice(0).filter((r) => Date.now() - r.at < 1500);
    if (window.MoliqueSound) fresh.forEach(playToastFeedback);
  };
  const requestToastFeedback = (sound, vibrate, type) => {
    const request = {
      sound: sound === true ? type : typeof sound === 'string' && sound ? sound : null,
      vibrate: vibrate === true ? type : Array.isArray(vibrate) ? vibrate : null,
      at: Date.now(),
    };
    if (!request.sound && !request.vibrate) return;
    if (window.MoliqueSound) {
      playToastFeedback(request);
      return;
    }
    if (toastFeedbackQueue.push(request) > 10) toastFeedbackQueue.shift();
    if (!soundModule.loaded) loadModule(soundModule);
  };

  // STACK (since 1.7.61, the default): the newest toast in front, older ones
  // wait behind it as card edges. It is a QUEUE: only the front toast counts
  // down, and only while nobody points at it or has focus in it. A toast
  // behind does not expire unseen; when the front one goes, the next comes
  // forward and starts its own countdown. data-toast-stack="off" on <html> or
  // <body> keeps the pre-1.7.61 column, unchanged (every toast counts down).
  const toastStackOff = () =>
    [document.documentElement, document.body].some((el) => el && el.dataset && el.dataset.toastStack === 'off');
  const toastState = new WeakMap();

  const runToast = (toast) => {
    const s = toastState.get(toast);
    // A sticky toast never counts down - it waits for the close button or
    // for close() on the handle that show() returned.
    if (!s || s.sticky || s.timer || s.hovered || s.focused) return;
    s.startedAt = Date.now();
    s.timer = setTimeout(s.close, s.remaining);
    s.progress.style.animationPlayState = 'running';
  };
  const holdToast = (toast) => {
    const s = toastState.get(toast);
    if (!s) return;
    if (s.timer) {
      clearTimeout(s.timer);
      s.timer = null;
      s.remaining = Math.max(0, s.remaining - (Date.now() - s.startedAt));
    }
    if (s.progress) s.progress.style.animationPlayState = 'paused';
  };

  // Newest first. A top container prepends new toasts, a bottom one appends.
  const restackToasts = (container) => {
    const live = [...container.children].filter(
      (el) => el.classList.contains('toast') && !el.classList.contains('is-closing')
    );
    if (container.className.includes('toast-bottom')) live.reverse();
    live.forEach((toast, depth) => {
      toast.style.setProperty('--_toast-depth', String(depth));
      toast.classList.toggle('is-front', depth === 0);
      // A card behind is covered; inert keeps Tab out of its close button.
      toast.inert = depth > 0;
      if (depth === 0) runToast(toast);
      else holdToast(toast);
    });
    if (live[0]) {
      container.style.setProperty('--_toast-front-w', live[0].offsetWidth + 'px');
      container.style.setProperty('--_toast-front-h', live[0].offsetHeight + 'px');
    }
  };

  // WHERE A TOAST LIVES (since 1.8.0). An open modal <dialog> makes the rest
  // of the page inert - and that includes a popover shown ON TOP of it. A
  // toast container in <body> was drawn above the modal but could not be
  // clicked (the click went to the dialog) and did not exist for a screen
  // reader: a sticky toast in a modal could not be closed at all. So a toast
  // goes into the topmost open modal; a popover inside it is still in the top
  // layer, so its position is still the viewport's, not the dialog's.
  const toastHost = () => {
    const modals = [...document.querySelectorAll('dialog[open]')].filter((d) => d.matches(':modal'));
    return modals.length ? modals[modals.length - 1] : document.body;
  };
  const findChild = (host, test) => [...host.children].find(test);

  // ANNOUNCEMENT (since 1.8.0). A toast was silent for a screen reader. Not
  // the toast itself as a live region: its "Close" button would be read with
  // every message, and a region created together with its text is often read
  // by nobody. A live region only reports CHANGES, so the region exists first
  // and the message is added a moment later - also the same message twice in
  // a row is then a change. One region per politeness and per host, because a
  // region in <body> is inert while a modal is open.
  const SR_ONLY = 'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0;';
  const announceToast = (host, text, politeness) => {
    let region = findChild(host, (el) => el.dataset.moliqueAnnounce === politeness);
    if (!region) {
      region = document.createElement('div');
      region.dataset.moliqueAnnounce = politeness;
      region.setAttribute('role', politeness === 'assertive' ? 'alert' : 'status');
      region.setAttribute('aria-live', politeness);
      region.style.cssText = SR_ONLY;
      host.appendChild(region);
    }
    setTimeout(() => {
      const line = document.createElement('div');
      line.textContent = text;
      region.appendChild(line);
      setTimeout(() => line.remove(), 7000);
    }, 150);
  };

  // Moving a node restarts its CSS animations: the toast would jump in again
  // and its progress bar would start full while the timer runs on. Each
  // animation goes back to where it was, and one that had finished is
  // finished again.
  const snapshotAnimations = (toast) =>
    toast.getAnimations({ subtree: true }).map((a) => ({ target: a.effect && a.effect.target, name: a.animationName, time: a.currentTime }));
  const restoreAnimations = (toast, saved) => {
    toast.getAnimations({ subtree: true }).forEach((a) => {
      const before = saved.find((s) => s.target === (a.effect && a.effect.target) && s.name === a.animationName);
      if (!before) a.finish();
      else if (before.time !== null) a.currentTime = before.time;
    });
  };

  // When the modal holding toasts closes, the toasts still on screen move one
  // floor down: into the modal below, or into <body>.
  const moveToastContainer = (container, host) => {
    const position = Object.values(TOAST_POSITION).find((c) => container.classList.contains(c));
    const toasts = [...container.children];
    const saved = toasts.map(snapshotAnimations);
    const target = findChild(host, (el) => el.classList.contains('toast-container') && el.classList.contains(position));
    let live = container;
    if (target) {
      // These toasts are newer than the ones already there.
      position.includes('bottom') ? target.append(...toasts) : target.prepend(...toasts);
      container.remove();
      live = target;
    } else {
      host.appendChild(container);
      if (!container.matches(':popover-open')) container.showPopover();
    }
    toasts.forEach((toast, i) => restoreAnimations(toast, saved[i]));
    if (live.classList.contains('toast-stack')) restackToasts(live);
  };
  document.addEventListener('close', (e) => {
    const dialog = e.target;
    if (!(dialog instanceof HTMLDialogElement)) return;
    const containers = [...dialog.children].filter((el) => el.classList.contains('toast-container'));
    if (!containers.length) return;
    const host = toastHost();
    containers.forEach((container) => moveToastContainer(container, host));
  }, true);

  const watchToastFocus = (toast) => {
    const s = toastState.get(toast);
    const update = () => {
      if (s.hovered || s.focused) holdToast(toast);
      else if (toast.classList.contains('is-front')) runToast(toast);
    };
    toast.addEventListener('pointerenter', () => { s.hovered = true; update(); });
    toast.addEventListener('pointerleave', () => { s.hovered = false; update(); });
    toast.addEventListener('focusin', () => { s.focused = true; update(); });
    toast.addEventListener('focusout', (e) => {
      if (!toast.contains(e.relatedTarget)) { s.focused = false; update(); }
    });
  };

  // TREŚĆ KOMUNIKATU TO TEKST, NIE HTML (od 1.7.37). Do 1.7.36 `message`
  // wklejał się przez `innerHTML` w środek szablonu, więc każdy tekst
  // pochodzący spoza kodu - z adresu strony, z odpowiedzi serwera, z nazwy
  // pliku wpisanej przez użytkownika - był parsowany jako HTML. W projekcie
  // Briko link z `?briko_notice=<img onerror=...>` wykonywał przez to kod
  // w panelu każdemu, kto go kliknął. Przy okazji zdanie ze znakiem `<`
  // ("wartość < 100") traciło wszystko od tego znaku. Toast składa się
  // teraz z elementów, a komunikat wchodzi przez `textContent`. HTML wolno
  // wyłącznie jawnie: `html: true` - i tylko z treścią, którą w całości
  // pisze kod strony.
  window.MoliqueToast = {
    show(options = {}) {
      const { message = moliqueText().toast, type = 'info', position = 'top-right', duration = 4000, html = false, sound = false, vibrate = false, sticky = false, announce } = options;
      const ms = Number(duration) > 0 ? Number(duration) : 4000;
      // STICKY (since 1.7.65): no countdown and no progress bar - the toast
      // stays until the user closes it or the code calls close() on the
      // returned handle. An explicit option and not duration: 0, because 0 has
      // always meant "the default 4 s" and would silently change meaning.
      const keep = sticky === true;

      const typeClass = TOAST_TYPE[type] || TOAST_TYPE.info;
      requestToastFeedback(sound, vibrate, TOAST_TYPE[type] ? type : 'info');
      const positionClass = TOAST_POSITION[position] || TOAST_POSITION['top-right'];

      const host = toastHost();
      let container = findChild(host, (el) => el.classList.contains('toast-container') && el.classList.contains(positionClass));
      if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container ' + positionClass;
        if (!toastStackOff()) container.classList.add('toast-stack');
        container.setAttribute('popover', 'manual');
        host.appendChild(container);
        container.showPopover();
      }
      
      const toast = document.createElement('div');
      toast.className = 'toast ' + typeClass;

      const row = document.createElement('div');
      row.style.cssText = 'display: flex; justify-content: space-between; align-items: center; gap: 12px;';

      const text = document.createElement('span');
      if (html === true) {
        text.innerHTML = String(message);
      } else {
        text.textContent = String(message);
      }

      const closeBtn = document.createElement('button');
      closeBtn.className = 'toast-close';
      closeBtn.style.cssText = 'background: none; border: none; font-size: 1.2rem; cursor: pointer; opacity: 0.5; padding: 0; color: inherit;';
      closeBtn.textContent = '×';
      // "×" alone is read out as "times" or "multiplication sign" - and on a
      // sticky toast this button is the only way out.
      closeBtn.setAttribute('aria-label', moliqueText().close);

      let progress = null;
      if (!keep) {
        progress = document.createElement('div');
        progress.className = 'toast-progress';
        progress.style.animation = 'toastProgressAnim ' + ms + 'ms linear forwards';
      }

      row.append(text, closeBtn);
      toast.append(row);
      if (progress) toast.append(progress);
      positionClass.includes('bottom') ? container.appendChild(toast) : container.prepend(toast);

      // 'assertive' interrupts the screen reader - only for an error by
      // default. announce: false when the page already says it another way.
      const politeness = announce === false ? null
        : announce === 'assertive' || announce === 'polite' ? announce
        : type === 'danger' ? 'assertive' : 'polite';
      const spoken = text.textContent.trim();
      if (politeness && spoken) announceToast(host, spoken, politeness);

      const stacked = container.classList.contains('toast-stack');
      let timeout;
      // The container is looked up when the toast goes, not remembered: when
      // a modal closes, its toasts move to another container (see above).
      const removeToast = () => {
        if (toast.classList.contains('is-closing')) return;
        toast.classList.add('is-closing');
        // The next toast comes forward while this one fades on top of it.
        if (stacked && toast.parentElement) restackToasts(toast.parentElement);
        toast.addEventListener('animationend', (e) => {
          if (e.animationName === 'toastExit') {
            const box = toast.parentElement;
            toast.remove();
            if (box && box.children.length === 0) box.remove();
          }
        });
      };

      // What show() returns: the element and a way to close it from code (a
      // sticky "Offline" toast that should go when the connection is back).
      // Closing twice is harmless - removeToast() ignores a closing toast.
      const handle = { element: toast, close: null };

      if (stacked) {
        toastState.set(toast, { remaining: ms, timer: null, progress, close: removeToast, sticky: keep });
        watchToastFocus(toast);
        handle.close = () => { holdToast(toast); removeToast(); };
        closeBtn.addEventListener('click', handle.close);
        restackToasts(container);
        return handle;
      }
      handle.close = () => { clearTimeout(timeout); removeToast(); };
      closeBtn.addEventListener('click', handle.close);
      if (!keep) timeout = setTimeout(removeToast, ms);
      return handle;
    }
  };

  // =========================================
  // 3. ZAMYKANIE MODALI W TŁO
  // =========================================
  // Two exceptions, both since 1.8.12:
  // - a press that began INSIDE the window. Selecting text in a field and
  //   letting go outside it ends in a click on the dialog itself, and used to
  //   close the window with everything typed in it;
  // - the native closedby attribute. "closerequest" (Esc and buttons only) is
  //   what a window with a long form wants; browsers respect it for their own
  //   closing, so this one has to as well.
  document.querySelectorAll('dialog.modal-dialog').forEach(modal => {
    let pressedInside = false;
    modal.addEventListener('mousedown', (e) => { pressedInside = e.target !== modal; });
    modal.addEventListener('click', (e) => {
      const dragged = pressedInside;
      pressedInside = false;
      if (e.target !== modal || dragged) return;
      if (['closerequest', 'none'].includes(modal.getAttribute('closedby'))) return;
      modal.close();
    });
  });

  // =========================================
  // 4. ANIMACJE WEJŚCIA (Intersection Observer)
  // =========================================
  // Gdzie działają CSS Animation Triggers (Chrome/Edge 145+), wejście
  // odpala sam CSS (utilities/_animations.scss) - obserwator by je
  // zdublował. Warunek MUSI być identyczny z tamtym @supports.
  const cssRevealTriggers = !!(window.CSS && CSS.supports &&
    CSS.supports('timeline-trigger', '--molique-reveal view()') &&
    CSS.supports('animation-trigger', '--molique-reveal play-once'));
  const animatedElements = document.querySelectorAll('.animate, .reveal-blur, .reveal-scale');
  if (animatedElements.length > 0 && !cssRevealTriggers) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { root: null, rootMargin: '0px', threshold: 0.1 });

    animatedElements.forEach(el => observer.observe(el));
  }

  // =========================================
  // 5. STICKY NAVBAR & READING PROGRESS
  // =========================================
  // .navbar-transparent też ma dostawać .is-scrolled (tło + kolory po scrollu),
  // nie tylko .navbar-sticky. is-hidden (auto-hide) ma CSS tylko dla sticky,
  // więc na transparent jest bez efektu.
  const stickyNavbar = document.querySelector('.navbar-sticky, .navbar-transparent, .navbar-pill');
  const progressBar = document.querySelector('.progress-bar-reading');
  const mobileNavToggle = document.getElementById('mobile-nav-toggle');
  
  if (stickyNavbar || progressBar) {
    let lastScrollY = window.scrollY;
    let ticking = false;
    
    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.scrollY;
          
          if (stickyNavbar) {
            if (currentScrollY > 50) stickyNavbar.classList.add('is-scrolled');
            else stickyNavbar.classList.remove('is-scrolled');

            const isMenuOpen = mobileNavToggle && mobileNavToggle.checked;
            if (currentScrollY > lastScrollY && currentScrollY > 100 && !isMenuOpen) {
              stickyNavbar.classList.add('is-hidden');
            } else {
              stickyNavbar.classList.remove('is-hidden');
            }
          }

          if (progressBar) {
            const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
            const scrolled = (currentScrollY / height) * 100;
            progressBar.style.width = scrolled + '%';
          }
          
          lastScrollY = currentScrollY;
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });
  }

  // =========================================
  // 6. SCROLL TO TOP
  // =========================================
  const scrollTopBtn = document.querySelector('.scroll-to-top');
  if (scrollTopBtn) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 400) scrollTopBtn.classList.add('is-visible');
      else scrollTopBtn.classList.remove('is-visible');
    }, { passive: true });

    scrollTopBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: calm ? 'instant' : 'smooth' });
    });
  }

  // =========================================
  // 7. KULOODPORNE KOPIOWANIE KODU
  // =========================================
  document.querySelectorAll('.btn-copy').forEach(button => {
    button.addEventListener('click', () => {
      const codeContainer = button.closest('.component-code');
      const preBlock = codeContainer ? codeContainer.querySelector('pre') : button.nextElementSibling;
      
      if (!preBlock) return;

      const codeText = preBlock.innerText;
      const showSuccess = () => {
        const originalText = button.innerText;
        button.innerText = moliqueText().copied;
        button.classList.add('is-copied');
        setTimeout(() => {
          button.innerText = originalText;
          button.classList.remove('is-copied');
        }, 2000);
      };

      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(codeText).then(showSuccess).catch(() => fallbackCopy(codeText));
      } else {
        fallbackCopy(codeText);
      }

      function fallbackCopy(text) {
        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try { document.execCommand('copy'); showSuccess(); } catch (err) { button.innerText = moliqueText().copyError; }
        textArea.remove();
      }
    });
  });

  // =========================================
  // 8. ADMIN SIDEBAR TOGGLE
  // =========================================
  const layout = document.querySelector('.admin-layout');
  const toggleBtn = document.querySelector('#molique-sidebar-toggle');

  if (layout) {
    const savedState = moliqueStorage.get('molique-sidebar-state');
    if (savedState === 'sidebar-md' || savedState === 'sidebar-sm') {
      layout.classList.add(savedState);
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', (e) => {
        e.preventDefault();
        
        if (layout.classList.contains('sidebar-sm')) {
          layout.classList.remove('sidebar-sm');
          moliqueStorage.remove('molique-sidebar-state');
        } 
        else if (layout.classList.contains('sidebar-md')) {
          layout.classList.remove('sidebar-md');
          layout.classList.add('sidebar-sm');
          moliqueStorage.set('molique-sidebar-state', 'sidebar-sm');
        } 
        else {
          layout.classList.add('sidebar-md');
          moliqueStorage.set('molique-sidebar-state', 'sidebar-md');
        }
      });
    }
  }

  // =========================================
  // 9. INTELIGENTNY AUTO-LOADER MODUŁÓW
  // =========================================
  const dynamicModules = [
    { selectors: '.carousel', file: 'modules/molique-carousel.js' },
    { selectors: '[data-lightbox]', file: 'modules/molique-lightbox.js' },
    { selectors: '.modal-dialog', file: 'modules/molique-modal-guard.js', init: 'initModalGuard' },
    { selectors: '[data-onboarding]', file: 'modules/molique-onboarding.js', atStartOnly: true },
    { selectors: '[data-tour]', file: 'modules/molique-tour.js', atStartOnly: true },
    { selectors: '[data-sortable]', file: 'modules/molique-sortable.js' },
    { selectors: '.select-search, .custom-select', file: 'modules/molique-select.js' },
    { selectors: '.select-search, .custom-select, .command-palette', file: 'modules/molique-combobox.js' },
    { selectors: '.command-palette', file: 'modules/molique-command-palette.js' },
    { selectors: '.parallax-container', file: 'modules/molique-parallax.js' },
    { selectors: '.nav-filters', file: 'modules/molique-filters.js' },
    { selectors: '.counter-value', file: 'modules/molique-counters.js' },
    { selectors: '.word-rotator, .typewriter', file: 'modules/molique-text-effects.js' },
    { selectors: '.product-gallery, .qty-input', file: 'modules/molique-shop.js' },
    { selectors: '.tilt-card', file: 'modules/molique-tilt.js', init: 'initTilt' },
    { selectors: '.btn-magnetic', file: 'modules/molique-magnetic.js', init: 'initMagneticButtons' },
    { selectors: '.share-btn', file: 'modules/molique-share.js', init: 'initShare' },
    { selectors: '.before-after-slider', file: 'modules/molique-before-after.js', init: 'initBeforeAfter' },
    { selectors: '.file-upload', file: 'modules/molique-file-upload.js', init: 'initFileUpload' },
    { selectors: 'input[data-search-target]', file: 'modules/molique-table-search.js', init: 'initTableSearch' },
    { selectors: '[data-mask]', file: 'modules/molique-mask.js', init: 'initMask' },
    { selectors: '[data-char-count]', file: 'modules/molique-char-count.js', init: 'initCharCount' },
    { selectors: '.otp', file: 'modules/molique-otp.js', init: 'initOtp' },
    { selectors: 'input[data-tag-input], input[data-email-suggest]', file: 'modules/molique-suggest.js' },
    { selectors: 'input[data-tag-input]', file: 'modules/molique-tag-input.js', init: 'initTagInput' },
    { selectors: 'input[data-email-suggest]', file: 'modules/molique-email-suggest.js', init: 'initEmailSuggest' },
    { selectors: '[data-password-strength]', file: 'modules/molique-password-strength.js', init: 'initPasswordStrength' },
    { selectors: '.popover-context', file: 'modules/molique-context-menu.js', init: 'initContextMenu' },
    { selectors: '.dropdown-menu[popover], .popover-context, .select-search-menu, .custom-select-dropdown', file: 'modules/molique-popover-anchor.js', init: 'initPopoverAnchor' },
    { selectors: '.tooltip-popover', file: 'modules/molique-tooltip-popover.js', init: 'initTooltipPopover' },
    { selectors: '.admin-nav-submenu', file: 'modules/molique-admin-nav.js', init: 'initAdminNav' },
    { selectors: '.admin-nav', file: 'modules/molique-admin-nav-active.js', init: 'initAdminNavActive' },
    { selectors: '.theme-editor', file: 'modules/molique-theme-editor.js', init: 'initThemeEditor' },
    { selectors: '.navbar-menu', file: 'modules/molique-navbar-active.js', init: 'initNavbarActive' },
    { selectors: '.language-switch-menu', file: 'modules/molique-lang-suggest.js', init: 'initLangSuggest' },
    { selectors: '[data-obfuscate-mail]', file: 'modules/molique-mail-obfuscate.js', init: 'initMailObfuscate' },
    { selectors: '.icon-anim', file: 'modules/molique-icon-anim.js', init: 'initIconAnim' },
    { selectors: '[data-sound-toggle]', file: 'modules/molique-sound.js', init: 'initSound', onReady: flushToastFeedback }
  ];
  const soundModule = dynamicModules.find((m) => m.file === 'modules/molique-sound.js');

  const initModule = (module) => {
    if (module.init && typeof window[module.init] === 'function') {
      window[module.init]();
    }
    if (module.onReady) module.onReady();
  };

  // A module the page already carries (enqueued by hand, just in case). A
  // second copy of a classic script dies on its first top-level const with a
  // SyntaxError, so it is initialised and not loaded again.
  const isOnPage = (file) =>
    [...document.scripts].some((s) => s.src.split('?')[0].endsWith('/' + file));

  function loadModule(module) {
    module.loaded = true;
    if (isOnPage(module.file)) {
      initModule(module);
      return;
    }
    const script = document.createElement('script');
    // Bezwzględny adres: katalog tego pliku + względna ścieżka modułu.
    script.src = MOLIQUE_JS_BASE + module.file + MOLIQUE_JS_VERSION_QS;
    script.defer = true;
    script.onload = () => initModule(module);
    document.body.appendChild(script);
  }

  function scanForModules() {
    dynamicModules.forEach((module) => {
      if (!module.loaded && document.querySelector(module.selectors)) loadModule(module);
    });
  }

  scanForModules();

  // A guided tour starts by itself, so it answers to the page as it was first
  // served. A fragment fetched later must not be able to launch one.
  dynamicModules.forEach((module) => {
    if (module.atStartOnly) module.loaded = true;
  });

  // A component can first appear in a fragment fetched after the start (a
  // modal, a table row). Its module then has to arrive too, or the component
  // silently does nothing. A timer and not requestAnimationFrame: a fetch can
  // finish in a background tab, where frames do not run.
  let scanQueued = false;
  new MutationObserver(() => {
    if (scanQueued) return;
    scanQueued = true;
    setTimeout(() => {
      scanQueued = false;
      scanForModules();
    }, 100);
  }).observe(document.body, { childList: true, subtree: true });

});
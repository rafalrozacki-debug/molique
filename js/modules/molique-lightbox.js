/**
 * molique - Lightbox (Gallery) module
 *
 * A native <dialog> (showModal/close) instead of a hand-managed <div>:
 * the focus trap, restoring focus to the triggering element, and closing
 * on Escape are all built into the browser, so this code doesn't
 * reimplement any of them.
 *
 * NOTE: switching images in the gallery deliberately does NOT use the
 * View Transitions API. Testing showed that
 * document.startViewTransition()'s .finished can sometimes never
 * resolve (even though the content itself already changed), and the
 * NEXT call to startViewTransition() after that happened would stop
 * firing its callback at all - a real risk of the gallery's arrows
 * getting permanently stuck. Instead: a manual transform/opacity
 * animation, exactly like the rest of the framework (see molique.md:
 * animations only ever touch transform/opacity), with a time-based
 * throttle (always releases itself) instead of a lock tied to any promise.
 *
 * The labels below follow <html lang> (since 1.7.52). They used to be
 * hardcoded Polish, which meant every English or German page - and every
 * project installing molique from npm - handed a screen reader four Polish
 * labels on a gallery whose visible UI is just arrows. Nothing was visibly
 * wrong, which is why it survived so long: the only reader of this text is
 * assistive technology.
 */
// Split on '-' and fall back to English - see the note in molique-script.js:
// a full BCP 47 tag ("pl-PL", which is what WordPress renders) would miss an
// un-split comparison and quietly give English on a Polish site.
const LIGHTBOX_TEXT = {
  pl: { close: 'Zamknij', prev: 'Poprzednie zdjęcie', next: 'Następne zdjęcie', zoom: 'Powiększenie' },
  de: { close: 'Schließen', prev: 'Vorheriges Bild', next: 'Nächstes Bild', zoom: 'Vergrößerte Ansicht' },
  en: { close: 'Close', prev: 'Previous image', next: 'Next image', zoom: 'Enlarged view' },
};
const lightboxText = () =>
  LIGHTBOX_TEXT[String(document.documentElement.lang || '').split('-')[0]] || LIGHTBOX_TEXT.en;

const lightboxTriggers = document.querySelectorAll('[data-lightbox]');
if (lightboxTriggers.length > 0) {
  let lightboxOverlay = document.querySelector('.lightbox-overlay');
  if (!lightboxOverlay) {
    lightboxOverlay = document.createElement('dialog');
    lightboxOverlay.className = 'lightbox-overlay';
    const t = lightboxText();
    lightboxOverlay.innerHTML = `
      <div class="lightbox-top-bar">
        <span class="lightbox-counter"></span>
        <button class="lightbox-close" aria-label="${t.close}" autofocus>&times;</button>
      </div>
      <button class="lightbox-nav lightbox-prev" aria-label="${t.prev}">&#10094;</button>
      <div class="lightbox-content">
        <img src="" alt="${t.zoom}">
        <p class="lightbox-caption" hidden></p>
      </div>
      <button class="lightbox-nav lightbox-next" aria-label="${t.next}">&#10095;</button>
      <span class="sr-only" aria-live="polite"></span>
    `;
    lightboxOverlay.setAttribute('aria-label', t.zoom);
    document.body.appendChild(lightboxOverlay);
  }

  const lightboxImg = lightboxOverlay.querySelector('img');
  const lightboxClose = lightboxOverlay.querySelector('.lightbox-close');
  const btnPrev = lightboxOverlay.querySelector('.lightbox-prev');
  const btnNext = lightboxOverlay.querySelector('.lightbox-next');
  const counter = lightboxOverlay.querySelector('.lightbox-counter');
  const caption = lightboxOverlay.querySelector('.lightbox-caption');
  const announcer = lightboxOverlay.querySelector('[aria-live]');

  let currentGallery = [];
  let currentIndex = 0;

  const SLIDE_MS = 220;
  const SLIDE_DISTANCE = 56;
  // A time-based throttle - always releases itself after SLIDE_MS, so
  // (unlike a lock tied to an animation/promise) it can never get stuck permanently.
  let lastChangeAt = 0;

  const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const galleryOf = (trigger) => trigger.getAttribute('data-gallery') || 'default';

  // The gallery is read from the page at the moment of the click, so photos
  // that were added, removed or moved since the page loaded are counted right.
  function openLightbox(e) {
    e.preventDefault();
    const trigger = e.currentTarget;
    currentGallery = [...document.querySelectorAll('[data-lightbox]')]
      .filter((other) => galleryOf(other) === galleryOf(trigger));
    currentIndex = currentGallery.indexOf(trigger);
    updateLightbox();
    lightboxOverlay.showModal();
  }

  // Each link gets its own listener, not one on the document: a button inside
  // the link that stops its click (a delete icon) keeps the gallery closed.
  // The same function added twice is one listener, so repeating is safe.
  const bindTriggers = () => document.querySelectorAll('[data-lightbox]')
    .forEach((trigger) => trigger.addEventListener('click', openLightbox));
  bindTriggers();

  // Photos that come later (AJAX). Until 1.8.12 they opened as a plain link.
  let bindQueued = false;
  new MutationObserver(() => {
    if (bindQueued) return;
    bindQueued = true;
    setTimeout(() => { bindQueued = false; bindTriggers(); }, 100);
  }).observe(document.body, { childList: true, subtree: true });

  function slideUrl(trigger) {
    return trigger.getAttribute('href') || trigger.getAttribute('data-lightbox');
  }

  // What the photo shows, for somebody who cannot see it: the description of
  // its thumbnail, or the text of a link without one (a file name on a list).
  function slideAlt(trigger) {
    return trigger.querySelector('img')?.alt
      || trigger.getAttribute('aria-label')
      || trigger.textContent.trim()
      || lightboxText().zoom;
  }

  // Preload adjacent images in the background, so the arrows/swipe feel
  // instant instead of waiting on the network for every change.
  function preloadAdjacent() {
    if (currentGallery.length <= 1) return;
    const nextTrigger = currentGallery[(currentIndex + 1) % currentGallery.length];
    const prevTrigger = currentGallery[(currentIndex - 1 + currentGallery.length) % currentGallery.length];
    [nextTrigger, prevTrigger].forEach((t) => {
      const url = slideUrl(t);
      if (url) new Image().src = url;
    });
  }

  function updateLightbox() {
    const trigger = currentGallery[currentIndex];
    lightboxImg.src = slideUrl(trigger);
    lightboxImg.alt = slideAlt(trigger);
    // Text, never HTML: captions often come from what somebody typed in.
    caption.textContent = trigger.getAttribute('data-caption') || '';
    caption.hidden = !caption.textContent;
    if (currentGallery.length > 1) {
      counter.textContent = `${currentIndex + 1} / ${currentGallery.length}`;
      btnPrev.style.display = '';
      btnNext.style.display = '';
      counter.style.display = '';
    } else {
      btnPrev.style.display = 'none';
      btnNext.style.display = 'none';
      counter.style.display = 'none';
    }
    preloadAdjacent();
  }

  // A changed image says nothing by itself, so the arrows seemed to do nothing.
  function announceSlide() {
    announcer.textContent = `${counter.textContent}: ${caption.textContent || lightboxImg.alt}`;
  }

  function advanceIndex(direction) {
    currentIndex = direction === 1
      ? (currentIndex + 1) % currentGallery.length
      : (currentIndex - 1 + currentGallery.length) % currentGallery.length;
  }

  // Puts the image back in the middle after a drag that changed nothing.
  function settleImage() {
    lightboxImg.style.transition = prefersReducedMotion() ? 'none' : `transform ${SLIDE_MS}ms ease`;
    lightboxImg.style.transform = 'translateX(0)';
  }

  // Returns false when nothing changed, so a drag knows it has to settle.
  function changeSlide(direction) {
    if (currentGallery.length <= 1) return false;
    const now = Date.now();
    if (now - lastChangeAt < SLIDE_MS) return false;
    lastChangeAt = now;

    if (prefersReducedMotion()) {
      advanceIndex(direction);
      updateLightbox();
      announceSlide();
      settleImage();
      return true;
    }

    lightboxImg.style.transition = `transform ${SLIDE_MS}ms ease, opacity ${SLIDE_MS}ms ease`;
    lightboxImg.style.transform = `translateX(${-direction * SLIDE_DISTANCE}px)`;
    lightboxImg.style.opacity = '0';

    setTimeout(() => {
      advanceIndex(direction);
      updateLightbox();
      announceSlide();
      lightboxImg.style.transition = 'none';
      lightboxImg.style.transform = `translateX(${direction * SLIDE_DISTANCE}px)`;
      void lightboxImg.offsetWidth; // force reflow, so the next transition actually takes effect
      lightboxImg.style.transition = `transform ${SLIDE_MS}ms ease, opacity ${SLIDE_MS}ms ease`;
      lightboxImg.style.transform = 'translateX(0)';
      lightboxImg.style.opacity = '1';
    }, SLIDE_MS);
    return true;
  }

  btnNext.addEventListener('click', (e) => { e.stopPropagation(); changeSlide(1); });
  btnPrev.addEventListener('click', (e) => { e.stopPropagation(); changeSlide(-1); });

  const closeLightbox = () => lightboxOverlay.close();
  lightboxClose.addEventListener('click', closeLightbox);
  lightboxOverlay.addEventListener('click', (e) => {
    // The click a mouse sends at the end of a drag is not a click on the
    // background - it used to close the gallery instead of changing the image.
    if (dragged) return;
    if (e.target === lightboxOverlay || e.target.classList.contains('lightbox-content')) closeLightbox();
  });

  // Arrow-key navigation - Escape closes natively (<dialog>), so it's not
  // handled here. Only active while the dialog is actually open.
  document.addEventListener('keydown', (e) => {
    if (!lightboxOverlay.open) return;
    if (e.key === 'ArrowRight') changeSlide(1);
    else if (e.key === 'ArrowLeft') changeSlide(-1);
  });

  let startX = 0;
  let currentX = 0;
  let isDragging = false;
  let dragPointer = null;
  let dragged = false; // the last press moved, so its click is not a click
  const DRAG_CLICK_PX = 5;

  // While the page is pinch-zoomed, one finger pans the zoomed view. CSS leaves
  // the browser only vertical panning (touch-action on .lightbox-overlay), so
  // for that time we hand it back everything and do not swipe.
  const isZoomed = () => !!window.visualViewport && window.visualViewport.scale > 1.01;
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', () => {
      lightboxOverlay.style.touchAction = isZoomed() ? 'auto' : '';
    });
  }

  function endDrag() {
    isDragging = false;
    dragPointer = null;
    currentX = 0;
    lightboxOverlay.style.cursor = '';
  }

  lightboxOverlay.addEventListener('pointerdown', e => {
    if (!isDragging) dragged = false;
    if (e.target !== lightboxImg && e.target !== lightboxOverlay) return;
    if (currentGallery.length <= 1 || isDragging || isZoomed()) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    isDragging = true;
    dragPointer = e.pointerId;
    startX = e.clientX;
    currentX = 0;
    lightboxImg.style.transition = 'none';
    lightboxOverlay.style.cursor = 'grabbing';
  });

  lightboxOverlay.addEventListener('pointermove', e => {
    if (!isDragging || e.pointerId !== dragPointer) return;
    // The button was released outside the window, where no event reaches us.
    if (e.pointerType === 'mouse' && e.buttons === 0) {
      endDrag();
      settleImage();
      return;
    }
    currentX = e.clientX - startX;
    if (Math.abs(currentX) > DRAG_CLICK_PX) dragged = true;
    lightboxImg.style.transform = `translateX(${currentX * 0.8}px)`;
  });

  lightboxOverlay.addEventListener('pointerup', (e) => {
    if (!isDragging || e.pointerId !== dragPointer) return;
    const distance = currentX;
    endDrag();
    const changed = Math.abs(distance) > 50 && changeSlide(distance < 0 ? 1 : -1);
    if (!changed) settleImage();
  });

  // The browser took the gesture over (a vertical pan, a pinch). No pointerup
  // follows, so without this the image stayed shifted and kept following the
  // pointer.
  lightboxOverlay.addEventListener('pointercancel', (e) => {
    if (!isDragging || e.pointerId !== dragPointer) return;
    endDrag();
    settleImage();
  });

  lightboxImg.addEventListener('dragstart', e => e.preventDefault());
}

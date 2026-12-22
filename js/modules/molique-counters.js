/**
 * molique - Counters module
 *
 * Counts up to the number written in .counter-value once it scrolls into view.
 *
 * THE NUMBER ENDS EXACTLY AS WRITTEN (since 1.8.6). It used to go through a
 * bare parseFloat(), which stops at the first character it does not know:
 * "1 250" ended as 1 and "12,5" as 12 - in Polish and German, the normal way
 * to write a number. The grouping and the decimal separator are now read from
 * the text and kept while counting.
 */
(() => {
  const counters = document.querySelectorAll('.counter-value');
  if (!counters.length) return;

  const DURATION = 2000;
  const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The number at the start of the text. A space (also a non-breaking one) or
  // an apostrophe belongs to it only when exactly three digits follow.
  const NUMBER = /^[-−+]?\d+(?:(?:[\s'’](?=\d{3}(?!\d))|[.,](?=\d))\d+)*/;

  // Whether a single comma is a decimal point ("12,5") or a thousands
  // separator ("1,250") depends on the language of the page.
  const commaIsDecimal = () => {
    try {
      const parts = new Intl.NumberFormat(document.documentElement.lang || 'en').formatToParts(1.5);
      return parts.some((p) => p.type === 'decimal' && p.value === ',');
    } catch {
      return false;
    }
  };

  function parse(text) {
    const match = text.match(NUMBER);
    if (!match) return null;
    const source = match[0];
    const digits = source.replace(/^[-−+]/, '');
    const sign = source.slice(0, source.length - digits.length);

    const dots = digits.split('.').length - 1;
    const commas = digits.split(',').length - 1;
    let decimal = '';
    if (dots && commas) decimal = digits.lastIndexOf('.') > digits.lastIndexOf(',') ? '.' : ',';
    else if (dots === 1) decimal = '.';
    else if (commas === 1 && (!/,\d{3}$/.test(digits) || commaIsDecimal())) decimal = ',';

    const at = decimal ? digits.lastIndexOf(decimal) : digits.length;
    const whole = digits.slice(0, at);
    const fraction = digits.slice(at + 1);
    const group = (whole.match(/\D/) || [''])[0];

    return {
      source,
      sign,
      decimal,
      group,
      places: fraction.length,
      value: Number(whole.replace(/\D/g, '') + (fraction ? '.' + fraction : '')),
      rest: text.slice(source.length),
    };
  }

  function format(number, value) {
    const text = number.places ? value.toFixed(number.places) : String(Math.ceil(value));
    let [whole, fraction] = text.split('.');
    if (number.group) whole = whole.replace(/\B(?=(\d{3})+(?!\d))/g, number.group);
    return number.sign + whole + (fraction ? number.decimal + fraction : '');
  }

  // .chart-radial fills itself in on page load (CSS @starting-style) - if the
  // section is below the fold, the animation finishes while permanently
  // invisible. When a counter sits inside a ring, we reset --val to 0%
  // (without a transition, hence the js-resetting class) and immediately go
  // back to the target value, so the fill replays together with the number.
  function replayRing(counter) {
    const chart = counter.closest('.chart-radial');
    if (!chart) return;
    const target = chart.style.getPropertyValue('--val') || getComputedStyle(chart).getPropertyValue('--val');
    chart.classList.add('js-resetting');
    chart.style.setProperty('--val', '0%');
    chart.offsetHeight; // force reflow - commits the 0% before re-enabling the transition
    chart.classList.remove('js-resetting');
    requestAnimationFrame(() => chart.style.setProperty('--val', target));
  }

  function run(counter) {
    const number = parse(counter.textContent.trim());
    // Not a number ("n/a", an em dash): leave the text alone.
    if (!number) return;

    const prefix = counter.getAttribute('data-prefix') || '';
    // Text after the number ("100%") stays, unless data-suffix provides it.
    const suffix = counter.hasAttribute('data-suffix') ? counter.getAttribute('data-suffix') : number.rest;
    const final = prefix + number.source + suffix;

    if (prefersReducedMotion()) {
      counter.textContent = final;
      return;
    }

    replayRing(counter);
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(Math.max(now - start, 0) / DURATION, 1);
      if (progress === 1) {
        counter.textContent = final;
        return;
      }
      const eased = 1 - Math.pow(2, -10 * progress);
      counter.textContent = prefix + format(number, number.value * eased) + suffix;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      run(entry.target);
    });
  }, { threshold: 0.5 });
  counters.forEach((counter) => observer.observe(counter));
})();

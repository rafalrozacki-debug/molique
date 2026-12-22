/**
 * molique - E-commerce module (product gallery and quantity stepper)
 */

// 1. Product gallery
document.querySelectorAll('.product-gallery').forEach(gallery => {
  const mainImg = gallery.querySelector('.product-gallery-main img');
  const thumbs = gallery.querySelectorAll('.gallery-thumb');
  if (!mainImg || thumbs.length === 0) return;

  thumbs.forEach(thumb => {
    thumb.addEventListener('click', function() {
      const newSrc = this.querySelector('img').getAttribute('data-large');
      if (newSrc) {
        mainImg.src = newSrc;
        thumbs.forEach(t => { t.classList.remove('is-active'); t.classList.add('opacity-50'); });
        this.classList.add('is-active');
        this.classList.remove('opacity-50');
      }
    });
  });
});

// 2. Quantity stepper (.qty-input)
//
// A value written from code fires no events, so since 1.8.6 the buttons
// dispatch "input" and "change" themselves - exactly what typing does. A cart
// listening on the field (WooCommerce does) used to miss every click.
//
// The limits are read with a NaN check, never `parseInt(...) || 1`: zero is
// falsy, so min="0" used to act as 1 and stepping up from 0 gave 2.
const qtyNumber = (value, fallback) => {
  const n = parseFloat(value);
  return Number.isNaN(n) ? fallback : n;
};
const qtyDecimals = (n) => (String(n).split('.')[1] || '').length;

function stepQty(input, direction) {
  if (input.disabled || input.readOnly) return;
  const min = qtyNumber(input.getAttribute('min'), 1);
  const max = qtyNumber(input.getAttribute('max'), 999);
  const stepAttr = qtyNumber(input.getAttribute('step'), 1);
  const step = stepAttr > 0 ? stepAttr : 1;
  const current = qtyNumber(input.value, null);

  // An empty field has nothing to add to: the first click gives the minimum.
  const target = current === null ? min : current + direction * step;
  const clamped = Math.min(max, Math.max(min, target));
  // 0.1 + 0.2 must not end up in the field as 0.30000000000000004.
  const next = clamped.toFixed(Math.max(qtyDecimals(step), qtyDecimals(min), qtyDecimals(current ?? 0)));
  if (current !== null && Number(next) === current) return;

  input.value = String(Number(next));
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

document.querySelectorAll('.qty-input').forEach(group => {
  const btnMinus = group.querySelector('.qty-btn:first-child');
  const btnPlus = group.querySelector('.qty-btn:last-child');
  const input = group.querySelector('.qty-val');

  if (btnMinus && btnPlus && input) {
    btnMinus.addEventListener('click', (e) => {
      e.preventDefault();
      stepQty(input, -1);
    });
    btnPlus.addEventListener('click', (e) => {
      e.preventDefault();
      stepQty(input, 1);
    });
  }
});

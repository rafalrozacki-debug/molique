/**
 * molique - PurgeCSS safelist
 *
 * AUTO-GENERATED FILE - do not edit by hand.
 * Source: tools/gen-safelist.js   |   Regenerate with: node tools/gen-safelist.js
 * Generated: 2026-12-15
 *
 * WHY THIS EXISTS: some molique classes never appear in the HTML - they're
 * added by JS at runtime (states, carousel/lightbox/toast markup).
 * PurgeCSS can't see them and would strip them, breaking the components.
 *
 * USAGE (purgecss.config.js or postcss.config.js):
 *
 *   const molique = require('./purgecss.safelist.cjs');
 *
 *   safelist: molique.runtime        // MINIMUM - molique breaks without this
 *   safelist: molique.all            // runtime + every utility family
 *   safelist: molique.merge('colors', 'grid')   // runtime + selected families
 */

/* =========================================================================
   TIER 1 - RUNTIME (mandatory)
   Classes created/toggled by molique's own JS. Skipping this = broken components.
   ========================================================================= */

const runtime = {
  standard: [
    'admin-nav-submenu',
    'btn-hover-glow',
    'btn-hover-lift',
    'btn-hover-spring',
    'btn-outline-secondary',
    'btn-primary',
    'btn-sm',
    'card',
    'carousel-bg-sync',
    'carousel-dot',
    'carousel-dots',
    'char-count',
    'command-palette',
    'command-palette-close',
    'command-palette-empty',
    'command-palette-group',
    'command-palette-group-label',
    'command-palette-header',
    'command-palette-input',
    'command-palette-item',
    'command-palette-item-label',
    'command-palette-item-meta',
    'command-palette-list',
    'command-palette-remote',
    'custom-select-category',
    'custom-select-dropdown',
    'email-hint',
    'email-hint-button',
    'file-upload-name',
    'form-switch',
    'form-switch-input',
    'form-switch-label',
    'fw-bold',
    'grid-auto',
    'icon',
    'icon-anim',
    'icon-anim-play',
    'input',
    'js-resetting',
    'lang-suggest-actions',
    'lang-suggest-bar',
    'lang-suggest-text',
    'lightbox-caption',
    'lightbox-close',
    'lightbox-content',
    'lightbox-counter',
    'lightbox-nav',
    'lightbox-next',
    'lightbox-overlay',
    'lightbox-prev',
    'lightbox-top-bar',
    'm-0',
    'mt-2',
    'onboarding-card',
    'onboarding-dialog',
    'onboarding-dot',
    'onboarding-dots',
    'onboarding-footer',
    'onboarding-nav',
    'onboarding-next',
    'onboarding-prev',
    'onboarding-skip',
    'onboarding-slide',
    'onboarding-slide-desc',
    'onboarding-slide-icon',
    'onboarding-slide-image',
    'onboarding-slide-media',
    'onboarding-slide-title',
    'onboarding-step-count',
    'opacity-50',
    'otp-slot',
    'otp-slots',
    'p-4',
    'password-strength',
    'password-strength-label',
    'select-search',
    'select-search-menu',
    'sidebar-md',
    'sidebar-sm',
    'sortable-announcer',
    'sortable-item',
    'sr-only',
    'status-danger',
    'status-done',
    'status-pending',
    'suggest-menu',
    'suggest-option',
    'tag-input',
    'tag-input-field',
    'tag-input-remove',
    'tag-input-tag',
    'te-label',
    'text-4',
    'text-center',
    'text-muted',
    'toast',
    'toast-bottom-center',
    'toast-bottom-left',
    'toast-bottom-right',
    'toast-container',
    'toast-danger',
    'toast-info',
    'toast-progress',
    'toast-stack',
    'toast-success',
    'toast-top-center',
    'toast-top-left',
    'toast-top-right',
    'toast-warning',
    'tooltip-popover-bottom',
    'tour-dialog',
    'tour-dot',
    'tour-dots',
    'tour-nav',
    'tour-next',
    'tour-prev',
    'tour-skip',
    'tour-spotlight',
    'tour-step-count',
    'tour-tooltip',
    'tour-tooltip-desc',
    'tour-tooltip-footer',
    'tour-tooltip-title',
    'w-100',
  ],
  // molique's state-class convention. A pattern instead of a literal list,
  // since it also protects classes toggled by YOUR OWN code (e.g.
  // .step.is-completed).
  // Covers 26 .is-* classes in the CSS.
  // data-icon: the animated icons pick their motion by a name that only the
  // JS writes onto the icon, so the attribute is in no HTML that PurgeCSS reads.
  // Without this, every preset of the module is removed and all icons just pop.
  greedy: [/^is-/, /data-icon/],
  // Animations no CSS animation declaration names directly - triggered from
  // an inline style in JS, or named through a custom property and read with
  // animation-name: var(...) - so the keyframes:true option would remove them.
  keyframes: [
    'iconAnimAxis',
    'iconAnimBeat',
    'iconAnimBlink',
    'iconAnimBounce',
    'iconAnimCart',
    'iconAnimDrift',
    'iconAnimDrop',
    'iconAnimFlap',
    'iconAnimFlash',
    'iconAnimFlicker',
    'iconAnimFlip',
    'iconAnimFloat',
    'iconAnimFly',
    'iconAnimHit',
    'iconAnimLaunch',
    'iconAnimLayerFade',
    'iconAnimNudge',
    'iconAnimPageTurn',
    'iconAnimPartAppear',
    'iconAnimPartBlink',
    'iconAnimPartBurst',
    'iconAnimPartDraw',
    'iconAnimPartDrawLoop',
    'iconAnimPartFadeLoop',
    'iconAnimPartFold',
    'iconAnimPartLift',
    'iconAnimPartNudge',
    'iconAnimPartPop',
    'iconAnimPartRecoil',
    'iconAnimPartShift',
    'iconAnimPartSway',
    'iconAnimPartTurn',
    'iconAnimPartTwinkle',
    'iconAnimPartWave',
    'iconAnimPartWrite',
    'iconAnimPop',
    'iconAnimPress',
    'iconAnimRing',
    'iconAnimRock',
    'iconAnimSearch',
    'iconAnimShake',
    'iconAnimSnap',
    'iconAnimSpin',
    'iconAnimSpinCcw',
    'iconAnimSway',
    'iconAnimTada',
    'iconAnimTurn',
    'iconAnimWiggle',
    'iconAnimWrite',
    'iconAnimZoom',
    'that',
    'toastProgressAnim',
  ],
};

/* =========================================================================
   TIER 2 - UTILITY FAMILIES (optional, pick your own)
   molique has NO WAY of knowing whether your backend assembles class names
   dynamically - e.g. class="opacity-<?= $x ?>" or a status from a database
   field. Such classes don't exist in any file, so PurgeCSS will strip
   them. Enable ONLY the groups you actually generate dynamically - every
   enabled group is a smaller win.
   ========================================================================= */

const families = {
  // .bg-*, .text-*, .border-* - colors/sizes driven from a CMS
  colors: [/^bg-/, /^text-/, /^border-/],
  // .col-span-*, .col-md-span-*, .offset-*, .grid-cols-* - layout from a CMS field
  grid: [/^col-/, /^offset-/, /^grid-cols-/],
  // margins/paddings/gaps assembled in a loop
  spacing: [/^m[trblxy]?-/, /^p[trblxy]?-/, /^gap-/],
  // statuses from a database enum: .badge-*, .status-*, .stock-bar-*, .opacity-*
  status: [/^badge-/, /^status-/, /^stock-bar-/, /^overlay-/, /^opacity-/],
};

/* ---------- Assembly ---------- */

function merge(...groups) {
  const greedy = [...runtime.greedy];
  for (const g of groups) {
    if (!families[g]) throw new Error('Unknown safelist group: ' + g);
    greedy.push(...families[g]);
  }
  return { standard: runtime.standard, greedy, keyframes: runtime.keyframes };
}

const all = merge(...Object.keys(families));

module.exports = { runtime, families, merge, all };

/**
 * molique.dev - which rows of the class list belong to which component page.
 *
 * tools/site-doc-reference.js turns them into the "Classes" table under the
 * examples, in all three languages. The names and the descriptions live in one
 * place only, tools/cheatsheet.data.js: here are just the ids of its rows, in
 * the order the table shows them (the container first, then what goes inside).
 *
 * GATE: an id that is not in the class list fails the build, and so does
 * a component without an entry here and without a table of its own.
 */

/**
 * Components whose page has a table of its own, so nothing is generated there.
 * The component index still has to find them by class.
 */
export const OWN_TABLE = {
  'examples-tabs': ['tabs', 'tabs-content', 'tabs-pill'],
  'docs-command-palette': ['command-palette'],
};

export const COMPONENT_CLASSES = {
  /* Layout */
  'examples-layout': [
    'grid-auto', 'grid-cols-1', 'col-span-1', 'col-start-1', 'bento-grid', 'bento-col-2', 'overlap-up-50', 'overlap-container',
    'justify-content-*', 'justify-content-md-*', 'gap-1', 'order-first', 'flex-row', 'flex-wrap',
  ],
  'examples-hero-sections': [
    'page-header', 'overlay', 'bg-overlay', 'breadcrumb', 'parallax-container', 'parallax-content', 'stacking-container',
    'stacking-container-snap', 'hero-with-cutout', 'cutout-md-bl',
  ],
  'examples-typography': [
    'text-1', 'text-sm', 'fw-light', 'text-start', 'text-uppercase', 'text-nowrap', 'text-capitalize', 'text-primary', 'bg-primary',
    'bg-primary-subtle', 'hover-underline', 'hover-text-wipe', 'text-highlight',
  ],
  'examples-timeline': ['timeline', 'timeline-content', 'timeline-badge', 'timeline-large', 'timeline-numbered', 'timeline-labeled'],
  'examples-background-video': ['bg-video-container', 'overlay', 'bg-overlay'],

  /* Navigation */
  'examples-navbar': [
    'navbar', 'navbar-sticky', 'navbar-container', 'navbar-brand', 'navbar-menu', 'navbar-item', 'navbar-offcanvas-toggle', 'navbar-toggle',
    'navbar-menu-offcanvas', 'navbar-offcanvas-backdrop', 'is-scrolled', 'is-hidden', 'topbar', 'topbar-content', 'topbar-list',
  ],
  'examples-mega-menu': ['mega-menu', 'mega-menu-group', 'mega-menu-col-title', 'mega-menu-col-icon', 'mega-menu-link', 'mega-menu-featured'],
  'examples-dropdown': ['dropdown', 'dropdown-toggle', 'dropdown-item', 'dropdown-header', 'dropdown-menu-end'],
  'examples-accordions': ['accordion', 'accordion-header', 'accordion-body'],
  'examples-pagination': ['pagination', 'page-item', 'page-link'],
  'examples-stepper': ['stepper', 'is-completed'],
  'examples-language-switch': [
    'language-switch', 'language-switch-menu', 'language-switch-item', 'language-switch-flag', 'language-switch-name', 'language-switch-check',
    'lang-suggest-bar',
  ],

  /* Buttons and cards */
  'examples-buttons': [
    'btn', 'btn-secondary', 'btn-success', 'btn-warning', 'btn-info', 'btn-dark', 'btn-light', 'btn-outline-primary', 'btn-xs', 'btn-icon',
    'btn-group', 'btn-action', 'btn-action-group', 'btn-glow', 'btn-glass', 'btn-3d', 'btn-shine', 'btn-gradient', 'btn-stacked', 'btn-expand', 'btn-is-loading',
  ],
  'examples-badges': ['badge'],
  'examples-alerts': ['alert'],
  'examples-cards': [
    'card', 'card-footer', 'card-overflow-visible', 'featured-box', 'thumb-info', 'thumb-info-wrapper', 'thumb-info-title', 'thumb-info-bottom',
    'thumb-info-center', 'thumb-info-light', 'hover-spring', 'hover-gpu-shadow', 'hover-tilt',
  ],
  'examples-testimonials': [
    'testimonial', 'testimonial-stars', 'testimonial-quote', 'testimonial-author', 'testimonial-avatar', 'testimonial-name', 'testimonial-role',
  ],
  'examples-pricing-tables': ['pricing-table', 'pricing-list'],

  /* Data and charts */
  'examples-tables': [
    'table-wrapper', 'table-cards', 'table-sort', 'thead-light', 'table-sm', 'table-lg', 'table-striped', 'table-hover', 'table-borderless',
    'thead-sm', 'thead-lg',
  ],
  'examples-data-rows': ['data-row', 'icon-square', 'row-title', 'row-details', 'row-actions', 'data-row-compact', 'data-row-compact-wrap', 'list-group', 'checklist'],
  'examples-sortable-list': ['sortable-list', 'sortable-content', 'data-row-compact'],
  'examples-stats-cards': ['stat-card', 'stat-title', 'r-chart-wrapper', 'chart-sparkline', 'stat-tile', 'stat-tile-sm', 'stat-tile-unit', 'stat-tile-delta-context'],
  'examples-charts-basic': ['r-chart-wrapper', 'chart-sparkline', 'chart-radial', 'chart-heatmap', 'chart-area', 'area-line', 'chart-pie', 'pie-bg'],
  'examples-funnels': ['chart-funnel', 'stage-label', 'stage-value', 'chart-pipeline', 'chart-funnel-true', 'chart-nav'],
  'examples-progress-bars': ['progress', 'progress-label', 'progress-container-fixed'],
  'examples-status-dots': ['status-dot', 'stock-bar'],
  'examples-empty-states': ['empty-state'],

  /* Forms */
  'examples-forms-basics': ['input', 'input-sm', 'form-floating', 'feedback-invalid', 'textarea-expandable', 'data-mask', 'tag-input', 'email-suggest'],
  'examples-checkboxes-radio': ['form-check', 'form-check-input', 'form-pill'],
  'examples-input-groups': ['input-group', 'input-range'],
  'examples-file-upload': ['file-upload', 'file-upload-icon', 'file-upload-name'],
  'examples-select': [
    'select-search', 'select-search-trigger', 'select-search-menu', 'select-search-input', 'select-search-list', 'select-search-option',
    'is-selected', 'custom-select', 'custom-select-pills', 'custom-select-dropdown', 'custom-select-search', 'custom-select-list',
    'custom-select-category', 'custom-select-option', 'icon-chevron', 'search-icon', 'avatar', 'person',
  ],
  'examples-switches': ['form-switch', 'form-switch-input', 'form-switch-label', 'grid-expand', 'grid-expand-unchecked'],

  /* Dialogs and messages */
  'examples-modals': ['modal-dialog', 'modal-confirm', 'modal-context', 'modal-half', 'modal-action-btn', 'modal-fallback'],
  'examples-toasts': ['toast-container', 'toast-stack', 'toast-progress', 'is-closing', 'data-sound-toggle'],
  'examples-tooltips': ['tooltip-element', 'tooltip-element-bottom', 'tooltip-element-start', 'tooltip-element-wide', 'tooltip-popover'],
  'examples-context-menu': ['popover-context', 'popover-action-btn', 'is-flipped'],
  'examples-lightbox': ['gallery-grid', 'lightbox-overlay'],
  'examples-status-feedback': ['status-icon-toggle', 'status-dot', 'shake', 'grid-expand', 'is-open'],

  /* Motion and widgets */
  'examples-reveal-animations': ['animate', 'reveal-blur', 'scroll-reveal', 'fade-in'],
  'examples-hover-microinteractions': ['hover-spring', 'hover-gpu-shadow', 'hover-scale', 'hover-tilt'],
  'examples-icon-anim': ['icon-anim', 'icon-anim-triggers', 'icon-anim-modifiers', 'icon-anim-states'],
  'examples-text-effects': [
    'word-rotator', 'hover-underline', 'hover-text-wipe', 'text-highlight', 'text-clip-bg', 'text-gradient-animated', 'bg-knockout-wrapper',
    'text-knockout-dark',
  ],
  'examples-border-effects': ['hover-border-draw', 'hover-border-draw-2'],
  'examples-blobs-glassmorphism': ['bg-blobs', 'bg-glass', 'bg-cinema', 'bg-gradient-corners', 'bg-gradient-corners-light'],
  'examples-carousel': ['carousel', 'carousel-slide', 'carousel-bg-sync', 'carousel-bg-overlay'],
  'examples-before-after': ['before-after-slider', 'img-before', 'img-after', 'slider-control'],
  'examples-speed-dial': ['speed-dial', 'speed-dial-main', 'speed-dial-actions', 'speed-dial-action'],
  'examples-share-widget': ['share-bar', 'share-btn'],
  'examples-misc-widgets': ['btn-magnetic', 'scroll-to-top', 'is-visible'],

  /* Modules */
  'examples-admin-layout': [
    'admin-layout', 'admin-sidebar', 'sidebar-md', 'admin-logo-hide', 'admin-logo-swap', 'admin-nav', 'admin-nav-submenu',
    'admin-nav-submenu-link', 'admin-nav-divider', 'admin-nav-bottom', 'admin-nav-dropdown-menu', 'mobile-more-toggle', 'sidebar-toggle-icon',
    'admin-rail', 'admin-topbar', 'admin-main', 'fade-bottom', 'dashboard-header',
  ],
  'examples-product-cards': [
    'product-card', 'product-list-view', 'product-image-wrapper', 'product-badges', 'product-content', 'product-title', 'product-price-block',
    'price-current', 'price-old', 'product-gallery', 'product-gallery-left', 'product-gallery-right', 'product-gallery-main',
    'product-gallery-thumbs', 'gallery-thumb',
  ],
  'examples-cart': ['cart-item', 'cart-item-img', 'cart-item-info', 'cart-item-controls', 'qty-input', 'qty-btn', 'qty-val'],
  'examples-selection-tiles': ['selection-tile', 'tile-content', 'selection-tile-animated'],
  'examples-ratings-swatches': ['star-rating', 'product-swatches', 'swatch'],
  'examples-portfolio-filters': ['nav-filters'],
  'examples-blog-posts': [
    'post-card', 'post-image-wrapper', 'post-date-badge', 'post-content', 'post-meta', 'post-title', 'blog-post', 'post-date', 'blog-post-image',
  ],
  'examples-blog-sidebar': ['simple-post-list', 'post-image', 'post-info', 'post-meta-date'],
  'examples-author-box': ['author-box', 'author-avatar', 'author-info'],
};

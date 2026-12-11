/* TMLN Store — renders the catalog honestly.
   - No items → "collection opening soon" state, no buy buttons.
   - Buy button only when store.open AND the item has a hosted checkoutUrl AND quantity > 0.
   - Card details are never collected here; checkout is hosted by the commerce provider. */
(function () {
  'use strict';
  var CFG = window.TMLN_CONFIG || { store: {} };
  var items = (window.TMLN_CATALOG || []).filter(function (i) { return i && i.sku && i.name; });
  var store = CFG.store || {};
  var cur = store.currency || 'USD';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]; }); };
  var money = function (n) { try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: cur }).format(n); } catch (e) { return '$' + n; } };
  var soldOut = function (i) { return !(i.quantity > 0); };
  var buyable = function (i) { return store.open && !!i.checkoutUrl && !soldOut(i); };
  var badge = function (i) {
    if (soldOut(i)) return '<span class="status status--soldout">Sold out</span>';
    if (buyable(i)) return '<span class="status status--available">Available</span>';
    return '<span class="status status--dev">Coming soon</span>';
  };

  function emptyState(compact) {
    return '<div class="shop-empty">' +
      '<span class="status status--dev">Coming soon</span>' +
      '<h3>The collection opens soon.</h3>' +
      '<p>We’re photographing and authenticating each piece before it’s listed. Nothing is for sale yet. Join early access to hear when the first drop goes live.</p>' +
      '<a class="btn btn--ghost" href="' + (compact ? '#early-access' : 'index.html#early-access') + '">Get notified</a>' +
      '</div>';
  }
  function card(i) {
    var img = i.photos && i.photos[0] ? '<img src="' + esc(i.photos[0]) + '" alt="' + esc(i.name) + '" loading="lazy" decoding="async">' : '';
    return '<a class="product-card" href="product.html?sku=' + encodeURIComponent(i.sku) + '">' +
      '<div class="product-card__img">' + img + badge(i) + '</div>' +
      '<h3>' + esc(i.name) + '</h3>' +
      '<div class="meta"><span>' + esc([i.brand, i.size].filter(Boolean).join(' · ')) + '</span><span>' + (i.price ? money(i.price) : '') + '</span></div>' +
      '</a>';
  }

  // ---- landing-page teaser ----
  var teaser = document.getElementById('shop-teaser');
  if (teaser) teaser.innerHTML = items.length ? '<div class="products">' + items.slice(0, 4).map(card).join('') + '</div>' : emptyState(true);

  // ---- shop page ----
  var grid = document.getElementById('shop-grid');
  if (grid) {
    var filters = document.getElementById('shop-filters');
    var cats = Array.from(new Set(items.map(function (i) { return i.category; }).filter(Boolean)));
    var render = function (cat) {
      var list = cat ? items.filter(function (i) { return i.category === cat; }) : items;
      grid.innerHTML = list.length ? '<div class="products">' + list.map(card).join('') + '</div>' : emptyState(false);
    };
    if (filters && cats.length > 1) {
      filters.innerHTML = '<button class="chip" aria-pressed="true" data-cat="">All</button>' + cats.map(function (c) { return '<button class="chip" aria-pressed="false" data-cat="' + esc(c) + '">' + esc(c[0].toUpperCase() + c.slice(1)) + '</button>'; }).join('');
      filters.addEventListener('click', function (e) {
        var b = e.target.closest('[data-cat]'); if (!b) return;
        Array.prototype.forEach.call(filters.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        render(b.getAttribute('data-cat'));
      });
    }
    render('');
  }

  // ---- product detail page ----
  var pdp = document.getElementById('pdp');
  if (pdp) {
    var sku = new URLSearchParams(location.search).get('sku') || decodeURIComponent(location.hash.slice(1));
    var it = items.filter(function (i) { return i.sku === sku; })[0];
    if (!it) {
      pdp.innerHTML = '<div class="shop-empty"><h3>Item not found.</h3><p>This piece isn’t listed (or has been removed).</p><a class="btn btn--ghost" href="shop.html">Back to the collection</a></div>';
      return;
    }
    document.title = it.name + ' — TMLN Store';
    var photos = it.photos || [];
    var spec = [['Brand', it.brand], ['Size', it.size], ['Color', it.color], ['Condition', it.condition], ['Flaws', it.flaws || 'None noted'], ['Provenance', it.provenance], ['SKU', it.sku]]
      .filter(function (r) { return r[1]; })
      .map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('');
    var action;
    if (soldOut(it)) action = '<button class="btn btn--primary" disabled>Sold out</button>';
    else if (buyable(it)) action = '<a class="btn btn--primary" href="' + esc(it.checkoutUrl) + '" rel="noopener">Buy now — secure checkout</a><p class="muted small">You’ll complete payment on our hosted checkout. We never see your card details.</p>';
    else action = '<button class="btn btn--primary" disabled>Coming soon</button><p class="muted small">This piece isn’t on sale yet.</p>';
    var ar = '';
    if (it.model && it.model.glb) {
      ar = '<div class="ar-stage" style="margin-top:1.4rem"><model-viewer src="' + esc(it.model.glb) + '"' + (it.model.usdz ? ' ios-src="' + esc(it.model.usdz) + '"' : '') +
        ' ar ar-modes="webxr scene-viewer quick-look" camera-controls touch-action="pan-y" shadow-intensity="1" alt="3D model of ' + esc(it.name) + '"><button slot="ar-button" class="btn btn--primary ar-launch">View in your space</button></model-viewer></div>';
      var s = document.createElement('script'); s.type = 'module'; s.src = 'vendor/model-viewer.min.js'; document.head.appendChild(s);
    }
    pdp.innerHTML =
      '<div class="pdp__gallery">' + (photos[0] ? '<img id="pdp-main" src="' + esc(photos[0]) + '" alt="' + esc(it.name) + '">' : '') +
      (photos.length > 1 ? '<div class="pdp__thumbs">' + photos.map(function (p, n) { return '<button aria-current="' + (n === 0) + '" data-src="' + esc(p) + '" aria-label="Photo ' + (n + 1) + '"><img src="' + esc(p) + '" alt=""></button>'; }).join('') + '</div>' : '') + ar + '</div>' +
      '<div>' + badge(it) + '<h1>' + esc(it.name) + '</h1>' + (it.price ? '<p class="price">' + money(it.price) + '</p>' : '') +
      action + '<dl class="spec">' + spec + '</dl>' +
      (it.brand && /supreme/i.test(it.brand) ? '<p class="disclaimer">Independent resale. TMLN is not affiliated with, endorsed by or an authorized dealer of Supreme.</p>' : '') +
      '<p class="small"><a href="shipping-returns.html">Shipping &amp; returns</a> · <a href="privacy.html">Privacy</a> · <a href="index.html#contact">Questions?</a></p></div>';
    var th = pdp.querySelector('.pdp__thumbs');
    if (th) th.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      document.getElementById('pdp-main').src = b.getAttribute('data-src');
      Array.prototype.forEach.call(th.children, function (x) { x.setAttribute('aria-current', String(x === b)); });
    });
  }
})();

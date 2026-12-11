/* TMLN — core site behaviour: intro, nav, parallax, reactive type, forms. */
(function () {
  'use strict';
  var d = document.documentElement;
  var store = {
    get: function (a, k) { try { return window[a].getItem(k); } catch (e) { return null; } },
    set: function (a, k, v) { try { window[a].setItem(k, v); } catch (e) {} },
    del: function (a, k) { try { window[a].removeItem(k); } catch (e) {} },
  };
  var CFG = window.TMLN_CONFIG || { company: {}, forms: {}, store: {}, confirmed: {} };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // ---------- capability flags ----------
  var hasWebGL = (function () {
    try { var c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); }
    catch (e) { return false; }
  })();
  if (!hasWebGL) d.classList.add('no-webgl');
  var reduced = function () { return d.classList.contains('reduce-motion'); };
  window.TMLN = { hasWebGL: hasWebGL, reduced: reduced, pointer: { x: 0, y: 0 }, tilt: { x: 0, y: 0 }, scroll: 0 };

  // ---------- portal intro ----------
  var portal = $('#portal');
  function enter(opts) {
    if (d.classList.contains('entered')) return;
    store.set('sessionStorage', 'tmln-entered', '1');
    document.dispatchEvent(new CustomEvent('tmln:enter', { detail: opts || {} }));
    // let the hero shader play its warp before revealing the page
    var delay = (opts && opts.skip) || reduced() ? 0 : 650;
    setTimeout(function () {
      d.classList.add('entered'); d.classList.remove('portal-open');
      var h = $('.hero__title'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    }, delay);
  }
  if (portal) {
    if (!d.classList.contains('entered')) {
      d.classList.add('portal-open');
      var first = $('[data-enter]', portal); if (first) setTimeout(function () { first.focus(); }, 50);
    }
    $$('[data-enter]', portal).forEach(function (b) {
      b.addEventListener('click', function () { enter({ skip: b.hasAttribute('data-skip') }); });
    });
    $$('[data-shop-cta]', portal).forEach(function (a) { a.addEventListener('click', function () { store.set('sessionStorage', 'tmln-entered', '1'); }); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !d.classList.contains('entered')) enter({ skip: true });
    });
  }

  // ---------- header / nav ----------
  var header = $('.site-header');
  var nav = $('#nav'), menuBtn = $('#menu-btn');
  function closeMenu() { if (!nav) return; nav.classList.remove('is-open'); menuBtn && menuBtn.setAttribute('aria-expanded', 'false'); }
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      var open = !nav.classList.contains('is-open');
      nav.classList.toggle('is-open', open); menuBtn.setAttribute('aria-expanded', String(open));
    });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', closeMenu); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
  }

  // active section highlighting
  var navLinks = $$('.nav a[href^="#"]');
  if ('IntersectionObserver' in window && navLinks.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navLinks.forEach(function (a) { a.setAttribute('aria-current', a.getAttribute('href') === '#' + en.target.id ? 'true' : 'false'); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach(function (a) { var s = document.getElementById(a.getAttribute('href').slice(1)); if (s) io.observe(s); });
  }

  // ---------- motion toggle ----------
  var mt = $('#motion-toggle');
  function syncMotionBtn() { if (mt) { mt.setAttribute('aria-pressed', String(reduced())); mt.title = reduced() ? 'Motion off (click to enable)' : 'Motion on (click to reduce)'; } }
  if (mt) {
    syncMotionBtn();
    mt.addEventListener('click', function () {
      var off = !reduced();
      d.classList.toggle('reduce-motion', off);
      store.set('localStorage', 'tmln-motion', off ? 'off' : 'on');
      syncMotionBtn();
      document.dispatchEvent(new CustomEvent('tmln:motion', { detail: { reduced: off } }));
    });
  }

  // ---------- motes (foreground particles) ----------
  $$('[data-motes]').forEach(function (layer) {
    var n = +layer.getAttribute('data-motes') || 8;
    for (var i = 0; i < n; i++) {
      var m = document.createElement('span'); m.className = 'mote';
      m.style.left = (Math.random() * 100).toFixed(1) + '%';
      m.style.top = (Math.random() * 100).toFixed(1) + '%';
      m.style.setProperty('--s', (1.5 + Math.random() * 3.5).toFixed(1) + 'px');
      m.style.setProperty('--o', (0.2 + Math.random() * 0.6).toFixed(2));
      layer.appendChild(m);
    }
  });

  // ---------- reactive typography ----------
  $$('[data-reactive]').forEach(function (el) {
    var words = el.textContent.split(/(\s+)/);
    el.setAttribute('aria-label', el.textContent);
    el.textContent = '';
    words.forEach(function (w) {
      if (/^\s+$/.test(w)) { el.appendChild(document.createTextNode(' ')); return; }
      var ws = document.createElement('span'); ws.className = 'word'; ws.setAttribute('aria-hidden', 'true');
      Array.prototype.forEach.call(w, function (c) { var s = document.createElement('span'); s.className = 'ch'; s.textContent = c; ws.appendChild(s); });
      el.appendChild(ws);
    });
  });
  var reactiveChars = [];
  function collectChars() {
    reactiveChars = $$('[data-reactive] .ch').map(function (c) { var r = c.getBoundingClientRect(); return { el: c, x: r.left + r.width / 2, y: r.top + r.height / 2 + window.scrollY }; });
  }

  // ---------- parallax + scene entrance ----------
  var scenes = $$('.scene');
  var layers = scenes.map(function (s) { return $$('.layer', s).map(function (l) { return { el: l, depth: +l.getAttribute('data-depth') || 0.3 }; }); });
  var contents = scenes.map(function (s) { return $('.scene__content', s); });
  var vh = window.innerHeight, ptr = window.TMLN.pointer, tilt = window.TMLN.tilt;
  var targetPtr = { x: 0, y: 0 };
  var ticking = false;

  window.addEventListener('pointermove', function (e) {
    targetPtr.x = (e.clientX / window.innerWidth) * 2 - 1;
    targetPtr.y = (e.clientY / window.innerHeight) * 2 - 1;
    if (!reduced()) reactTo(e.clientX, e.clientY + window.scrollY);
    request();
  }, { passive: true });
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', function () { vh = window.innerHeight; collectChars(); request(); });

  function reactTo(px, py) {
    for (var i = 0; i < reactiveChars.length; i++) {
      var c = reactiveChars[i], dx = c.x - px, dy = c.y - py, dist = Math.sqrt(dx * dx + dy * dy), f = Math.max(0, 1 - dist / 220);
      if (f > 0) {
        c.el.style.transform = 'translate3d(' + (dx / dist * f * 10 || 0).toFixed(1) + 'px,' + (-f * 14).toFixed(1) + 'px,0) scale(' + (1 + f * 0.08).toFixed(3) + ')';
        c.el.style.color = f > 0.55 ? '#cbb9ff' : '';
        c.el._on = true;
      } else if (c.el._on) { c.el.style.transform = ''; c.el.style.color = ''; c.el._on = false; }
    }
  }

  function request() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  function frame() {
    ticking = false;
    var sy = window.scrollY; window.TMLN.scroll = sy;
    if (header) header.classList.toggle('is-scrolled', sy > 20);
    // ease pointer
    ptr.x += (targetPtr.x + tilt.x - ptr.x) * 0.12;
    ptr.y += (targetPtr.y + tilt.y - ptr.y) * 0.12;
    if (reduced()) return;
    for (var i = 0; i < scenes.length; i++) {
      var r = scenes[i].getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      // progress: 0 when section centre is at viewport centre
      var p = (r.top + r.height / 2 - vh / 2) / vh;
      var L = layers[i];
      for (var j = 0; j < L.length; j++) {
        var dpt = L[j].depth;
        L[j].el.style.transform = 'translate3d(' + (-ptr.x * dpt * 28).toFixed(1) + 'px,' + (p * dpt * -180 - ptr.y * dpt * 22).toFixed(1) + 'px,0)';
      }
      // camera-like entrance as the section top rises through the lower viewport
      var enterAmt = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.55)));
      if (i === 0) enterAmt = 1;
      if (contents[i]) contents[i].style.setProperty('--enter', enterAmt.toFixed(3));
    }
    if (Math.abs(targetPtr.x + tilt.x - ptr.x) > 0.001 || Math.abs(targetPtr.y + tilt.y - ptr.y) > 0.001) request();
  }
  document.addEventListener('tmln:motion', function () {
    if (reduced()) { $$('.layer').forEach(function (l) { l.style.transform = ''; }); contents.forEach(function (c) { c && c.style.setProperty('--enter', '1'); }); reactiveChars.forEach(function (c) { c.el.style.transform = ''; c.el.style.color = ''; }); }
    request();
  });

  // card tilt + spotlight
  $$('.card').forEach(function (card) {
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', (x * 100) + '%'); card.style.setProperty('--my', (y * 100) + '%');
      if (!reduced()) { card.style.setProperty('--ry', ((x - .5) * 6).toFixed(2) + 'deg'); card.style.setProperty('--rx', ((.5 - y) * 6).toFixed(2) + 'deg'); }
    });
    card.addEventListener('pointerleave', function () { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
  });

  // ---------- optional device-orientation depth (permission based) ----------
  var ob = $('#orient-btn');
  var isTouch = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  function onOrient(e) {
    if (e.gamma == null) return;
    tilt.x = Math.max(-1, Math.min(1, e.gamma / 30));
    tilt.y = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
    request();
  }
  if (ob && isTouch && 'DeviceOrientationEvent' in window) {
    ob.hidden = false;
    ob.addEventListener('click', function () {
      var DOE = window.DeviceOrientationEvent;
      var go = function () { window.addEventListener('deviceorientation', onOrient); ob.textContent = 'Motion depth on'; ob.disabled = true; };
      if (typeof DOE.requestPermission === 'function') {
        DOE.requestPermission().then(function (s) { if (s === 'granted') go(); else ob.textContent = 'Motion depth not allowed'; }).catch(function () { ob.textContent = 'Motion depth unavailable'; });
      } else go();
    });
  }

  // ---------- company info ----------
  var c = CFG.company || {};
  var pend = '<span class="pending">Pending founder approval</span>';
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (m) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]; }); };
  var ci = $('#company-info');
  if (ci) {
    var rows = [
      ['Company', c.legalName ? esc(c.legalName) : pend],
      ['Office', c.address ? esc(c.address) : pend],
      ['Email', c.email ? '<a href="mailto:' + esc(c.email) + '">' + esc(c.email) + '</a>' : pend],
    ];
    if (c.phone) rows.push(['Phone', '<a href="tel:' + esc(c.phone.replace(/[^+\d]/g, '')) + '">' + esc(c.phone) + '</a>']);
    if (c.instagram) rows.push(['Instagram', '<a href="' + esc(c.instagram) + '" rel="noopener">' + esc(c.instagram.replace(/^https?:\/\/(www\.)?/, '')) + '</a>']);
    ci.innerHTML = rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('');
  }
  $$('[data-legal-line]').forEach(function (el) {
    el.textContent = '© ' + new Date().getFullYear() + ' ' + (c.legalName || 'TMLN') + (c.address ? ' · ' + c.address : '');
  });

  // brand names awaiting confirmation get a † marker
  $$('[data-brand]').forEach(function (el) {
    var k = el.getAttribute('data-brand');
    if (CFG.confirmed && CFG.confirmed[k] === false) { el.classList.add('unconfirmed'); el.title = 'Name and ownership pending confirmation'; }
  });

  // ---------- forms (hosted endpoint → mailto fallback → honest disabled) ----------
  $$('form[data-form]').forEach(function (form) {
    var kind = form.getAttribute('data-form');
    var endpoint = (CFG.forms || {})[kind + 'Endpoint'] || '';
    var email = c.email || '';
    var status = $('.form__status', form);
    var btn = $('button[type="submit"]', form);
    if (!endpoint && !email) {
      form.classList.add('is-disabled');
      $$('input,select,textarea', form).forEach(function (i) { i.disabled = true; });
      btn.disabled = true;
      status.textContent = kind === 'earlyAccess' ? 'Early-access signup opens soon.' : 'Contact form opens soon.';
      return;
    }
    if (!endpoint) btn.textContent = kind === 'earlyAccess' ? 'Request early access by email' : 'Send via email';
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      status.className = 'form__status';
      if (!form.checkValidity()) { status.textContent = 'Please complete the required fields.'; status.classList.add('is-err'); var bad = $(':invalid', form); bad && bad.focus(); return; }
      var data = new FormData(form);
      if (endpoint) {
        btn.disabled = true; status.textContent = 'Sending…';
        fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
          .then(function (r) {
            if (!r.ok) throw new Error(r.status);
            status.textContent = kind === 'earlyAccess' ? 'You’re on the list. Check your inbox for confirmation.' : 'Message received. We’ll reply by email.';
            status.classList.add('is-ok'); form.reset();
          })
          .catch(function () { status.textContent = 'That didn’t go through. Please try again' + (email ? ' or email ' + email + '.' : '.'); status.classList.add('is-err'); })
          .then(function () { btn.disabled = false; });
      } else {
        var lines = [];
        data.forEach(function (v, k) { if (k !== 'consent') lines.push(k + ': ' + v); });
        var subj = kind === 'earlyAccess' ? 'TMLN early access request' : 'TMLN inquiry — ' + (data.get('topic') || 'General');
        location.href = 'mailto:' + encodeURIComponent(email) + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(lines.join('\n'));
        status.textContent = 'Your email app should open with the message ready to send. Nothing is submitted until you press send there.';
      }
    });
  });

  // init
  window.addEventListener('load', function () { collectChars(); request(); });
  collectChars(); request();
})();

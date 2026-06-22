/* ==========================================================================
   STEPKZ — core interactions: partials, menu, language, carousel, lightbox
   ========================================================================== */
(function () {
  'use strict';

  /* ---------------- Partial include (header/footer) ---------------- */
  function loadPartials() {
    var nodes = document.querySelectorAll('[data-include]');
    var jobs = Array.prototype.map.call(nodes, function (node) {
      var url = node.getAttribute('data-include');
      return fetch(url)
        .then(function (res) { return res.text(); })
        .then(function (html) { node.innerHTML = html; })
        .catch(function () { node.innerHTML = ''; });
    });
    return Promise.all(jobs);
  }

  /* ---------------- Active nav link ---------------- */
  function markActiveNav() {
    var page = document.body.getAttribute('data-page');
    if (!page) return;
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      if (a.getAttribute('data-nav') === page) {
        a.setAttribute('aria-current', 'page');
      }
    });
  }

  /* ---------------- Mobile menu ---------------- */
  function initMobileMenu() {
    var toggle = document.querySelector('.menu-toggle');
    var menu = document.querySelector('.mobile-menu');
    if (!toggle || !menu) return;
    var closeBtn = menu.querySelector('.mobile-close');
    var backdrop = menu.querySelector('.mobile-menu-backdrop');
    var links = menu.querySelectorAll('a');

    function open() {
      menu.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
      document.body.classList.add('menu-open');
    }
    function close() {
      menu.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('menu-open');
    }
    toggle.addEventListener('click', function () {
      var isOpen = menu.classList.contains('is-open');
      isOpen ? close() : open();
    });
    closeBtn && closeBtn.addEventListener('click', close);
    backdrop && backdrop.addEventListener('click', close);
    links.forEach(function (l) { l.addEventListener('click', close); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
    });
  }

  /* ---------------- Language toggle (KK / RU) ---------------- */
  var LANG_KEY = 'stepkz-lang';

  function applyLang(lang) {
    document.documentElement.setAttribute('lang', lang === 'ru' ? 'ru' : 'kk');
    document.querySelectorAll('[data-kk]').forEach(function (el) {
      var val = lang === 'ru' ? el.getAttribute('data-ru') : el.getAttribute('data-kk');
      if (val === null) return;
      if (el.hasAttribute('data-kk-html')) {
        el.innerHTML = val;
      } else {
        el.textContent = val;
      }
    });
    document.querySelectorAll('[data-kk-ph]').forEach(function (el) {
      var val = lang === 'ru' ? el.getAttribute('data-ru-ph') : el.getAttribute('data-kk-ph');
      if (val !== null) el.setAttribute('placeholder', val);
    });
    document.querySelectorAll('.lang-toggle').forEach(function (t) {
      t.setAttribute('data-lang', lang);
      t.querySelectorAll('button').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-set-lang') === lang);
      });
    });
  }

  function initLangToggle() {
    var saved = localStorage.getItem(LANG_KEY) || 'kk';
    applyLang(saved);
    document.querySelectorAll('.lang-toggle button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var lang = btn.getAttribute('data-set-lang');
        localStorage.setItem(LANG_KEY, lang);
        applyLang(lang);
      });
    });
  }

  window.STEPKZ_applyLang = applyLang;

  /* ---------------- Reveal on scroll ---------------- */
  function initReveal() {
    var els = document.querySelectorAll('.reveal');
    if (!els.length) return;
    if (!('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------------- Count-up stats ---------------- */
  function initCounters() {
    var els = document.querySelectorAll('[data-count]');
    if (!els.length) return;
    function run(el) {
      var end = parseFloat(el.getAttribute('data-count'));
      var suffix = el.getAttribute('data-suffix') || '';
      var dur = 1400;
      var start = null;
      function step(ts) {
        if (!start) start = ts;
        var p = Math.min((ts - start) / dur, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        var val = Math.round(end * eased);
        el.textContent = val + suffix;
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
    if (!('IntersectionObserver' in window)) {
      els.forEach(run);
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { run(entry.target); io.unobserve(entry.target); }
      });
    }, { threshold: 0.5 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------------- Infinite carousel ---------------- */
  function InfiniteCarousel(root) {
    this.root = root;
    this.track = root.querySelector('.carousel-track');
    this.prevBtn = root.querySelector('.carousel-arrow.prev');
    this.nextBtn = root.querySelector('.carousel-arrow.next');
    this.dotsWrap = root.querySelector('.carousel-dots');
    this.original = Array.prototype.slice.call(this.track.children);
    this.n = this.original.length;
    this.isAnimating = false;
    this.dragging = false;
    if (this.n < 2) return;
    this._build();
    this._buildDots();
    this.index = this.n;
    this._goTo(this.index, false);
    this._bind();
    window.addEventListener('resize', this._debounce(this._onResize.bind(this), 150));
  }

  InfiniteCarousel.prototype._debounce = function (fn, t) {
    var id;
    return function () {
      clearTimeout(id);
      var args = arguments;
      id = setTimeout(function () { fn.apply(null, args); }, t);
    };
  };

  InfiniteCarousel.prototype._build = function () {
    var self = this;
    function cloneSet() {
      return self.original.map(function (el) {
        var c = el.cloneNode(true);
        c.setAttribute('aria-hidden', 'true');
        c.removeAttribute('id');
        return c;
      });
    }
    var before = cloneSet();
    var after = cloneSet();
    this.track.innerHTML = '';
    before.concat(this.original, after).forEach(function (el) {
      self.track.appendChild(el);
    });
    this.items = Array.prototype.slice.call(this.track.children);
  };

  InfiniteCarousel.prototype._buildDots = function () {
    if (!this.dotsWrap) return;
    var self = this;
    this.dotsWrap.innerHTML = '';
    this.dots = this.original.map(function (_, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Slide ' + (i + 1));
      b.addEventListener('click', function () { self.goToReal(i); });
      self.dotsWrap.appendChild(b);
      return b;
    });
  };

  InfiniteCarousel.prototype._updateDots = function () {
    if (!this.dots) return;
    var real = ((this.index - this.n) % this.n + this.n) % this.n;
    this.dots.forEach(function (d, i) { d.classList.toggle('active', i === real); });
  };

  InfiniteCarousel.prototype._slideStep = function () {
    var el = this.items[0];
    var rect = el.getBoundingClientRect();
    var style = getComputedStyle(el);
    var mr = parseFloat(style.marginRight) || 0;
    return rect.width + mr;
  };

  InfiniteCarousel.prototype._goTo = function (index, animate) {
    var step = this._slideStep();
    this.track.classList.toggle('no-anim', !animate);
    this.track.style.transform = 'translateX(' + (-index * step) + 'px)';
    this.index = index;
    this._updateDots();
  };

  InfiniteCarousel.prototype._afterTransition = function (cb) {
    var self = this;
    var done = false;
    function handler() {
      if (done) return;
      done = true;
      self.track.removeEventListener('transitionend', handler);
      cb();
    }
    this.track.addEventListener('transitionend', handler);
    setTimeout(handler, 620);
  };

  InfiniteCarousel.prototype._settle = function () {
    if (this.index >= this.n * 2) { this._goTo(this.index - this.n, false); }
    else if (this.index < this.n) { this._goTo(this.index + this.n, false); }
  };

  InfiniteCarousel.prototype.next = function () {
    if (this.isAnimating) return;
    this.isAnimating = true;
    this._goTo(this.index + 1, true);
    var self = this;
    this._afterTransition(function () { self._settle(); self.isAnimating = false; });
  };

  InfiniteCarousel.prototype.prev = function () {
    if (this.isAnimating) return;
    this.isAnimating = true;
    this._goTo(this.index - 1, true);
    var self = this;
    this._afterTransition(function () { self._settle(); self.isAnimating = false; });
  };

  InfiniteCarousel.prototype.goToReal = function (i) {
    if (this.isAnimating) return;
    this.isAnimating = true;
    this._goTo(this.n + i, true);
    var self = this;
    this._afterTransition(function () { self._settle(); self.isAnimating = false; });
  };

  InfiniteCarousel.prototype._onResize = function () {
    this._goTo(this.index, false);
  };

  InfiniteCarousel.prototype._bind = function () {
    var self = this;
    this.nextBtn && this.nextBtn.addEventListener('click', function () { self.next(); });
    this.prevBtn && this.prevBtn.addEventListener('click', function () { self.prev(); });

    /* drag / swipe */
    var startX = 0, currentX = 0, baseTransform = 0, pointerId = null;

    function getTransformPx() {
      var t = self.track.style.transform.match(/-?\d+(\.\d+)?/);
      return t ? parseFloat(t[0]) : 0;
    }

    this.track.addEventListener('pointerdown', function (e) {
      if (self.isAnimating) return;
      pointerId = e.pointerId;
      startX = e.clientX;
      baseTransform = getTransformPx();
      self.dragging = true;
      self.track.classList.add('no-anim');
      self.track.setPointerCapture && self.track.setPointerCapture(pointerId);
    });
    this.track.addEventListener('pointermove', function (e) {
      if (!self.dragging) return;
      currentX = e.clientX;
      var delta = currentX - startX;
      self.track.style.transform = 'translateX(' + (baseTransform + delta) + 'px)';
    });
    function endDrag(e) {
      if (!self.dragging) return;
      self.dragging = false;
      var delta = (currentX || startX) - startX;
      var step = self._slideStep();
      self.track.classList.remove('no-anim');
      if (Math.abs(delta) > step * 0.18) {
        delta < 0 ? self.next() : self.prev();
      } else {
        self._goTo(self.index, true);
      }
      currentX = 0;
    }
    this.track.addEventListener('pointerup', endDrag);
    this.track.addEventListener('pointercancel', endDrag);
    this.track.addEventListener('pointerleave', function () { if (self.dragging) endDrag(); });
  };

  function initCarousels() {
    document.querySelectorAll('.carousel').forEach(function (root) {
      new InfiniteCarousel(root);
    });
  }

  /* ---------------- FAQ accordion ---------------- */
  function initAccordions() {
    document.querySelectorAll('.accordion-item').forEach(function (item) {
      var q = item.querySelector('.accordion-q');
      var a = item.querySelector('.accordion-a');
      if (!q || !a) return;
      q.addEventListener('click', function () {
        var willOpen = !item.classList.contains('open');
        item.parentElement.querySelectorAll('.accordion-item.open').forEach(function (other) {
          if (other !== item) {
            other.classList.remove('open');
            other.querySelector('.accordion-a').style.maxHeight = null;
          }
        });
        item.classList.toggle('open', willOpen);
        a.style.maxHeight = willOpen ? a.scrollHeight + 'px' : null;
      });
    });
  }

  /* ---------------- Toast ---------------- */
  function showToast(msg) {
    var toast = document.querySelector('.toast');
    if (!toast) return;
    toast.querySelector('span').textContent = msg;
    toast.classList.add('show');
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 3200);
  }

  /* ---------------- Forms (no backend yet) ---------------- */
  function initForms() {
    document.querySelectorAll('form[data-form]').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var lang = document.documentElement.getAttribute('lang') === 'ru' ? 'ru' : 'kk';
        var msg = lang === 'ru'
          ? 'Спасибо! Заявка отправлена, менеджер свяжется с вами.'
          : 'Рахмет! Өтінім жіберілді, менеджер хабарласады.';
        showToast(msg);
        form.reset();
      });
    });
  }

  /* ---------------- Catalog filter chips (client-side mock) ---------------- */
  function initChipFilters() {
    document.querySelectorAll('[data-filter-group]').forEach(function (group) {
      var chips = group.querySelectorAll('.chip');
      var gridSel = group.getAttribute('data-filter-group');
      var grid = document.querySelector(gridSel);
      if (!grid) return;
      chips.forEach(function (chip) {
        chip.addEventListener('click', function () {
          chips.forEach(function (c) { c.classList.remove('active'); });
          chip.classList.add('active');
          var val = chip.getAttribute('data-filter');
          grid.querySelectorAll('[data-cat]').forEach(function (card) {
            var show = val === 'all' || card.getAttribute('data-cat') === val;
            card.style.display = show ? '' : 'none';
          });
        });
      });
    });
  }

  /* ---------------- Lightbox (catalog product quick view) ---------------- */
  function initLightbox() {
    var lb = document.querySelector('.lightbox');
    if (!lb) return;
    var img = lb.querySelector('.lightbox-media img');
    var title = lb.querySelector('[data-lb-title]');
    var brand = lb.querySelector('[data-lb-brand]');
    var price = lb.querySelector('[data-lb-price]');
    var moq = lb.querySelector('[data-lb-moq]');
    var closeBtn = lb.querySelector('.lightbox-close');
    var prevBtn = lb.querySelector('.lightbox-nav.prev');
    var nextBtn = lb.querySelector('.lightbox-nav.next');
    var cards = [];
    var idx = 0;

    function openAt(i) {
      idx = i;
      var card = cards[idx];
      if (!card) return;
      img.src = card.getAttribute('data-img');
      if (title) title.textContent = card.getAttribute('data-title') || '';
      if (brand) brand.textContent = card.getAttribute('data-brand') || '';
      if (price) price.textContent = card.getAttribute('data-price') || '';
      if (moq) moq.textContent = card.getAttribute('data-moq') || '';
      lb.classList.add('is-open');
      document.body.classList.add('menu-open');
    }
    function close() {
      lb.classList.remove('is-open');
      document.body.classList.remove('menu-open');
    }
    function refreshCards() {
      cards = Array.prototype.slice.call(document.querySelectorAll('.product-card'));
      cards.forEach(function (card, i) {
        card.addEventListener('click', function () { openAt(i); });
      });
    }
    refreshCards();
    closeBtn && closeBtn.addEventListener('click', close);
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    nextBtn && nextBtn.addEventListener('click', function () { openAt((idx + 1) % cards.length); });
    prevBtn && prevBtn.addEventListener('click', function () { openAt((idx - 1 + cards.length) % cards.length); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') nextBtn && nextBtn.click();
      if (e.key === 'ArrowLeft') prevBtn && prevBtn.click();
    });
  }

  /* ---------------- Header scroll shadow ---------------- */
  function initHeaderScroll() {
    var header = document.querySelector('.site-header');
    if (!header) return;
    function onScroll() {
      header.style.boxShadow = window.scrollY > 6 ? '0 6px 24px -10px rgba(20,20,30,.18)' : 'none';
    }
    document.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------------- Boot ---------------- */
  document.addEventListener('DOMContentLoaded', function () {
    loadPartials().then(function () {
      markActiveNav();
      initMobileMenu();
      initLangToggle();
      initHeaderScroll();
    });
    initReveal();
    initCounters();
    initCarousels();
    initAccordions();
    initForms();
    initChipFilters();
    initLightbox();
  });
})();

/* ==========================================================================
   STEPKZ — renders brand.html content from BRANDS data + ?b= query param
   ========================================================================== */
(function () {
  'use strict';

  function getSlug() {
    var params = new URLSearchParams(window.location.search);
    return params.get('b') || 'yanmul';
  }

  function el(tag, attrs, html) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (html !== undefined) node.innerHTML = html;
    return node;
  }

  function kkru(kk, ru, tag, extraAttrs) {
    var node = el(tag || 'span', Object.assign({ 'data-kk': kk, 'data-ru': ru }, extraAttrs || {}));
    node.textContent = kk;
    return node;
  }

  function waLink(brandName) {
    var text = encodeURIComponent('Сәлеметсіз бе! ' + brandName + ' брендінің прайс-листімен қызығушылық танытамын.');
    return 'https://wa.me/77011234567?text=' + text;
  }

  function render() {
    var data = window.BRANDS || {};
    var slug = getSlug();
    var b = data[slug] || data.yanmul;
    if (!b) return;

    document.title = b.name + ' — STEPKZ оптом | Бренд лендинг';

    /* breadcrumb */
    var bc = document.getElementById('bc-brand-name');
    if (bc) bc.textContent = b.name;

    /* hero */
    document.getElementById('brand-hero-img').src = b.hero_img;
    document.getElementById('brand-hero-img').alt = b.name + ' наски';
    var h1 = document.getElementById('brand-h1');
    h1.setAttribute('data-kk', b.h1_kk); h1.setAttribute('data-ru', b.h1_ru); h1.textContent = b.h1_kk;
    var sub = document.getElementById('brand-sub');
    sub.setAttribute('data-kk', b.sub_kk); sub.setAttribute('data-ru', b.sub_ru); sub.textContent = b.sub_kk;
    var countryEl = document.getElementById('brand-country');
    countryEl.setAttribute('data-kk', b.country_kk); countryEl.setAttribute('data-ru', b.country_ru); countryEl.textContent = b.country_kk;

    if (b.isMain) {
      document.getElementById('brand-main-badge').style.display = 'inline-flex';
    }

    /* facts */
    var factsWrap = document.getElementById('brand-facts');
    factsWrap.innerHTML = '';
    b.facts.forEach(function (f) {
      var item = el('div');
      var num = el('div', { class: 'f-num' }); num.textContent = f.num;
      var lab = kkru(f.label_kk, f.label_ru, 'div', { class: 'f-label' });
      item.appendChild(num); item.appendChild(lab);
      factsWrap.appendChild(item);
    });

    /* about */
    document.getElementById('brand-about-img').src = b.hero_img;
    var about = document.getElementById('brand-about-text');
    about.setAttribute('data-kk', b.about_kk); about.setAttribute('data-ru', b.about_ru); about.textContent = b.about_kk;

    var benList = document.getElementById('brand-benefits');
    benList.innerHTML = '';
    b.benefits.forEach(function (ben) {
      var row = el('div', { class: 'benefit-row' });
      var ic = el('div', { class: 'ic' }, '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>');
      var txt = kkru(ben.kk, ben.ru, 'span');
      row.appendChild(ic); row.appendChild(txt);
      benList.appendChild(row);
    });

    var moq = document.getElementById('brand-moq');
    moq.setAttribute('data-kk', b.moq_kk); moq.setAttribute('data-ru', b.moq_ru); moq.textContent = b.moq_kk;

    /* contact deep links */
    document.getElementById('brand-wa').href = waLink(b.name);

    /* products */
    var grid = document.getElementById('brand-products');
    grid.innerHTML = '';
    b.products.forEach(function (n, i) {
      var img = '/assets/img/products/sock-' + String(n).padStart(2, '0') + '.jpg';
      var card = el('div', { class: 'card product-card', 'data-img': img, 'data-brand': b.name, 'data-title': b.name + ' Sock #' + (i + 1), 'data-price': '1 200 — 1 800 ₸/жұп', 'data-moq': b.moq_kk });
      card.innerHTML =
        '<div class="product-thumb"><img src="' + img + '" alt="' + b.name + ' наски ' + (i + 1) + '" loading="lazy">' +
        '<span class="badge badge-green" data-kk="Складта" data-ru="В наличии">Складта</span>' +
        '<span class="p-zoom"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg></span></div>' +
        '<div class="product-info"><div class="p-brand">' + b.name + '</div><h3 data-kk="Наски жиынтығы #' + (i + 1) + '" data-ru="Набор носков #' + (i + 1) + '">Наски жиынтығы #' + (i + 1) + '</h3>' +
        '<div class="p-meta"><span class="p-price">1 200&ndash;1 800 ₸</span><span class="p-moq" data-kk="' + b.moq_kk + '" data-ru="' + b.moq_ru + '">' + b.moq_kk + '</span></div></div>';
      grid.appendChild(card);
    });

    /* re-apply language to freshly injected nodes */
    if (window.STEPKZ_applyLang) {
      var saved = localStorage.getItem('stepkz-lang') || 'kk';
      window.STEPKZ_applyLang(saved);
    }
  }

  document.addEventListener('DOMContentLoaded', render);
})();

/* 온핏 광고(제휴) 페이지 /ad/ — data/looks.json · data/living.json 의 실제 값만 카드로 그린다.
   카드: 모델 실사 컷(또는 상품 사진) + 세트/상품명 + 가격 + 제휴 링크(url).
   가격을 지어내지 않는다: 확인된 가격이 있는 세트(92)와 생활·핫딜 상품(37)만 보여 준다. */
(function () {
  'use strict';

  var won = function (n) { return Number(n).toLocaleString('ko-KR') + '원'; };
  var grid = document.getElementById('ad-grid');
  var statusEl = document.getElementById('ad-status');
  var countEl = document.getElementById('ad-count');
  var filterBtns = Array.prototype.slice.call(document.querySelectorAll('.ad-filter'));
  var cards = [];
  var active = 'all';

  var HANGER =
    '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" focusable="false">' +
    '<path d="M12 6.7c0-1.2 1-2.2 2.2-2.2s2.2 1 2.2 2.2c0 1.2-.9 1.8-1.6 2.2-.4.2-.8.6-.8 1.1v.8" ' +
    'fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M13.9 11.1 4.9 15.4c-.9.4-.6 1.8.4 1.8h13.4c1 0 1.3-1.4.4-1.8l-4.4-2.1" ' +
    'fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function itemId(entry) { return typeof entry === 'string' ? entry : entry.id; }

  /* 데이터의 이미지 경로는 사이트 루트 기준(assets/img/...)이라 /ad/ 에서는 ../ 를 붙인다 */
  function assetUrl(p) {
    if (!p) return null;
    if (/^(https?:)?\/\//.test(p) || p.indexOf('../') === 0 || p.charAt(0) === '/') return p;
    return '../' + p;
  }

  function buildLookCard(look, itemsById) {
    var rows = [];
    var total = 0;
    var priced = 0;
    var keyItem = null;
    (look.items || []).forEach(function (entry) {
      var it = itemsById[itemId(entry)];
      if (!it) return;
      rows.push(it);
      if (typeof it.price === 'number' && it.price > 0) { total += it.price; priced += 1; }
      if (!keyItem) keyItem = it;
      if (typeof entry !== 'string' && entry.key) keyItem = it;
    });
    if (!keyItem || priced === 0) return null;
    var partial = priced < rows.length;
    var others = rows.length - 1;
    var sub = (keyItem.short || keyItem.name) + (others > 0 ? ' 외 ' + others + '종' : '');
    return {
      kind: look.type === 'beauty' ? 'beauty' : 'style',
      kicker: (look.type === 'beauty' ? '뷰티' : '코디') + ' · 세트',
      image: assetUrl(look.modelImage),
      alt: look.modelAlt || (look.name + ' 모델 컷 (AI 생성 이미지)'),
      ai: true,
      contain: false,
      title: look.name || look.keyMain || keyItem.name,
      sub: sub,
      priceLabel: partial ? '연결 상품 합계' : '세트 합계',
      price: total,
      origPrice: null,
      discount: null,
      url: keyItem.url,
      go: '세트 상품 보기 →'
    };
  }

  function buildLivingCard(item, tabLabel) {
    if (!item || !item.url || !(typeof item.price === 'number' && item.price > 0)) return null;
    var cat = item.category || '';
    return {
      kind: 'living',
      kicker: (tabLabel || '생활·핫딜') + (cat ? ' · ' + cat : ''),
      image: assetUrl(item.image) || null,
      alt: (item.name || item.short || '상품') + ' 상품 사진',
      ai: false,
      contain: true,
      title: item.name || item.short || '상품',
      sub: (item.short || '') + (item.seller ? ' · ' + item.seller : ''),
      priceLabel: null,
      price: item.price,
      origPrice: (typeof item.origPrice === 'number' && item.origPrice > item.price) ? item.origPrice : null,
      discount: item.discount || null,
      url: item.url,
      go: '상품 보러 가기 →'
    };
  }

  function makeCard(c, idx) {
    var li = el('li');
    var a = el('a', 'adcard');
    a.href = c.url;
    a.target = '_blank';
    a.rel = 'sponsored noopener';
    a.setAttribute('data-kind', c.kind);
    a.setAttribute('aria-label', c.title + ' — ' + c.go.replace(' →', ''));

    var fig = el('figure', 'adcard-fig' + (c.contain ? ' adcard-fig--contain' : ''));
    if (c.image) {
      var img = el('img');
      img.src = c.image;
      img.alt = c.alt;
      img.loading = idx < 4 ? 'eager' : 'lazy';
      img.decoding = 'async';
      img.width = 800; img.height = 1067;
      img.addEventListener('error', function () {
        if (img.parentNode !== fig) return;
        fig.removeChild(img);
        var ph = el('span', 'adcard-ph');
        ph.innerHTML = HANGER;
        fig.appendChild(ph);
      });
      img.addEventListener('load', function () {
        if (img.naturalWidth > img.naturalHeight && !c.contain) fig.classList.add('adcard-fig--wide');
      });
      fig.appendChild(img);
    } else {
      var ph = el('span', 'adcard-ph');
      ph.innerHTML = HANGER;
      fig.appendChild(ph);
    }
    if (c.ai) fig.appendChild(el('span', 'adcard-ai', 'AI 생성 이미지'));
    a.appendChild(fig);

    var body = el('div', 'adcard-body');
    body.appendChild(el('p', 'adcard-kicker', c.kicker));
    body.appendChild(el('strong', 'adcard-title', c.title));
    if (c.sub) body.appendChild(el('p', 'adcard-sub', c.sub));
    var price = el('p', 'adcard-price');
    if (c.priceLabel) price.appendChild(el('small', null, c.priceLabel));
    price.appendChild(el('b', null, won(c.price)));
    if (c.origPrice) {
      var s = el('s', null, won(c.origPrice));
      price.appendChild(s);
      if (c.discount) price.appendChild(el('span', 'adcard-disc', c.discount + '%'));
    }
    body.appendChild(price);
    body.appendChild(el('span', 'adcard-go', c.go));
    a.appendChild(body);
    li.appendChild(a);
    return li;
  }

  function render() {
    var list = cards.filter(function (c) { return active === 'all' || c.kind === active; });
    grid.innerHTML = '';
    if (!list.length) {
      grid.appendChild(el('p', 'ad-empty', '해당하는 상품이 없습니다.'));
    } else {
      list.forEach(function (c, i) { grid.appendChild(makeCard(c, i)); });
    }
    if (countEl) {
      countEl.hidden = false;
      countEl.textContent = '광고 상품 ' + list.length + '개 · 가격은 확인한 날짜 기준이며 판매처 사정에 따라 달라질 수 있습니다.';
    }
  }

  function setupFilters() {
    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        active = btn.getAttribute('data-kind') || 'all';
        filterBtns.forEach(function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        render();
      });
    });
  }

  function boot() {
    if (!grid) return;
    setupFilters();
    Promise.all([
      fetch('../data/looks.json').then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }),
      fetch('../data/living.json').then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    ]).then(function (res) {
      var looks = res[0];
      var living = res[1];
      var itemsById = {};
      (looks.items || []).forEach(function (it) { itemsById[it.id] = it; });

      var out = [];
      (looks.looks || []).forEach(function (look) {
        var c = buildLookCard(look, itemsById);
        if (c) out.push(c);
      });
      var tabLabel = {};
      ((living.tabs) || []).forEach(function (t) {
        (t.categories || []).forEach(function (cat) {
          (cat.itemIds || []).forEach(function (id) { tabLabel[id] = t.label; });
        });
      });
      (living.items || []).forEach(function (it) {
        var c = buildLivingCard(it, tabLabel[it.id]);
        if (c) out.push(c);
      });

      // 필터 버튼 개수 표시 (전체 · 코디 · 뷰티 · 생활·핫딜)
      var counts = { all: out.length, style: 0, beauty: 0, living: 0 };
      out.forEach(function (c) { counts[c.kind] += 1; });
      filterBtns.forEach(function (b) {
        var k = b.getAttribute('data-kind') || 'all';
        var base = b.getAttribute('data-label') || b.textContent;
        b.setAttribute('data-label', base);
        b.textContent = base + ' ' + counts[k];
      });

      cards = out;
      if (statusEl) statusEl.hidden = true;
      render();
    }).catch(function () {
      if (statusEl) {
        statusEl.hidden = false;
        statusEl.textContent = '상품 목록을 불러오지 못했습니다. 잠시 뒤 새로고침해 주세요.';
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

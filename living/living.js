/* 온핏 ONFIT — 생활 34종 장단점 페이지 (/living/)
   ─────────────────────────────────────────────────────────────────────────────
   읽는 데이터: ../data/living-pros-cons.json (장단점 초안) + ../data/living.json (상품명·가격·사진·링크)
   · 상품명·가격·사진·제휴 링크는 living.json 값만 쓴다(화면에서 값을 만들지 않는다).
   · 장단점·어울리는 사람은 living-pros-cons.json 의 items[] 를 그대로 그린다.
     김은정 님(@kimeunjeong560) 측 준비본이 오면 그 파일만 덮어쓰면 이 화면이 그대로 읽는다.
   · 상품 이름과 「상품 상세 보기」는 ../p/{상품ID}.html 로 간다(그 상품만 여는 딥링크). */
(function () {
  'use strict';

  var state = { items: [], byId: {}, cats: [], cat: 'all', query: '' };

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function norm(s) {
    return String(s || '').toLowerCase().replace(/\s+/g, '');
  }

  function won(n) {
    return Number(n).toLocaleString('ko-KR') + '원';
  }

  /* 사진이 없거나 못 불러온 상품: 용도 이름 + 아이콘 (다른 상품 사진으로 대신하지 않는다) */
  var PH_ICON = '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>';

  function placeholder(catLabel) {
    var box = el('span', 'plcard-ph');
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', (catLabel || '생활용품') + ' — 사진 없음');
    box.innerHTML = PH_ICON;
    box.appendChild(el('span', null, catLabel || '생활용품'));
    return box;
  }

  function sellerLabel(item) {
    if (item.network === 'naver') return '네이버';
    return item.seller || '쿠팡';
  }

  function matches(entry, item) {
    var q = norm(state.query);
    if (!q) return true;
    var hay = [entry.name, entry.short, entry.category, entry.forWhom,
      (entry.pros || []).join(' '), (entry.cons || []).join(' '),
      (item && item.keywords || []).join(' '), item && item.name].join(' ');
    return norm(hay).indexOf(q) !== -1;
  }

  function buildCard(entry, item) {
    var card = el('article', 'plcard');
    card.id = entry.id;
    card.setAttribute('data-item-id', entry.id);

    var top = el('div', 'plcard-top');
    var mediaLink = el('a', 'plcard-media');
    mediaLink.href = '../p/' + encodeURIComponent(entry.id) + '.html';
    mediaLink.setAttribute('aria-label', (entry.short || entry.name) + ' 상세 링크 보기');
    var imgPath = item && item.image ? '../' + item.image : '';
    if (imgPath) {
      var img = el('img');
      img.src = imgPath;
      img.alt = entry.name + ' 상품 사진';
      img.loading = 'lazy';
      img.width = 96; img.height = 96;
      img.addEventListener('error', function () {
        if (img.parentNode === mediaLink) mediaLink.replaceChild(placeholder(entry.category), img);
      });
      mediaLink.appendChild(img);
    } else {
      mediaLink.appendChild(placeholder(entry.category));
    }
    top.appendChild(mediaLink);

    var head = el('div', 'plcard-head');
    head.appendChild(el('p', 'plcard-kicker', entry.category || (item && item.category) || '생활'));
    var h3 = el('h3', 'plcard-title');
    var titleLink = el('a', null, entry.short || entry.name);
    titleLink.href = '../p/' + encodeURIComponent(entry.id) + '.html';
    h3.appendChild(titleLink);
    head.appendChild(h3);
    if (entry.name && entry.name !== (entry.short || '')) head.appendChild(el('p', 'plcard-name', entry.name));

    var price = el('p', 'plcard-price');
    if (item && typeof item.price === 'number' && item.price > 0) {
      price.appendChild(el('b', null, won(item.price)));
      if (item.origPrice) price.appendChild(el('s', null, won(item.origPrice)));
      if (item.discount) price.appendChild(el('span', 'plcard-disc', item.discount + '%'));
    } else {
      price.appendChild(el('b', null, '가격 미확인'));
    }
    head.appendChild(price);
    if (item && item.priceNote) head.appendChild(el('p', 'plcard-meta', item.priceNote));

    var meta = [];
    if (item) {
      meta.push(sellerLabel(item) + (item.affiliate === false ? '' : ' · 제휴 링크'));
      if (item.rating) meta.push('평점 ' + item.rating);
      if (item.reviewCount) meta.push('리뷰 ' + Number(item.reviewCount).toLocaleString('ko-KR') + '개');
      if (item.checkedAt) meta.push(item.checkedAt + ' 확인');
    }
    if (meta.length) head.appendChild(el('p', 'plcard-meta', meta.join(' · ')));
    top.appendChild(head);
    card.appendChild(top);

    var body = el('div', 'plcard-body');

    var prosWrap = el('div', 'plcard-block');
    prosWrap.appendChild(el('p', 'plcard-subhead', '장점'));
    var pros = el('ul', 'plcard-list plcard-list--pros');
    (entry.pros || []).forEach(function (t) { pros.appendChild(el('li', null, t)); });
    prosWrap.appendChild(pros);
    body.appendChild(prosWrap);

    var consWrap = el('div', 'plcard-block');
    consWrap.appendChild(el('p', 'plcard-subhead', '주의할 점'));
    var cons = el('ul', 'plcard-list plcard-list--cons');
    (entry.cons || []).forEach(function (t) { cons.appendChild(el('li', null, t)); });
    consWrap.appendChild(cons);
    body.appendChild(consWrap);

    if (entry.forWhom) {
      var forP = el('p', 'plcard-for');
      forP.appendChild(el('b', null, '이런 집에 맞아요'));
      forP.appendChild(document.createTextNode(entry.forWhom));
      body.appendChild(forP);
    }
    card.appendChild(body);

    var foot = el('div', 'plcard-foot');
    var detail = el('a', 'plcard-btn plcard-btn--detail', '상품 상세 보기 →');
    detail.href = '../p/' + encodeURIComponent(entry.id) + '.html';
    foot.appendChild(detail);
    if (item && item.url) {
      var buy = el('a', 'plcard-btn plcard-btn--buy', '판매처에서 보기 →');
      buy.href = item.url;
      buy.target = '_blank';
      buy.rel = item.affiliate === false ? 'noopener' : 'sponsored noopener';
      buy.setAttribute('aria-label', (entry.short || entry.name) + ' 판매처로 이동 (' + sellerLabel(item) + ')');
      foot.appendChild(buy);
    }
    var copyBtn = el('button', 'plcard-copy', '이 상품 링크 복사');
    copyBtn.type = 'button';
    copyBtn.setAttribute('data-copy-link', 'http://onfit.kro.kr/p/' + encodeURIComponent(entry.id));
    copyBtn.addEventListener('click', function () { copyText(copyBtn.getAttribute('data-copy-link') || '', copyBtn); });
    foot.appendChild(copyBtn);
    card.appendChild(foot);

    var srcLabel = sourceLabel(entry.source);
    if (srcLabel) card.appendChild(el('p', 'plcard-src', srcLabel));
    return card;
  }

  /* 출처 문구: 화면에는 고객이 읽을 말만 보여 준다(내부 파일 이름·구분선은 걸러 낸다) */
  function sourceLabel(src) {
    var s = String(src || '').replace(/^\s*(?:[A-Za-z0-9_.-]+\/)*[A-Za-z0-9_.-]+\.json\s*(?:[\u2014\u2013\-|:\u00b7]\s*)?/g, '').trim();
    return s;
  }

  /* 「이 상품 링크 복사」 — main 의 app.js 와 같은 주소 형식(http://onfit.kro.kr/p/<상품ID>)을 복사한다 */
  function copyText(text, btn) {
    function done(ok) {
      if (!btn) return;
      var old = btn.getAttribute('data-label') || btn.textContent;
      btn.setAttribute('data-label', old);
      btn.textContent = ok ? '복사됨!' : '주소를 직접 복사해 주세요';
      window.setTimeout(function () { btn.textContent = old; }, 1600);
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { fallback(); });
        return;
      }
    } catch (e) { /* fallback */ }
    fallback();
    function fallback() {
      var ok = false;
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (e2) { ok = false; }
      done(ok);
    }
  }

  function filtered() {
    return state.items.filter(function (entry) {
      var item = state.byId[entry.id];
      if (state.cat !== 'all' && (entry.categoryId || (item && item.categoryId)) !== state.cat) return false;
      return matches(entry, item);
    });
  }

  function render() {
    var grid = document.getElementById('pros-grid');
    var status = document.getElementById('living-status');
    if (!grid) return;
    var list = filtered();
    grid.innerHTML = '';
    if (!list.length) {
      grid.appendChild(el('p', 'empty-note', state.query
        ? '“' + state.query + '” 에 맞는 생활용품이 없습니다. 다른 단어로 찾아보세요.'
        : '이 용도의 생활용품이 아직 없습니다.'));
    } else {
      list.forEach(function (entry) { grid.appendChild(buildCard(entry, state.byId[entry.id])); });
    }
    if (status) {
      var total = state.items.length;
      status.textContent = list.length === total ? ('생활용품 ' + total + '종') : ('생활용품 ' + total + '종 중 ' + list.length + '종');
    }
  }

  function buildChips() {
    var host = document.getElementById('living-chips');
    if (!host) return;
    host.innerHTML = '';
    var all = el('button', 'living-chip', '전체');
    all.type = 'button';
    all.setAttribute('data-cat', 'all');
    all.setAttribute('aria-pressed', 'true');
    host.appendChild(all);
    state.cats.forEach(function (c) {
      var b = el('button', 'living-chip', c.label);
      b.type = 'button';
      b.setAttribute('data-cat', c.id);
      b.setAttribute('aria-pressed', 'false');
      host.appendChild(b);
    });
    Array.prototype.forEach.call(host.querySelectorAll('.living-chip'), function (btn) {
      btn.addEventListener('click', function () {
        state.cat = btn.getAttribute('data-cat') || 'all';
        Array.prototype.forEach.call(host.querySelectorAll('.living-chip'), function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        render();
      });
    });
  }

  function today() {
    var elDate = document.getElementById('today');
    if (!elDate) return;
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    elDate.textContent = d.getUTCFullYear() + '년 ' + (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일';
  }

  function fail(msg) {
    var status = document.getElementById('living-status');
    if (status) status.textContent = msg;
  }

  function init() {
    today();
    var q = document.getElementById('living-q');
    if (q) {
      var t = null;
      q.addEventListener('input', function () {
        window.clearTimeout(t);
        t = window.setTimeout(function () { state.query = q.value.trim(); render(); }, 120);
      });
    }
    Promise.all([
      fetch('../data/living-pros-cons.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }),
      fetch('../data/living.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    ]).then(function (res) {
      var pros = res[0], living = res[1];
      var byId = {};
      (living.items || []).forEach(function (it) { if (it && it.id) byId[it.id] = it; });
      var tab = null;
      (living.tabs || []).forEach(function (t) { if (t.id === 'living') tab = t; });
      state.cats = (tab && tab.categories || []).map(function (c) { return { id: c.id, label: c.label }; });
      state.byId = byId;
      /* 이 페이지는 생활 탭 상품만 다룬다 — living-pros-cons.json 에 함께 담긴 핫딜 항목(hotdeal-*)은 뺀다 */
      state.items = (pros.items || []).filter(function (e) { return e && e.id && e.id.indexOf('living-') === 0; });
      buildChips();
      render();
    }).catch(function () {
      fail('생활용품 장단점을 불러오지 못했습니다. 잠시 뒤 새로고침해 주세요.');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

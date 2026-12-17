/* 냥박사의 스타일 노트 — 화면 그리기
   탭·필터는 데이터 로드와 무관하게 항상 먼저 붙인다(로드 실패해도 화면은 전환된다). */
(function () {
  'use strict';

  var won = function (n) { return n.toLocaleString('ko-KR') + '원'; };

  var GENDER_LABEL = { all: '전체', women: '여성', men: '남성', unisex: '공용' };
  var SEASON_LABEL = { winter: '겨울', spring: '봄', summer: '여름', autumn: '가을' };
  var BEAUTY_LABEL = { all: '전체', lip: '립', base: '베이스', skin: '스킨케어·클렌징', 'hair-body': '헤어·바디' };

  var state = { styleGender: 'all', beautyCat: 'all', axis: 'style', data: null, failed: false };

  function today() {
    var d = new Date();
    var days = ['일', '월', '화', '수', '목', '금', '토'];
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + days[d.getDay()] + ')';
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function itemById(data, id) {
    for (var i = 0; i < data.items.length; i++) if (data.items[i].id === id) return data.items[i];
    return null;
  }

  function lookItemId(entry) { return typeof entry === 'string' ? entry : entry.id; }

  function shortMeta(look) {
    if (look.type === 'beauty') return BEAUTY_LABEL[look.beautyCategory] || '뷰티';
    var parts = [GENDER_LABEL[look.gender] || ''];
    (look.seasons || []).forEach(function (s) { parts.push(SEASON_LABEL[s] || s); });
    return parts.filter(Boolean).join(' · ');
  }

  /* ── 히어로: 탭마다 대표 세트를 크게 ── */
  function heroLook(axis) {
    var data = state.data;
    if (!data || !data.looks) return null;
    var list = data.looks.filter(function (l) { return l.type === axis; });
    for (var i = 0; i < list.length; i++) if (list[i].hero) return list[i];
    return list[0] || null;
  }

  function setHero(axis) {
    var img = document.getElementById('hero-img');
    var line = document.getElementById('hero-line');
    var hook = document.getElementById('hero-hook');
    var kicker = document.getElementById('hero-kicker');
    var btn = document.getElementById('hero-btn');
    var itemsEl = document.getElementById('hero-items');
    var sumEl = document.getElementById('hero-sum');
    var look = heroLook(axis);
    if (!look) return;
    if (img && look.modelImage && img.getAttribute('src') !== look.modelImage) {
      img.src = look.modelImage;
      img.alt = look.modelAlt || '';
    }
    if (line) line.textContent = look.name;
    if (hook) hook.textContent = look.hook || '';
    if (kicker) kicker.textContent = (axis === 'style' ? '코디' : '뷰티') + ' · ' + shortMeta(look);
    if (btn) { btn.href = '#look-' + look.id; btn.textContent = '이 세트 보기'; }

    if (state.data && (itemsEl || sumEl)) {
      var names = [];
      var total = 0;
      look.items.forEach(function (entry) {
        var it = itemById(state.data, lookItemId(entry));
        if (!it) return;
        total += it.price;
      });
      if (itemsEl) {
        var labels = [];
        look.items.forEach(function (entry) {
          var it = itemById(state.data, lookItemId(entry));
          if (it) labels.push(it.short || it.name);
        });
        itemsEl.textContent = '구성 ' + labels.length + '종 · ' + labels.join(' · ');
      }
      if (sumEl) sumEl.textContent = '세트 합계 ' + won(total);
    }
  }

  /* ── 최근 글(맨 아래 작은 목록) ── */
  function renderPosts(data) {
    var host = document.getElementById('post-list');
    if (!host) return;
    host.innerHTML = '';
    data.posts.slice(0, 5).forEach(function (p) {
      var li = el('li');
      var a = el('a');
      a.href = p.path;
      a.appendChild(el('span', 'p-tag ' + p.axis, p.axis === 'beauty' ? '뷰티' : '코디'));
      a.appendChild(el('span', 'p-title', p.title));
      li.appendChild(a);
      host.appendChild(li);
    });
  }

  /* ── 상품 썸네일: 사진이 없거나 깨지면 안내형 플레이스홀더(옷걸이 아이콘)로 대체
        — 상품 색 사각형은 깨진 이미지처럼 보여서 쓰지 않는다. 중립 톤 배경 + 옷걸이 아이콘, 글자 없음. ── */
  var PLACEHOLDER_SVG =
    '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">' +
    '<path d="M12 6.7c0-1.2 1-2.2 2.2-2.2s2.2 1 2.2 2.2c0 1.2-.9 1.8-1.6 2.2-.4.2-.8.6-.8 1.1v.8" ' +
    'fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M13.9 11.1 4.9 15.4c-.9.4-.6 1.8.4 1.8h13.4c1 0 1.3-1.4.4-1.8l-4.4-2.1" ' +
    'fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>';

  function swatchChip(item, cls) {
    var s = el('span', (cls || 'pick-thumb') + ' pick-thumb-empty');
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = PLACEHOLDER_SVG;
    return s;
  }

  /* ── 세트 카드 ── */
  function buildPick(item, idx, entry) {
    var li = el('li');
    var a = el('a', 'pick');
    a.href = item.url;
    a.target = '_blank';
    a.rel = item.affiliate === false ? 'noopener' : 'sponsored noopener';

    if (item.image) {
      var img = el('img');
      img.src = item.image;
      img.alt = item.name + ' 상품 사진';
      img.loading = 'lazy';
      img.width = 52; img.height = 52;
      img.addEventListener('error', function () {
        if (img.parentNode === a) a.replaceChild(swatchChip(item, 'pick-thumb'), img);
      });
      a.appendChild(img);
    } else {
      a.appendChild(swatchChip(item, 'pick-thumb'));
    }

    a.appendChild(el('span', 'pick-no', ('0' + (idx + 1)).slice(-2)));

    var body = el('span', 'pick-body');
    body.appendChild(el('span', 'pick-name', item.name));
    var seller = item.seller || '쿠팡';
    body.appendChild(el('span', 'pick-seller', item.affiliate === false ? seller : seller + ' · 제휴 링크'));
    if (entry && entry.match) body.appendChild(el('span', 'pick-note', entry.match));
    a.appendChild(body);

    var right = el('span', 'pick-right');
    right.appendChild(el('span', 'pick-price', won(item.price)));
    right.appendChild(el('span', 'pick-go', '상품 보러 가기 →'));
    a.appendChild(right);
    li.appendChild(a);
    return li;
  }

  function buildLook(look, data) {
    var card = el('article', 'look');
    card.id = 'look-' + look.id;

    var fig = el('figure', 'shot');
    var img = el('img');
    img.src = look.modelImage;
    img.alt = look.modelAlt || (look.name + ' 착용 이미지');
    img.loading = 'lazy';
    img.width = 800; img.height = 1067;
    fig.appendChild(img);
    fig.appendChild(el('figcaption', 'shot-cap', look.imageNote || 'AI 생성 이미지 · 실제 인물 아님'));
    card.appendChild(fig);

    var body = el('div', 'look-body');
    body.appendChild(el('p', 'look-kicker', shortMeta(look)));
    body.appendChild(el('h3', 'look-title', look.name));
    if (look.hook) body.appendChild(el('p', 'look-hook', look.hook));
    if (look.why) body.appendChild(el('p', 'look-why', look.why));

    var picks = el('ul', 'picks');
    var total = 0;
    var keyItem = null;
    var rows = [];
    look.items.forEach(function (entry, i) {
      var id = lookItemId(entry);
      var it = itemById(data, id);
      if (!it) return;
      total += it.price;
      if (!keyItem) keyItem = it;
      if (typeof entry !== 'string' && entry.key) keyItem = it;
      rows.push(buildPick(it, i, typeof entry === 'string' ? null : entry));
    });
    rows.forEach(function (row) { picks.appendChild(row); });

    var foot = el('div', 'look-foot');
    var sum = el('p', 'sum');
    sum.appendChild(el('small', null, '세트 합계'));
    sum.appendChild(el('b', null, won(total)));
    foot.appendChild(sum);

    var buy = el('a', 'buy', '이 세트 상품 보기 →');
    buy.href = keyItem ? keyItem.url : '#';
    buy.target = '_blank';
    buy.rel = keyItem && keyItem.affiliate === false ? 'noopener' : 'sponsored noopener';
    buy.setAttribute('aria-label', look.name + ' 세트의 핵심 상품 페이지로 이동');
    foot.appendChild(buy);
    body.appendChild(foot);
    body.appendChild(picks);

    var hasPlain = look.items.some(function (entry) {
      var it = itemById(data, lookItemId(entry));
      return it && it.affiliate === false;
    });
    if (hasPlain) {
      body.appendChild(el('p', 'aff-line', '쿠팡 상품은 쿠팡 파트너스, G마켓·SSG·현대Hmall 상품 일부는 애드픽, 네이버 스마트스토어 상품은 네이버 쇼핑 커넥트(브랜드커넥트) 제휴 링크입니다. 제휴 링크로 구매하면 이 사이트가 일정액의 수수료를 받을 수 있고, 구매 가격은 달라지지 않습니다.'));
    }
    if (look.note) body.appendChild(el('p', 'look-note', look.note));

    if (look.post) {
      var pl = el('a', 'look-post', '이 세트 설명 더 읽기 →');
      pl.href = look.post;
      body.appendChild(pl);
    }

    card.appendChild(body);
    return card;
  }

  function emptyMessage(axis) {
    if (state.failed) return '세트 목록을 불러오지 못했습니다. 위의 “다시 시도”를 눌러 주세요.';
    return axis === 'style'
      ? '이 조건의 코디 세트는 아직 없습니다. 다른 필터를 눌러 보세요.'
      : '이 카테고리 세트는 아직 없습니다. 다른 필터를 눌러 보세요.';
  }

  function renderLooks(axis) {
    var host = document.getElementById(axis + '-looks');
    var countEl = document.getElementById(axis + '-count');
    if (!host) return;
    var data = state.data;

    if (!data) {
      host.innerHTML = '';
      host.appendChild(el('p', 'empty-note', emptyMessage(axis)));
      if (countEl) countEl.textContent = '0세트';
      return;
    }

    var list = data.looks.filter(function (l) {
      if (l.type !== axis) return false;
      if (axis === 'style') return state.styleGender === 'all' || l.gender === state.styleGender;
      return state.beautyCat === 'all' || l.beautyCategory === state.beautyCat;
    });

    host.innerHTML = '';
    if (!list.length) {
      host.appendChild(el('p', 'empty-note', emptyMessage(axis)));
    } else {
      list.forEach(function (l) { host.appendChild(buildLook(l, data)); });
    }
    if (countEl) countEl.textContent = list.length + '세트';
  }

  /* ── 탭: 데이터와 무관하게 항상 동작 ── */
  function showTab(axis) {
    if (axis !== 'style' && axis !== 'beauty') axis = 'style';
    state.axis = axis;
    var tabs = document.querySelectorAll('.tab');
    Array.prototype.forEach.call(tabs, function (t) {
      var on = t.getAttribute('data-tab') === axis;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    var styleSec = document.getElementById('sec-style');
    var beautySec = document.getElementById('sec-beauty');
    if (styleSec) styleSec.hidden = axis !== 'style';
    if (beautySec) beautySec.hidden = axis !== 'beauty';
    setHero(axis);
    renderLooks(axis);
    var hero = document.getElementById('hero');
    if (hero && window.scrollY > hero.offsetHeight) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function bindTabs() {
    var tabs = document.querySelectorAll('.tab');
    Array.prototype.forEach.call(tabs, function (tab) {
      tab.addEventListener('click', function (e) {
        e.preventDefault();
        showTab(tab.getAttribute('data-tab'));
      });
      tab.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        var next = tab.getAttribute('data-tab') === 'style' ? 'beauty' : 'style';
        showTab(next);
        var target = document.querySelector('.tab[data-tab="' + next + '"]');
        if (target) target.focus();
      });
    });
  }

  /* ── 필터: 데이터와 무관하게 항상 붙는다 ── */
  function bindFilters() {
    var chips = document.querySelectorAll('[data-axis] .chip');
    Array.prototype.forEach.call(chips, function (chip) {
      chip.addEventListener('click', function () {
        var group = chip.parentNode;
        var axis = group.getAttribute('data-axis');
        Array.prototype.forEach.call(group.querySelectorAll('.chip'), function (c) {
          c.setAttribute('aria-pressed', c === chip ? 'true' : 'false');
        });
        if (axis === 'style') { state.styleGender = chip.getAttribute('data-filter'); renderLooks('style'); }
        else { state.beautyCat = chip.getAttribute('data-filter'); renderLooks('beauty'); }
      });
    });
  }

  /* ── 데이터 로드 ── */
  function showLoadError(err) {
    state.failed = true;
    var host = document.getElementById('load-error');
    if (host) {
      host.hidden = false;
      host.innerHTML = '';
      host.appendChild(el('strong', null, '세트 목록을 불러오지 못했습니다.'));
      host.appendChild(el('span', null, ' (' + (err && err.message ? err.message : '네트워크 오류') + ')'));
      var btn = el('button', 'retry', '다시 시도');
      btn.type = 'button';
      btn.addEventListener('click', function () {
        host.hidden = true;
        state.failed = false;
        renderLooks('style');
        renderLooks('beauty');
        loadData();
      });
      host.appendChild(btn);
    }
    renderLooks('style');
    renderLooks('beauty');
  }

  function loadData() {
    fetch('data/looks.json', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) {
        state.data = data;
        state.failed = false;
        var host = document.getElementById('load-error');
        if (host) host.hidden = true;
        /* 공용 세트가 없으면 공용 필터는 숨긴다 */
        var unisexChip = document.querySelector('.filters[data-axis="style"] .chip[data-filter="unisex"]');
        if (unisexChip) {
          var hasUnisex = data.looks.some(function (l) { return l.type === 'style' && l.gender === 'unisex'; });
          unisexChip.hidden = !hasUnisex;
        }
        renderPosts(data);
        renderLooks('style');
        renderLooks('beauty');
        setHero(state.axis);
        var upd = document.getElementById('updated');
        if (upd) upd.textContent = data.priceCheckedAt;
      })
      .catch(function (err) { showLoadError(err); });
  }

  function init() {
    var dateEl = document.getElementById('today');
    if (dateEl) dateEl.textContent = today();

    /* ★ 먼저 바인딩: fetch가 실패하거나 느려도 탭·필터는 즉시 반응한다 */
    bindTabs();
    bindFilters();

    var params = window.location.hash;
    if (params === '#beauty') showTab('beauty');

    loadData();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

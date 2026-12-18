/* 냥박사의 스타일 노트 — 화면 그리기
   탭·필터는 데이터 로드와 무관하게 항상 먼저 붙인다(로드 실패해도 화면은 전환된다). */
(function () {
  'use strict';

  var won = function (n) { return n.toLocaleString('ko-KR') + '원'; };

  var GENDER_LABEL = { all: '전체', women: '여성', men: '남성', unisex: '공용' };
  var SEASON_LABEL = { winter: '겨울', spring: '봄', summer: '여름', autumn: '가을' };
  var BEAUTY_LABEL = { all: '전체', lip: '립', base: '베이스', skin: '스킨케어·클렌징', 'hair-body': '헤어·바디' };
  var SITUATION_LABEL = { all: '전체', work: '데일리', date: '데이트', gather: '모임', home: '집' };

  var state = {
    styleSituation: 'all', styleGender: 'all',
    beautyCat: 'all',
    indexSituation: null, indexMood: null, indexQuery: '', index: null,
    axis: 'style', data: null, failed: false,
    focusId: null, focusMissing: ''
  };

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

  /* 상황 이름: 1단계 칩이 쓰는 네 단어는 고정표, 나머지는 data/index.json 의 label 을 따른다
     (경조사·면접·여행·소개팅·나들이처럼 인덱스에서만 쓰는 상황도 카드 윗줄에 그대로 나오게) */
  function situationLabel(key) {
    if (SITUATION_LABEL[key]) return SITUATION_LABEL[key];
    var t = termByKey(key);
    return t ? (t.label || t.key) : key;
  }

  function shortMeta(look) {
    var parts = [];
    if (look.type === 'beauty') {
      parts.push(BEAUTY_LABEL[look.beautyCategory] || '뷰티');
      return parts.filter(Boolean).join(' · ');
    }
    (look.situation || []).forEach(function (s) { parts.push(situationLabel(s)); });
    parts.push(GENDER_LABEL[look.gender] || '');
    (look.seasons || []).forEach(function (s) { parts.push(SEASON_LABEL[s] || s); });
    return parts.filter(Boolean).join(' · ');
  }

  /* ── 상황·감정 인덱스: data/index.json 의 단어만으로 칩·검색·필터가 만들어진다.
        한 세트는 상황 1개 + 감정 1개(1:1)를 갖는다.
        검색은 띄어쓰기를 지운 부분일치 + 별칭(aliases) 매칭 — '출근단정' = '출근'+'단정', '오피스'·'하객룩'·'꾸안꾸'도 걸린다. ── */
  function norm(s) { return String(s == null ? '' : s).toLowerCase().replace(/[\s\u00a0]+/g, ''); }

  function indexTerms() { return (state.index && state.index.terms) ? state.index.terms : []; }

  function termByKey(key) {
    var list = indexTerms();
    for (var i = 0; i < list.length; i++) if (list[i].key === key) return list[i];
    return null;
  }

  function tagMatch(look, key) {
    return (look.situation || []).indexOf(key) !== -1 || (look.mood || []).indexOf(key) !== -1;
  }

  /* 단어 라벨·key·별칭을 모두 '검색 문자열'로 펌침(긴 것부터 매칭하려고 길이순 정렬) */
  var termPairsCache = null;
  function termPairs() {
    if (termPairsCache) return termPairsCache;
    var pairs = [];
    indexTerms().forEach(function (t) {
      [t.label, t.key].concat(t.aliases || []).forEach(function (s) {
        s = norm(s);
        if (s) pairs.push({ s: s, key: t.key });
      });
    });
    pairs.sort(function (a, b) { return b.s.length - a.s.length; });
    termPairsCache = pairs;
    return pairs;
  }

  /* 검색 토큰을 단어 문자열로 끝까지 쪼갠다 — '출근단정' = '출근'+'단정'. 다 쪼개지면 그 단어들(AND) */
  function segmentToken(tok) {
    var pairs = termPairs();
    var keys = [], pos = 0, guard = 0;
    while (pos < tok.length && guard++ < 24) {
      var hit = null;
      for (var i = 0; i < pairs.length; i++) {
        var s = pairs[i].s;
        if (tok.substr(pos, s.length) === s) { hit = pairs[i]; break; }
      }
      if (!hit) return null;
      keys.push(hit.key);
      pos += hit.s.length;
    }
    return keys.length ? keys : null;
  }

  /* 쪼개지지 않은 토큰의 부분일치 후보(별칭이 토큰으로 시작하거나 토큰 안에 들어감).
     한 토큰에 후보가 여럿이면 그중 하나만 맞으면 된다(데이 → 데일리·데이트). */
  function looseKeys(tok) {
    var keys = [];
    indexTerms().forEach(function (t) {
      var strs = [t.label, t.key].concat(t.aliases || []);
      for (var i = 0; i < strs.length; i++) {
        var s = norm(strs[i]);
        if (!s) continue;
        if (s.indexOf(tok) === 0 || (tok.length >= 2 && tok.indexOf(s) !== -1)) { keys.push(t.key); return; }
      }
    });
    return keys;
  }

  /* 토큰 하나가 세트를 통과시키는지: true/false, 단어로 몰라보면 null(글 검색으로 넘김).
     쪼갠 토큰('출근단정'=[출근, 단정])은 그 단어를 모두 가진 세트만, 부분일치 후보는 하나만 맞으면 된다. */
  function tokenMatch(tok, tags) {
    var seg = segmentToken(tok);
    if (seg) {
      for (var i = 0; i < seg.length; i++) if (tags.indexOf(seg[i]) === -1) return false;
      return true;
    }
    var keys = looseKeys(tok);
    if (!keys.length) return null;
    for (var j = 0; j < keys.length; j++) if (tags.indexOf(keys[j]) !== -1) return true;
    return false;
  }

  /* 단어를 알아보지 못한 검색어는 글 본문에서 찾는다(코트·쿠션처럼 상품·소재 이름으로 찾을 때) */
  function textMatch(look, tok) {
    var parts = [look.name, look.keyMain, look.keySub, look.hook, look.why, look.modelMatch];
    (look.story || []).forEach(function (s) { parts.push(s.body); });
    return norm(parts.filter(Boolean).join(' ')).indexOf(tok) !== -1;
  }

  function matchesIndex(look) {
    if (state.indexQuery) {
      var toks = String(state.indexQuery).split(/\s+/).map(norm).filter(Boolean);
      if (!toks.length) return true;
      var tags = (look.situation || []).concat(look.mood || []);
      for (var i = 0; i < toks.length; i++) {
        var ok = tokenMatch(toks[i], tags);
        if (ok === null) { if (!textMatch(look, toks[i])) return false; }
        else if (!ok) return false;
      }
      return true;
    }
    /* 상황 줄과 감정 줄은 서로 다른 두 축 — 둘 다 고르면 둘 다 맞는 세트만(검색의 ‘출근 단정’과 같은 AND) */
    if (state.indexSituation && !tagMatch(look, state.indexSituation)) return false;
    if (state.indexMood && !tagMatch(look, state.indexMood)) return false;
    return true;
  }

  /* 인덱스 한 줄(상황/감정)의 선택 키 */
  function indexSelKey(field) { return field === 'mood' ? state.indexMood : state.indexSituation; }
  function setIndexSelKey(field, key) {
    if (field === 'mood') state.indexMood = key; else state.indexSituation = key;
  }
  /* 고른 인덱스 단어의 화면 라벨(상황 → 감정 순) */
  function indexSelectedLabels() {
    var out = [];
    [state.indexSituation, state.indexMood].forEach(function (k) {
      if (!k) return;
      var t = termByKey(k);
      out.push(t ? (t.label || t.key) : k);
    });
    return out;
  }
  /* 한 줄의 `전체`(로즈 채움) 상태 — 검색어가 없고 그 줄에 고른 단어가 없을 때 */
  function rowAllOn(field) { return !state.indexQuery && !indexSelKey(field); }

  function refreshIndexViews() {
    /* 인덱스·검색을 건드리면 세트 코드 포커스는 빠진다(직접 골라 보는 중) */
    clearFocus();
    /* 칩 버튼은 다시 만들지 않고 눌림 상태만 갱신한다 — 가로 스크롤·포커스 유지 */
    updateIndexPressed();
    renderLooks('style');
    renderLooks('beauty');
    setHero(state.axis);
  }

  /* 인덱스 한 줄 `전체` — 그 줄의 선택을 풀고(검색어가 있으면 함께 비운다). 다른 줄·성별·카테고리 필터는 그대로 둔다 */
  function clearIndexRow(field) {
    setIndexSelKey(field, null);
    if (state.indexQuery) {
      state.indexQuery = '';
      var q = document.getElementById('index-q');
      if (q) q.value = '';
    }
    refreshIndexViews();
  }

  function indexAllChip(field) {
    var chip = el('button', 'index-chip index-chip--all', '전체');
    chip.type = 'button';
    chip.setAttribute('data-term', 'all');
    chip.setAttribute('data-field', field);
    chip.setAttribute('aria-label', (field === 'mood' ? '감정' : '상황') + ' 전체');
    chip.setAttribute('aria-pressed', rowAllOn(field) ? 'true' : 'false');
    chip.addEventListener('click', function () {
      if (rowAllOn(field)) return;
      clearIndexRow(field);
    });
    return chip;
  }

  function clearIndexFilter() {
    state.indexQuery = '';
    state.indexSituation = null;
    state.indexMood = null;
    var q = document.getElementById('index-q');
    if (q) q.value = '';
    refreshIndexViews();
  }

  function indexChip(t) {
    var chip = el('button', 'index-chip', t.label || t.key);
    chip.type = 'button';
    chip.setAttribute('data-term', t.key);
    chip.setAttribute('data-field', t.field || 'situation');
    chip.setAttribute('aria-pressed', (!state.indexQuery && indexSelKey(t.field) === t.key) ? 'true' : 'false');
    chip.addEventListener('click', function () {
      if (!state.indexQuery && indexSelKey(t.field) === t.key) {
        setIndexSelKey(t.field, null);
      } else {
        if (state.indexQuery) {
          /* 검색어를 쓰는 순간 두 줄 선택은 비었으므로 검색어만 지운다 */
          state.indexQuery = '';
          var q = document.getElementById('index-q');
          if (q) q.value = '';
        }
        setIndexSelKey(t.field, t.key);
      }
      refreshIndexViews();
    });
    return chip;
  }

  /* 칩을 누를 때마다 DOM을 다시 만들면 .index-chiprow 가로 스크롤(scrollLeft)이 0으로 튕기고
     눌렀던 버튼의 포커스가 날아간다. 버튼은 최초 한 번만 만들고 aria-pressed 속성만 갱신한다. */
  var indexTermsBuilt = false;

  function updateIndexPressed() {
    var host = document.getElementById('index-terms');
    if (!host) return;
    Array.prototype.forEach.call(host.querySelectorAll('.index-chip'), function (btn) {
      var field = btn.getAttribute('data-field') || 'situation';
      var term = btn.getAttribute('data-term');
      var on = term === 'all'
        ? rowAllOn(field)
        : (!state.indexQuery && indexSelKey(field) === term);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* 칩은 상황 / 감정 두 줄로 나누고 줄마다 가로 스크롤 — 390px에서도 두 줄을 넘지 않는다.
     두 줄 맨 앞에 각각 그 줄을 푸는 `전체` 칩을 둔다.
     DOM은 최초 1회만 생성하고, 이후에는 updateIndexPressed() 로 상태만 갱신한다. */
  function renderIndexTerms() {
    var host = document.getElementById('index-terms');
    if (!host) return;
    var terms = indexTerms();
    var bar = document.getElementById('index-bar');
    if (bar) bar.hidden = terms.length === 0;
    if (indexTermsBuilt) { updateIndexPressed(); return; }
    if (!terms.length) return;
    host.innerHTML = '';
    [{ field: 'situation', label: '상황' }, { field: 'mood', label: '감정' }].forEach(function (g) {
      var items = terms.filter(function (t) { return t.field === g.field; });
      if (!items.length) return;
      var row = el('div', 'index-group');
      row.appendChild(el('span', 'index-group-label', g.label));
      var chips = el('div', 'index-chiprow');
      chips.appendChild(indexAllChip(g.field));
      items.forEach(function (t) { chips.appendChild(indexChip(t)); });
      row.appendChild(chips);
      host.appendChild(row);
    });
    indexTermsBuilt = true;
    updateIndexPressed();
  }

  /* 검색·칩이 걸려 있을 때만: ‘출근 단정’ — 코디 2세트 · 뷰티 1세트 + 지우기 */
  function updateIndexStatus() {
    var host = document.getElementById('index-status');
    if (!host) return;
    var labels = indexSelectedLabels();
    if (!state.indexQuery && !labels.length) {
      host.hidden = true;
      host.innerHTML = '';
      return;
    }
    var s = state.data ? countLooks('style') : 0;
    var b = state.data ? countLooks('beauty') : 0;
    var label = state.indexQuery || labels.join(' · ');
    host.innerHTML = '';
    host.hidden = false;
    host.appendChild(el('span', 'index-status-text', '‘' + label + '’ — 코디 ' + s + '세트 · 뷰티 ' + b + '세트'));
    var clear = el('button', 'index-clear', '지우기');
    clear.type = 'button';
    clear.addEventListener('click', clearIndexFilter);
    host.appendChild(clear);
    if (!s && !b) {
      var keys = [state.indexSituation, state.indexMood];
      for (var i = 0; i < keys.length; i++) {
        var term = keys[i] ? termByKey(keys[i]) : null;
        if (term && term.emptyHint) { host.appendChild(el('span', 'index-hint', term.emptyHint)); break; }
      }
    }
  }

  function applyQuery(value) {
    state.indexQuery = String(value || '').trim();
    if (state.indexQuery) { state.indexSituation = null; state.indexMood = null; }
    refreshIndexViews();
  }

  function loadIndex() {
    var bar = document.getElementById('index-bar');
    if (!bar) return;
    fetch('data/index.json', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (index) {
        state.index = index;
        termPairsCache = null;
        var q = document.getElementById('index-q');
        if (q && index.searchPlaceholder) q.placeholder = index.searchPlaceholder;
        if (q) {
          var timer = null;
          q.addEventListener('input', function () {
            var v = q.value;
            if (timer) clearTimeout(timer);
            timer = setTimeout(function () { applyQuery(v); }, 120);
          });
        }
        renderIndexTerms();
        updateIndexStatus();
        /* 카드 윗줄의 상황 이름이 인덱스 label 을 따르므로, 인덱스가 늦게 와도 카드를 다시 그린다 */
        renderLooks('style');
        renderLooks('beauty');
        setHero(state.axis);
      })
      .catch(function () { if (bar) bar.hidden = true; });
  }


  /* ── 히어로: 탭마다 대표 세트를 크게 ──
        인덱스·성별·카테고리 필터가 걸려 있으면 그 결과 중 사진이 있는 첫 세트를 보여 주고,
        고를 세트가 없으면 기본 대표 세트로 돌아간다. ── */
  function heroLook(axis) {
    var data = state.data;
    if (!data || !data.looks) return null;
    /* 세트 코드로 들어왔으면 그 세트가 히어로 대표 컷이 된다 */
    var focused = state.focusId ? findLookById(state.focusId) : null;
    if (focused && focused.type === axis) return focused;
    var filtering = state.indexQuery || state.indexSituation || state.indexMood ||
      (axis === 'style' ? state.styleGender !== 'all' : state.beautyCat !== 'all');
    if (filtering) {
      var hit = looksFor(axis);
      /* 필터 결과의 첫 세트를 히어로로 — 사진 있는 세트를 먼저 고른다 */
      for (var i = 0; i < hit.length; i++) {
        if (hit[i].modelImage) return hit[i];
      }
      for (var k = 0; k < hit.length; k++) {
        if ((hit[k].items || []).length) return hit[k];
      }
      if (hit.length) return hit[0];
    }
    var list = data.looks.filter(function (l) { return l.type === axis; });
    for (var j = 0; j < list.length; j++) if (list[j].hero) return list[j];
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
    /* 모델 컷이 없는 세트가 히어로가 되면 사진을 숨기고 문장 패널로 그린다(다른 세트 사진이 남지 않게) */
    var heroEl = document.getElementById('hero');
    var hasShot = !!look.modelImage;
    if (heroEl) heroEl.classList.toggle('hero--text', !hasShot);
    if (img) {
      if (hasShot) {
        if (img.getAttribute('src') !== look.modelImage) img.src = look.modelImage;
        img.alt = look.modelAlt || '';
        img.hidden = false;
      } else {
        img.hidden = true;
        img.alt = '';
      }
    }
    if (line) line.textContent = look.keyMain || look.hook || look.name;
    if (hook) hook.textContent = look.keySub || look.hook || '';
    if (kicker) kicker.textContent = (axis === 'style' ? '코디' : '뷰티') + ' · ' + shortMeta(look);
    if (btn) { btn.href = '#look-' + look.id; btn.textContent = '이 세트 보기'; }

    if (state.data && (itemsEl || sumEl)) {
      var total = 0;
      var pricedCount = 0;
      (look.items || []).forEach(function (entry) {
        var it = itemById(state.data, lookItemId(entry));
        if (!it) return;
        /* 검색 링크(가격 미확인) 상품은 합계에서 뺀다 */
        if (typeof it.price === 'number' && it.price > 0) { total += it.price; pricedCount++; }
      });
      var labels = [];
      (look.items || []).forEach(function (entry) {
        var it = itemById(state.data, lookItemId(entry));
        if (it) labels.push(it.short || it.name);
      });
      /* 상품이 없는 세트는 구성 항목(pieces) 이름으로 구성 줄만 채우고, 합계는 비운다 */
      var shown = labels.length ? labels : (look.pieces || []).map(function (p) { return p.name || ''; }).filter(Boolean);
      if (itemsEl) itemsEl.textContent = shown.length ? ('구성 ' + shown.length + '종 · ' + shown.join(' · ')) : '';
      /* 관리자 편집에서 세트 합계를 지정했으면 그 금액을 보여 준다(look.priceOverride) */
      var overrideTotal = (typeof look.priceOverride === 'number' && look.priceOverride > 0) ? look.priceOverride : 0;
      var shownTotal = overrideTotal || total;
      var partialTotal = !overrideTotal && !!(look.pieces && look.pieces.length && pricedCount > 0 && pricedCount < look.pieces.length);
      if (sumEl) sumEl.textContent = labels.length && (pricedCount > 0 || overrideTotal) ? ((partialTotal ? '연결 상품 합계 ' : '세트 합계 ') + won(shownTotal)) : '';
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
    /* 상품 확정 전 검색 링크(search)는 가격을 지어내지 않고 '가격 미확인'으로 둔다 */
    right.appendChild(el('span', 'pick-price' + (item.search ? ' pick-price--tbd' : ''), item.search ? '가격 미확인' : won(item.price)));
    right.appendChild(el('span', 'pick-go', item.search ? '검색 결과 보기 →' : '상품 보러 가기 →'));
    a.appendChild(right);
    li.appendChild(a);
    return li;
  }

  /* ── 세트 아래 짧은 이야기 3칸 ──
        탭 이름은 두환님이 정한 `감성 / 상황 / 이야기`. 본문이 빈 칸은 패널을 숨긴다. ── */
  function buildStory(look) {
    if (!look.story || !look.story.length) return null;
    var wrap = el('div', 'story');
    var tabs = el('div', 'story-tabs');
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', '이 세트 이야기');
    var panel = el('div', 'story-body');
    panel.id = 'story-' + look.id;
    panel.setAttribute('role', 'tabpanel');
    var btns = [];

    function select(i) {
      btns.forEach(function (b, k) {
        b.setAttribute('aria-selected', k === i ? 'true' : 'false');
        b.tabIndex = k === i ? 0 : -1;
      });
      var body = look.story[i].body || '';
      panel.textContent = body;
      panel.classList.toggle('is-empty', !body);
      panel.setAttribute('aria-labelledby', btns[i] ? btns[i].id : '');
    }

    look.story.forEach(function (s, i) {
      var b = el('button', 'story-tab', s.tab || ('이야기 ' + (i + 1)));
      b.type = 'button';
      b.id = panel.id + '-tab-' + i;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-controls', panel.id);
      b.addEventListener('click', function () { select(i); });
      b.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        var next = (i + (e.key === 'ArrowRight' ? 1 : look.story.length - 1)) % look.story.length;
        select(next);
        btns[next].focus();
      });
      btns.push(b);
      tabs.appendChild(b);
    });
    wrap.appendChild(tabs);
    wrap.appendChild(panel);
    select(0);
    return wrap;
  }

  /* ── 공유하기: 공유 주소는 세트별 정적 공유 페이지 s/<세트ID>.html ──
     카카오톡 스크래퍼는 JS를 실행하지 않으므로, 그 세트 사진·제목을 og:* 메타에 박아 둔
     정적 페이지(scripts/build-share-pages.py 생성)를 공유한다. 사람이 열면 ../?set=<세트ID> 로 이동. */
  var SHARE_BASE = 'https://hohilee-cmyk.github.io/nyangbaksa-style/';
  var SHARE_ICON =
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<path d="M12 3v11"/><path d="M8.2 6.8 12 3l3.8 3.8"/>' +
    '<path d="M7 10H5.5A1.5 1.5 0 0 0 4 11.5v7A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5v-7A1.5 1.5 0 0 0 18.5 10H17"/></svg>';

  function buildShareBtn(look) {
    var name = look.name || look.keyMain || '온핏 세트';
    var main = look.keyMain || look.hook || look.name || '';
    var sub = look.keySub || look.hook || '';
    var text = name;
    if (sub && sub !== name) text = text ? text + ' — ' + sub : sub;
    var btn = el('button', 'share-btn');
    btn.type = 'button';
    btn.setAttribute('data-share', '');
    btn.setAttribute('data-share-url', SHARE_BASE + 's/' + encodeURIComponent(look.id) + '.html');
    btn.setAttribute('data-share-title', main + ' · 온핏 ONFIT');
    btn.setAttribute('data-share-text', text);
    btn.setAttribute('data-share-heading', name);
    btn.setAttribute('aria-label', name + ' 공유하기');
    btn.innerHTML = SHARE_ICON + '<span>공유하기</span>';
    return btn;
  }

  function buildLook(look, data) {
    var card = el('article', 'look');
    card.id = 'look-' + look.id;

    var fig = el('figure', 'shot');
    if (look.modelImage) {
      var img = el('img');
      img.src = look.modelImage;
      img.alt = look.modelAlt || (look.name + ' 착용 이미지');
      img.loading = 'lazy';
      img.width = 800; img.height = 1067;
      /* 가로형 모델 컷은 안내 캐곱이 발끝을 가리지 않도록 캐곱을 사진 밀으로 내린다 */
      var markWide = function () { if (img.naturalWidth > img.naturalHeight) fig.classList.add('shot--wide'); };
      img.addEventListener('load', markWide);
      if (img.complete) markWide();
      fig.appendChild(img);
      fig.appendChild(el('figcaption', 'shot-cap', look.imageNote || 'AI 생성 이미지 · 실제 인물 아님'));
    } else {
      /* 모델 컷이 없는 세트: 상품 사진을 01·02·03 순서로 나란히 놓은 구성 패널.
         착장 사진이 아닌 것을 캡션에 밝히고, 사진이 없는 상품은 옷걸이 안내로 대체한다. */
      fig.className = 'shot shot--set';
      var setItems = [];
      (look.items || []).forEach(function (entry) {
        var it = itemById(data, lookItemId(entry));
        if (it) setItems.push(it);
      });
      if (!setItems.length && (look.pieces || []).length) {
        /* 모델 컷도 상품 사진도 없는 세트: 구성 항목 이름·소재·예상 가격대를 01·02… 목록 패널로 */
        var plist = el('ol', 'shot-pieces');
        look.pieces.forEach(function (p, i) {
          var li = el('li', 'shot-piece');
          li.appendChild(el('span', 'shot-piece-no', ('0' + (i + 1)).slice(-2)));
          var pb = el('span', 'shot-piece-body');
          if (p.label) pb.appendChild(el('span', 'shot-piece-label', p.label));
          pb.appendChild(el('strong', 'shot-piece-name', p.name || ''));
          if (p.meta) pb.appendChild(el('span', 'shot-piece-meta', p.meta));
          li.appendChild(pb);
          plist.appendChild(li);
        });
        fig.appendChild(plist);
      } else {
        var strip = el('div', 'shot-set');
        setItems.forEach(function (it, i) {
          var cell = el('span', 'shot-set-item');
          if (it.image) {
            var pim = el('img');
            pim.src = it.image;
            pim.alt = it.name + ' 상품 사진';
            pim.loading = 'lazy';
            pim.width = 240; pim.height = 240;
            cell.appendChild(pim);
          } else {
            cell.appendChild(swatchChip(it, 'shot-set-ph'));
          }
          cell.appendChild(el('b', 'shot-set-no', ('0' + (i + 1)).slice(-2)));
          strip.appendChild(cell);
        });
        fig.appendChild(strip);
      }
      fig.appendChild(el('figcaption', 'shot-cap', look.imageNote || '세트 구성 상품 사진 · 모델 착장 컷 아님'));
    }
    card.appendChild(fig);

    var body = el('div', 'look-body');
    var head = el('div', 'look-head');
    head.appendChild(el('p', 'look-kicker', shortMeta(look)));
    head.appendChild(buildShareBtn(look));
    body.appendChild(head);
    /* 카드 맨 윗줄 = 관찰·테크닉 한 문장, 그 아래 작은 줄 = 그게 통하는 상황·기분 */
    body.appendChild(el('h3', 'look-title', look.keyMain || look.hook || look.name));
    if (look.keySub) body.appendChild(el('p', 'look-hook', look.keySub));
    else if (look.hook) body.appendChild(el('p', 'look-hook', look.hook));
    /* 룩 이름은 스타일 카드에서만 작게 남긴다 — 뷰티 룩 이름은 서브 상황 문장과 같은 말이 된다 */
    if (look.type !== 'beauty' && look.keyMain && look.name) body.appendChild(el('p', 'look-name', look.name));
    var picks = el('ul', 'picks');
    var total = 0;
    var pricedCount = 0;
    var keyItem = null;
    var rows = [];
    /* 상품 없이 착장만 보여 주는 스타일링 세트도 있다 — 그때는 구성 목록·합계·구매 버튼을 그리지 않는다 */
    (look.items || []).forEach(function (entry, i) {
      var id = lookItemId(entry);
      var it = itemById(data, id);
      if (!it) return;
      /* 검색 링크(가격 미확인) 상품은 합계에 더하지 않는다 */
      if (typeof it.price === 'number' && it.price > 0) { total += it.price; pricedCount++; }
      if (!keyItem) keyItem = it;
      if (typeof entry !== 'string' && entry.key) keyItem = it;
      rows.push(buildPick(it, i, typeof entry === 'string' ? null : entry));
    });
    rows.forEach(function (row) { picks.appendChild(row); });

    if (keyItem) {
      var foot = el('div', 'look-foot');
      var overrideTotal = (typeof look.priceOverride === 'number' && look.priceOverride > 0) ? look.priceOverride : 0;
      var sum = el('p', 'sum');
      if (pricedCount > 0 || overrideTotal) {
        /* 확인된 가격이 세트 구성(pieces) 일부만 덮으면 '연결 상품 합계'로 표시 */
        var partialTotal = !overrideTotal && !!(look.pieces && look.pieces.length && pricedCount < look.pieces.length);
        sum.appendChild(el('small', null, partialTotal ? '연결 상품 합계' : '세트 합계'));
        sum.appendChild(el('b', null, won(overrideTotal || total)));
      } else {
        sum.appendChild(el('small', null, '가격 미확인 · 검색 결과에서 확인'));
      }
      foot.appendChild(sum);

      var buy = el('a', 'buy', keyItem.search ? '쿠팡 검색 결과 보기 →' : '이 세트 상품 보기 →');
      buy.href = keyItem.url;
      buy.target = '_blank';
      buy.rel = keyItem.affiliate === false ? 'noopener' : 'sponsored noopener';
      buy.setAttribute('aria-label', look.name + (keyItem.search ? ' 세트의 핵심 품목 쿠팡 검색 결과로 이동' : ' 세트의 핵심 상품 페이지로 이동'));
      foot.appendChild(buy);
      body.appendChild(foot);
    }
    /* ── 세트 구성 본문: 구성 원리 설명(why)은 상품 목록 바로 위에 그대로 둔다.
          스토리 탭(감성/상황/이야기)은 별개의 짧은 읽을거리이고 why를 옮겨 담지 않는다. ── */
    if (look.why) body.appendChild(el('p', 'look-why', look.why));
    if (rows.length) body.appendChild(picks);

    /* ── 세트 구성 아래 짧은 이야기 3칸(감성 / 상황 / 이야기) ── */
    var story = buildStory(look);
    if (story) body.appendChild(story);

    var hasPlain = (look.items || []).some(function (entry) {
      var it = itemById(data, lookItemId(entry));
      return it && it.affiliate === false;
    });
    if (hasPlain) {
      body.appendChild(el('p', 'aff-line', '쿠팡 상품은 쿠팡 파트너스, G마켓·SSG·현대Hmall 상품 일부는 애드픽, 네이버 스마트스토어 상품은 네이버 쇼핑 커넥트(브랜드커넥트), 올리브영 상품은 올리브영 쇼핑 큐레이터 제휴 링크입니다. 이 포스팅은 올리브영 쇼핑 큐레이터 활동의 일환으로, 구매가 발생할 경우 일정액의 수수료를 제공받습니다. 제휴 링크로 구매하면 이 사이트가 일정액의 수수료를 받을 수 있고, 구매 가격은 달라지지 않습니다.'));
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
    var kind = axis === 'style' ? '코디' : '뷰티';
    if (state.failed) return '세트 목록을 불러오지 못했습니다. 위의 “다시 시도”를 눌러 주세요.';
    var indexLabel = state.indexQuery || indexSelectedLabels().join(' · ');
    if (indexLabel) {
      var extra = '';
      if (axis === 'style') {
        var sit = state.styleSituation !== 'all' ? situationLabel(state.styleSituation) : '';
        var gen = state.styleGender !== 'all' ? GENDER_LABEL[state.styleGender] : '';
        extra = [sit, gen].filter(Boolean).join(' · ');
      } else if (state.beautyCat !== 'all') {
        extra = BEAUTY_LABEL[state.beautyCat] || '';
      }
      return '“' + indexLabel + (extra ? ' + ' + extra : '') + '” ' + kind + ' 세트는 아직 없습니다. 다른 단어로 찾아보세요.';
    }
    if (axis === 'style') {
      var sit2 = state.styleSituation !== 'all' ? situationLabel(state.styleSituation) : '';
      var gen2 = state.styleGender !== 'all' ? GENDER_LABEL[state.styleGender] : '';
      if (sit2 && gen2) return '“' + sit2 + ' · ' + gen2 + '” 코디 세트는 아직 없습니다. 다른 상황이나 성별을 눌러 보세요.';
      if (sit2) return '“' + sit2 + '” 코디 세트는 아직 없습니다. 다른 상황을 눌러 보세요.';
      if (gen2) return '“' + gen2 + '” 코디 세트는 아직 없습니다. 다른 성별을 눌러 보세요.';
      return '코디 세트는 아직 없습니다.';
    }
    var cat = state.beautyCat !== 'all' ? (BEAUTY_LABEL[state.beautyCat] || '') : '';
    if (cat) return '“' + cat + '” 뷰티 세트는 아직 없습니다. 다른 카테고리를 눌러 보세요.';
    return '뷰티 세트는 아직 없습니다.';
  }

  function looksFor(axis) {
    var data = state.data;
    if (!data || !data.looks) return [];
    return data.looks.filter(function (l) {
      if (l.type !== axis) return false;
      if (!matchesIndex(l)) return false;
      if (axis === 'style') {
        return (state.styleSituation === 'all' || (l.situation || []).indexOf(state.styleSituation) !== -1) &&
          (state.styleGender === 'all' || l.gender === state.styleGender);
      }
      return state.beautyCat === 'all' || l.beautyCategory === state.beautyCat;
    });
  }

  /* ══ 세트 코드(딥링크) ═══════════════════════════════════════════════
     블로그·SNS 링크 하나로 그 세트 화면을 바로 연다.
       ?set=<세트ID> · ?id=<세트ID> · #look-<세트ID> · #<세트ID>
     세트 ID는 data/looks.json 의 id (예: style-cold-commute, beauty-base).
     코드가 목록에 없거나 품절(soldout)·감촘(hidden)이면 아무것도 바꾸지 않고 메인 화면을 그대로 보여 준다. */
  var DEEP_KEYS = ['set', 'id', 'look', 'looks'];

  function decodePart(s) {
    try { return decodeURIComponent(String(s || '').replace(/\+/g, ' ')); } catch (e) { return String(s || ''); }
  }

  function deepLinkId() {
    var id = '';
    var q = String(window.location.search || '').replace(/^\?/, '');
    q.split('&').forEach(function (pair) {
      if (!pair) return;
      var kv = pair.split('=');
      if (DEEP_KEYS.indexOf(decodePart(kv[0]).toLowerCase()) === -1) return;
      var v = decodePart(kv.slice(1).join('=')).trim();
      if (v) id = v;
    });
    if (id) return id;
    var h = String(window.location.hash || '').replace(/^#/, '').trim();
    if (!h || h === 'beauty' || h === 'style') return '';
    return h.indexOf('look-') === 0 ? h.slice(5) : h;
  }

  /* 코드 → 세트. 없거나 품절·감촘한 세트면 null (= 메인으로 fallback) */
  function lookByIdRaw(id) {
    if (!id || !state.data || !state.data.looks) return null;
    for (var i = 0; i < state.data.looks.length; i++) {
      if (state.data.looks[i].id === id) return state.data.looks[i];
    }
    return null;
  }

  function findLookById(id) {
    var l = lookByIdRaw(id);
    return (l && (l.hidden || l.soldout)) ? null : l;
  }

  /* 주소창의 세트 코드만 지운다(검색어·해시 정리). 나머지 주소는 건드리지 않는다 */
  function stripDeepLink() {
    if (!window.history || !window.history.replaceState) return;
    var params = String(window.location.search || '').replace(/^\?/, '').split('&').filter(function (pair) {
      if (!pair) return false;
      return DEEP_KEYS.indexOf(decodePart(pair.split('=')[0]).toLowerCase()) === -1;
    });
    var hash = String(window.location.hash || '');
    if (hash && hash !== '#beauty' && hash !== '#style') hash = '';
    var url = window.location.pathname + (params.length ? '?' + params.join('&') : '') + hash;
    try { window.history.replaceState(null, '', url); } catch (e) { /* 주소를 못 바꿔도 화면은 그대로 */ }
  }

  function clearFocus() {
    if (!state.focusId && !state.focusMissing) return false;
    state.focusId = null;
    state.focusMissing = '';
    stripDeepLink();
    updateFocusBars();
    return true;
  }

  /* '전체 세트 보기' — 포커스를 풀고 그 탭의 세트를 모두 다시 보여 준다 */
  function exitFocus() {
    var axis = state.axis;
    clearFocus();
    renderLooks('style');
    renderLooks('beauty');
    setHero(axis);
    var sec = document.getElementById('sec-' + axis);
    var bar = document.querySelector('.tabbar');
    if (!sec) return;
    var top = sec.getBoundingClientRect().top + window.scrollY - ((bar ? bar.offsetHeight : 0) + 8);
    try { window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); } catch (e) { window.scrollTo(0, Math.max(0, top)); }
  }

  function updateFocusBars() {
    var look = state.focusId ? findLookById(state.focusId) : null;
    ['beauty', 'style'].forEach(function (axis) {
      var bar = document.getElementById('focus-' + axis);
      if (!bar) return;
      bar.innerHTML = '';
      bar.className = 'focus-bar';
      if (look && look.type === axis) {
        bar.hidden = false;
        bar.appendChild(el('span', 'focus-bar-label', '세트 코드'));
        bar.appendChild(el('strong', 'focus-bar-name', look.name));
        var all = looksFor(axis).length;
        bar.appendChild(el('span', 'focus-bar-note', '이 세트만 보고 있습니다 · 이 탭 ' + all + '세트'));
        var btn = el('button', 'focus-bar-btn', '전체 세트 보기');
        btn.type = 'button';
        btn.addEventListener('click', exitFocus);
        bar.appendChild(btn);
        return;
      }
      if (!look && state.focusMissing && axis === state.axis) {
        bar.hidden = false;
        bar.className = 'focus-bar focus-bar--none';
        bar.appendChild(el('span', null, state.focusMissing));
        var x = el('button', 'focus-bar-btn', '확인');
        x.type = 'button';
        x.addEventListener('click', function () { clearFocus(); renderLooks(axis); });
        bar.appendChild(x);
        return;
      }
      bar.hidden = true;
    });
  }

  /* 그 세트 카드를 탭바 바로 밑에 맞춘다 — 링크로 들어오면 세트 사진이 맨 위에 바로 보이게 */
  function scrollToFocus(axis) {
    var host = document.getElementById(axis + '-looks');
    var card = host ? host.querySelector('.look') : null;
    var bar = document.getElementById('focus-' + axis);
    var node = (bar && !bar.hidden) ? bar : card;
    if (!node) return;
    var tb = document.querySelector('.tabbar');
    var top = node.getBoundingClientRect().top + window.scrollY - ((tb ? tb.offsetHeight : 0) + 8);
    try { window.scrollTo({ top: Math.max(0, top), behavior: 'instant' }); }
    catch (e) { window.scrollTo(0, Math.max(0, top)); }
    if (card) card.classList.add('look--focus');
    if (node === bar && card) card.classList.add('look--focus');
  }

  /* 코드 적용: 있는 세트면 그 탭으로 바꾸고 한 세트만, 없으면 메인 화면 그대로 */
  function applyDeepLink(id, opts) {
    id = String(id || '').trim();
    if (!id) return false;
    var look = findLookById(id);
    if (!look) {
      var raw = lookByIdRaw(id);
      state.focusId = null;
      state.focusMissing = raw
        ? '‘' + raw.name + '’ 세트는 지금 품절이라 전체 세트를 보여 드립니다.'
        : '‘' + id + '’ 세트를 찾을 수 없어 전체 세트를 보여 드립니다.';
      state.axis = 'style';
      showTab('style', { keepFocus: true, noScroll: true });
      updateFocusBars();
      return false;
    }
    state.focusId = look.id;
    state.focusMissing = '';
    showTab(look.type, { keepFocus: true, noScroll: true });
    renderLooks('style');
    renderLooks('beauty');
    updateFocusBars();
    if (!(opts && opts.noScroll)) {
      /* 이미지 높이가 잡혀 있어 레이아웃이 바로 서지만, 폰트·탭바 높이 반영을 한 틱 미룬다 */
      setTimeout(function () { scrollToFocus(look.type); }, 60);
    }
    return true;
  }

  function countLooks(axis) { return looksFor(axis).length; }

  function renderLooks(axis) {
    var host = document.getElementById(axis + '-looks');
    var countEl = document.getElementById(axis + '-count');
    if (!host) return;
    var data = state.data;

    if (!data) {
      host.innerHTML = '';
      host.appendChild(el('p', 'empty-note', emptyMessage(axis)));
      if (countEl) countEl.textContent = '0세트';
      updateIndexStatus();
      updateFocusBars();
      return;
    }

    var list = looksFor(axis);
    var total = list.length;
    /* 세트 코드로 한 세트를 보고 있으면 그 탭은 그 세트 하나만 그린다 */
    var wanted = state.focusId ? findLookById(state.focusId) : null;
    var focused = (wanted && wanted.type === axis) ? wanted : null;
    if (focused) list = [focused];

    /* 다시 그리는 동안 목록 높이가 무너져 문서가 줄고 스크롤이 위로 튕기지 않게, 지금 높이를 잠시 잡아 둔다 */
    var prevMinH = host.style.minHeight;
    var holdH = host.offsetHeight;
    if (holdH > 0) host.style.minHeight = holdH + 'px';

    host.innerHTML = '';
    if (!list.length) {
      host.appendChild(el('p', 'empty-note', emptyMessage(axis)));
    } else {
      list.forEach(function (l) { host.appendChild(buildLook(l, data)); });
    }

    /* 렌더링이 끝나면 잡아 둔 높이를 원복한다 */
    if (holdH > 0) host.style.minHeight = prevMinH;
    if (countEl) countEl.textContent = focused ? (total + '세트 중 1') : (list.length + '세트');
    updateIndexStatus();
    updateFocusBars();
  }

  /* ── 탭: 데이터와 무관하게 항상 동작 ── */
  function showTab(axis, opts) {
    opts = opts || {};
    if (axis !== 'style' && axis !== 'beauty') axis = 'style';
    /* 탭을 직접 누르면 세트 코드 포커스는 풀린다(그 탭 세트를 모두 본다) */
    if (state.focusId && !opts.keepFocus) { clearFocus(); state.focusMissing = ''; }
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
    /* 성별 칩은 코디 탭에서만 — 뷰티 세트에는 성별 구분이 없다 */
    var genderChips = document.getElementById('gender-chips');
    if (genderChips) genderChips.hidden = axis !== 'style';
    setHero(axis);
    renderLooks(axis);
    /* 탭은 카테고리 영역 맨 위(히어로 아래)에 있다 — 스크롤 중 탭이 바뀌어도 화면을 위로 튕겨 올리지 않고,
       섹션이 화면 위로 다 지나가 글·푸터 쪽을 보고 있을 때만 새 탭 섹션 맨 위로 안내한다 */
    var bar = document.querySelector('.tabbar');
    var sec = document.getElementById('sec-' + axis);
    if (bar && sec && !opts.noScroll) {
      var barH = bar.offsetHeight;
      var rect = sec.getBoundingClientRect();
      if (rect.bottom <= barH + 1) {
        var top = rect.top + window.scrollY - barH;
        try { window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); }
        catch (e) { window.scrollTo(0, Math.max(0, top)); }
      }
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

  /* 히어로의 `이 세트 보기`는 그 카드로 스크롤만 한다 — 주소 해시를 바꾸지 않아
     세트 코드 포커스(한 세트만 보기)로 빠지지 않는다. */
  function bindHeroButton() {
    var btn = document.getElementById('hero-btn');
    if (!btn) return;
    btn.addEventListener('click', function (e) {
      var href = btn.getAttribute('href') || '';
      if (href.indexOf('#look-') !== 0) return;
      var card = document.getElementById(href.slice(1));
      if (!card) return;
      e.preventDefault();
      var tb = document.querySelector('.tabbar');
      var top = card.getBoundingClientRect().top + window.scrollY - ((tb ? tb.offsetHeight : 0) + 8);
      try { window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); }
      catch (err) { window.scrollTo(0, Math.max(0, top)); }
    });
  }

  /* ── 필터: 데이터와 무관하게 항상 붙는다 ── */
  function bindFilters() {
    var chips = document.querySelectorAll('[data-axis] .chip');
    Array.prototype.forEach.call(chips, function (chip) {
      chip.addEventListener('click', function () {
        var row = chip.parentNode;
        /* 한 줄 안에서만 단일 선택 — 다른 줄(상황/성별)은 따로 남는다 */
        Array.prototype.forEach.call(row.querySelectorAll('.chip'), function (c) {
          c.setAttribute('aria-pressed', c === chip ? 'true' : 'false');
        });
        clearFocus();
        if (chip.hasAttribute('data-situation')) {
          state.styleSituation = chip.getAttribute('data-situation'); updateIndexPressed(); renderLooks('style');
        } else if (chip.hasAttribute('data-gender')) {
          state.styleGender = chip.getAttribute('data-gender'); updateIndexPressed(); setHero(state.axis); renderLooks('style');
        } else if (chip.hasAttribute('data-filter')) {
          state.beautyCat = chip.getAttribute('data-filter'); updateIndexPressed(); setHero(state.axis); renderLooks('beauty');
        }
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
        /* 관리자 편집 반영(assets/edits.js): Supabase 또는 이 브라우저의 수정값을 데이터 위에 덮어쓴다.
           편집을 불러오지 못하거나 늦어도 1.5초 뒤에는 원본 그대로 그린다. */
        var editsP = (window.ONFIT_EDITS && window.ONFIT_EDITS.ready)
          ? Promise.race([window.ONFIT_EDITS.ready, new Promise(function (res) { setTimeout(function () { res(null); }, 1500); })])
          : Promise.resolve(null);
        return editsP.then(function (edits) {
          if (edits && window.ONFIT_EDITS && window.ONFIT_EDITS.apply) {
            try { window.ONFIT_EDITS.apply(data, edits); } catch (e) {}
          }
          return data;
        });
      })
      .then(function (data) {
        state.data = data;
        state.failed = false;
        var host = document.getElementById('load-error');
        if (host) host.hidden = true;
        /* 공용 세트가 없으면 공용 필터는 숨긴다 */
        var unisexChip = document.querySelector('[data-axis="style"] .chip[data-gender="unisex"]');
        if (unisexChip) {
          var hasUnisex = data.looks.some(function (l) { return l.type === 'style' && l.gender === 'unisex'; });
          unisexChip.hidden = !hasUnisex;
        }
        renderPosts(data);
        renderLooks('style');
        renderLooks('beauty');
        setHero(state.axis);
        /* 세트 코드(?set=<id> 등)가 있으면 데이터가 온 지금 그 세트로 바로 연다 */
        var wanted = deepLinkId();
        if (wanted) applyDeepLink(wanted);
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
    bindHeroButton();

    var hash = String(window.location.hash || '');
    if (hash === '#beauty') showTab('beauty');

    /* 주소의 해시가 바뀌면(=세트 코드를 붙여 넣거나 뒤로 가기) 그 세트로 따라간다 */
    window.addEventListener('hashchange', function () {
      var id = deepLinkId();
      if (!id) { if (clearFocus()) { renderLooks('style'); renderLooks('beauty'); setHero(state.axis); } return; }
      if (!state.data) return; /* 데이터가 오면 loadData에서 적용된다 */
      applyDeepLink(id);
    });

    loadData();
    loadIndex();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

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
    axis: 'style', data: null, failed: false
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
    renderIndexTerms();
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

  /* 칩은 상황 / 감정 두 줄로 나누고 줄마다 가로 스크롤 — 390px에서도 두 줄을 넘지 않는다.
     두 줄 맨 앞에 각각 그 줄을 푸는 `전체` 칩을 둔다 */
  function renderIndexTerms() {
    var host = document.getElementById('index-terms');
    if (!host) return;
    var terms = indexTerms();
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
    var bar = document.getElementById('index-bar');
    if (bar) bar.hidden = terms.length === 0;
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
      })
      .catch(function () { if (bar) bar.hidden = true; });
  }


  /* ── 히어로: 탭마다 대표 세트를 크게 ──
        인덱스·성별·카테고리 필터가 걸려 있으면 그 결과 중 사진이 있는 첫 세트를 보여 주고,
        고를 세트가 없으면 기본 대표 세트로 돌아간다. ── */
  function heroLook(axis) {
    var data = state.data;
    if (!data || !data.looks) return null;
    var filtering = state.indexQuery || state.indexSituation || state.indexMood ||
      (axis === 'style' ? state.styleGender !== 'all' : state.beautyCat !== 'all');
    if (filtering) {
      var hit = looksFor(axis);
      for (var i = 0; i < hit.length; i++) {
        if (hit[i].modelImage && (hit[i].items || []).length) return hit[i];
      }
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
    if (img && look.modelImage && img.getAttribute('src') !== look.modelImage) {
      img.src = look.modelImage;
      img.alt = look.modelAlt || '';
    }
    if (line) line.textContent = look.keyMain || look.hook || look.name;
    if (hook) hook.textContent = look.keySub || look.hook || '';
    if (kicker) kicker.textContent = (axis === 'style' ? '코디' : '뷰티') + ' · ' + shortMeta(look);
    if (btn) { btn.href = '#look-' + look.id; btn.textContent = '이 세트 보기'; }

    if (state.data && (itemsEl || sumEl)) {
      var names = [];
      var total = 0;
      (look.items || []).forEach(function (entry) {
        var it = itemById(state.data, lookItemId(entry));
        if (!it) return;
        total += it.price;
      });
      if (itemsEl) {
        var labels = [];
        (look.items || []).forEach(function (entry) {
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
      var strip = el('div', 'shot-set');
      (look.items || []).forEach(function (entry, i) {
        var it = itemById(data, lookItemId(entry));
        if (!it) return;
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
      fig.appendChild(el('figcaption', 'shot-cap', look.imageNote || '세트 구성 상품 사진 · 모델 착장 컷 아님'));
    }
    card.appendChild(fig);

    var body = el('div', 'look-body');
    body.appendChild(el('p', 'look-kicker', shortMeta(look)));
    /* 카드 맨 윗줄 = 관찰·테크닉 한 문장, 그 아래 작은 줄 = 그게 통하는 상황·기분 */
    body.appendChild(el('h3', 'look-title', look.keyMain || look.hook || look.name));
    if (look.keySub) body.appendChild(el('p', 'look-hook', look.keySub));
    else if (look.hook) body.appendChild(el('p', 'look-hook', look.hook));
    /* 룩 이름은 스타일 카드에서만 작게 남긴다 — 뷰티 룩 이름은 서브 상황 문장과 같은 말이 된다 */
    if (look.type !== 'beauty' && look.keyMain && look.name) body.appendChild(el('p', 'look-name', look.name));
    var picks = el('ul', 'picks');
    var total = 0;
    var keyItem = null;
    var rows = [];
    /* 상품 없이 착장만 보여 주는 스타일링 세트도 있다 — 그때는 구성 목록·합계·구매 버튼을 그리지 않는다 */
    (look.items || []).forEach(function (entry, i) {
      var id = lookItemId(entry);
      var it = itemById(data, id);
      if (!it) return;
      total += it.price;
      if (!keyItem) keyItem = it;
      if (typeof entry !== 'string' && entry.key) keyItem = it;
      rows.push(buildPick(it, i, typeof entry === 'string' ? null : entry));
    });
    rows.forEach(function (row) { picks.appendChild(row); });

    if (keyItem) {
      var foot = el('div', 'look-foot');
      var sum = el('p', 'sum');
      sum.appendChild(el('small', null, '세트 합계'));
      sum.appendChild(el('b', null, won(total)));
      foot.appendChild(sum);

      var buy = el('a', 'buy', '이 세트 상품 보기 →');
      buy.href = keyItem.url;
      buy.target = '_blank';
      buy.rel = keyItem.affiliate === false ? 'noopener' : 'sponsored noopener';
      buy.setAttribute('aria-label', look.name + ' 세트의 핵심 상품 페이지로 이동');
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
      return;
    }

    var list = looksFor(axis);

    host.innerHTML = '';
    if (!list.length) {
      host.appendChild(el('p', 'empty-note', emptyMessage(axis)));
    } else {
      list.forEach(function (l) { host.appendChild(buildLook(l, data)); });
    }
    if (countEl) countEl.textContent = list.length + '세트';
    updateIndexStatus();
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
    /* 탭은 카테고리 영역 맨 위(히어로 아래)에 있다 — 스크롤이 새 카테고리 시작점보다 아래면 그 위로 올려 준다 */
    var bar = document.querySelector('.tabbar');
    var sec = document.getElementById('sec-' + axis);
    if (bar && sec) {
      var top = sec.getBoundingClientRect().top + window.scrollY - bar.offsetHeight;
      if (window.scrollY > top + 1) window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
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
        var row = chip.parentNode;
        /* 한 줄 안에서만 단일 선택 — 다른 줄(상황/성별)은 따로 남는다 */
        Array.prototype.forEach.call(row.querySelectorAll('.chip'), function (c) {
          c.setAttribute('aria-pressed', c === chip ? 'true' : 'false');
        });
        if (chip.hasAttribute('data-situation')) {
          state.styleSituation = chip.getAttribute('data-situation'); renderIndexTerms(); renderLooks('style');
        } else if (chip.hasAttribute('data-gender')) {
          state.styleGender = chip.getAttribute('data-gender'); renderIndexTerms(); setHero(state.axis); renderLooks('style');
        } else if (chip.hasAttribute('data-filter')) {
          state.beautyCat = chip.getAttribute('data-filter'); renderIndexTerms(); setHero(state.axis); renderLooks('beauty');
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
        state.data = data;
        state.failed = false;
        var host = document.getElementById('load-error');
        if (host) host.hidden = true;
        /* 공용 세트가 없으면 공용 필터는 숨긴다 */
        var unisexChip = document.querySelector('.filters[data-axis="style"] .chip[data-gender="unisex"]');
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
    loadIndex();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

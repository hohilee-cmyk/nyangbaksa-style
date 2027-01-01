/* 냥박사의 스타일 노트 — 화면 그리기
   탭·필터는 데이터 로드와 무관하게 항상 먼저 붙인다(로드 실패해도 화면은 전환된다). */
(function () {
  'use strict';

  var won = function (n) { return n.toLocaleString('ko-KR') + '원'; };

  var GENDER_LABEL = { all: '전체', women: '여성', men: '남성', unisex: '공용' };
  var SEASON_LABEL = { winter: '겨울', spring: '봄', summer: '여름', autumn: '가을' };
  var BEAUTY_LABEL = { all: '전체', skincare: '스킨케어', cleansing: '클렌징·팩', base: '베이스', eye_lip: '아이·립', hair: '헤어', body_scent: '바디·향' };
  var SITUATION_LABEL = { all: '전체', work: '데일리', date: '데이트', gather: '모임', home: '집' };
  var AXIS_LABEL = { style: '코디', beauty: '뷰티', living: '생활', hotdeal: '핫딜' };
  /* 2026-12-20: 상위 탭 4개(코디·뷰티·생활·핫딜). 생활·핫딜은 data/living.json 의 상품(items)을
     탭별 categories[].itemIds 로 묶어 보여 준다 — 생활 6칩(용도) · 핫딜 4칩(상황·감정). */
  var TAB_ORDER = ['style', 'beauty', 'living', 'hotdeal'];
  var LIVING_AXES = ['living', 'hotdeal'];
  /* 2026-12-25 생활·핫딜 개편 상수 — 생활은 매일 09:00(KST)에 다음 카테고리로 차례가 넘어가고,
     핫딜은 오늘(KST 날짜) checkedAt 인 상품만 보여 주며 자정에 목록이 비워진다. */
  var LIVING_ROT_START = '2026-12-25';
  var LIVING_ROT_HOUR = 9;
  var HOTDEAL_OPEN_HOUR = 9;
  /* 카테고리 칩 줄 맨 앞의 '전체' 칩 — 누르면 카테고리 필터(state.cats[axis])를 비운다 */
  var ALL_CAT = '__all';
  var KST_MS = 9 * 3600 * 1000;
  var AVATAR_DEFAULT = {
    onsoon: { name: '온순이', avatar: 'assets/img/living/avatar-onsoon.jpg' },
    onnam: { name: '온남이', avatar: 'assets/img/living/avatar-onnam.jpg' }
  };
  var PICK_SPEAKERS_FALLBACK = ['onsoon', 'onnam', 'onsoon', 'onnam', 'onnam', 'onsoon'];
  /* 2026-12-22 메인 개편: 목록은 한 번에 20개씩 보여 주고 '더보기'로 20개씩 더 연다.
     검색·필터·정렬·탭 전환이 일어나면 탭별 노출 개수를 20개로 되돌린다. */
  var PAGE_SIZE = 20;
  /* 최근 본 세트(localStorage) — 최신순 · 중복 제거 · 최대 6개. 기록이 없으면 영역을 숨긴다 */
  var RECENT_KEY = 'onfit_recent_looks_v1';
  var RECENT_MAX = 6;
  var memRecentRaw = null; /* localStorage를 못 쓰는 브라우저 대비 메모리 폴백 */
  /* 통합 카테고리(2026-12-19 양이 구조안 · 2026-12-20 사이트 반영)
     코디 5개 · 뷰티 6개. data/index.json categories[axis][] 가 화면 칩의 원본이고,
     각 세트의 looks[].category 가 같은 key다. 관리자 편집(edits.js)도 look.category 를 쓴다.
     세트에 category 가 없을 때만 쓰는 예전 태그 → 카테고리 폴백 매핑. */
  var STYLE_CAT_BY_SIT = { work: 'daily', daily: 'daily', outing: 'outing', travel: 'outing', workout: 'outing', date: 'date', blinddate: 'date', gather: 'date', ceremony: 'formal', inlaws: 'formal', interview: 'formal', home: 'home' };
  var BEAUTY_CAT_BY_LEGACY = { base: 'base', skin: 'skincare', 'hair-body': 'hair' };

  var state = {
    cats: { style: null, beauty: null, living: null, hotdeal: null }, styleGender: 'all',
    indexQuery: '', index: null, syn: null,
    axis: 'style', data: null, failed: false,
    focusId: null, focusMissing: '',
    /* ?p=<상품ID> 로 상품 직링크를 열었을 때: 그 상품을 강조할 세트 id와 상품 id */
    productFocus: null,
    /* 생활·핫딜: living = data/living.json,
       itemFocus = 딥링크(#living-<상품> / #hotdeal-<상품>)로 한 상품만 볼 때의 상품 id */
    living: null, livingFailed: false,
    /* 2026-12-25 생활·핫딜 개편: livingPros = data/living-pros-cons.json(장단점 글), livingPicks = data/living-picks.json
       (카테고리 순환 추천표), picksExpanded = '오늘의 추천 6편 모두 보기' 펼침, clockDayKey/clockRotKey = 날짜·순환 경계 감지 */
    livingPros: null, livingPicks: null, picksExpanded: false,
    clockDayKey: '', clockRotKey: '',
    itemFocus: null, itemFocusAxis: null, itemFocusMissing: '',
    /* 인기 순위·로테이션: public_set_ranking 집계 map + site_settings 설정 */
    ranking: {}, rankingSettings: {}, rankingReady: false,
    /* 탭별로 지금까지 펼쳐 보인 카드 수 — 기본 20개, '더보기'로 20개씩 추가 */
    shown: { style: PAGE_SIZE, beauty: PAGE_SIZE, living: PAGE_SIZE, hotdeal: PAGE_SIZE },
    /* 지금 히어로에 뜬 세트 id (히어로 '이 세트 보기' 클릭 시 최근 본에 기록) */
    heroLookId: null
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
      parts.push(categoryLabel('beauty', lookCategory(look)) || '뷰티');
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

  /* ── 감성 카테고리 유사어 사전(data/0-emotion-synonyms.json · 2026-12-21) ──
     상황 12 · 감정 8(1,354단어)을 검색에 연동한다. 단어 하나가 여러 키에 걸치면 priority 를 따르고,
     계절·행사(eventsToKeys·seasonWeatherToKeys)는 그중 한 키만 맞아도 통과시킨다.
     '옷·코디·룩' 같은 범용어(stopwords)는 단독으로 키를 정하지 않고 글 본문 검색으로 넘긴다. */
  function buildSynonyms(syn) {
    if (!syn || typeof syn !== 'object') return null;
    var map = {}, multi = {}, stop = {};
    var extra = syn.extra || {};
    var priority = syn.priority || extra.priority || {};
    ['mood', 'situation'].forEach(function (sec) {
      var obj = syn[sec] || {};
      Object.keys(obj).forEach(function (key) {
        (obj[key] || []).forEach(function (w) {
          var n = norm(w);
          if (n && !map[n]) map[n] = key;
        });
      });
    });
    [extra.styleKeywordsToKeys || {}, extra.confusionRouting || {}].forEach(function (obj) {
      Object.keys(obj).forEach(function (w) {
        var n = norm(w);
        if (n && obj[w] && !map[n]) map[n] = obj[w];
      });
    });
    var prioNorm = {};
    Object.keys(priority).forEach(function (w) {
      var n = norm(w);
      if (n && priority[w]) { map[n] = priority[w]; prioNorm[n] = true; }
    });
    [extra.eventsToKeys || {}, extra.seasonWeatherToKeys || {}].forEach(function (obj) {
      Object.keys(obj).forEach(function (w) {
        var n = norm(w);
        if (!n || !Array.isArray(obj[w]) || !obj[w].length) return;
        if (prioNorm[n]) return; /* priority 에 있는 단어는 그 우선 키만 따른다 */
        multi[n] = obj[w];
        delete map[n];
      });
    });
    (extra.stopwords || []).forEach(function (w) { var n = norm(w); if (n) stop[n] = true; });
    var suffixList = (extra.genericSuffixes || []).map(norm).filter(Boolean).sort(function (a, b) { return b.length - a.length; });
    return { map: map, multi: multi, stop: stop, suffixList: suffixList };
  }

  /* 검색 토큰 하나를 유사어 사전에서 찾는다 — 범용어/여러 키/단일 키/접미사 뗀 단어 */
  function synLookup(tok) {
    var s = state.syn;
    if (!s) return null;
    if (s.stop[tok]) return { stop: true };
    if (s.multi[tok]) return { keys: s.multi[tok] };
    if (s.map[tok]) return { key: s.map[tok] };
    for (var i = 0; i < s.suffixList.length; i++) {
      var suf = s.suffixList[i];
      if (tok.length > suf.length && tok.slice(-suf.length) === suf) {
        var stem = tok.slice(0, -suf.length);
        if (stem && s.map[stem]) return { key: s.map[stem] };
      }
    }
    return null;
  }

  function termByKey(key) {
    var list = indexTerms();
    for (var i = 0; i < list.length; i++) if (list[i].key === key) return list[i];
    return null;
  }

  function tagMatch(look, key) {
    return (look.situation || []).indexOf(key) !== -1 || (look.mood || []).indexOf(key) !== -1 ||
      lookCategory(look) === key;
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
    /* 통합 카테고리 이름·key 도 검색어로 알아듣는다(예: 스킨케어·헤어·격식·행사). 별칭은 두지 않아 기존 단어 검색을 해치지 않는다 */
    Object.keys((state.index && state.index.categories) || {}).forEach(function (axis) {
      categoryList(axis).forEach(function (c) {
        [c.label, c.key].forEach(function (s) {
          s = norm(s);
          if (s) pairs.push({ s: s, key: c.key });
        });
      });
    });
    /* 감성 카테고리 유사어 사전의 단어도 쪼개기 후보에 넣는다(예: 직장인 → work, 맞선 → blinddate) */
    var syn = state.syn;
    if (syn) {
      Object.keys(syn.map).forEach(function (w) { pairs.push({ s: w, key: syn.map[w] }); });
    }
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
    /* 유사어 사전 단어의 부분일치 후보도 같은 방식으로 찾는다 */
    var syn = state.syn;
    if (syn) {
      Object.keys(syn.map).forEach(function (s) {
        if (!s) return;
        if (s.indexOf(tok) === 0 || (tok.length >= 2 && tok.indexOf(s) !== -1)) {
          var k = syn.map[s];
          if (keys.indexOf(k) === -1) keys.push(k);
        }
      });
    }
    return keys;
  }

  /* 토큰 하나가 세트를 통과시키는지: true/false, 단어로 몰라보면 null(글 검색으로 넘김).
     쪼갠 토큰('출근단정'=[출근, 단정])은 그 단어를 모두 가진 세트만, 부분일치 후보는 하나만 맞으면 된다. */
  function tokenMatch(tok, tags) {
    var sy = synLookup(tok);
    if (sy) {
      if (sy.stop) return null;
      if (sy.keys) {
        for (var m = 0; m < sy.keys.length; m++) if (tags.indexOf(sy.keys[m]) !== -1) return true;
        return null; /* 계절·행사어는 맞는 키가 없으면 글 본문 검색으로 넘긴다 */
      }
      return tags.indexOf(sy.key) !== -1;
    }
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
      var catKey = lookCategory(look);
      if (catKey) tags.push(catKey);
      for (var i = 0; i < toks.length; i++) {
        var ok = tokenMatch(toks[i], tags);
        if (ok === null) { if (!textMatch(look, toks[i])) return false; }
        else if (!ok) return false;
      }
      return true;
    }
    /* 통합 카테고리는 탭마다 따로 고른다 — 코디 칩은 코디에만, 뷰티 칩은 뷰티에만 적용된다 */
    var sel = state.cats[look.type];
    if (sel && lookCategory(look) !== sel) return false;
    return true;
  }

  /* ── 통합 카테고리(탭별 6개 이하) ──
     data/index.json categories[axis][] 가 그 탭의 카테고리 칩 원본이고, 세트는 looks[].category 를 갖는다.
     예전 상황(situation)·감정(mood) 태그는 검색어·별칭과 카드 윗줄 표시에만 쓰인다.
     새 탭(예: 생활)을 붙일 때는 categories.living 배열과 looks[].type='living' 만 추가하면 이 코드가 그대로 쓴다. */
  function categoryList(axis) {
    var idx = state.index;
    var cats = idx && idx.categories && idx.categories[axis];
    return cats || [];
  }
  function categoryLabel(axis, key) {
    var list = categoryList(axis);
    for (var i = 0; i < list.length; i++) if (list[i].key === key) return list[i].label || key;
    return BEAUTY_LABEL[key] || SITUATION_LABEL[key] || key;
  }
  function lookCategory(look) {
    if (!look) return '';
    if (look.category) return look.category;
    if (look.type === 'beauty') return BEAUTY_CAT_BY_LEGACY[look.beautyCategory] || '';
    var sit = (look.situation || [])[0];
    return STYLE_CAT_BY_SIT[sit] || '';
  }

  function refreshIndexViews() {
    /* 인덱스·검색을 건드리면 세트 코드 포커스는 빠진다(직접 골라 보는 중) */
    clearFocus();
    /* 검색·필터가 바뀌면 '더보기' 노출 개수를 탭마다 20개로 되돌린다 */
    resetShown();
    /* 칩 버튼은 다시 만들지 않고 눌림 상태만 갱신한다 — 가로 스크롤·포커스 유지 */
    updateIndexPressed();
    renderLooks('style');
    renderLooks('beauty');
    renderLiving('living');
    renderLiving('hotdeal');
    if (state.axis === 'style' || state.axis === 'beauty') setHero(state.axis);
  }

  function clearIndexFilter() {
    state.indexQuery = '';
    state.cats.style = null;
    state.cats.beauty = null;
    state.cats.living = null;
    state.cats.hotdeal = null;
    if (state.itemFocusAxis === 'living' || state.itemFocusAxis === 'hotdeal') clearItemFocus();
    var q = document.getElementById('index-q');
    if (q) q.value = '';
    refreshIndexViews();
  }

  function toggleCategory(key) {
    var axis = state.axis;
    if (state.indexQuery) {
      state.indexQuery = '';
      var q = document.getElementById('index-q');
      if (q) q.value = '';
    }
    /* 생활·핫딜: 상품 코드로 한 상품만 보고 있었으면 칩을 누를 때 포커스를 푼다 */
    if (state.itemFocusAxis === axis) clearItemFocus();
    /* '전체' 칩은 필터를 비우고, 카테고리 칩은 다시 누르면 해제한다(= 전체) */
    if (key === ALL_CAT) state.cats[axis] = null;
    else state.cats[axis] = (state.cats[axis] === key) ? null : key;
    refreshIndexViews();
  }

  /* 칩을 누를 때마다 DOM을 다시 만들면 .index-chiprow 가로 스크롤(scrollLeft)이 0으로 튕기고
     눌렀던 버튼의 포커스가 날아간다. 버튼은 탭이 바뀔 때만 다시 만들고(칩 구성이 탭마다 다르다)
     같은 탭 안에서는 aria-pressed 속성만 갱신한다. */
  function updateIndexPressed() {
    var host = document.getElementById('index-terms');
    if (!host) return;
    Array.prototype.forEach.call(host.querySelectorAll('.index-chip'), function (btn) {
      var axis = btn.getAttribute('data-axis') || state.axis;
      var term = btn.getAttribute('data-term');
      var isAll = btn.getAttribute('data-all') === '1';
      /* 검색어가 있으면 '전체' 칩도 꺼진 상태 — 검색 결과를 보는 중이다 */
      var on = !state.indexQuery && (isAll ? !state.cats[axis] : state.cats[axis] === term);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    /* '오늘 차례 · n/6' 카운터는 생활 탭에서 카테고리 칩을 골랐을 때만 보인다(전체·검색 중에는 숨김) */
    var rotEl = host.querySelector('.index-rot');
    if (rotEl) rotEl.hidden = !(!state.indexQuery && state.cats.living);
  }

  /* 상단 칩 = 지금 탭의 통합 카테고리 한 줄(코디 5개 · 뷰티 6개). 탭을 누르면 그 탭 카테고리로 바뀐다.
     칩을 다시 누르면 해제되고, 검색 중이면 검색어를 비운 뒤 그 카테고리를 고른다. */
  function renderIndexTerms() {
    var host = document.getElementById('index-terms');
    if (!host) return;
    var bar = document.getElementById('index-bar');
    /* 탭마다 검색 영역의 이름·안내 글이 바뀐다(코디·뷰티 = 상황·감정 인덱스 / 생활 = 용도 / 핫딜 = 상황·감정) */
    var labelEl = document.getElementById('index-label');
    if (labelEl) labelEl.textContent = state.axis === 'living' ? '생활 용도' : (state.axis === 'hotdeal' ? '핫딜 상황·감정' : '상황·감정 인덱스');
    var qEl = document.getElementById('index-q');
    if (qEl) {
      var tabDef = (state.axis === 'living' || state.axis === 'hotdeal') ? livingTabDef(state.axis) : null;
      qEl.placeholder = (tabDef && tabDef.searchPlaceholder) || (state.index && state.index.searchPlaceholder) || '상황·감정으로 찾기 (예: 출근 단정)';
    }
    var cats = categoryList(state.axis);
    var hasAnything = indexTerms().length > 0 || Object.keys((state.index && state.index.categories) || {}).some(function (k) {
      return categoryList(k).length > 0;
    });
    if (bar) bar.hidden = !hasAnything;
    if (!cats.length) { host.innerHTML = ''; host.hidden = true; return; }
    host.hidden = false;
    host.setAttribute('aria-label', (AXIS_LABEL[state.axis] || state.axis) + ' 카테고리');
    host.innerHTML = '';
    var row = el('div', 'index-group');
    var chips = el('div', 'index-chiprow');
    /* 2026-12-25 개편: 생활 탭 칩에는 오늘 차례인 칸 표시('오늘')와 우측 '오늘 차례 · n/6' 카운터를,
       핫딜 탭 칩에는 오늘 확인된 딜 개수를 붙인다(오늘 딜이 없으면 개수는 붙이지 않는다). */
    var rot = state.axis === 'living' ? livingRotation() : null;
    var hotCounts = null, hotTotal = 0;
    if (state.axis === 'hotdeal') {
      hotCounts = {};
      hotdealBaseCards().forEach(function (c) {
        hotCounts[c.cat.id] = (hotCounts[c.cat.id] || 0) + 1;
        hotTotal++;
      });
    }
    /* 맨 앞 '전체' 칩 — 코디·뷰티·생활·핫딜 네 탭 공통. 기본(카테고리 필터 없음)에 눌린 상태다.
       생활은 전체 39종, 핫딜은 오늘 딜 전체 개수를 붙인다(핫딜은 오늘 딜이 없으면 붙이지 않는다). */
    var livingTotal = state.axis === 'living' ? livingTabTotal('living') : 0;
    var allChip = el('button', 'index-chip index-chip--cat index-chip--all', '전체');
    allChip.type = 'button';
    allChip.setAttribute('data-term', ALL_CAT);
    allChip.setAttribute('data-all', '1');
    allChip.setAttribute('data-field', 'category');
    allChip.setAttribute('data-axis', state.axis);
    allChip.title = (AXIS_LABEL[state.axis] || '') + ' 전체 보기';
    if (livingTotal > 0) allChip.appendChild(el('span', 'index-chip-n', String(livingTotal)));
    if (hotTotal > 0) allChip.appendChild(el('span', 'index-chip-n', String(hotTotal)));
    allChip.setAttribute('aria-pressed', (!state.indexQuery && !state.cats[state.axis]) ? 'true' : 'false');
    allChip.addEventListener('click', function () { toggleCategory(ALL_CAT); });
    chips.appendChild(allChip);
    cats.forEach(function (c) {
      var chip = el('button', 'index-chip index-chip--cat', c.label || c.key);
      chip.type = 'button';
      chip.setAttribute('data-term', c.key);
      chip.setAttribute('data-field', 'category');
      chip.setAttribute('data-axis', state.axis);
      if (c.desc) chip.title = c.desc;
      if (rot && rot.todayCat && c.key === rot.todayCat.id) {
        chip.appendChild(el('span', 'index-chip-today', '오늘'));
      }
      if (hotTotal > 0) chip.appendChild(el('span', 'index-chip-n', String(hotCounts[c.key] || 0)));
      chip.setAttribute('aria-pressed', (!state.indexQuery && state.cats[state.axis] === c.key) ? 'true' : 'false');
      chip.addEventListener('click', function () { toggleCategory(c.key); });
      chips.appendChild(chip);
    });
    row.appendChild(chips);
    if (rot) {
      row.className = 'index-group index-group--rot';
      row.appendChild(el('span', 'index-rot', '오늘 차례 · ' + (rot.index + 1) + '/' + rot.total));
    }
    host.appendChild(row);
    updateIndexPressed();
  }

  /* 검색·카테고리가 걸려 있을 때만: ‘격식·행사’ — 코디 6세트 + 지우기 */
  function updateIndexStatus() {
    var host = document.getElementById('index-status');
    if (!host) return;
    var axis = state.axis;
    var sel = state.cats[axis];
    var label = state.indexQuery || (sel ? categoryLabel(axis, sel) : '');
    if (!label) {
      host.hidden = true;
      host.innerHTML = '';
      return;
    }
    var s = state.data ? countLooks('style') : 0;
    var b = state.data ? countLooks('beauty') : 0;
    host.innerHTML = '';
    host.hidden = false;
    var lv = state.living ? countLiving('living') : 0;
    var hd = state.living ? countLiving('hotdeal') : 0;
    var text;
    if (axis === 'living' || axis === 'hotdeal') {
      text = state.indexQuery
        ? '‘' + label + '’ — 생활 ' + lv + '종 · 핫딜 ' + hd + '종'
        : '‘' + label + '’ — ' + (AXIS_LABEL[axis] || axis) + ' ' + (axis === 'living' ? lv : hd) + '종';
    } else {
      text = state.indexQuery
        ? '‘' + label + '’ — 코디 ' + s + '세트 · 뷰티 ' + b + '세트' + ((lv + hd) ? ' · 생활 ' + lv + '종 · 핫딜 ' + hd + '종' : '')
        : '‘' + label + '’ — ' + (AXIS_LABEL[axis] || axis) + ' ' + (axis === 'style' ? s : b) + '세트';
    }
    host.appendChild(el('span', 'index-status-text', text));
    var clear = el('button', 'index-clear', '지우기');
    clear.type = 'button';
    clear.addEventListener('click', clearIndexFilter);
    host.appendChild(clear);
  }

  function applyQuery(value) {
    state.indexQuery = String(value || '').trim();
    if (state.indexQuery) {
      state.cats.style = null; state.cats.beauty = null;
      state.cats.living = null; state.cats.hotdeal = null;
      if (state.itemFocus) clearItemFocus();
    }
    refreshIndexViews();
  }

  function loadIndex() {
    var bar = document.getElementById('index-bar');
    if (!bar) return;
    var pIndex = fetch('data/index.json', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
    /* 유사어 사전은 검색을 넓혀 주는 보조 데이터 — 못 불러와도 기본 검색(index.json)은 그대로 동작한다 */
    var pSyn = fetch('data/0-emotion-synonyms.json', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .catch(function () { return null; });
    Promise.all([pIndex, pSyn])
      .then(function (res) {
        var index = res[0];
        state.index = index;
        state.syn = buildSynonyms(res[1]);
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
        renderLiving('living');
        renderLiving('hotdeal');
        renderRecent();
      })
      .catch(function () { if (bar) bar.hidden = true; });
  }


  /* ── 히어로: 탭마다 대표 세트를 크게 ──
        인덱스·성별·카테고리 필터가 걸려 있으면 그 결과 중 사진이 있는 첫 세트를 보여 주고,
        고를 세트가 없으면 기본 대표 세트로 돌아간다. ── */
  /* 2026-12-21 히어로 로테이션: 이번 setHero가 고른 로테이션 배너(필터·포커스·기본값이면 null) */
  var heroPick = null;

  function heroLook(axis) {
    heroPick = null;
    var data = state.data;
    if (!data || !data.looks) return null;
    /* 세트 코드로 들어왔으면 그 세트가 히어로 대표 컷이 된다 */
    var focused = state.focusId ? findLookById(state.focusId) : null;
    if (focused && focused.type === axis) return focused;
    var filtering = state.indexQuery || state.cats[axis] ||
      (axis === 'style' && state.styleGender !== 'all');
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
    /* 히어로 로테이션(hero-rotate.js): 필터·세트 코드 포커스가 없을 때만. 후보 0개면 아래 기존 고정 히어로로 폴백 */
    if (!state.focusId && !filtering && window.ONFIT_HERO_ROTATE) {
      var rotated = window.ONFIT_HERO_ROTATE.choose(axis, data);
      if (rotated && rotated.look) { heroPick = rotated; return rotated.look; }
    }
    var list = data.looks.filter(function (l) { return l.type === axis && !l.solo; });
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
    state.heroLookId = look.id;
    var rotatedPick = heroPick;
    /* 모델 컷이 없는 세트가 히어로가 되면 사진을 숨기고 문장 패널로 그린다(다른 세트 사진이 남지 않게) */
    var heroEl = document.getElementById('hero');
    if (window.ONFIT_HERO_ROTATE) window.ONFIT_HERO_ROTATE.beforeRender(axis, rotatedPick, heroEl);
    var hasShot = !!look.modelImage;
    /* ?p= 로 연 단품 상품(임시 세트)은 히어로를 띄우지 않는다 — 상품 카드만 보여 준다 */
    if (heroEl) heroEl.hidden = !!look.solo;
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
      /* 가격 미확인(검색 링크) 품목이 하나라도 있으면 확인된 가격만 더한 '연결 상품 합계'로 표시 */
      var partialTotal = !overrideTotal && pricedCount > 0 && ((labels.length > 0 && pricedCount < labels.length) || !!(look.pieces && look.pieces.length && pricedCount < look.pieces.length));
      if (sumEl) sumEl.textContent = labels.length && (pricedCount > 0 || overrideTotal) ? ((partialTotal ? '연결 상품 합계 ' : '세트 합계 ') + won(shownTotal)) : '';
    }
    if (window.ONFIT_HERO_ROTATE) window.ONFIT_HERO_ROTATE.afterRender(axis, rotatedPick, heroEl);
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

  /* ── 상품 직링크 주소(/p/<상품ID>.html)와 「이 상품 링크 복사」 버튼 ──
     p/ 디렉토리의 정적 상품 페이지는 p/<상품ID>.html 이다(scripts/build-product-pages.py). */
  function productLinkUrl(id) { return SHARE_BASE + 'p/' + encodeURIComponent(id) + '.html'; }

  function buildCopyProductBtn(item, extraCls) {
    var btn = el('button', 'copy-btn' + (extraCls ? ' ' + extraCls : ''), '이 상품 링크 복사');
    btn.type = 'button';
    btn.setAttribute('data-copy-link', productLinkUrl(item.id));
    btn.setAttribute('aria-label', (item.short || item.name) + ' 직링크 주소 복사');
    return btn;
  }

  /* ── 세트 카드 ── */
  function buildPick(item, idx, entry, isFocus) {
    var li = el('li', 'pick-row');
    li.setAttribute('data-item-id', item.id);
    if (state.productFocus && state.productFocus.id === item.id) li.classList.add('pick-row--focus');
    var a = el('a', 'pick');
    a.href = item.url;
    a.target = '_blank';
    a.rel = item.affiliate === false ? 'noopener' : 'sponsored noopener';

    if (item.image) {
      var img = el('img');
      img.src = item.image;
      img.alt = item.name + ' 상품 사진';
      img.loading = isFocus ? 'eager' : 'lazy';
      if (isFocus) img.setAttribute('fetchpriority', 'high');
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
    a.appendChild(body);

    var right = el('span', 'pick-right');
    /* 상품 확정 전 검색 링크(search)는 가격을 지어내지 않고 '가격 미확인'으로 둔다 */
    right.appendChild(el('span', 'pick-price' + (item.search ? ' pick-price--tbd' : ''), item.search ? '가격 미확인' : won(item.price)));
    right.appendChild(el('span', 'pick-go', item.search ? '검색 결과 보기 →' : '상품 보러 가기 →'));
    a.appendChild(right);
    li.appendChild(a);
    li.appendChild(buildCopyProductBtn(item, 'copy-btn--pick'));
    return li;
  }

  /* ── 세트 아래 짧은 이야기 3칸 ──
        탭 이름은 두환님이 정한 `감성 / 상황 / 이야기`. 본문이 빈 칸은 패널을 숨긴다.
        2026-12-22: 긴 글이 한눈에 들어오도록 — 첫 문장이 질문(…?)이면 굵은 리드로 앞세우고,
        긴 본문은 세 줄로 접어 두었다가 [더 읽기] 버튼으로 펼친다(다시 누르면 접기). ── */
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
      var item = look.story[i] || {};
      var body = String(item.body || '').trim();
      panel.innerHTML = '';
      panel.className = 'story-body';
      panel.setAttribute('aria-labelledby', btns[i] ? btns[i].id : '');
      if (!body) { panel.classList.add('is-empty'); return; }

      /* 첫 문장이 질문이면 굵은 리드로 떼어 맨 앞에 세운다 */
      var lead = '', rest = body;
      var q = body.indexOf('?');
      if (q > 0 && q <= 60) {
        lead = body.slice(0, q + 1);
        rest = body.slice(q + 1).replace(/^\s+/, '');
      }
      if (lead) panel.appendChild(el('strong', 'story-lead', lead));
      panel.appendChild(el('span', 'story-text', rest || body));

      /* 긴 글은 세 줄로 접어 두고 [더 읽기]로 펼친다 */
      if (body.length >= 100) {
        panel.classList.add('is-clamped');
        var more = el('button', 'story-more', '더 읽기');
        more.type = 'button';
        more.setAttribute('aria-expanded', 'false');
        more.setAttribute('aria-controls', panel.id);
        more.addEventListener('click', function () {
          var clamped = panel.classList.toggle('is-clamped');
          more.textContent = clamped ? '더 읽기' : '접기';
          more.setAttribute('aria-expanded', clamped ? 'false' : 'true');
        });
        panel.appendChild(more);
      }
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
  var SHARE_BASE = 'http://onfit.kro.kr/';
  var SHARE_ICON =
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<path d="M12 3v11"/><path d="M8.2 6.8 12 3l3.8 3.8"/>' +
    '<path d="M7 10H5.5A1.5 1.5 0 0 0 4 11.5v7A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5v-7A1.5 1.5 0 0 0 18.5 10H17"/></svg>';

  /* 카카오톡 미리보기 이미지는 스크래퍼·SDK 호환을 위해 jpg 를 우선한다.
     scripts/build-share-pages.py 가 모든 세트에 대해 assets/img/og/<세트ID>.jpg (800×419 jpg)를
     만들어 두므로 그 주소를 쓰고, 세트 ID 가 없으면 모델 컷을 절대 URL 로 대체한다. */
  function shareImageUrl(look) {
    if (look && look.id) return SHARE_BASE + 'assets/img/og/' + encodeURIComponent(look.id) + '.jpg';
    var mi = (look && look.modelImage) || '';
    if (!mi) return '';
    return /^https?:\/\//i.test(mi) ? mi : SHARE_BASE + String(mi).replace(/^\/+/, '');
  }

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
    var shareImage = shareImageUrl(look);
    if (shareImage) btn.setAttribute('data-share-image', shareImage);
    btn.setAttribute('aria-label', name + ' 공유하기');
    btn.innerHTML = SHARE_ICON + '<span>공유하기</span>';
    return btn;
  }

  /* ══ 최근 본 세트(localStorage.onfit_recent_looks_v1) ═══════════════════
     세트를 열었을 때(딥링크 ?set= · 히어로 '이 세트 보기' · 세트 카드 클릭 · 최근 본 카드 클릭)
     그 세트 ID를 최신순으로 저장한다(중복 제거 · 최대 6개). 메인 화면의 '최근 본' 영역에
     카드로 보여 주고, 기록이 없으면 영역 자체를 숨긴다(hidden). */
  function readRecentIds() {
    var raw = null;
    try { raw = window.localStorage.getItem(RECENT_KEY); } catch (e) { raw = null; }
    if (raw == null) raw = memRecentRaw;
    if (!raw) return [];
    try {
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      var out = [];
      arr.forEach(function (v) {
        var id = (typeof v === 'string') ? v : (v && typeof v.id === 'string' ? v.id : '');
        if (id && out.indexOf(id) === -1) out.push(id);
      });
      return out.slice(0, RECENT_MAX);
    } catch (e) { return []; }
  }

  function writeRecentIds(ids) {
    var clean = [];
    (ids || []).forEach(function (id) { if (id && clean.indexOf(id) === -1) clean.push(id); });
    clean = clean.slice(0, RECENT_MAX);
    var s = JSON.stringify(clean);
    memRecentRaw = s;
    try { window.localStorage.setItem(RECENT_KEY, s); } catch (e) { /* 저장 불가 환경은 메모리 폴백 */ }
  }

  function recordRecentLook(id) {
    id = String(id || '').replace(/^look-/, '');
    if (!id) return;
    var look = findLookById(id);
    if (!look || look.solo || (look.type !== 'style' && look.type !== 'beauty')) return;
    var ids = readRecentIds().filter(function (x) { return x !== id; });
    ids.unshift(id);
    writeRecentIds(ids);
    renderRecent();
  }

  function clearRecent() {
    writeRecentIds([]);
    renderRecent();
  }

  function buildRecentItem(look) {
    var li = el('li', 'recent-item');
    var a = el('a', 'recent-card');
    a.href = '?set=' + encodeURIComponent(look.id);
    a.setAttribute('data-recent-id', look.id);
    a.setAttribute('aria-label', (look.keyMain || look.name || look.id) + ' 세트 보기');
    var thumb = el('span', 'recent-thumb' + (look.modelImage ? '' : ' recent-thumb--empty'));
    if (look.modelImage) {
      var img = el('img');
      img.src = look.modelImage;
      img.alt = look.modelAlt || (look.name + ' 모델 컷');
      img.loading = 'lazy';
      img.width = 132; img.height = 176;
      thumb.appendChild(img);
    } else {
      thumb.setAttribute('aria-hidden', 'true');
      thumb.innerHTML = PLACEHOLDER_SVG;
    }
    a.appendChild(thumb);
    var body = el('span', 'recent-body');
    var meta = shortMeta(look);
    body.appendChild(el('span', 'recent-kicker', meta ? ((AXIS_LABEL[look.type] || '') + ' · ' + meta) : (AXIS_LABEL[look.type] || '')));
    body.appendChild(el('strong', 'recent-title', look.keyMain || look.hook || look.name || look.id));
    a.appendChild(body);
    li.appendChild(a);
    return li;
  }

  function renderRecent() {
    var sec = document.getElementById('recent-sec');
    var listEl = document.getElementById('recent-list');
    if (!sec || !listEl) return;
    var looks = [];
    readRecentIds().forEach(function (id) {
      var l = findLookById(id);
      if (l && !l.solo) looks.push(l);
    });
    listEl.innerHTML = '';
    if (!looks.length) {
      sec.hidden = true;
      return;
    }
    sec.hidden = false;
    looks.forEach(function (look) { listEl.appendChild(buildRecentItem(look)); });
  }

  function bindRecent() {
    var sec = document.getElementById('recent-sec');
    if (!sec) return;
    var clearBtn = document.getElementById('recent-clear');
    if (clearBtn) clearBtn.addEventListener('click', clearRecent);
    sec.addEventListener('click', function (e) {
      var t = e.target;
      var card = (t && t.closest) ? t.closest('[data-recent-id]') : null;
      if (!card) return;
      var id = card.getAttribute('data-recent-id') || '';
      if (!id) return;
      e.preventDefault();
      if (applyDeepLink(id)) recordRecentLook(id);
    });
  }

  /* 세트 카드 클릭도 '최근 본'에 기록한다(카드 안의 어떤 요소를 눌러도 그 세트를 연 것으로 본다) */
  function bindLookClicks() {
    ['style-looks', 'beauty-looks'].forEach(function (hostId) {
      var host = document.getElementById(hostId);
      if (!host) return;
      host.addEventListener('click', function (e) {
        var t = e.target;
        var card = (t && t.closest) ? t.closest('.look') : null;
        if (!card || !card.id) return;
        recordRecentLook(card.id.replace(/^look-/, ''));
      });
    });
  }

  /* 세트 카드의 「이 세트 상품 보기 ↓」 — 같은 카드 안의 .picks 목록으로 부드럽게 내려가 잠깐 강조한다 */
  function scrollToPicks(card, picks) {
    if (!card || !picks) return;
    picks.classList.remove('picks--flash');
    void picks.offsetWidth; /* 같은 자리를 다시 눌러도 강조가 다시 보이게 */
    picks.classList.add('picks--flash');
    /* 키보드·스크린리더 사용자를 위해 목록으로 포커스를 옮긴다(스크롤은 아래에서 부드럽게 처리) */
    if (picks.getAttribute('tabindex') == null) picks.setAttribute('tabindex', '-1');
    try { picks.focus({ preventScroll: true }); } catch (e2) { try { picks.focus(); } catch (e3) { /* ignore */ } }
    if (picks._flashTimer) clearTimeout(picks._flashTimer);
    picks._flashTimer = setTimeout(function () { picks.classList.remove('picks--flash'); }, 1600);
    /* 클릭 직후 '최근 본 세트' 영역이 새로 나타나며 위 내용이 밀릴 수 있어, 화면이 자리를 잡은 뒤에
       위치를 다시 재어 스크롤한다 */
    setTimeout(function () {
      var tb = document.querySelector('.tabbar');
      var offset = (tb ? tb.offsetHeight : 0) + 12;
      var top = picks.getBoundingClientRect().top + window.scrollY - offset;
      try { window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); }
      catch (e) { window.scrollTo(0, Math.max(0, top)); }
    }, 60);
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
      if (look.imageNote) fig.appendChild(el('figcaption', 'shot-cap', look.imageNote));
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
    /* 사진을 누르면 그 세트만 여는 주소(?set=<세트ID>)로 이동한다 — 단품 임시 세트·품절·감춤 세트와
       이미 그 세트만 보고 있는 화면에서는 링크를 두지 않는다. */
    var canLinkShot = !look.solo && !look.hidden && !look.soldout && state.focusId !== look.id;
    if (canLinkShot) {
      var shotLink = el('a', 'shot-link');
      shotLink.href = '?set=' + encodeURIComponent(look.id);
      shotLink.setAttribute('aria-label', (look.name || look.keyMain || '세트') + ' — 이 세트만 보기');
      shotLink.appendChild(fig);
      card.appendChild(shotLink);
    } else {
      card.appendChild(fig);
    }

    var body = el('div', 'look-body');
    var head = el('div', 'look-head');
    head.appendChild(el('p', 'look-kicker', shortMeta(look)));
    head.appendChild(buildShareBtn(look));
    body.appendChild(head);
    /* 카드 맨 윗줄 = 관찰·테크닉 한 문장, 그 아래 작은 줄 = 그게 통하는 상황·기분 */
    var cardTitle = look.keyMain || look.hook || look.name || '';
    body.appendChild(el('h3', 'look-title', cardTitle));
    if (look.keySub) body.appendChild(el('p', 'look-hook', look.keySub));
    else if (look.hook) body.appendChild(el('p', 'look-hook', look.hook));
    /* 룩 이름은 스타일 카드에서만 작게 남긴다 — 뷰티 룩 이름은 서브 상황 문장과 같은 말이 된다.
       제목(.look-title)과 같은 말이면 제목이 두 줄로 겹쳐 보이므로 다시 적지 않는다 */
    if (look.type !== 'beauty' && look.name && look.name !== cardTitle) body.appendChild(el('p', 'look-name', look.name));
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
      rows.push(buildPick(it, i, typeof entry === 'string' ? null : entry, state.focusId === look.id));
    });
    rows.forEach(function (row) { picks.appendChild(row); });

    if (keyItem) {
      var foot = el('div', 'look-foot');
      var overrideTotal = (typeof look.priceOverride === 'number' && look.priceOverride > 0) ? look.priceOverride : 0;
      var sum = el('p', 'sum');
      if (pricedCount > 0 || overrideTotal) {
        /* 확인된 가격이 세트 구성(pieces)이나 연결된 상품(items) 일부만 덮으면 '연결 상품 합계'로 표시 */
        var partialTotal = !overrideTotal && (pricedCount < rows.length || !!(look.pieces && look.pieces.length && pricedCount < look.pieces.length));
        sum.appendChild(el('small', null, partialTotal ? '연결 상품 합계' : '세트 합계'));
        sum.appendChild(el('b', null, won(overrideTotal || total)));
      } else {
        sum.appendChild(el('small', null, '가격 미확인 · 검색 결과에서 확인'));
      }
      foot.appendChild(sum);

      /* 「이 세트 상품 보기 ↓」는 외부 상품 페이지가 아니라 이 카드 안의 구성 상품 목록(.picks)으로 이동한다.
         개별 상품 구매 링크(.picks a)는 그대로 외부 상품 페이지로 연결된다. */
      var buy = el('button', 'buy', '이 세트 상품 보기 ↓');
      buy.type = 'button';
      buy.setAttribute('aria-label', look.name + ' 세트의 구성 상품 목록으로 이동');
      buy.addEventListener('click', function () { scrollToPicks(card, picks); });
      foot.appendChild(buy);
      body.appendChild(foot);
    }
    /* ── 세트 구성 본문: 구성 원리 설명(why)은 상품 목록 바로 위에 그대로 둔다.
          스토리 탭(감성/상황/이야기)은 별개의 짧은 읽을거리이고 why를 옮겨 담지 않는다. ── */
    if (look.why) body.appendChild(el('p', 'look-why', look.why));
    /* ── 제휴 고지(짧은 한 줄): 다이렉트 유입(?set=·?p=)에서도 상품 링크 바로 위에 보이게.
          제휴 링크가 하나라도 있는 세트에만 넣는다 — 프로그램별 자세한 고지는 아래 .aff-line 이 맡는다. ── */
    var hasAff = (look.items || []).some(function (entry) {
      var it = itemById(data, lookItemId(entry));
      return it && it.affiliate !== false;
    });
    if (rows.length && hasAff) {
      body.appendChild(el('p', 'aff-line aff-line--brief', '제휴 링크 구매 시 일정액의 수수료를 제공받습니다(구매가 동일).'));
    }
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
    if (state.indexQuery) {
      return '“' + state.indexQuery + '” ' + kind + ' 세트는 아직 없습니다. 다른 단어로 찾아보세요.';
    }
    var sel = state.cats[axis];
    if (sel) {
      var gen = (axis === 'style' && state.styleGender !== 'all') ? GENDER_LABEL[state.styleGender] : '';
      return '“' + categoryLabel(axis, sel) + (gen ? ' · ' + gen : '') + '” ' + kind + ' 세트는 아직 없습니다. 다른 카테고리를 눌러 보세요.';
    }
    if (axis === 'style' && state.styleGender !== 'all') {
      return '“' + (GENDER_LABEL[state.styleGender] || '') + '” 코디 세트는 아직 없습니다. 다른 성별을 눌러 보세요.';
    }
    return kind + ' 세트는 아직 없습니다.';
  }

  function looksFor(axis) {
    var data = state.data;
    if (!data || !data.looks) return [];
    return data.looks.filter(function (l) {
      if (l.type !== axis) return false;
      /* ?p= 로 만든 단품 임시 세트는 전체 목록·개수에서 빠지고, 포커스로 열었을 때만 그려진다 */
      if (l.solo) return false;
      if (!matchesIndex(l)) return false;
      if (axis === 'style') {
        return state.styleGender === 'all' || l.gender === state.styleGender;
      }
      return true;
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
    if (!h || h === 'beauty' || h === 'style' || h === 'living' || h === 'hotdeal') return '';
    /* 생활·핫딜 상품 해시(#living-<상품> · #hotdeal-<상품> · #item-<상품>)는 itemDeepLink 가 맡는다 */
    if (h.indexOf('living-') === 0 || h.indexOf('hotdeal-') === 0 || h.indexOf('item-') === 0) return '';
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
      var k = decodePart(pair.split('=')[0]).toLowerCase();
      return DEEP_KEYS.indexOf(k) === -1 && k !== 'p';
    });
    var hash = String(window.location.hash || '');
    if (hash && hash !== '#beauty' && hash !== '#style') hash = '';
    var url = window.location.pathname + (params.length ? '?' + params.join('&') : '') + hash;
    try { window.history.replaceState(null, '', url); } catch (e) { /* 주소를 못 바꿔도 화면은 그대로 */ }
  }

  function clearFocus() {
    if (!state.focusId && !state.focusMissing && !state.productFocus) return false;
    state.focusId = null;
    state.focusMissing = '';
    state.productFocus = null;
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
        var pf = (state.productFocus && state.productFocus.lookId === look.id && state.data)
          ? itemById(state.data, state.productFocus.id) : null;
        if (pf) {
          bar.appendChild(el('span', 'focus-bar-label', '상품 코드'));
          bar.appendChild(el('strong', 'focus-bar-name', pf.short || pf.name));
          var allP = looksFor(axis).length;
          var noteP = look.solo
            ? ('단품 상품만 보고 있습니다 · 이 탭 ' + allP + '세트')
            : ('이 상품이 들어간 세트를 열었습니다 · ' + look.name + ' · 이 탭 ' + allP + '세트');
          bar.appendChild(el('span', 'focus-bar-note', noteP));
          var btnP = el('button', 'focus-bar-btn', '전체 세트 보기');
          btnP.type = 'button';
          btnP.addEventListener('click', exitFocus);
          bar.appendChild(btnP);
          return;
        }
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
    if (state.itemFocus || state.itemFocusMissing) clearItemFocus();
    if (state.productFocus && state.productFocus.lookId !== id) state.productFocus = null;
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
    recordRecentLook(look.id);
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

  /* ══ 상품 직링크(?p=<상품ID>) ══════════════════════════════════
     p/{상품ID}.html 페이지가 ../?p=<상품ID> 로 보낸다. 블로그·유튜브 설명란에 상품 하나만
     붙여 넣는 주소다.
       · 코디·뷰티 상품: 그 상품이 들어간 세트를 열고 그 상품 줄로 스크롤·강조
       · 세트에 없는 단품: 그 상품만 담은 임시 세트 카드로 보여 준다(데이터 파일은 건드리지 않는다)
       · 생활·핫딜 상품: itemDeepLink 의 한 상품 보기(?item=)와 같은 화면으로 보낸다 */
  function productDeepLinkId() {
    var q = String(window.location.search || '').replace(/^\?/, '');
    var out = '';
    q.split('&').forEach(function (pair) {
      if (!pair) return;
      var kv = pair.split('=');
      if (decodePart(kv[0]).toLowerCase() !== 'p') return;
      var v = decodePart(kv.slice(1).join('=')).trim();
      if (v) out = v;
    });
    return out;
  }

  /* 그 상품이 들어간 세트 — key 상품으로 쓰인 세트를 먼저, 없으면 처음 나오는 세트 */
  function lookForItem(itemId) {
    if (!state.data || !state.data.looks) return null;
    var first = null;
    for (var i = 0; i < state.data.looks.length; i++) {
      var l = state.data.looks[i];
      if (l.solo || l.hidden || l.soldout) continue;
      var entries = l.items || [];
      for (var k = 0; k < entries.length; k++) {
        var e = entries[k];
        if (lookItemId(e) !== itemId) continue;
        if (typeof e !== 'string' && e.key) return l;
        if (!first) first = l;
      }
    }
    return first;
  }

  /* 세트가 없는 단품 상품: 그 상품 하나만 담은 임시 세트를 메모리에만 만든다 */
  function ensureSoloLook(item) {
    var id = 'p-' + item.id;
    var existing = lookByIdRaw(id);
    if (existing) return existing;
    var axis = item.axis === 'beauty' ? 'beauty' : 'style';
    var look = {
      id: id, type: axis, solo: true,
      name: item.name,
      keyMain: item.short || item.name,
      keySub: '한 가지 상품만으로 완성한 스타일',
      hook: item.name,
      /* item.note 는 내부 작업 메모다 — 단품 화면 고객 본문으로 내보내지 않는다 (F-2) */
      why: '',
      items: [{ id: item.id, key: true }],
      category: item.category || null,
      situation: [], mood: [], seasons: []
    };
    state.data.looks.push(look);
    return look;
  }

  /* 세트 카드 안의 그 상품 줄을 탭바 바로 밑에 맞추고 강조한다 */
  function focusPickRow(look) {
    var card = document.getElementById('look-' + look.id);
    if (!card) return;
    card.classList.add('look--focus');
    var row = card.querySelector('.pick-row--focus') || card.querySelector('.pick-row');
    if (!row) return;
    var tb = document.querySelector('.tabbar');
    var top = row.getBoundingClientRect().top + window.scrollY - ((tb ? tb.offsetHeight : 0) + 8);
    try { window.scrollTo({ top: Math.max(0, top), behavior: 'instant' }); }
    catch (e) { window.scrollTo(0, Math.max(0, top)); }
  }

  function applyProductDeepLink(itemId, opts) {
    itemId = String(itemId || '').trim();
    if (!itemId || !state.data) return false;
    var item = itemById(state.data, itemId);
    if (!item) return false;
    if (state.itemFocus || state.itemFocusMissing) clearItemFocus();
    var look = lookForItem(itemId);
    if (!look) look = ensureSoloLook(item);
    state.productFocus = { id: itemId, lookId: look.id };
    applyDeepLink(look.id, { noScroll: true });
    if (!(opts && opts.noScroll)) {
      setTimeout(function () { focusPickRow(look); }, 70);
    }
    return true;
  }

  function countLooks(axis) { return looksFor(axis).length; }

  /* 탭별 '더보기' 노출 개수를 20개로 되돌린다(검색·필터·정렬·탭 전환 시) */
  function resetShown(axis) {
    if (axis) { state.shown[axis] = PAGE_SIZE; return; }
    TAB_ORDER.forEach(function (a) { state.shown[a] = PAGE_SIZE; });
  }

  /* 목록 아래 '더보기 (N개 남음)' 버튼 — 남은 항목이 있을 때만 보인다(코디·뷰티 목록).
     클릭하면 그 탭의 노출 개수를 20개 늘리고, 이미 그려진 카드는 그대로 둔 채
     새 카드만 아래에 이어 붙인다(appendLooks). 생활 탭은 추천 피드 하나만 있어 더보기를 쓰지 않는다. */
  function updateMoreButton(hostId, axis, total, shownCount, forceHide) {
    var host = document.getElementById(hostId);
    if (!host) return;
    /* 키보드로 '더보기'를 눌렀다면 버튼을 다시 만들 뒤에도 포커스를 이어 준다 */
    var hadFocus = !!(document.activeElement && host.contains(document.activeElement));
    host.innerHTML = '';
    var remaining = total - shownCount;
    if (forceHide || !axis || remaining <= 0) { host.hidden = true; return; }
    host.hidden = false;
    var btn = el('button', 'more-btn', '더보기 (' + remaining + '개 남음)');
    btn.type = 'button';
    btn.setAttribute('data-more-axis', axis);
    btn.addEventListener('click', function () {
      state.shown[axis] = (state.shown[axis] || PAGE_SIZE) + PAGE_SIZE;
      /* 같은 목록 맨 아래에 새 카드만 덧붙인다 — 목록을 지우고 다시 그리지 않아 화면이 흔들리지 않는다 */
      appendLooks(axis);
    });
    host.appendChild(btn);
    if (hadFocus) { try { btn.focus({ preventScroll: true }); } catch (e) { try { btn.focus(); } catch (e2) { /* ignore */ } } }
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
      updateMoreButton(axis + '-more', null, 0, 0, true);
      updateIndexStatus();
      updateFocusBars();
      return;
    }

    var list = looksFor(axis);
    var total = list.length;
    /* 세트 코드로 한 세트를 보고 있으면 그 탭은 그 세트 하나만 그린다 */
    var wanted = state.focusId ? findLookById(state.focusId) : null;
    var focused = (wanted && wanted.type === axis) ? wanted : null;
    if (focused) {
      list = [focused];
    } else if (window.ONFIT_RANKING) {
      /* 카테고리·검색·성별로 거른 현재 목록 안에서 A(인기 고정) → B(성장 가중셔플) → C(무데이터 최신순) 순으로 정렬 */
      list = window.ONFIT_RANKING.order(list, function (l) { return l.id; }, state.ranking, state.rankingSettings);
    }
    /* 한 번에 20개씩 — '더보기'를 누를 때마다 20개씩 더 보여 준다(포커스 보기 중에는 한 세트만) */
    var filteredTotal = list.length;
    var shownCount = focused ? list.length : Math.min(state.shown[axis] || PAGE_SIZE, list.length);
    var visible = focused ? list : list.slice(0, shownCount);

    /* 다시 그리는 동안 목록 높이가 무너져 문서가 줄고 스크롤이 위로 튕기지 않게, 지금 높이를 잠시 잡아 둔다 */
    var prevMinH = host.style.minHeight;
    var holdH = host.offsetHeight;
    if (holdH > 0) host.style.minHeight = holdH + 'px';

    host.innerHTML = '';
    if (!visible.length) {
      host.appendChild(el('p', 'empty-note', emptyMessage(axis)));
    } else {
      visible.forEach(function (l) { host.appendChild(buildLook(l, data)); });
    }

    /* 렌더링이 끝나면 잡아 둔 높이를 원복한다 */
    if (holdH > 0) host.style.minHeight = prevMinH;
    if (countEl) countEl.textContent = focused ? (total + '세트 중 1') : (filteredTotal + '세트');
    updateMoreButton(axis + '-more', axis, filteredTotal, visible.length, !!focused);
    updateIndexStatus();
    updateFocusBars();
  }

  /* '더보기' — 이미 그려진 세트 카드 DOM 은 그대로 두고, 새로 열린 카드(최대 20개)만 아래에 이어 붙인다.
     (renderLooks 처럼 host.innerHTML = '' 로 지우고 다시 그리면 목록이 흔들여 보인다.)
     필터·검색·탭 전환·포커스 변경 때는 resetShown() 뒤 renderLooks 가 기존대로 전체를 다시 그린다. */
  function appendLooks(axis) {
    var host = document.getElementById(axis + '-looks');
    var countEl = document.getElementById(axis + '-count');
    var data = state.data;
    if (!host || !data) { renderLooks(axis); return; }
    var wanted = state.focusId ? findLookById(state.focusId) : null;
    if (wanted && wanted.type === axis) { renderLooks(axis); return; } /* 포커스 보기에는 '더보기' 버튼이 없다 */
    var list = looksFor(axis);
    if (window.ONFIT_RANKING) {
      list = window.ONFIT_RANKING.order(list, function (l) { return l.id; }, state.ranking, state.rankingSettings);
    }
    var filteredTotal = list.length;
    var cards = host.querySelectorAll('.look');
    var oldShown = cards.length;
    /* 지금 DOM 카드가 현재 목록의 앞부분과 같은 순서인지 확인한다 — 다르면(정렬·로테이션 슬롯 변경 등)
       전체를 다시 그려 중복·누락을 막는다. */
    var sameOrder = oldShown > 0 && oldShown <= filteredTotal;
    for (var i = 0; sameOrder && i < oldShown; i++) {
      if (cards[i].id !== 'look-' + list[i].id) sameOrder = false;
    }
    if (!sameOrder) { renderLooks(axis); return; }
    var target = Math.min(Math.max(state.shown[axis] || PAGE_SIZE, oldShown), filteredTotal);
    if (target <= oldShown) {
      updateMoreButton(axis + '-more', axis, filteredTotal, oldShown, false);
      return;
    }
    var frag = document.createDocumentFragment();
    for (var k = oldShown; k < target; k++) frag.appendChild(buildLook(list[k], data));
    host.appendChild(frag);
    if (countEl) countEl.textContent = filteredTotal + '세트';
    updateMoreButton(axis + '-more', axis, filteredTotal, target, false);
    updateIndexStatus();
    updateFocusBars();
  }

  /* ══ 생활 · 핫딜 (2026-12-20) ═══════════════════════════════════════
     data/living.json — 상품 items 37종을 탭별 categories[].itemIds 로 묶는다.
       생활: 용도 6칩(kitchen·clean·winter-laundry·pantry·body·rest) · 카드 보기 ↔ 용품 시트(표) 보기
       핫딜: 상황·감정 4칩(snack·meal·home-care·self-care) · 특가 사이트(냥박사 특가) 병행 안내
     기존 코디·뷰티(data/looks.json)는 건드리지 않고 이 블록만 따로 동작한다. */
  function livingTabDef(axis) {
    var lv = state.living;
    if (!lv || !lv.tabs) return null;
    for (var i = 0; i < lv.tabs.length; i++) if (lv.tabs[i].id === axis) return lv.tabs[i];
    return null;
  }

  function livingItemById(id) {
    var lv = state.living;
    if (!lv || !lv.items) return null;
    for (var i = 0; i < lv.items.length; i++) if (lv.items[i].id === id) return lv.items[i];
    return null;
  }

  function livingTabTotal(axis) {
    var tab = livingTabDef(axis);
    if (!tab) return 0;
    /* 핫딜은 오늘 확인된 딜만 이 탭의 목록이다(지난 날짜 상품은 세지 않는다) */
    if (axis === 'hotdeal') return hotdealBaseCards().length;
    var n = 0;
    tab.categories.forEach(function (c) { n += (c.itemIds || []).length; });
    return n;
  }

  function livingCatOf(tab, id) {
    if (!tab) return null;
    for (var i = 0; i < tab.categories.length; i++) {
      if ((tab.categories[i].itemIds || []).indexOf(id) !== -1) return tab.categories[i];
    }
    return null;
  }

  /* 상황·감정 태그는 보통 배열이지만 핫딜 상품 일부는 문자열 하나로 들어온다 — 문자열이어도 배열처럼 다룬다 */
  function livingTagList(v) { return Array.isArray(v) ? v : (v ? [v] : []); }

  /* 검색어: 상품명·짧은 이름·카테고리·키워드·상황/감정 라벨(기존 index.json terms) 어디서든 부분일치(띄어쓰기 무시) */
  function livingMatchesQuery(it, cat, query) {
    var toks = String(query || '').split(/\s+/).map(norm).filter(Boolean);
    if (!toks.length) return true;
    var sits = livingTagList(it.situation), moods = livingTagList(it.mood);
    var tags = [it.categoryId || '', cat.id || '', it.hotdealCategoryId || ''].concat(sits, moods);
    var hay = [it.name, it.short, it.category, it.hotdealCategory || '', cat.label || '', (it.keywords || []).join(' '), it.angle || '', it.note || '', it.priceNote || ''];
    /* 카테고리 공통 keywords(예: 겨울나기·빨래의 '가습기')는 그 카테고리 모든 상품에 걸리므로 쓰지 않는다 —
       검색은 상품명·짧은 이름·카테고리 이름·상품별 keywords(it.keywords)에서만 찾는다. */
    sits.concat(moods).forEach(function (k) {
      var t = termByKey(k);
      if (t) { hay.push(t.label); hay.push(t.key); (t.aliases || []).forEach(function (a) { hay.push(a); }); }
    });
    var text = norm(hay.join(' '));
    for (var i = 0; i < toks.length; i++) {
      var tok = toks[i];
      if (text.indexOf(tok) !== -1) continue;
      var ok = tokenMatch(tok, tags);
      if (ok === true) continue;
      return false;
    }
    return true;
  }

  /* 그 탭에서 지금 칩·검색에 맞는 카드 목록 — 생활·핫딜도 같은 인기·로테이션 규칙으로 정렬한다 */
  function livingCards(axis) {
    var tab = livingTabDef(axis);
    if (!tab) return [];
    var sel = state.cats[axis];
    var query = state.indexQuery;
    var out = [];
    if (axis === 'hotdeal') {
      /* 핫딜 탭은 오늘 확인된 딜만 보여 준다 — 지난 날짜의 목록은 남기지 않는다(누적 금지) */
      out = hotdealBaseCards().filter(function (c) {
        if (sel && c.cat.id !== sel) return false;
        if (query && !livingMatchesQuery(c.item, c.cat, query)) return false;
        return true;
      });
    } else {
      tab.categories.forEach(function (c) {
        if (sel && c.id !== sel) return;
        (c.itemIds || []).forEach(function (id) {
          var it = livingItemById(id);
          if (!it) return;
          if (query && !livingMatchesQuery(it, c, query)) return;
          out.push({ item: it, cat: c });
        });
      });
    }
    if (window.ONFIT_RANKING) {
      out = window.ONFIT_RANKING.order(out, function (c) { return c.item.id; }, state.ranking, state.rankingSettings);
    }
    return out;
  }

  function countLiving(axis) { return livingCards(axis).length; }

  function livingEmptyMessage(axis) {
    var kind = axis === 'living' ? '생활용품' : '핫딜 상품';
    if (state.livingFailed) return kind + '을 불러오지 못했습니다. 잠시 뒤 새로고침해 주세요.';
    if (state.indexQuery) return '“' + state.indexQuery + '” ' + kind + '은 아직 없습니다. 다른 단어로 찾아보세요.';
    var sel = state.cats[axis];
    if (sel) return '“' + categoryLabel(axis, sel) + '” ' + kind + '은 아직 없습니다. 다른 칩을 눌러 보세요.';
    return kind + '은 아직 없습니다.';
  }

  /* ══ 날짜·시간 (KST 기준) ══════════════════════════════════════════════════
     브라우저 시간대와 상관없이 한국 시간(UTC+9) 날짜·시각으로 계산한다. */
  function kstParts(ms) {
    var t = new Date((ms == null ? Date.now() : ms) + KST_MS);
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), dow: t.getUTCDay(), hh: t.getUTCHours(), mm: t.getUTCMinutes(), ss: t.getUTCSeconds() };
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function kstDateKey(ms) { var p = kstParts(ms); return p.y + '-' + pad2(p.m) + '-' + pad2(p.d); }
  function kstDayStartMs(dateKey) {
    var a = String(dateKey).split('-');
    return Date.UTC(Number(a[0]), Number(a[1]) - 1, Number(a[2])) - KST_MS;
  }
  function fmtHMS(ms) {
    var total = Math.max(0, Math.floor(ms / 1000));
    var h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
    return pad2(h) + ':' + pad2(m) + ':' + pad2(s);
  }
  function fmtHM(ms) {
    var total = Math.max(0, Math.floor(ms / 60000));
    return pad2(Math.floor(total / 60)) + ':' + pad2(total % 60);
  }
  var WEEKDAY_KO = ['일', '월', '화', '수', '목', '금', '토'];
  function kstTodayLabel(ms) {
    var p = kstParts(ms);
    return pad2(p.m) + '.' + pad2(p.d) + ' ' + WEEKDAY_KO[p.dow];
  }
  function kstTodayLong(ms) {
    var p = kstParts(ms);
    return p.y + '. ' + p.m + '. ' + p.d + '.';
  }

  /* ══ 생활 추천 순환 (2026-12-25 개편) ═══════════════════════════════════════
     · 생활 탭 categories 6칸을 하루 한 칸씩 09:00(KST)에 돌아가며 소개한다.
     · 칸마다 추천 상품 1종: data/living-picks.json 의 picks(categoryId·itemId·speaker).
       파일이 없으면 그 카테고리에서 living.json basis(판매순위 근거)가 기록된 상품 → 첫 상품 순으로 고른다.
     · 상품명·가격·이미지·링크·장단점·근거는 living.json·living-pros-cons.json 값만 그대로 쓴다.
       basis가 있으면 그 문구를 그대로, 없으면 '온핏 추천'으로 표시하고 판매순위를 단정하지 않는다. */
  function kstRotationKey(ms) { return kstDateKey((ms == null ? Date.now() : ms) - LIVING_ROT_HOUR * 3600 * 1000); }

  function livingCategories() {
    var tab = livingTabDef('living');
    return (tab && tab.categories) || [];
  }

  function livingRotation(ms) {
    var cats = livingCategories();
    if (!cats.length) return null;
    var key = kstRotationKey(ms);
    var start = (state.livingPicks && state.livingPicks.rotation && state.livingPicks.rotation.startDate) || LIVING_ROT_START;
    var days = Math.round((kstDayStartMs(key) - kstDayStartMs(start)) / 86400000);
    var n = cats.length;
    var idx = ((days % n) + n) % n;
    return { key: key, index: idx, total: n, cats: cats, todayCat: cats[idx] };
  }

  function livingSpeaker(id) {
    var sp = (state.livingPicks && state.livingPicks.speakers) || {};
    var def = AVATAR_DEFAULT[id] || AVATAR_DEFAULT.onsoon;
    var s = sp[id] || {};
    return { id: id, name: s.name || def.name, avatar: s.avatar || def.avatar };
  }
  function livingOtherSpeaker(id) { return livingSpeaker(id === 'onnam' ? 'onsoon' : 'onnam'); }
  /* 이 상품의 이야기를 쓴 화자 — living/read.js 와 같은 규칙(상품 지정 pick → 카테고리 pick → 온순이) */
  function livingSpeakerForItem(item, cat) {
    var defs = (state.livingPicks && state.livingPicks.picks) || [];
    var catId = (cat && cat.id) || item.categoryId;
    var pick = null, byCat = null, i;
    for (i = 0; i < defs.length; i++) {
      if (defs[i].itemId === item.id) { pick = defs[i]; break; }
      if (defs[i].categoryId === catId) byCat = defs[i];
    }
    pick = pick || byCat;
    return livingSpeaker((pick && pick.speaker) || 'onsoon');
  }

  function livingProsEntry(itemId) {
    var arr = (state.livingPros && state.livingPros.items) || [];
    for (var i = 0; i < arr.length; i++) if (arr[i].id === itemId) return arr[i];
    return null;
  }

  /* 카테고리 칸별 추천: data/living-picks.json → 없으면 자동(근거 있는 상품 → 첫 상품) */
  function livingPickList() {
    var cats = livingCategories();
    var defs = (state.livingPicks && state.livingPicks.picks) || null;
    var out = [];
    cats.forEach(function (cat, i) {
      var def = null;
      if (defs) {
        for (var k = 0; k < defs.length; k++) if (defs[k].categoryId === cat.id) { def = defs[k]; break; }
      }
      var item = def ? livingItemById(def.itemId) : null;
      if (!item) {
        var ids = cat.itemIds || [];
        for (var j = 0; j < ids.length; j++) {
          var it = livingItemById(ids[j]);
          if (!it) continue;
          if (it.basis) { item = it; break; }
          if (!item) item = it;
        }
      }
      if (!item) return;
      out.push({
        cat: cat,
        item: item,
        entry: livingProsEntry(item.id),
        speaker: livingSpeaker((def && def.speaker) || PICK_SPEAKERS_FALLBACK[i % PICK_SPEAKERS_FALLBACK.length])
      });
    });
    return out;
  }

  function livingBasisLabel(item) { return (item && item.basis) ? item.basis : '온핏 추천'; }
  function livingItemShort(item) { return (item && (item.short || item.name)) || ''; }
  function livingReadTitle(item) { return livingItemShort(item) + ', 좋았던 점과 아쉬운 점'; }
  function livingReadUrl(item) { return 'living/read.html?id=' + encodeURIComponent(item.id); }
  function livingReadMinutes(entry) {
    if (!entry) return 1;
    var text = (entry.pros || []).join(' ') + ' ' + (entry.cons || []).join(' ') + ' ' + (entry.forWhom || '');
    return Math.max(1, Math.round(text.length / 260));
  }
  function livingPriceText(item) {
    if (typeof item.price !== 'number' || item.price <= 0) return '가격 미확인';
    return won(item.price);
  }
  function livingPriceSub(item) {
    var parts = [];
    if (item.discount) parts.push(item.discount + '%');
    parts.push(item.checkedAt ? (item.checkedAt + ' 확인') : '확인일 없음');
    return parts.join(' · ');
  }
  function livingAvatarImg(speaker, cls, size) {
    var img = el('img', cls || 'lv-avatar');
    img.src = speaker.avatar;
    img.alt = speaker.name + ' 아바타';
    img.width = size || 24; img.height = size || 24;
    img.loading = 'lazy';
    return img;
  }

  /* ══ 핫딜 당일 전용 (2026-12-25 개편) ═══════════════════════════════════════
     · 오늘(KST) 날짜에 확인된(checkedAt 또는 dealDate = 오늘) 핫딜 상품만 '오늘의 딜'이다.
     · 지난 날짜 상품은 목록에서 내려가고 화면에는 빈 날 안내만 보인다(어제 목록 유지·누적 금지).
     · 남은 시간은 자정(24:00 KST)까지, 빈 날 카운트다운은 다음 09:00(KST)까지 남은 시간이다. */
  function isTodayHotDeal(item) {
    return !!item && (item.tabs || []).indexOf('hotdeal') !== -1 &&
      (item.dealDate || item.checkedAt) === kstDateKey();
  }
  function hotdealBaseCards() {
    var tab = livingTabDef('hotdeal');
    if (!tab) return [];
    var out = [];
    tab.categories.forEach(function (c) {
      (c.itemIds || []).forEach(function (id) {
        var it = livingItemById(id);
        if (it && isTodayHotDeal(it)) out.push({ item: it, cat: c });
      });
    });
    return out;
  }
  function msToMidnight(ms) {
    var now = ms == null ? Date.now() : ms;
    return kstDayStartMs(kstDateKey(now)) + 86400000 - now;
  }
  function nextOpenInfo(ms) {
    var now = ms == null ? Date.now() : ms;
    var open = kstDayStartMs(kstDateKey(now)) + HOTDEAL_OPEN_HOUR * 3600 * 1000;
    if (now < open) return { ms: open - now, label: '오늘 ' + pad2(HOTDEAL_OPEN_HOUR) + ':00 새 딜 오픈까지' };
    return { ms: open + 86400000 - now, label: '내일 ' + pad2(HOTDEAL_OPEN_HOUR) + ':00 새 딜 오픈까지' };
  }

  /* 사진이 없는 상품의 용도 아이콘 — 깔끔한 선(線) 아이콘 + 용도 이름. 다른 상품 사진으로 대신 채우지 않는다 */
  var LIVING_PH_ICONS = {
    kitchen: '<path d="M4 10h16v6a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-6z"/><path d="M2.5 10h19"/><path d="M9 7c0-1 1-1.4 1-2.4"/><path d="M14 7c0-1 1-1.4 1-2.4"/>',
    household: '<path d="M5 20l4-9h6l4 9z"/><path d="M9 11V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v6"/>',
    appliances: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="12" cy="12" r="3.2"/>',
    food: '<path d="M4 12h16a8 8 0 0 1-16 0z"/><path d="M9 8.5c0-1.1.9-1.2.9-2.3"/><path d="M14 8.5c0-1.1.9-1.2.9-2.3"/>',
    beauty: '<path d="M9 3h6v4l1.5 3.5V20a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-9.5L9 7z"/><path d="M8 14h8"/>',
    pet: '<circle cx="7" cy="9" r="1.6"/><circle cx="12" cy="6.5" r="1.6"/><circle cx="17" cy="9" r="1.6"/><path d="M8.5 15a3.5 3.5 0 0 1 7 0c0 2.2-1.6 3.5-3.5 3.5S8.5 17.2 8.5 15z"/>',
    clean: '<path d="M3 8h9.5a2.3 2.3 0 1 0-2.3-2.3"/><path d="M3 12h13a2.3 2.3 0 1 1-2.3 2.3"/><path d="M3 16h6.5"/>',
    'winter-laundry': '<path d="M12 3v18"/><path d="M4.2 7.5l15.6 9"/><path d="M19.8 7.5L4.2 16.5"/><path d="M10 4.5 12 6l2-1.5"/><path d="M10 19.5 12 18l2 1.5"/>',
    pantry: '<path d="M4 12h16a8 8 0 0 1-16 0z"/><path d="M9 8.5c0-1.1.9-1.2.9-2.3"/><path d="M14 8.5c0-1.1.9-1.2.9-2.3"/>',
    body: '<path d="M12 3.5c3.1 4 6 6.9 6 10.5a6 6 0 0 1-12 0c0-3.6 2.9-6.5 6-10.5z"/>',
    rest: '<path d="M3 18v-7"/><path d="M3 14h18v4"/><path d="M21 18v-4a2 2 0 0 0-2-2h-7v2"/><circle cx="7" cy="11.5" r="1.6"/>',
    default: '<path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'
  };

  function livingPlaceholder(item) {
    var key = LIVING_PH_ICONS[item.categoryId] ? item.categoryId : 'default';
    var box = el('span', 'lcard-ph');
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', (item.short || item.name) + ' — 사진 없음, ' + (item.category || '생활용품') + ' 아이콘');
    box.innerHTML = '<svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.4" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + LIVING_PH_ICONS[key] + '</svg>';
    box.appendChild(el('span', 'lcard-ph-label', item.category || '생활용품'));
    return box;
  }

  function sellerLabel(item) {
    if (item.network === 'naver') return '네이버';
    return item.seller || '쿠팡';
  }

  /* ── 상품 카드 (생활·핫딜 공용) ──
     카드 id = 생활 카드 'living-<상품>' · 핫딜 카드 'hotdeal-<상품>' → 주소창 해시로 그 카드만 열 수 있다. */
  function buildLivingCard(item, cat, axis) {
    var isHot = axis === 'hotdeal';
    /* 생활 카드: 사진·제목·빈 곳을 누르면 상품 이야기(장단점 글 living/read.html?id=)로 가고,
       이야기 화면 안에서 판매처 제휴링크로 이동한다. 카드 겉면에는 외부 상품 직행 버튼을 두지 않는다. */
    var storyHref = livingReadUrl(item);
    var detailHref = isHot ? ('p/' + encodeURIComponent(item.id) + '.html') : storyHref;
    var card = el('article', 'lcard');
    card.id = isHot ? ('hotdeal-' + item.slug) : item.id;
    card.setAttribute('data-set-id', item.id);
    if (state.itemFocus === item.id && state.itemFocusAxis === axis) card.classList.add('lcard--focus');

    var media = el('div', 'lcard-media');
    var mediaLink = el('a', 'lcard-media-link');
    mediaLink.href = detailHref;
    mediaLink.setAttribute('aria-label', (item.short || item.name) + (isHot ? ' 상세 보기' : ' 이야기 바로보기'));
    if (item.image) {
      var img = el('img');
      img.src = item.image;
      img.alt = item.name + ' 상품 사진';
      img.loading = 'lazy';
      img.width = 320; img.height = 320;
      img.addEventListener('error', function () { if (img.parentNode === mediaLink) mediaLink.replaceChild(livingPlaceholder(item), img); });
      mediaLink.appendChild(img);
    } else {
      mediaLink.appendChild(livingPlaceholder(item));
    }
    media.appendChild(mediaLink);
    var badges = el('div', 'lcard-badges');
    if (isHot) {
      badges.appendChild(el('span', 'lcard-badge lcard-badge--hot', '오늘의 특가'));
    } else if ((item.tabs || []).indexOf('hotdeal') !== -1) {
      var hb = el('a', 'lcard-badge lcard-badge--link', '핫딜에도 →');
      hb.href = '#hotdeal-' + item.slug;
      hb.setAttribute('aria-label', (item.short || item.name) + ' 핫딜 카드로 이동');
      badges.appendChild(hb);
    }
    if (badges.childNodes.length) media.appendChild(badges);
    card.appendChild(media);

    var body = el('div', 'lcard-body');
    body.appendChild(el('p', 'lcard-kicker', (cat && cat.label) || item.hotdealCategory || item.category || (isHot ? '핫딜' : '생활')));
    var titleEl = el('h3', 'lcard-title');
    var titleA = el('a', null, item.short || item.name);
    titleA.href = detailHref;
    titleEl.appendChild(titleA);
    body.appendChild(titleEl);
    if (item.short && item.name && item.name !== item.short) body.appendChild(el('p', 'lcard-name', item.name));

    var price = el('p', 'lcard-price');
    if (typeof item.price === 'number' && item.price > 0) price.appendChild(el('b', null, won(item.price)));
    else price.appendChild(el('b', null, '가격 미확인'));
    if (item.origPrice) price.appendChild(el('s', null, won(item.origPrice)));
    if (item.discount) price.appendChild(el('span', 'lcard-disc', item.discount + '%'));
    body.appendChild(price);
    if (item.priceNote) body.appendChild(el('p', 'lcard-sub', item.priceNote));

    if (!isHot) {
      /* 온순이·온남이의 이야기 — 노란색 추천 카드처럼 아바타·이름·장단점 개수·한 줄 소개를 넣는다.
         이야기 데이터가 없는 상품도 깨지지 않게 근거 라벨로 대신하고, 이야기 버튼은 그대로 연다. */
      var entry = livingProsEntry(item.id);
      var speaker = livingSpeakerForItem(item, cat);
      var story = el('div', 'lcard-story');
      var storyTop = el('div', 'lcard-story-top');
      var who = el('span', 'lcard-story-who');
      who.appendChild(livingAvatarImg(speaker, 'lv-avatar lv-avatar--sm', 16));
      who.appendChild(document.createTextNode(speaker.name + '의 글'));
      storyTop.appendChild(who);
      if (entry) storyTop.appendChild(el('span', 'lcard-story-count', '장점 ' + (entry.pros || []).length + ' · 아쉬움 ' + (entry.cons || []).length));
      story.appendChild(storyTop);
      story.appendChild(el('p', 'lcard-story-snip', entry && entry.forWhom ? entry.forWhom : livingBasisLabel(item)));
      body.appendChild(story);

      var lmeta = [sellerLabel(item) + (item.affiliate === false ? '' : ' · 제휴 링크')];
      body.appendChild(el('p', 'lcard-meta', lmeta.join(' · ')));

      var footS = el('div', 'lcard-foot lcard-foot--story');
      var cta = el('a', 'lcard-cta', '이야기 바로보기 →');
      cta.href = storyHref;
      cta.setAttribute('aria-label', (item.short || item.name) + ' 이야기 바로보기');
      footS.appendChild(cta);
      body.appendChild(footS);
    } else {
      var meta = [sellerLabel(item) + (item.affiliate === false ? '' : ' · 제휴 링크')];
      if (item.rating) meta.push('평점 ' + item.rating);
      if (item.ratingNote) meta.push(item.ratingNote);
      if (item.reviewCount) meta.push('리뷰 ' + Number(item.reviewCount).toLocaleString('ko-KR') + '개');
      if (item.checkedAt) meta.push(item.checkedAt + ' 확인');
      body.appendChild(el('p', 'lcard-meta', meta.join(' · ')));

      if (item.angle) body.appendChild(el('p', 'lcard-angle', item.angle));
      if (item.note) {
        var noteEl = el('p', 'lcard-note', item.note);
        noteEl.title = item.note;
        body.appendChild(noteEl);
      }
      if (item.imageNote) body.appendChild(el('p', 'lcard-note', item.imageNote));

      var foot = el('div', 'lcard-foot');
      var go = el('a', 'lcard-go', '상품 보러 가기 →');
      go.href = item.url;
      go.target = '_blank';
      go.rel = item.affiliate === false ? 'noopener' : 'sponsored noopener';
      go.setAttribute('aria-label', (item.short || item.name) + ' 상품 페이지로 이동 (' + sellerLabel(item) + ')');
      foot.appendChild(go);
      var perm = el('a', 'lcard-link', '이 상품 링크');
      perm.href = isHot ? ('#hotdeal-' + item.slug) : ('#' + item.id);
      perm.title = '이 상품만 열리는 주소로 이동';
      foot.appendChild(perm);
      foot.appendChild(buildCopyProductBtn(item, 'copy-btn--lcard'));
      body.appendChild(foot);
    }

    card.appendChild(body);
    /* 카드의 사진·제목 밖 빈 곳을 눌러도 상세로 간다(안쪽 링크·버튼 클릭은 그대로 살린다) */
    card.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var t = e.target;
      if (t && t.closest && t.closest('a, button')) return;
      window.location.href = detailHref;
    });
    return card;
  }

  /* ── 한 상품만 보기(딥링크) 안내 줄 ── */
  function updateItemFocusBars() {
    LIVING_AXES.forEach(function (axis) {
      var bar = document.getElementById('focus-' + axis);
      if (!bar) return;
      bar.innerHTML = '';
      bar.className = 'focus-bar';
      var item = (state.itemFocusAxis === axis && state.itemFocus) ? livingItemById(state.itemFocus) : null;
      if (item) {
        bar.hidden = false;
        var expiredDeal = (axis === 'hotdeal' && !isTodayHotDeal(item));
        bar.appendChild(el('span', 'focus-bar-label', expiredDeal ? '지난 딜' : '상품 코드'));
        bar.appendChild(el('strong', 'focus-bar-name', item.short || item.name));
        bar.appendChild(el('span', 'focus-bar-note', expiredDeal
          ? '지난 날짜에 확인된 딜입니다 · 오늘의 딜 목록에는 남아 있지 않아요'
          : (axis === 'living'
            ? '상품 코드로 연 상품입니다 · 이 탭 ' + livingTabTotal(axis) + '종 중 1종'
            : '이 상품만 보고 있습니다 · 이 탭 ' + livingTabTotal(axis) + '종')));
        var btn = el('button', 'focus-bar-btn', expiredDeal ? '오늘의 딜 보기' : (axis === 'living' ? '추천 피드 보기' : '전체 상품 보기'));
        btn.type = 'button';
        btn.addEventListener('click', exitItemFocus);
        bar.appendChild(btn);
        return;
      }
      if (state.itemFocusMissing && axis === state.axis) {
        bar.hidden = false;
        bar.className = 'focus-bar focus-bar--none';
        bar.appendChild(el('span', null, state.itemFocusMissing));
        var x = el('button', 'focus-bar-btn', '확인');
        x.type = 'button';
        x.addEventListener('click', function () { clearItemFocus(); renderLiving(axis); });
        bar.appendChild(x);
        return;
      }
      bar.hidden = true;
    });
  }

  function exitItemFocus() {
    var axis = state.itemFocusAxis || state.axis;
    clearItemFocus();
    state.cats[axis] = null;
    updateIndexPressed();
    renderLiving(axis);
    var bar = document.querySelector('.tabbar');
    var sec = document.getElementById('sec-' + axis);
    if (!sec) return;
    var top = sec.getBoundingClientRect().top + window.scrollY - ((bar ? bar.offsetHeight : 0) + 8);
    try { window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); } catch (e) { window.scrollTo(0, Math.max(0, top)); }
  }

  /* ── 생활 탭: 오늘의 추천 순환 히어로 (2026-12-25 개편) ── */
  function buildLivingFeature(pick) {
    var item = pick.item, entry = pick.entry, cat = pick.cat, speaker = pick.speaker;
    var card = el('article', 'lv-feature');
    card.setAttribute('data-set-id', 'living-best-' + cat.id + '-' + item.id);

    var media = el('div', 'lv-f-media');
    if (item.image) {
      var img = el('img');
      img.src = item.image;
      img.alt = item.name + ' 상품 사진';
      img.width = 640; img.height = 480;
      img.addEventListener('error', function () { if (img.parentNode === media) media.replaceChild(livingPlaceholder(item), img); });
      media.appendChild(img);
    } else {
      media.appendChild(livingPlaceholder(item));
    }
    media.appendChild(el('span', 'lv-f-badge', '오늘의 추천'));
    var who = el('span', 'lv-f-who');
    who.appendChild(livingAvatarImg(speaker, 'lv-avatar', 28));
    who.appendChild(el('b', null, speaker.name + '의 글'));
    media.appendChild(who);
    card.appendChild(media);

    var body = el('div', 'lv-f-body');
    var kicker = el('p', 'lv-f-kicker');
    kicker.appendChild(el('span', 'lv-f-cat', cat.label));
    kicker.appendChild(el('span', 'lv-basis', livingBasisLabel(item)));
    kicker.appendChild(el('span', 'lv-read', '읽는 데 ' + livingReadMinutes(entry) + '분'));
    body.appendChild(kicker);

    body.appendChild(el('h3', 'lv-f-title', livingReadTitle(item)));
    if (entry) {
      body.appendChild(el('p', 'lv-f-lead', (entry.pros || [])[0] || ''));
      var pts = el('ul', 'lv-f-points');
      var proText = (entry.pros || [])[1] || (entry.pros || [])[0] || '';
      var conText = (entry.cons || [])[0] || '';
      if (proText) {
        var liP = el('li', 'lv-f-point lv-f-point--pro');
        liP.appendChild(el('span', 'lv-pt-icon', '+'));
        liP.appendChild(el('span', 'lv-pt-text', proText));
        pts.appendChild(liP);
      }
      if (conText) {
        var liC = el('li', 'lv-f-point lv-f-point--con');
        liC.appendChild(el('span', 'lv-pt-icon', '−'));
        liC.appendChild(el('span', 'lv-pt-text', conText));
        pts.appendChild(liC);
      }
      if (pts.childNodes.length) body.appendChild(pts);
    } else {
      body.appendChild(el('p', 'lv-f-lead', item.name + (item.priceNote ? ' · ' + item.priceNote : '')));
    }

    var foot = el('div', 'lv-f-foot');
    var cta = el('a', 'lv-f-cta', speaker.name + '의 장단점 글 읽어보기 →');
    cta.href = livingReadUrl(item);
    cta.setAttribute('aria-label', livingItemShort(item) + ' 장단점 글 읽기');
    foot.appendChild(cta);
    var priceBox = el('div', 'lv-f-price');
    priceBox.appendChild(el('b', null, livingPriceText(item)));
    priceBox.appendChild(el('span', null, livingPriceSub(item)));
    foot.appendChild(priceBox);
    body.appendChild(foot);

    card.appendChild(body);
    return card;
  }

  function buildPickCard(pick) {
    var item = pick.item, entry = pick.entry, cat = pick.cat, speaker = pick.speaker;
    var a = el('a', 'lv-card');
    a.href = livingReadUrl(item);
    a.setAttribute('data-set-id', 'living-best-' + cat.id + '-' + item.id);
    var thumb = el('span', 'lv-c-thumb');
    if (item.image) {
      var img = el('img');
      img.src = item.image;
      img.alt = item.name + ' 상품 사진';
      img.width = 72; img.height = 72; img.loading = 'lazy';
      img.addEventListener('error', function () { if (img.parentNode === thumb) thumb.replaceChild(livingPlaceholder(item), img); });
      thumb.appendChild(img);
    } else {
      thumb.appendChild(livingPlaceholder(item));
    }
    a.appendChild(thumb);

    var body = el('span', 'lv-c-body');
    var meta = el('span', 'lv-c-meta');
    meta.appendChild(el('span', 'lv-c-cat', cat.label));
    var who = el('span', 'lv-c-who');
    who.appendChild(livingAvatarImg(speaker, 'lv-avatar lv-avatar--sm', 20));
    who.appendChild(document.createTextNode(speaker.name + '의 글'));
    meta.appendChild(who);
    if (entry) meta.appendChild(el('span', 'lv-c-count', '장점 ' + (entry.pros || []).length + ' · 아쉬움 ' + (entry.cons || []).length));
    body.appendChild(meta);
    body.appendChild(el('span', 'lv-c-title', livingReadTitle(item)));
    body.appendChild(el('span', 'lv-c-snip', entry && entry.forWhom ? entry.forWhom : livingBasisLabel(item)));
    a.appendChild(body);
    a.appendChild(el('span', 'lv-c-arrow', '→'));
    return a;
  }

  function renderLivingPicks() {
    var host = document.getElementById('living-rot');
    if (!host) return;
    host.innerHTML = '';
    if (!state.living) { host.hidden = true; return; }
    var rot = livingRotation();
    var picks = livingPickList();
    if (!rot || !picks.length) { host.hidden = true; return; }

    /* 앞세우는 칸: 카테고리 칩을 골랐으면 그 칸, 아니면 오늘 차례 칸 */
    var featCatId = state.cats.living || rot.todayCat.id;
    var featPos = 0;
    for (var i = 0; i < picks.length; i++) if (picks[i].cat.id === featCatId) { featPos = i; break; }
    var ordered = [];
    for (var k = 0; k < picks.length; k++) ordered.push(picks[(featPos + k) % picks.length]);
    var feat = ordered[0];
    var rest = ordered.slice(1);

    var head = el('div', 'lv-head');
    var headL = el('div', 'lv-head-l');
    headL.appendChild(el('p', 'lv-kicker', 'ONFIT LIVING · 오늘의 추천'));
    headL.appendChild(el('h2', 'lv-title', '생활용품 여섯 칸, 매일 하나씩'));
    head.appendChild(headL);
    head.appendChild(el('span', 'lv-date', kstTodayLabel()));
    host.appendChild(head);
    var hasAff = picks.some(function (p) { return p.item.affiliate !== false; });
    if (hasAff) host.appendChild(el('p', 'aff-line aff-line--brief aff-line--tab lv-aff', '제휴 링크 구매 시 일정액의 수수료를 제공받습니다(구매가 동일).'));

    host.appendChild(buildLivingFeature(feat));

    var moreHead = el('div', 'lv-more-head');
    moreHead.appendChild(el('h3', null, '이어서 읽는 오늘의 추천'));
    moreHead.appendChild(el('span', null, '오늘 ' + picks.length + '편 중'));
    host.appendChild(moreHead);

    var list = el('div', 'lv-list');
    var visibleRest = state.picksExpanded ? rest : rest.slice(0, 3);
    visibleRest.forEach(function (p) { list.appendChild(buildPickCard(p)); });
    host.appendChild(list);

    var foot = el('div', 'lv-foot');
    var allBtn = el('button', 'lv-all-btn', state.picksExpanded ? '오늘의 추천 접기 ↑' : ('오늘의 추천 ' + picks.length + '편 모두 보기 →'));
    allBtn.type = 'button';
    allBtn.setAttribute('aria-expanded', state.picksExpanded ? 'true' : 'false');
    allBtn.addEventListener('click', function () { state.picksExpanded = !state.picksExpanded; renderLivingPicks(); });
    foot.appendChild(allBtn);
    var nextCat = rot.cats[(rot.index + 1) % rot.total];
    foot.appendChild(el('span', 'lv-next', '내일은 ' + nextCat.label + ' 차례 · 매일 09:00'));
    host.appendChild(foot);

    host.appendChild(el('p', 'lv-ai-note', '상품 사진은 판매처가 제공한 실제 상품 이미지입니다.'));
    host.hidden = false;
  }

  /* ── 핫딜 탭: 오늘의 딜 (당일 확인 상품만 · 2026-12-25 개편) ── */
  function buildDealCard(item, cat) {
    var card = el('article', 'deal-card');
    card.id = 'hotdeal-' + item.slug;
    card.setAttribute('data-set-id', item.id);
    if (state.itemFocus === item.id && state.itemFocusAxis === 'hotdeal') card.classList.add('lcard--focus');

    var media = el('div', 'deal-card-media');
    if (item.image) {
      var img = el('img');
      img.src = item.image;
      img.alt = item.name + ' 상품 사진';
      img.loading = 'lazy';
      img.width = 144; img.height = 144;
      img.addEventListener('error', function () { if (img.parentNode === media) media.replaceChild(livingPlaceholder(item), img); });
      media.appendChild(img);
    } else {
      media.appendChild(livingPlaceholder(item));
    }
    card.appendChild(media);

    var body = el('div', 'deal-card-body');
    var top = el('div', 'deal-card-top');
    top.appendChild(el('span', 'deal-cat', (cat && cat.label) || item.hotdealCategory || '오늘의 딜'));
    top.appendChild(el('span', 'deal-tag', '오늘만'));
    var remain = el('span', 'deal-remain js-deal-remain', 'D-0 · --:-- 남음');
    remain.title = '오늘 자정(24:00)에 내려가요';
    top.appendChild(remain);
    body.appendChild(top);

    body.appendChild(el('h3', 'deal-title', item.short || item.name));
    if (item.short && item.name && item.name !== item.short) body.appendChild(el('p', 'deal-name', item.name));

    var price = el('p', 'deal-price');
    if (typeof item.price === 'number' && item.price > 0) price.appendChild(el('b', null, won(item.price)));
    else price.appendChild(el('b', null, '가격 미확인'));
    if (item.discount) price.appendChild(el('span', 'deal-disc', item.discount + '%'));
    if (item.origPrice) price.appendChild(el('s', null, won(item.origPrice)));
    body.appendChild(price);

    var sub = [item.category || '', '오늘 올라옴', '자정에 내려가요'];
    body.appendChild(el('p', 'deal-sub', sub.filter(Boolean).join(' · ')));
    if (item.priceNote) body.appendChild(el('p', 'deal-sub', item.priceNote));

    var meta = [sellerLabel(item) + (item.affiliate === false ? '' : ' · 제휴 링크')];
    if (item.rating) meta.push('평점 ' + item.rating);
    if (item.reviewCount) meta.push('리뷰 ' + Number(item.reviewCount).toLocaleString('ko-KR') + '개');
    if (item.checkedAt) meta.push(item.checkedAt + ' 확인');
    body.appendChild(el('p', 'deal-meta', meta.join(' · ')));

    var foot = el('div', 'deal-foot');
    var go = el('a', 'deal-go', '상품 보러 가기 →');
    go.href = item.url;
    go.target = '_blank';
    go.rel = item.affiliate === false ? 'noopener' : 'sponsored noopener';
    go.setAttribute('aria-label', livingItemShort(item) + ' 상품 페이지로 이동 (' + sellerLabel(item) + ')');
    foot.appendChild(go);
    var perm = el('a', 'deal-link', '이 상품 링크');
    perm.href = '#hotdeal-' + item.slug;
    foot.appendChild(perm);
    foot.appendChild(buildCopyProductBtn(item, 'copy-btn--deal'));
    body.appendChild(foot);

    card.appendChild(body);
    return card;
  }

  /* 딥링크(#hotdeal-<상품>)로 지난 날짜 딜을 열었을 때: 오늘 목록에 남기지 않았음을 밝히고
     생활 탭의 같은 상품 카드로 안내한다(지난 딜을 오늘의 딜처럼 보여 주지 않는다). */
  function buildExpiredDealCard(item) {
    var card = el('article', 'deal-card deal-card--expired deal-card--focus');
    card.id = 'hotdeal-' + item.slug;
    card.setAttribute('data-set-id', item.id);
    var media = el('div', 'deal-card-media');
    if (item.image) {
      var img = el('img');
      img.src = item.image;
      img.alt = item.name + ' 상품 사진';
      img.width = 144; img.height = 144;
      img.addEventListener('error', function () { if (img.parentNode === media) media.replaceChild(livingPlaceholder(item), img); });
      media.appendChild(img);
    } else {
      media.appendChild(livingPlaceholder(item));
    }
    card.appendChild(media);

    var body = el('div', 'deal-card-body');
    var top = el('div', 'deal-card-top');
    top.appendChild(el('span', 'deal-cat', item.hotdealCategory || item.category || '핫딜'));
    top.appendChild(el('span', 'deal-tag deal-tag--expired', '지난 딜'));
    top.appendChild(el('span', 'deal-remain deal-remain--expired', (item.checkedAt || '확인일 없음') + ' 확인'));
    body.appendChild(top);
    body.appendChild(el('h3', 'deal-title', item.short || item.name));
    if (item.short && item.name && item.name !== item.short) body.appendChild(el('p', 'deal-name', item.name));
    var price = el('p', 'deal-price');
    price.appendChild(el('b', null, livingPriceText(item)));
    if (item.discount) price.appendChild(el('span', 'deal-disc', item.discount + '%'));
    if (item.origPrice) price.appendChild(el('s', null, won(item.origPrice)));
    body.appendChild(price);
    body.appendChild(el('p', 'deal-sub', '이 딜은 오늘 목록에서 내려갔어요. 지난 날짜에 확인된 가격이라 지금과 다를 수 있습니다.'));

    var foot = el('div', 'deal-foot');
    var go = el('a', 'deal-go', '상품 보러 가기 →');
    go.href = item.url;
    go.target = '_blank';
    go.rel = item.affiliate === false ? 'noopener' : 'sponsored noopener';
    foot.appendChild(go);
    var toLiving = el('a', 'deal-link', '생활 탭에서 보기 →');
    toLiving.href = '#' + item.id;
    foot.appendChild(toLiving);
    body.appendChild(foot);
    card.appendChild(body);
    return card;
  }

  function renderHotdealChrome() {
    var now = Date.now();
    var p = kstParts(now);
    var datechip = document.getElementById('hotdeal-datechip');
    if (datechip) datechip.textContent = '오늘 ' + kstTodayLabel(now);
    var cm = document.getElementById('deal-cal-month'); if (cm) cm.textContent = p.m + '월';
    var cd = document.getElementById('deal-cal-day'); if (cd) cd.textContent = String(p.d);
    var cw = document.getElementById('deal-cal-weekday'); if (cw) cw.textContent = WEEKDAY_KO[p.dow];
    var allToday = state.living ? hotdealBaseCards().length : 0;
    var ref = document.getElementById('deal-refresh-label');
    if (ref) ref.textContent = (allToday > 0 ? '오늘 ' : '매일 ') + pad2(HOTDEAL_OPEN_HOUR) + ':00 갱신 · 자정 자동 종료';
    var todayEl = document.getElementById('deal-today-count'); if (todayEl) todayEl.textContent = String(allToday);
    var tail = document.getElementById('deal-count-tail');
    if (tail) tail.textContent = allToday > 0 ? ' · 어제 딜 0개' : ' · 모두 마감';
    var site = state.living && state.living.dealsSite;
    ['deal-past-link', 'deal-past-link2'].forEach(function (id) {
      var a = document.getElementById(id);
      if (!a || !site || !site.url) return;
      a.href = site.url;
      if (id === 'deal-past-link2') a.textContent = (site.label || '냥박사 특가') + ' →';
    });
    updateHotdealCountdowns(now);
  }

  function updateHotdealCountdowns(now) {
    now = now == null ? Date.now() : now;
    var mid = msToMidnight(now);
    var cd = document.getElementById('deal-countdown');
    if (cd) cd.textContent = fmtHMS(mid);
    var next = nextOpenInfo(now);
    var nl = document.getElementById('deal-next-label'); if (nl) nl.textContent = next.label;
    var nc = document.getElementById('deal-next-count'); if (nc) nc.textContent = fmtHMS(next.ms);
    var rem = document.querySelectorAll('.js-deal-remain');
    for (var i = 0; i < rem.length; i++) rem[i].textContent = 'D-0 · ' + fmtHM(mid) + ' 남음';
  }

  function fillDealEmpty() {
    var body = document.getElementById('deal-empty-body');
    if (body) {
      body.textContent = '오늘 올라온 딜이 아직 없어요. 지난 날짜에 확인된 딜은 목록에 남기지 않습니다. 다음 09:00에 새 딜만 다시 올라와요.';
    }
    updateHotdealCountdowns();
  }

  function renderHotdeal() {
    var sec = document.getElementById('sec-hotdeal');
    if (sec && sec.hidden) return; /* 숨은 탭은 열 때 showTab→renderLiving 이 그린다 (이미지 선요청 방지) */
    var host = document.getElementById('hotdeal-looks');
    if (!host) return;
    var countEl = document.getElementById('hotdeal-count');
    var tab = livingTabDef('hotdeal');
    var affEl = document.getElementById('hotdeal-aff');
    var emptyEl = document.getElementById('deal-empty');
    var expEl = document.getElementById('deal-expired');
    var noteEl = document.getElementById('deal-note');
    renderHotdealChrome();
    if (expEl) { expEl.hidden = true; expEl.innerHTML = ''; }
    if (!state.living) {
      host.hidden = false; host.className = 'deal-list'; host.innerHTML = '';
      if (emptyEl) emptyEl.hidden = true;
      if (affEl) affEl.hidden = true;
      if (noteEl) noteEl.hidden = true;
      if (countEl) countEl.textContent = state.livingFailed ? '0개' : '불러오는 중';
      updateMoreButton('hotdeal-more', null, 0, 0, true);
      updateItemFocusBars();
      return;
    }
    var allToday = hotdealBaseCards();
    var focused = (state.itemFocusAxis === 'hotdeal' && state.itemFocus) ? livingItemById(state.itemFocus) : null;

    /* 지난 날짜 딜 딥링크: 오늘의 딜 목록 대신 지난 딜 안내 카드 하나만 보여 준다 */
    if (focused && !isTodayHotDeal(focused)) {
      host.hidden = true; host.innerHTML = '';
      if (emptyEl) emptyEl.hidden = true;
      if (expEl) { expEl.hidden = false; expEl.appendChild(buildExpiredDealCard(focused)); }
      if (affEl) affEl.hidden = !(focused.affiliate !== false);
      if (noteEl) noteEl.hidden = allToday.length === 0;
      if (countEl) countEl.textContent = '오늘 딜 ' + allToday.length + '개 · 지난 딜 1개 보는 중';
      updateMoreButton('hotdeal-more', null, 0, 0, true);
      updateIndexStatus();
      updateItemFocusBars();
      return;
    }

    var cards = focused
      ? [{ item: focused, cat: livingCatOf(tab, focused.id) || { id: focused.categoryId, label: focused.hotdealCategory || focused.category } }]
      : livingCards('hotdeal');
    if (affEl) affEl.hidden = !cards.some(function (c) { return c.item && c.item.affiliate !== false; });

    if (!allToday.length && !focused) {
      /* 오늘 확인된 딜이 없으면 지난 목록 대신 빈 날 안내 */
      host.hidden = true; host.innerHTML = '';
      if (emptyEl) { emptyEl.hidden = false; fillDealEmpty(); }
      if (noteEl) noteEl.hidden = true;
    } else if (!cards.length) {
      host.hidden = false; host.className = 'deal-list'; host.innerHTML = '';
      host.appendChild(el('p', 'empty-note', livingEmptyMessage('hotdeal')));
      if (emptyEl) emptyEl.hidden = true;
      if (noteEl) noteEl.hidden = false;
    } else {
      if (emptyEl) emptyEl.hidden = true;
      if (noteEl) noteEl.hidden = false;
      host.hidden = false; host.className = 'deal-list'; host.innerHTML = '';
      cards.forEach(function (c) { host.appendChild(buildDealCard(c.item, c.cat)); });
      updateHotdealCountdowns();
    }

    if (countEl) {
      if (!allToday.length) countEl.textContent = '오늘 확인된 딜 0개';
      else if (focused) countEl.textContent = '오늘 딜 ' + allToday.length + '개 중 1개 보는 중';
      else if (cards.length !== allToday.length) countEl.textContent = '오늘 딜 ' + allToday.length + '개 중 ' + cards.length + '개 보기 · 카테고리 칩으로 좁혀 볼 수 있어요';
      else countEl.textContent = '오늘 딜 ' + allToday.length + '개 · 카테고리 칩으로 좁혀 볼 수 있어요';
    }
    updateMoreButton('hotdeal-more', null, 0, 0, true);
    updateIndexStatus();
    updateItemFocusBars();
  }

  /* ── 생활 탭 (2026-12-25 2차 정리 · 전체 칩 추가) ──
     평소에는 #living-rot(오늘의 추천 피드) 아래에 생활 39종 카드 그리드(#living-search)를 함께 보여 준다.
     칩 줄의 '전체'(기본)는 39종 전체, 카테고리 칩을 고르면 그 카테고리 상품만 그리드에 남는다.
     상단 검색어(state.indexQuery)가 있거나 ?item= 상품 코드로 한 상품만 볼 때는 피드와 그리드 제목을 숨기고
     #living-search 에 결과 목록만 보여 준다(검색어를 지우면 다시 전체 피드로). */
  function renderLiving(axis) {
    if (axis === 'hotdeal') { renderHotdeal(); return; }
    var sec = document.getElementById('sec-' + axis);
    if (sec && sec.hidden) return; /* 숨은 탭은 열 때 showTab→renderLiving 이 그린다 (이미지 선요청 방지) */
    var host = document.getElementById('living-search');
    var rotHost = document.getElementById('living-rot');
    var affEl = document.getElementById('living-aff');
    var headEl = document.getElementById('living-all-head');
    var headTitle = document.getElementById('living-all-title');
    var headNote = document.getElementById('living-all-note');
    if (!state.living) {
      if (rotHost) { rotHost.hidden = true; rotHost.innerHTML = ''; }
      if (headEl) headEl.hidden = true;
      if (host) {
        host.hidden = false;
        host.className = 'living-grid living-search-results';
        host.innerHTML = '';
        host.appendChild(el('p', 'empty-note', livingEmptyMessage(axis)));
      }
      if (affEl) affEl.hidden = true;
      updateItemFocusBars();
      return;
    }
    var tab = livingTabDef(axis);
    var focused = (state.itemFocusAxis === axis && state.itemFocus) ? livingItemById(state.itemFocus) : null;
    var showResults = !!focused || !!state.indexQuery;
    if (rotHost) {
      if (!showResults) { renderLivingPicks(); rotHost.hidden = false; }
      else { rotHost.hidden = true; }
    }
    if (!host) { updateIndexStatus(); updateItemFocusBars(); return; }
    var cards;
    if (focused) {
      var fcat = livingCatOf(tab, focused.id) || { id: focused.categoryId, label: focused.category };
      cards = [{ item: focused, cat: fcat }];
    } else {
      cards = livingCards(axis);
    }
    host.hidden = false;
    host.className = 'living-grid living-search-results' + (focused ? ' living-grid--single' : '');
    host.innerHTML = '';
    if (!cards.length) host.appendChild(el('p', 'empty-note', livingEmptyMessage(axis)));
    else cards.forEach(function (c) { host.appendChild(buildLivingCard(c.item, c.cat, axis)); });
    /* 그리드 제목: 전체면 '생활 39종 전체', 카테고리 칩을 골랐으면 '생활가전 25종'. 검색·한 상품 보기 중에는 숨긴다 */
    if (headEl) {
      if (showResults) {
        headEl.hidden = true;
      } else {
        var sel = state.cats[axis];
        if (headTitle) headTitle.textContent = sel ? (categoryLabel(axis, sel) + ' ' + cards.length + '종') : ('생활 ' + cards.length + '종 전체');
        var pc = state.living.priceCheckedAt || state.living.updated || '';
        if (headNote) headNote.textContent = pc ? ('가격 ' + pc + ' 확인') : '';
        headEl.hidden = false;
      }
    }
    /* 제휴 고지 한 줄: 피드를 보는 중에는 피드 안의 같은 고지(.lv-aff)가 맡고,
       검색·한 상품 보기로 피드를 숨겼을 때만 결과 카드 위 구역에 이 줄을 보인다. */
    if (affEl) affEl.hidden = !showResults || !cards.some(function (c) { return c.item && c.item.affiliate !== false; });
    updateIndexStatus();
    updateItemFocusBars();
  }

  function loadLiving() {
    var pLiving = fetch('data/living.json', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
    /* 장단점 글(읽는 글)·카테고리 추천표는 보조 데이터 — 못 불러와도 상품 카드·목록은 그대로 동작한다 */
    var pPros = fetch('data/living-pros-cons.json', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .catch(function () { return null; });
    var pPicks = fetch('data/living-picks.json', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .catch(function () { return null; });
    Promise.all([pLiving, pPros, pPicks])
      .then(function (res) {
        state.living = res[0];
        state.livingPros = res[1];
        state.livingPicks = res[2];
        state.livingFailed = false;
        state.clockDayKey = kstDateKey();
        state.clockRotKey = kstRotationKey();
        if (state.axis === 'living' || state.axis === 'hotdeal') renderIndexTerms();
        renderLiving('living');
        renderLiving('hotdeal');
        updateIndexStatus();
        var req = itemDeepLink();
        var pWant = productDeepLinkId();
        if (!req && pWant && (livingItemById(pWant) || pWant.indexOf('living-') === 0)) {
          var pItem = livingItemById(pWant);
          var pAxis = (pItem && (pItem.tabs || []).indexOf('living') === -1) ? 'hotdeal' : 'living';
          req = { axis: pAxis, id: pWant };
        }
        if (req) applyItemDeepLink(req);
      })
      .catch(function () {
        state.livingFailed = true;
        renderLiving('living');
        renderLiving('hotdeal');
      });
  }

  /* 1초 시계: 핫딜 남은 시간·다음 오픈 카운트다운을 갱신하고, 자정(날짜 변경)·09:00(생활 순환 변경)이
     지나면 그 탭을 다시 그린다. */
  function startClock() {
    if (state.clockTimer) return;
    state.clockDayKey = kstDateKey();
    state.clockRotKey = kstRotationKey();
    state.clockTimer = setInterval(function () {
      var now = Date.now();
      updateHotdealCountdowns(now);
      var dk = kstDateKey(now);
      if (dk !== state.clockDayKey) {
        state.clockDayKey = dk;
        if (state.living && (state.axis === 'living' || state.axis === 'hotdeal')) {
          renderIndexTerms();
          renderLiving(state.axis);
        }
      }
      var rk = kstRotationKey(now);
      if (rk !== state.clockRotKey) {
        state.clockRotKey = rk;
        if (state.living && state.axis === 'living') {
          renderIndexTerms();
          renderLiving('living');
        }
      }
    }, 1000);
  }

  /* ── 생활·핫딜 상품 코드(딥링크) ─────────────────────────────────
     블로그·유튜브에서 그 상품으로 바로 열기:
       #living-<상품>   예) #living-scrubber · #living-humidifier   → 생활 탭 · 그 용도 칩 · 그 카드만
       #hotdeal-<상품>  예) #hotdeal-margaret                     → 핫딜 탭 · 그 상황 칩 · 그 카드만
       ?item=<상품id>   예) ?item=living-scrubber                 → 생활 탭 카드
       ?living=<상품> · ?hotdeal=<상품> · #item-<상품> 도 같다. */
  function livingIdFrom(v) {
    v = String(v || '').trim();
    if (v.indexOf('item-') === 0) v = v.slice(5);
    /* 핫딜 상품 id는 'hotdeal-' 접두를 쓴다(생활 상품과 구분) */
    if (v.indexOf('hotdeal-') === 0) return v.replace(/^(hotdeal-)+/, 'hotdeal-');
    if (v.indexOf('living-') !== 0) v = 'living-' + v;
    return v;
  }

  /* #hotdeal-<slug> · ?hotdeal=<slug> — 핫딜 상품 id는 'hotdeal-<slug>' */
  function hotdealIdFrom(v) {
    v = String(v || '').trim();
    if (v.indexOf('item-') === 0) v = v.slice(5);
    v = v.replace(/^(hotdeal-)+/, 'hotdeal-');
    if (v.indexOf('hotdeal-') !== 0) v = 'hotdeal-' + v;
    return v;
  }

  function itemDeepLink() {
    var q = String(window.location.search || '').replace(/^\?/, '');
    var params = {};
    q.split('&').forEach(function (pair) {
      if (!pair) return;
      var kv = pair.split('=');
      params[decodePart(kv[0]).toLowerCase()] = decodePart(kv.slice(1).join('=')).trim();
    });
    if (params.hotdeal) return { axis: 'hotdeal', id: hotdealIdFrom(params.hotdeal) };
    if (params.living) return { axis: 'living', id: livingIdFrom(params.living) };
    if (params.item) return { axis: null, id: livingIdFrom(params.item) };
    var h = String(window.location.hash || '').replace(/^#/, '').trim();
    if (!h) return null;
    h = decodePart(h);
    if (h.indexOf('hotdeal-') === 0) return { axis: 'hotdeal', id: hotdealIdFrom(h) };
    if (h.indexOf('item-living-') === 0) return { axis: null, id: h.slice('item-'.length) };
    if (h.indexOf('item-') === 0) return { axis: null, id: livingIdFrom(h.slice('item-'.length)) };
    if (h.indexOf('living-') === 0) return { axis: 'living', id: h };
    return null;
  }

  function stripItemLink() {
    if (!window.history || !window.history.replaceState) return;
    var hash = String(window.location.hash || '');
    if (/^#(living-|hotdeal-|item-)/.test(hash)) hash = '';
    var params = String(window.location.search || '').replace(/^\?/, '').split('&').filter(function (pair) {
      if (!pair) return false;
      var k = decodePart(pair.split('=')[0]).toLowerCase();
      return ['item', 'living', 'hotdeal', 'p'].indexOf(k) === -1;
    });
    var url = window.location.pathname + (params.length ? '?' + params.join('&') : '') + hash;
    try { window.history.replaceState(null, '', url); } catch (e) { /* 주소를 못 바꿔도 화면은 그대로 */ }
  }

  function clearItemFocus() {
    if (!state.itemFocus && !state.itemFocusMissing) return false;
    var axis = state.itemFocusAxis;
    state.itemFocus = null;
    state.itemFocusAxis = null;
    state.itemFocusMissing = '';
    /* 딥링크가 걸어 둔 그 상품의 카테고리 칩도 함께 푼다 — 포커스를 풀면 그 탭 전체가 보인다 */
    if (axis && state.cats[axis]) { state.cats[axis] = null; updateIndexPressed(); }
    stripItemLink();
    return true;
  }

  function scrollToItemFocus(axis) {
    var host = document.getElementById(axis === 'living' ? 'living-search' : axis + '-looks');
    var card = host ? host.querySelector('.lcard--focus') : null;
    if (!card) {
      var expHost = document.getElementById('deal-expired');
      card = (expHost && !expHost.hidden) ? expHost.querySelector('.deal-card--focus') : null;
    }
    var bar = document.getElementById('focus-' + axis);
    var node = (bar && !bar.hidden) ? bar : card;
    if (!node) return;
    var tb = document.querySelector('.tabbar');
    var top = node.getBoundingClientRect().top + window.scrollY - ((tb ? tb.offsetHeight : 0) + 8);
    try { window.scrollTo({ top: Math.max(0, top), behavior: 'instant' }); }
    catch (e) { window.scrollTo(0, Math.max(0, top)); }
  }

  function applyItemDeepLink(req, opts) {
    if (!req || !req.id) return false;
    var item = livingItemById(req.id);
    if (!item) {
      state.itemFocus = null;
      state.itemFocusAxis = null;
      state.productFocus = null;
      state.itemFocusMissing = '‘' + req.id + '’ 상품을 찾을 수 없어 전체 목록을 보여 드립니다.';
      /* 이 탭으로 토기고 그 탭 안내 줄에 “상품을 찾을 수 없다”를 띄운다 */
      showTab(req.axis === 'hotdeal' ? 'hotdeal' : 'living', { keepFocus: true, noScroll: true });
      renderLiving(state.axis);
      return false;
    }
    var axis = req.axis;
    if (axis === 'hotdeal' && (item.tabs || []).indexOf('hotdeal') === -1) axis = 'living';
    if (!axis) axis = ((item.tabs || []).indexOf('living') === -1 && (item.tabs || []).indexOf('hotdeal') !== -1) ? 'hotdeal' : 'living';
    state.itemFocus = item.id;
    state.itemFocusAxis = axis;
    state.itemFocusMissing = '';
    state.productFocus = null;
    var tab = livingTabDef(axis);
    var cat = livingCatOf(tab, item.id);
    state.cats[axis] = cat ? cat.id : null;
    showTab(axis, { keepFocus: true, noScroll: true });
    renderLiving(axis);
    if (!(opts && opts.noScroll)) {
      setTimeout(function () { scrollToItemFocus(axis); }, 60);
    }
    return true;
  }

  /* ── 탭: 데이터와 무관하게 항상 동작 ── */
  function showTab(axis, opts) {
    opts = opts || {};
    if (TAB_ORDER.indexOf(axis) === -1) axis = 'style';
    /* 탭을 직접 누르면 세트 코드 포커스는 풀린다(그 탭 세트를 모두 본다) */
    if (state.focusId && !opts.keepFocus) { clearFocus(); state.focusMissing = ''; }
    if (state.itemFocus && !opts.keepFocus) clearItemFocus();
    /* 탭을 바꾸면 그 탭의 '더보기' 노출 개수를 20개로 되돌린다 */
    resetShown(axis);
    state.axis = axis;
    var tabs = document.querySelectorAll('.tab');
    Array.prototype.forEach.call(tabs, function (t) {
      var on = t.getAttribute('data-tab') === axis;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    TAB_ORDER.forEach(function (a) {
      var sec = document.getElementById('sec-' + a);
      if (sec) sec.hidden = axis !== a;
    });
    /* 히어로(모델 컷)와 상단 제휴 고지 줄은 코디·뷰티 탭 전용 — 생활·핫딜 탭에서는 통째로 숨긴다 */
    var isLivingTab = LIVING_AXES.indexOf(axis) !== -1;
    var heroEl = document.getElementById('hero');
    var soloLook = state.focusId ? lookByIdRaw(state.focusId) : null;
    if (heroEl) heroEl.hidden = isLivingTab || !!(soloLook && soloLook.solo);
    var affNote = document.querySelector('.aff-bar');
    if (affNote) affNote.hidden = isLivingTab;
    /* 성별 칩은 코디 탭에서만 — 뷰티 세트에는 성별 구분이 없다 */
    var genderChips = document.getElementById('gender-chips');
    if (genderChips) genderChips.hidden = axis !== 'style';
    /* 상단 칩은 지금 탭의 통합 카테고리로 바뀐다(코디 5개 ↔ 뷰티 6개 ↔ 생활 6개 ↔ 핫딜 4개) */
    renderIndexTerms();
    updateIndexStatus();
    if (isLivingTab) {
      renderLiving(axis);
    } else {
      setHero(axis);
      renderLooks(axis);
    }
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
        var i = TAB_ORDER.indexOf(tab.getAttribute('data-tab'));
        if (i === -1) i = 0;
        var next = TAB_ORDER[(i + (e.key === 'ArrowRight' ? 1 : TAB_ORDER.length - 1)) % TAB_ORDER.length];
        showTab(next);
        var target = document.querySelector('.tab[data-tab="' + next + '"]');
        if (target) target.focus();
      });
    });
  }

  /* ── 「이 상품 링크 복사」 — data-copy-link 속성의 주소(http://onfit.kro.kr/p/<상품ID>.html)를 복사한다.
        지금 그려진 카드·나중에 그려지는 카드 모두 이벤트 위임 하나로 받는다. ── */
  function copyToast(msg) {
    var t = document.getElementById('copy-toast');
    if (!t) {
      t = el('div', 'share-toast');
      t.id = 'copy-toast';
      t.setAttribute('role', 'status');
      t.setAttribute('aria-live', 'polite');
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.hidden = false;
    if (t._timer) clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.hidden = true; }, 1800);
  }

  function legacyCopyText(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.left = '0';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function bindCopyButtons() {
    document.addEventListener('click', function (e) {
      var t = e.target;
      var btn = (t && t.closest) ? t.closest('[data-copy-link]') : null;
      if (!btn) return;
      e.preventDefault();
      var url = btn.getAttribute('data-copy-link') || '';
      if (!url) return;
      var label = btn.textContent;
      function done() {
        btn.textContent = '복사됨 ✓';
        copyToast('상품 링크를 복사했습니다');
        setTimeout(function () { btn.textContent = label; }, 1600);
      }
      function fail() {
        if (legacyCopyText(url)) { done(); return; }
        copyToast('주소를 직접 복사해 주세요: ' + url);
      }
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try { navigator.clipboard.writeText(url).then(done, fail); }
        catch (err) { fail(); }
      } else {
        fail();
      }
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
      var id = href.slice(6);
      var card = document.getElementById(href.slice(1));
      /* '더보기'로 아직 안 열린 세트면 그 세트가 나올 때까지 목록을 20개 단위로 펼친다 */
      if (!card && expandToLook(id)) card = document.getElementById(href.slice(1));
      if (!card) return;
      e.preventDefault();
      recordRecentLook(id);
      if (window.ONFIT_HERO_ROTATE) window.ONFIT_HERO_ROTATE.clicked();
      var tb = document.querySelector('.tabbar');
      var top = card.getBoundingClientRect().top + window.scrollY - ((tb ? tb.offsetHeight : 0) + 8);
      try { window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); }
      catch (err) { window.scrollTo(0, Math.max(0, top)); }
    });
  }

  /* 그 세트가 현재 목록(필터·정렬 반영)에 있으면 보일 때까지 20개 단위로 펼친다 */
  function expandToLook(id) {
    var look = findLookById(id);
    if (!look || (look.type !== 'style' && look.type !== 'beauty')) return false;
    var axis = look.type;
    var list = looksFor(axis);
    if (window.ONFIT_RANKING) list = window.ONFIT_RANKING.order(list, function (l) { return l.id; }, state.ranking, state.rankingSettings);
    var idx = -1;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) { idx = i; break; }
    if (idx === -1) return false;
    var need = Math.ceil((idx + 1) / PAGE_SIZE) * PAGE_SIZE;
    if (need > (state.shown[axis] || PAGE_SIZE)) {
      state.shown[axis] = need;
      renderLooks(axis);
    }
    return !!document.getElementById('look-' + id);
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
        if (chip.hasAttribute('data-gender')) {
          state.styleGender = chip.getAttribute('data-gender'); updateIndexPressed(); resetShown('style'); setHero(state.axis); renderLooks('style');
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
        resetShown();
        renderLooks('style');
        renderLooks('beauty');
        loadData();
      });
      host.appendChild(btn);
    }
    renderLooks('style');
    renderLooks('beauty');
  }

  function loadRanking() {
    var R = window.ONFIT_RANKING, A = window.ONFIT_ANALYTICS;
    if (!R) { state.rankingReady = true; return Promise.resolve(); }
    var pSettings = R.loadSettings();
    var pRows = (A && A.fetchRanking) ? A.fetchRanking(30).catch(function () { return {}; }) : Promise.resolve({});
    return Promise.all([pSettings, pRows]).then(function (res) {
      state.rankingSettings = res[0] || R.normalize({});
      state.ranking = res[1] || {};
      state.rankingReady = true;
      /* 히어로 로테이션 가중치(pickWeighted)에 Supabase 집계(public_set_ranking)+순위 설정을 넘긴다 */
      if (window.ONFIT_HERO_ROTATE && window.ONFIT_HERO_ROTATE.setRanking) window.ONFIT_HERO_ROTATE.setRanking(state.ranking, state.rankingSettings);
    }).catch(function () {
      state.rankingSettings = R.normalize({});
      state.ranking = {};
      state.rankingReady = true;
      if (window.ONFIT_HERO_ROTATE && window.ONFIT_HERO_ROTATE.setRanking) window.ONFIT_HERO_ROTATE.setRanking(state.ranking, state.rankingSettings);
    });
  }

  function loadData() {
    var pRank = loadRanking();
    pRank.then(function () {
      /* 순위 집계가 첫 렌더보다 늦게 오면 지금 목록을 한 번 다시 그린다 */
      if (!state.data) return;
      /* 순위(정렬)가 바뀌었으니 '더보기' 노출 개수를 20개로 되돌린다 */
      resetShown();
      renderLooks('style'); renderLooks('beauty'); renderLiving('living'); renderLiving('hotdeal');
    });
    fetch('data/looks.json', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) {
        /* 관리자 편집 반영(assets/edits.js): Supabase 또는 이 브라우저의 수정값을 데이터 위에 덮어쓴다.
           편집을 불러오지 못하거나 늦어도 1.5초 뒤에는 원본 그대로 그린다. */
        var editsP = (window.ONFIT_EDITS && window.ONFIT_EDITS.ready)
          ? Promise.race([window.ONFIT_EDITS.ready, new Promise(function (res) { setTimeout(function () { res(null); }, 1500); })])
          : Promise.resolve(null);
        var rankWait = Promise.race([pRank, new Promise(function (res) { setTimeout(res, 1200); })]);
        return Promise.all([editsP, rankWait]).then(function (res) {
          var edits = res[0];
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
        renderPosts(data);
        renderLooks('style');
        renderLooks('beauty');
        renderRecent();
        /* 세트·상품 코드로 들어왔으면 그 세트를 먼저 연다 — 열기 전에 로테이션 히어로를 그려 노출을 세지 않는다 */
        var wanted = deepLinkId();
        var pWanted = productDeepLinkId();
        if (!wanted && !pWanted) setHero(state.axis);
        /* 세트 코드(?set=<id> 등)가 있으면 데이터가 온 지금 그 세트로 바로 연다 */
        if (wanted) applyDeepLink(wanted);
        /* 상품 직링크(?p=<상품ID>) — 코디·뷰티 상품이면 그 상품이 든 세트를 열고 상품 줄을 강조한다.
           생활·핫딜 상품은 loadLiving 쪽에서 처리한다. */
        if (pWanted && !applyProductDeepLink(pWanted) && pWanted.indexOf('living-') !== 0 && pWanted.indexOf('hotdeal-') !== 0) {
          state.productFocus = null;
          state.focusId = null;
          state.focusMissing = '‘' + pWanted + '’ 상품을 찾을 수 없어 전체 세트를 보여 드립니다.';
          state.axis = 'style';
          showTab('style', { keepFocus: true, noScroll: true });
          renderLooks('style');
          renderLooks('beauty');
          updateFocusBars();
        }
        var upd = document.getElementById('updated');
        if (upd) upd.textContent = data.priceCheckedAt;
      })
      .catch(function (err) { showLoadError(err); });
  }

  function init() {
    if (window.ONFIT_RANKING) state.rankingSettings = window.ONFIT_RANKING.normalize({});
    if (window.ONFIT_HERO_ROTATE && window.ONFIT_HERO_ROTATE.setRanking) window.ONFIT_HERO_ROTATE.setRanking({}, state.rankingSettings);
    var dateEl = document.getElementById('today');
    if (dateEl) dateEl.textContent = today();
    startClock();

    /* ★ 먼저 바인딩: fetch가 실패하거나 느려도 탭·필터는 즉시 반응한다 */
    bindTabs();
    bindFilters();
    bindHeroButton();
    bindCopyButtons();
    bindRecent();
    bindLookClicks();
    /* 히어로 로테이션: 설정이 늦게 바뀌거나 liveSwap 슬롯 경계일 때 지금 탭 히어로만 다시 그린다(필터·포커스 중이면 그대로) */
    if (window.ONFIT_HERO_ROTATE) window.ONFIT_HERO_ROTATE.setRefreshHandler(function (axis) {
      if (state.axis !== axis) return;
      if (state.focusId || state.indexQuery || state.cats[axis] || (axis === 'style' && state.styleGender !== 'all')) return;
      setHero(axis);
    });

    var hash = String(window.location.hash || '');
    if (hash === '#beauty') showTab('beauty');
    else if (hash === '#living') showTab('living');
    else if (hash === '#hotdeal') showTab('hotdeal');

    /* 주소의 해시가 바뀌면(=세트·상품 코드를 붙여 넣거나 뒤로 가기) 그 세트·상품으로 따라간다 */
    window.addEventListener('hashchange', function () {
      var req = itemDeepLink();
      if (req) {
        if (state.living) applyItemDeepLink(req);
        return;
      }
      var hh = String(window.location.hash || '');
      if (hh === '#living' || hh === '#hotdeal') { showTab(hh.slice(1)); return; }
      var id = deepLinkId();
      if (!id) {
        var lookCleared = clearFocus();
        /* 뒤로 가기로 상품 해시가 사라졌으면 상품 포커스도 푼다 */
        if (clearItemFocus()) {
          updateIndexPressed();
          renderLiving('living');
          renderLiving('hotdeal');
        }
        if (lookCleared) { renderLooks('style'); renderLooks('beauty'); setHero(state.axis); }
        return;
      }
      if (!state.data) return; /* 데이터가 오면 loadData에서 적용된다 */
      applyDeepLink(id);
    });

    loadData();
    loadIndex();
    loadLiving();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* 온핏 ONFIT — 인기 순위·로테이션 설정과 정렬 (ranking.js)
   ─────────────────────────────────────────────────────────────────────────────
   · 설정 원본: Supabase site_settings (site='onfit', key='ranking') — anon SELECT 공개
     행이 없거나 읽지 못하면 아래 DEFAULTS 로 동작한다.
   · 같은 행(value JSON)에 히어로 배너 자동 넘김 설정도 함께 담는다:
       heroIntervalSec (초, 1~600, 기본 3) · heroRotateOn (자동 넘김 켜기/끄기, 기본 true)
       heroClickInfluence (클릭 가중치 세기, 0~2, 기본 0.8) · heroMinShare (최소 노출 비율, 0~1, 기본 0.08)
       · heroMaxShare (최대 노출 비율, 0~1, 기본 0.45)
     assets/hero-rotate.js 가 이 값을 먼저 읽고, 없으면 data/hero-config.json 의 intervalSeconds → 기본 3 순으로 쓴다.
   · 점수(score) = 7일 card_click × wCardClick7d
                  + 7일 set_view   × wSetView7d
                  + 기간 card_click × wCardClick30d
                  + 기간 buy_click  × wBuyClick30d
   · 세 구간
       A 인기   : 7일 card_click ≥ popularThreshold (100+) → 점수 내림차순 고정,
                  상위 topPoolSize(5)개가 rotationHours(3시간) 슬롯마다 1등 자리를 돌아간다.
       B 성장   : 7일 card_click 1~99 → 점수 가중 셔플(클릭 많을수록 위로 올 확률↑, 고정 아님)
       C 무데이터: 7일 card_click 0 → shuffleMinutes(60분) 슬롯마다 결정적 랜덤 셔플
     같은 슬롯 안에서는 새로고침해도 같은 순서다(시드 = 슬롯 번호 + 항목 ID).
   · 전체 순서 = A → B → C. A가 없으면 B가 위로 온다.
   ─────────────────────────────────────────────────────────────────────────────
   POPULAR_THRESHOLD 기본값은 이 파일 DEFAULTS.popularThreshold = 100 이다.
   (관리자 페이지 「순위 설정」에서 바꿀 수 있고, 사이트는 5분 캐시 없이 no-store 로 읽는다.) */
(function () {
  'use strict';

  var DEFAULTS = {
    popularThreshold: 100,
    rotationHours: 3,
    topPoolSize: 5,
    wCardClick7d: 3,
    wSetView7d: 1,
    wCardClick30d: 1,
    wBuyClick30d: 5,
    rotationOn: true,
    shuffleMinutes: 60,
    heroIntervalSec: 3,
    heroRotateOn: true,
    heroClickInfluence: 0.8,
    heroMinShare: 0.08,
    heroMaxShare: 0.45
  };

  var RANGES = {
    popularThreshold: { min: 1, max: 100000, int: true, label: '인기 임계값(7일 카드 클릭)' },
    rotationHours: { min: 1, max: 168, int: true, label: '1등 로테이션 시간(시간)' },
    topPoolSize: { min: 1, max: 50, int: true, label: '상위권 풀 크기' },
    wCardClick7d: { min: 0, max: 1000, int: false, label: '가중치 · 7일 카드 클릭' },
    wSetView7d: { min: 0, max: 1000, int: false, label: '가중치 · 7일 공유 유입' },
    wCardClick30d: { min: 0, max: 1000, int: false, label: '가중치 · 30일 카드 클릭' },
    wBuyClick30d: { min: 0, max: 1000, int: false, label: '가중치 · 30일 구매 클릭' },
    shuffleMinutes: { min: 1, max: 1440, int: true, label: '무데이터 셔플 주기(분)' },
    heroIntervalSec: { min: 1, max: 600, int: true, label: '히어로 배너 넘김 간격(초)' },
    heroClickInfluence: { min: 0, max: 2, int: false, label: '히어로 클릭 가중치 세기(clickInfluence)' },
    heroMinShare: { min: 0, max: 1, int: false, label: '히어로 최소 노출 비율(minShare)' },
    heroMaxShare: { min: 0, max: 1, int: false, label: '히어로 최대 노출 비율(maxShare)' }
  };

  /* 참/거짓 설정 키 (normalize 기본값 = DEFAULTS) */
  var BOOL_KEYS = ['rotationOn', 'heroRotateOn'];

  function isNum(v) {
    return v !== null && v !== '' && typeof v !== 'undefined' && isFinite(Number(v));
  }

  function normalize(raw) {
    var src = (raw && typeof raw === 'object') ? raw : {};
    var out = {};
    Object.keys(DEFAULTS).forEach(function (k) {
      if (BOOL_KEYS.indexOf(k) !== -1) {
        out[k] = (typeof src[k] === 'boolean') ? src[k] : DEFAULTS[k];
        return;
      }
      var r = RANGES[k];
      var n = isNum(src[k]) ? Number(src[k]) : DEFAULTS[k];
      if (r.int) n = Math.round(n);
      if (n < r.min) n = r.min;
      if (n > r.max) n = r.max;
      out[k] = n;
    });
    return out;
  }

  /* 관리자 저장 전 검증 — 범위를 벗어나면 errors 배열을 돌려주고 저장하지 않는다 */
  function validate(raw) {
    var errors = [];
    var out = {};
    if (!raw || typeof raw !== 'object') return { ok: false, errors: ['설정 값이 없어요.'] };
    Object.keys(RANGES).forEach(function (k) {
      var r = RANGES[k];
      var v = raw[k];
      if (!isNum(v)) { errors.push(r.label + ': 숫자를 넣어 주세요.'); return; }
      var n = Number(v);
      if (r.int && Math.round(n) !== n) { errors.push(r.label + ': 정수로 넣어 주세요.'); return; }
      if (n < r.min || n > r.max) { errors.push(r.label + ': ' + r.min + '~' + r.max + ' 사이 값이어야 해요.'); return; }
      out[k] = n;
    });
    if (typeof raw.rotationOn !== 'boolean') errors.push('로테이션 켜기/끄기: 켜짐 또는 꺼짐을 골라 주세요.');
    else out.rotationOn = raw.rotationOn;
    if (typeof raw.heroRotateOn !== 'boolean') errors.push('히어로 배너 자동 넘김 켜기/끄기: 켜짐 또는 꺼짐을 골라 주세요.');
    else out.heroRotateOn = raw.heroRotateOn;
    if (!errors.length && out.heroMinShare > out.heroMaxShare) {
      errors.push('히어로 최소 노출 비율은 최대 노출 비율보다 클 수 없어요.');
    }
    return errors.length ? { ok: false, errors: errors } : { ok: true, value: normalize(out) };
  }

  /* Supabase site_settings 에서 ranking 설정을 읽는다. 실패/행 없음 → 기본값 */
  function loadSettings() {
    var CFG = window.ONFIT_CONFIG || {};
    var URL = String(CFG.supabaseUrl || window.SUPABASE_URL || '').replace(/\/+$/, '');
    var KEY = String(CFG.supabaseAnonKey || window.SUPABASE_ANON_KEY || '');
    if (!/^https?:\/\//i.test(URL) || KEY.length < 20) return Promise.resolve(normalize({}));
    var url = URL + '/rest/v1/site_settings?select=value&site=eq.onfit&key=eq.ranking&limit=1';
    return fetch(url, {
      cache: 'no-store',
      headers: { 'apikey': KEY, 'Authorization': 'Bearer ' + KEY }
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (rows) {
      return normalize(rows && rows[0] && rows[0].value ? rows[0].value : {});
    }).catch(function () { return normalize({}); });
  }

  /* 사이트 설정(site_settings ranking 행)에 저장된 히어로 배너 자동 넘김 값만 읽는다.
     저장돼 있지 않으면 null — hero-rotate.js 는 이 값 → data/hero-config.json rotation.intervalSeconds → 기본 3 순으로 쓴다. */
  function loadHeroSettings() {
    var CFG = window.ONFIT_CONFIG || {};
    var URL = String(CFG.supabaseUrl || window.SUPABASE_URL || '').replace(/\/+$/, '');
    var KEY = String(CFG.supabaseAnonKey || window.SUPABASE_ANON_KEY || '');
    if (!/^https?:\/\//i.test(URL) || KEY.length < 20) return Promise.resolve(null);
    var url = URL + '/rest/v1/site_settings?select=value&site=eq.onfit&key=eq.ranking&limit=1';
    return fetch(url, {
      cache: 'no-store',
      headers: { 'apikey': KEY, 'Authorization': 'Bearer ' + KEY }
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (rows) {
      var v = rows && rows[0] && rows[0].value;
      if (!v || typeof v !== 'object') return null;
      var out = null;
      if (isNum(v.heroIntervalSec)) {
        out = out || {};
        out.heroIntervalSec = Math.round(Math.min(600, Math.max(1, Number(v.heroIntervalSec))));
      }
      if (typeof v.heroRotateOn === 'boolean') {
        out = out || {};
        out.heroRotateOn = v.heroRotateOn;
      }
      if (isNum(v.heroClickInfluence)) {
        out = out || {};
        out.heroClickInfluence = Math.min(2, Math.max(0, Number(v.heroClickInfluence)));
      }
      if (isNum(v.heroMinShare)) {
        out = out || {};
        out.heroMinShare = Math.min(1, Math.max(0, Number(v.heroMinShare)));
      }
      if (isNum(v.heroMaxShare)) {
        out = out || {};
        out.heroMaxShare = Math.min(1, Math.max(0, Number(v.heroMaxShare)));
      }
      return out;
    }).catch(function () { return null; });
  }

  /* 문자열 → 32비트 해시 (FNV-1a) */
  function hashStr(s) {
    s = String(s || '');
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /* 결정적 0<u<1 난수 — 같은 시드 문자열이면 항상 같은 값 */
  function rand01(seed) {
    var t = (hashStr(seed) + 0x6D2B79F5) | 0;
    var r = Math.imul(t ^ t >>> 15, 1 | t);
    r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r;
    var u = ((r ^ r >>> 14) >>> 0) / 4294967296;
    if (!(u > 0)) u = 0.5;
    return u;
  }

  function scoreOf(row, cfg) {
    var r = row || {};
    var c7 = Number(r.card_click_7d) || 0;
    var v7 = Number(r.set_view_7d) || 0;
    var c30 = Number(r.card_click) || 0;
    var b30 = Number(r.buy_click) || 0;
    return c7 * cfg.wCardClick7d + v7 * cfg.wSetView7d + c30 * cfg.wCardClick30d + b30 * cfg.wBuyClick30d;
  }

  function slotInfo(settings, now) {
    var cfg = normalize(settings || {});
    var t = (typeof now === 'number') ? now : Date.now();
    var rotMs = cfg.rotationHours * 3600000;
    var shMs = cfg.shuffleMinutes * 60000;
    var rotSlot = Math.floor(t / rotMs);
    var shSlot = Math.floor(t / shMs);
    return {
      rotationSlot: rotSlot,
      nextRotationAt: new Date((rotSlot + 1) * rotMs),
      shuffleSlot: shSlot,
      nextShuffleAt: new Date((shSlot + 1) * shMs)
    };
  }

  /* list 를 순위 규칙으로 정렬하고 각 항목의 구간·점수 메타를 함께 돌려준다.
     idOf(item) 로 세트/상품 ID를 꺼낸다. rankingMap 은 public_set_ranking RPC 결과 map. */
  function analyze(list, idOf, rankingMap, settings, now) {
    var cfg = normalize(settings || {});
    var rs = rankingMap || {};
    var t = (typeof now === 'number') ? now : Date.now();
    var rotSlot = Math.floor(t / (cfg.rotationHours * 3600000));
    var shSlot = Math.floor(t / (cfg.shuffleMinutes * 60000));

    var records = (list || []).map(function (item, idx) {
      var id = String((idOf ? idOf(item) : (item && item.id)) || '');
      var r = rs[id] || {};
      var c7 = Number(r.card_click_7d) || 0;
      var v7 = Number(r.set_view_7d) || 0;
      var c30 = Number(r.card_click) || 0;
      var b30 = Number(r.buy_click) || 0;
      var score = scoreOf(r, cfg);
      var seg = (c7 > 0 && c7 >= cfg.popularThreshold) ? 'A' : (c7 > 0 ? 'B' : 'C');
      return {
        item: item, id: id, idx: idx,
        card7: c7, view7: v7, card30: c30, buy30: b30,
        score: score, segment: seg, isTopPool: false, isCurrentTop: false
      };
    });

    var A = [], B = [], C = [];
    records.forEach(function (x) { (x.segment === 'A' ? A : x.segment === 'B' ? B : C).push(x); });

    /* A · 인기 구간: 점수 내림차순 고정 + 상위 풀에서 1등만 슬롯 로테이션 */
    A.sort(function (a, b) { return (b.score - a.score) || (a.idx - b.idx); });
    var poolSize = Math.min(cfg.topPoolSize, A.length);
    var pool = A.slice(0, poolSize);
    var top = null;
    if (pool.length) {
      if (cfg.rotationOn && pool.length > 1) {
        var pos = ((rotSlot % pool.length) + pool.length) % pool.length;
        top = pool[pos];
      } else {
        top = pool[0];
      }
    }
    var Aordered = top
      ? [top].concat(pool.filter(function (x) { return x !== top; })).concat(A.slice(poolSize))
      : A;
    Aordered.forEach(function (x) {
      x.isTopPool = pool.indexOf(x) !== -1;
      x.isCurrentTop = (x === top);
    });

    /* B · 성장 구간: 가중 셔플 — score 가 높을수록 앞에 올 확률이 높다 */
    B.forEach(function (x) {
      var w = Math.max(x.score, 0.0001);
      var u = rand01('B|' + shSlot + '|' + x.id);
      x.shuffleKey = -Math.log(u) / w;
    });
    B.sort(function (a, b) {
      return (a.shuffleKey - b.shuffleKey) || (b.score - a.score) || (a.idx - b.idx);
    });

    /* C · 무데이터 구간: 슬롯마다 결정적 랜덤 — 같은 시간대에는 새로고침해도 그대로 */
    C.forEach(function (x) {
      x.shuffleKey = rand01('C|' + shSlot + '|' + x.id);
    });
    C.sort(function (a, b) {
      return (a.shuffleKey - b.shuffleKey) || (a.idx - b.idx);
    });

    return Aordered.concat(B, C);
  }

  function order(list, idOf, rankingMap, settings, now) {
    return analyze(list, idOf, rankingMap, settings, now).map(function (x) { return x.item; });
  }

  window.ONFIT_RANKING = {
    defaults: DEFAULTS,
    ranges: RANGES,
    normalize: normalize,
    validate: validate,
    loadSettings: loadSettings,
    loadHeroSettings: loadHeroSettings,
    scoreOf: scoreOf,
    slotInfo: slotInfo,
    analyze: analyze,
    order: order,
    rand01: rand01
  };
})();

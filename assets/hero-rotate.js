/* 온핏 ONFIT — 히어로 로테이션 (assets/hero-rotate.js)
   ─────────────────────────────────────────────────────────────────────────────
   설계: work/onfit-overhaul/specs/hero-rotation-and-weights-spec.md (v1.0)
   · 4시간 슬롯(anchorAt 기준)마다 코디(style)·뷰티(beauty) 후보 풀에서 시드 기반 추첨
   · 새 방문(새 탭 세션) 또는 방문 후 30분이 지나면 가중 재추첨(직전 배너·최근 30분 노출 배너 제외)
   · 가중 확률 = 기본 weight × 클릭 성과 배수(반감기·베이즈 평활) → 탐색 ε 혼합 → 하한/상한 water-filling
   · 노출·클릭은 onfit_hero_stats_v1(localStorage)에 쌓고, data/hero-stats.json 스냅샷과 합쳐 계산
   · app.js 는 이 파일이 있을 때만 호출한다:
       heroLook()  → ONFIT_HERO_ROTATE.choose(axis, data)
       setHero()   → ONFIT_HERO_ROTATE.beforeRender/afterRender(axis, pick, heroEl)
       #hero-btn   → ONFIT_HERO_ROTATE.clicked()
   · 이 파일이 없거나 오류가 나도 사이트는 기존 hero:true 고정 히어로로 그대로 동작한다.
   ─────────────────────────────────────────────────────────────────────────────
   설정 파일: data/hero-config.json (없거나 깨지면 내장 DEFAULT_CONFIG 사용)
   로컬 우선순위: localStorage.onfit_hero_config_v1 > data/hero-config.json > DEFAULT_CONFIG

   ■ 후보 확장(2026-12-21 추가)
     · 후보는 data/hero-config.json 의 banners 뿐 아니라 data/looks.json 의 해당 탭 세트 중
       대표 모델 컷(modelImage)이 있는 세트 전체다. banners 는 고정 노출(pinned)·수동 우선순위(배열 순서·weight)·
       문구(label) 지정용이며, 배열에 없는 세트도 후보로 들어온다(enabled:false 인 세트만 제외).
     · 가중치 DB: window.ONFIT_HERO_ROTATE.setRanking(map, settings) 로 넘어온 Supabase public_set_ranking 집계
       (카드 클릭·조회·구매 클릭)를 weights 설정(clickInfluence·priorImpressions·minFactor/maxFactor·
       explorationEps·minShare/maxShare)으로 후보별 배율에 반영한다. 같은 슬롯·세션에서는 결정적 시드 유지.

   ■ 자동 넘김(2026-12-21 추가)
     · 화면의 히어로 배너를 일정 간격(초)마다 같은 탭의 다음 후보 배너로 넘긴다(페이드 350ms 유지).
     · 간격 우선순위: Supabase site_settings(ranking 행) heroIntervalSec
                      → data/hero-config.json rotation.intervalSeconds → 기본 3초(1~600초)
     · site_settings 의 heroRotateOn === false 이면 자동 넘김을 멈춘다.
     · 히어로에 마우스를 올리거나 탭/포커스하면 남은 시간을 처음부터 다시 센다.
     · prefers-reduced-motion: reduce 이면 자동 넘김을 하지 않는다.
*/
(function () {
  'use strict';

  var VERSION = '20261221h5';
  var CONFIG_URL = 'data/hero-config.json';
  var STATS_URL = 'data/hero-stats.json';

  var LS_CONFIG = 'onfit_hero_config_v1';
  var LS_RUNTIME = 'onfit_hero_runtime_v1';
  var LS_STATS = 'onfit_hero_stats_v1';
  var LS_VISITOR = 'onfit_visitor_v1';
  var LS_HERO_VISITOR = 'onfit_hero_visitor_v1';
  var SS_SESSION = 'onfit_hero_session_v1';
  var SS_SEEN = 'onfit_hero_seen_v1';

  var MAX_EVENTS = 3000;
  var AXES = ['style', 'beauty'];

  /* ── 내장 기본값 (설계서 §4.1·§2.2, 예시 JSON의 hero-config.json과 동일) ── */
  var DEFAULT_BANNERS = [
    { id: 'style-turtleneck', axis: 'style', lookId: 'style-turtleneck', enabled: true, weight: 1.0, label: '색은 세 개면 충분합니다 (여성·데일리)', minShareOverride: null, maxShareOverride: null, overrides: null },
    { id: 'style-cold-commute', axis: 'style', lookId: 'style-cold-commute', enabled: true, weight: 1.0, label: '겉은 한 겹, 벗을 것은 목·귀·손에 (남성·데일리)', minShareOverride: null, maxShareOverride: null, overrides: null },
    { id: 'style-travel-longflight', axis: 'style', lookId: 'style-travel-longflight', enabled: true, weight: 1.0, label: '기내는 덥고 밖은 춥습니다 — 벗을 수 있게 (여성·나들이)', minShareOverride: null, maxShareOverride: null, overrides: null },
    { id: 'style-onsun-party', axis: 'style', lookId: 'style-onsun-party', enabled: true, weight: 1.0, label: '한 벌로 끝내는 연말, 색은 버건디 하나 (여성·데이트)', minShareOverride: null, maxShareOverride: null, overrides: null },
    { id: 'style-interview-turtleneck', axis: 'style', lookId: 'style-interview-turtleneck', enabled: true, weight: 1.0, label: '넥타이 대신 목선입니다 (남성·격식)', minShareOverride: null, maxShareOverride: null, overrides: null },
    { id: 'style-weekend-home', axis: 'style', lookId: 'style-weekend-home', enabled: true, weight: 1.0, label: '두꺼운 옷보다 발목을 먼저 막습니다 (여성·집콕)', minShareOverride: null, maxShareOverride: null, overrides: null },
    { id: 'beauty-base', axis: 'beauty', lookId: 'beauty-base', enabled: true, weight: 1.0, label: '도구는 두 개면 충분합니다 (베이스)', minShareOverride: null, maxShareOverride: null, overrides: null },
    { id: 'beauty-hair', axis: 'beauty', lookId: 'beauty-hair', enabled: true, weight: 1.0, label: '에센스는 마른 머리보다 젖은 머리에 (헤어)', minShareOverride: null, maxShareOverride: null, overrides: null },
    { id: 'beauty-winter-barrier-care', axis: 'beauty', lookId: 'beauty-winter-barrier-care', enabled: true, weight: 1.0, label: '겨울 칼바람 장벽 케어 루틴 (스킨케어)', minShareOverride: null, maxShareOverride: null, overrides: null },
    { id: 'beauty-onsun-party', axis: 'beauty', lookId: 'beauty-onsun-party', enabled: true, weight: 1.0, label: '조명 아래서는 광을 남기고 눈매를 깊게 (아이·립)', minShareOverride: null, maxShareOverride: null, overrides: null }
  ];

  var DEFAULT_CONFIG = {
    schemaVersion: 1,
    site: 'onfit',
    revision: 1,
    updatedAt: '2026-12-21T00:00:00+09:00',
    updatedBy: 'default',
    rotation: {
      enabled: true,
      intervalSeconds: 3,
      intervalHours: 4,
      anchorAt: '2026-12-21T00:00:00+09:00',
      changeOnVisit: true,
      visitCooldownMinutes: 30,
      liveSwap: false,
      transitionFadeMs: 350
    },
    weights: {
      enabled: true,
      clickInfluence: 0.8,
      priorImpressions: 60,
      halfLifeDays: 14,
      globalCtrFallback: 0.05,
      minFactor: 0.5,
      maxFactor: 3.0,
      explorationEps: 0.15,
      minShare: 0.08,
      maxShare: 0.45,
      windowDays: 60
    },
    pinned: { style: null, beauty: null },
    banners: DEFAULT_BANNERS
  };

  /* ── 작은 유틸 ── */
  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function num(v, def) { v = Number(v); return isFinite(v) ? v : def; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function bool(v, def) { return typeof v === 'boolean' ? v : def; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* KST(UTC+9) 날짜 문자열 YYYY-MM-DD */
  function kstDateStr(ms) {
    var d = new Date(ms + 9 * 3600 * 1000);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }

  /* ── 저장소 (막힌 환경은 메모리 폴백) ── */
  var memLS = {};
  var memSS = {};
  function rawGet(kind, key) {
    try {
      var st = kind === 'ss' ? window.sessionStorage : window.localStorage;
      var v = st.getItem(key);
      return v == null ? null : v;
    } catch (e) {
      var mem = kind === 'ss' ? memSS : memLS;
      return mem.hasOwnProperty(key) ? mem[key] : null;
    }
  }
  function rawSet(kind, key, val) {
    try {
      var st = kind === 'ss' ? window.sessionStorage : window.localStorage;
      st.setItem(key, val);
      return true;
    } catch (e) {
      var mem = kind === 'ss' ? memSS : memLS;
      mem[key] = val;
      return false;
    }
  }
  function readJSON(kind, key) {
    var raw = rawGet(kind, key);
    if (!raw) return null;
    try { var v = JSON.parse(raw); return v && typeof v === 'object' ? v : null; }
    catch (e) { return null; }
  }
  function writeJSON(kind, key, obj) {
    try { return rawSet(kind, key, JSON.stringify(obj)); } catch (e) { return false; }
  }

  function uid(prefix) {
    var s = '';
    try {
      if (window.crypto && window.crypto.getRandomValues) {
        var arr = new Uint32Array(2);
        window.crypto.getRandomValues(arr);
        s = arr[0].toString(36) + arr[1].toString(36);
      }
    } catch (e) {}
    if (!s) s = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
    s = s.replace(/[^a-z0-9]/g, '').slice(0, 12);
    return prefix + '_' + s;
  }
  function visitorId() {
    var v = rawGet('ls', LS_VISITOR);
    if (v) return v;
    v = rawGet('ls', LS_HERO_VISITOR);
    if (!v) { v = uid('v'); rawSet('ls', LS_HERO_VISITOR, v); }
    return v;
  }

  /* ── 설정 검증·기본값 채우기 (설계서 §4.1 허용 범위로 클램프) ── */
  function validateConfig(raw) {
    var def = clone(DEFAULT_CONFIG);
    if (!isObj(raw)) return def;
    if (raw.schemaVersion != null && Number(raw.schemaVersion) !== 1) return def;

    var out = def;
    out.revision = Math.max(1, Math.round(num(raw.revision, 1)));
    out.updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : def.updatedAt;
    out.updatedBy = typeof raw.updatedBy === 'string' ? raw.updatedBy : def.updatedBy;

    var r = isObj(raw.rotation) ? raw.rotation : {};
    var rot = out.rotation;
    rot.enabled = bool(r.enabled, def.rotation.enabled);
    var ih = num(r.intervalHours, def.rotation.intervalHours);
    rot.intervalHours = ih <= 0 ? 0 : clamp(Math.round(ih), 1, 168);
    /* 화면 자동 넘김 간격(초) — 관리자 site_settings.heroIntervalSec 이 저장돼 있으면 그 값이 우선 */
    var isec = num(r.intervalSeconds, def.rotation.intervalSeconds);
    rot.intervalSeconds = clamp(Math.round(isec), 1, 600);
    if (typeof r.anchorAt === 'string' && isFinite(Date.parse(r.anchorAt))) rot.anchorAt = r.anchorAt;
    rot.changeOnVisit = bool(r.changeOnVisit, def.rotation.changeOnVisit);
    rot.visitCooldownMinutes = clamp(num(r.visitCooldownMinutes, def.rotation.visitCooldownMinutes), 0, 1440);
    rot.liveSwap = bool(r.liveSwap, def.rotation.liveSwap);
    rot.transitionFadeMs = clamp(num(r.transitionFadeMs, def.rotation.transitionFadeMs), 0, 1500);

    var w = isObj(raw.weights) ? raw.weights : {};
    var wt = out.weights;
    wt.enabled = bool(w.enabled, def.weights.enabled);
    wt.clickInfluence = clamp(num(w.clickInfluence, def.weights.clickInfluence), 0, 2);
    wt.priorImpressions = clamp(num(w.priorImpressions, def.weights.priorImpressions), 10, 500);
    wt.halfLifeDays = clamp(num(w.halfLifeDays, def.weights.halfLifeDays), 1, 90);
    wt.globalCtrFallback = clamp(num(w.globalCtrFallback, def.weights.globalCtrFallback), 0.005, 0.3);
    wt.minFactor = clamp(num(w.minFactor, def.weights.minFactor), 0.1, 1);
    wt.maxFactor = clamp(num(w.maxFactor, def.weights.maxFactor), 1, 10);
    if (wt.maxFactor < wt.minFactor) wt.maxFactor = wt.minFactor;
    wt.explorationEps = clamp(num(w.explorationEps, def.weights.explorationEps), 0, 0.5);
    wt.minShare = clamp(num(w.minShare, def.weights.minShare), 0, 1);
    wt.maxShare = clamp(num(w.maxShare, def.weights.maxShare), 0, 1);
    if (wt.minShare > wt.maxShare) wt.maxShare = wt.minShare;
    wt.windowDays = Math.round(clamp(num(w.windowDays, def.weights.windowDays), 7, 180));

    var pin = isObj(raw.pinned) ? raw.pinned : {};
    out.pinned = {
      style: typeof pin.style === 'string' && pin.style ? pin.style : null,
      beauty: typeof pin.beauty === 'string' && pin.beauty ? pin.beauty : null
    };

    var banners = [];
    var seen = {};
    (Array.isArray(raw.banners) ? raw.banners : []).forEach(function (b) {
      if (!isObj(b)) return;
      var id = String(b.id || '').trim();
      if (!/^[a-z0-9][a-z0-9-]{1,47}$/.test(id) || seen[id]) return;
      var axis = b.axis === 'beauty' ? 'beauty' : (b.axis === 'style' ? 'style' : null);
      if (!axis) return;
      seen[id] = true;
      var lookId = (b.lookId == null) ? id : (b.lookId ? String(b.lookId) : null);
      banners.push({
        id: id,
        axis: axis,
        lookId: lookId,
        enabled: bool(b.enabled, true),
        weight: clamp(num(b.weight, 1.0), 0.1, 10),
        label: typeof b.label === 'string' ? b.label.slice(0, 60) : id,
        minShareOverride: (b.minShareOverride == null) ? null : clamp(num(b.minShareOverride, 0), 0, 1),
        maxShareOverride: (b.maxShareOverride == null) ? null : clamp(num(b.maxShareOverride, 0), 0, 1),
        overrides: null
      });
    });
    out.banners = banners;
    return out;
  }

  /* ── 난수: xmur3 + mulberry32 (설계서 §4.4) ── */
  function xmur3(str) {
    var h = 1779033703 ^ String(str).length;
    for (var i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      h ^= h >>> 16;
      return h >>> 0;
    };
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function prng(seedStr) {
    var seedFn = xmur3(String(seedStr));
    return mulberry32(seedFn());
  }

  /* ── 슬롯 계산식 (설계서 §1.3, KST 기준) ── */
  function anchorMs(config) {
    var a = Date.parse(((config || DEFAULT_CONFIG).rotation || {}).anchorAt);
    if (!isFinite(a)) a = Date.parse(DEFAULT_CONFIG.rotation.anchorAt);
    return a;
  }
  function slotIndex(nowMs, config) {
    config = config || DEFAULT_CONFIG;
    var hours = Number(config.rotation && config.rotation.intervalHours);
    if (!(hours > 0)) return null;
    return Math.floor((nowMs - anchorMs(config)) / (hours * 3600 * 1000));
  }
  function slotKey(axis, nowMs, config) {
    var idx = slotIndex(nowMs, config);
    return axis + ':' + (idx === null ? 'off' : idx);
  }

  /* ── 통계 병합 (설계서 §3.5) ──
     snapshot: data/hero-stats.json 내용, events: onfit_hero_stats_v1.events
     반환: { bannerId: { 'YYYY-MM-DD': { impressions, clicks } } } */
  function mergeStats(snapshot, events) {
    var out = {};
    var snapBanners = (snapshot && isObj(snapshot.banners)) ? snapshot.banners : {};
    var cutoff = (snapshot && snapshot.snapshotAt) ? Date.parse(snapshot.snapshotAt) : 0;
    if (!isFinite(cutoff)) cutoff = 0;
    Object.keys(snapBanners).forEach(function (id) {
      var days = (snapBanners[id] && isObj(snapBanners[id].days)) ? snapBanners[id].days : {};
      var slot = out[id] = {};
      Object.keys(days).forEach(function (d) {
        var v = days[d] || {};
        slot[d] = { impressions: num(v.impressions, 0), clicks: num(v.clicks, 0) };
      });
    });
    (events || []).forEach(function (e) {
      if (!e || !e.b || !(num(e.t, 0) > cutoff)) return;
      var d = typeof e.d === 'string' && e.d ? e.d : kstDateStr(num(e.t, 0));
      var slot = out[e.b] || (out[e.b] = {});
      var cur = slot[d] || (slot[d] = { impressions: 0, clicks: 0 });
      if (e.k === 'click') cur.clicks += 1;
      else if (e.k === 'imp') cur.impressions += 1;
    });
    return out;
  }

  /* ── 가중 확률 계산 (설계서 §4.2) ──
     config: 검증된 설정, daysMap: mergeStats 결과, axis: 'style'|'beauty', nowMs */
  function computeShares(config, daysMap, axis, nowMs, rankingMap, rankSettings) {
    config = config || DEFAULT_CONFIG;
    daysMap = daysMap || {};
    var wt = config.weights;
    var list = (config.banners || []).filter(function (b) { return b.axis === axis && b.enabled !== false; });
    var n = list.length;
    var result = { shares: {}, details: {}, p0: 0, n: n };
    if (!n) return result;

    var todayStr = kstDateStr(nowMs);
    var todayUtc = Date.parse(todayStr + 'T00:00:00Z');
    var H = Math.max(0.0001, wt.halfLifeDays);
    var pFb = Math.max(0.0001, wt.globalCtrFallback);
    var k0 = Math.max(0.0001, wt.priorImpressions);
    var windowDays = wt.windowDays;

    /* ① 반감기 가중 클릭·노출 수 */
    var sums = list.map(function (b) {
      var days = daysMap[b.id] || {};
      var C = 0, I = 0;
      Object.keys(days).forEach(function (d) {
        var t = Date.parse(d + 'T00:00:00Z');
        if (!isFinite(t)) return;
        var age = (todayUtc - t) / 86400000;
        if (age < 0 || age > windowDays) return;
        var wgt = Math.pow(0.5, age / H);
        C += num(days[d].clicks, 0) * wgt;
        I += num(days[d].impressions, 0) * wgt;
      });
      return { C: C, I: I };
    });
    var sumC = 0, sumI = 0;
    sums.forEach(function (s) { sumC += s.C; sumI += s.I; });

    /* ② 축 전체 기준 CTR */
    var p0 = clamp((sumC + 1) / (sumI + 1 / pFb), 0.005, 0.5);
    result.p0 = p0;

    /* ③~⑤ 평활 CTR → 성과 배수 → 점수 비례 */
    var scored = list.map(function (b, i) {
      var C = sums[i].C, I = sums[i].I;
      var ctr = (C + k0 * p0) / (I + k0);
      var r = clamp(ctr / p0, 0.25, 4.0);
      var f = wt.enabled ? clamp(Math.pow(r, wt.clickInfluence), wt.minFactor, wt.maxFactor) : 1;
      var weight = Math.max(num(b.weight, 1), 0.01);
      var s = weight * f;
      return { b: b, C: C, I: I, ctr: ctr, r: r, f: f, weight: weight, s: s };
    });
    /* ⑤' Supabase public_set_ranking 집계(카드 클릭·조회·구매 클릭) 가중 — 데이터 없는 세트는 0점(중립 배율 1) */
    var rankUsed = false, rankMean = 0;
    if (rankingMap && typeof rankingMap === 'object' && Object.keys(rankingMap).length) {
      var rs = (rankSettings && typeof rankSettings === 'object') ? rankSettings : {};
      var RDEF = (window.ONFIT_RANKING && window.ONFIT_RANKING.defaults) ? window.ONFIT_RANKING.defaults : {};
      var wC7 = Math.max(0, num(rs.wCardClick7d, num(RDEF.wCardClick7d, 3)));
      var wV7 = Math.max(0, num(rs.wSetView7d, num(RDEF.wSetView7d, 1)));
      var wC30 = Math.max(0, num(rs.wCardClick30d, num(RDEF.wCardClick30d, 1)));
      var wB30 = Math.max(0, num(rs.wBuyClick30d, num(RDEF.wBuyClick30d, 5)));
      var rScores = scored.map(function (d) {
        var row = rankingMap[d.b.lookId || d.b.id] || rankingMap[d.b.id] || null;
        if (!row) return 0;
        return Math.max(0,
          num(row.card_click_7d, 0) * wC7 +
          num(row.set_view_7d, 0) * wV7 +
          num(row.card_click, 0) * wC30 +
          num(row.buy_click, 0) * wB30);
      });
      var sumR = 0;
      rScores.forEach(function (v) { sumR += v; });
      if (sumR > 0) {
        rankUsed = true;
        rankMean = sumR / n;
        /* 사전 클릭 수 = 사전 노출(priorImpressions) × 기준 CTR(globalCtrFallback) — 원 CTR 계산과 같은 의미.
           (mean 대비 배율이 0클릭 후보도 죽지 않게 평활한다) */
        var priorClicks = Math.max(0.01, k0 * pFb);
        scored.forEach(function (d, i) {
          var rr = clamp((rScores[i] + priorClicks) / (rankMean + priorClicks), 0.25, 4.0);
          var fr = wt.enabled ? clamp(Math.pow(rr, wt.clickInfluence), wt.minFactor, wt.maxFactor) : 1;
          d.rankScore = rScores[i];
          d.rankR = rr;
          d.rankFactor = fr;
          d.s = d.s * fr;
        });
      }
    }
    result.rankUsed = rankUsed;
    result.rankMean = rankMean;

    var sumS = 0;
    scored.forEach(function (d) { sumS += d.s; });
    scored.forEach(function (d) { d.q = sumS > 0 ? d.s / sumS : 1 / n; });

    /* ⑥ 탐색 비율 ε 혼합 */
    var eps = clamp(num(wt.explorationEps, 0.15), 0, 1);
    scored.forEach(function (d) { d.p1 = (1 - eps) * d.q + eps * (1 / n); });

    /* ⑦ 하한·상한 투영 (water-filling)
       후보가 많아 n×minShare>1 이면 minShare 를 '균등 지분(1/n) 대비 비율'로 해석해 균등으로 평탄해지지 않게 한다
       (예: n=116, minShare 0.08 → 지분 하한 0.08/n = 0.00069). maxShare 도 같은 방식. */
    var uniShare = 1 / n;
    var globalFloor = clamp(num(wt.minShare, 0), 0, 1);
    var globalCap = clamp(num(wt.maxShare, 1), 0, 1);
    if (n * globalFloor > 1) globalFloor = Math.min(uniShare, globalFloor * uniShare);
    if (n * globalCap < 1) globalCap = Math.max(uniShare, globalCap * uniShare);
    scored.forEach(function (d) {
      var m = Math.max(globalFloor, d.b.minShareOverride == null ? 0 : num(d.b.minShareOverride, 0));
      var M = Math.min(globalCap, d.b.maxShareOverride == null ? 1 : num(d.b.maxShareOverride, 1));
      m = clamp(m, 0, 1); M = clamp(M, 0, 1);
      if (m > M) m = M;
      d.m = m; d.M = M; d.p = d.p1;
    });

    var frozen = {};
    for (var iter = 0; iter < 24; iter++) {
      var S = 1, T = 0;
      scored.forEach(function (d, i) {
        if (frozen[i]) S -= d.p; else T += d.p;
      });
      var changed = false;
      scored.forEach(function (d, i) {
        if (frozen[i]) return;
        var x = T > 0 ? S * d.p / T : 0;
        if (x < d.m) { d.p = d.m; frozen[i] = true; changed = true; }
        else if (x > d.M) { d.p = d.M; frozen[i] = true; changed = true; }
        else d.p = x;
      });
      if (!changed) break;
    }
    var sumP = 0;
    scored.forEach(function (d) { sumP += d.p; });
    if (sumP > 0) scored.forEach(function (d) { d.p = d.p / sumP; });
    else scored.forEach(function (d) { d.p = 1 / n; });

    scored.forEach(function (d) {
      result.shares[d.b.id] = d.p;
      result.details[d.b.id] = {
        I: d.I, C: d.C, ctr: d.ctr, r: d.r, f: d.f, weight: d.weight,
        rankScore: d.rankScore || 0, rankR: d.rankR == null ? null : d.rankR, rankFactor: d.rankFactor == null ? 1 : d.rankFactor,
        q: d.q, p1: d.p1, min: d.m, max: d.M, share: d.p
      };
    });
    return result;
  }

  /* ── 가중 추첨: order = config.banners 순서(결정적), excludeIds = 제외할 배너 ID 배열 ── */
  function pickWeighted(shares, order, rng, excludeIds) {
    var ex = {};
    (excludeIds || []).forEach(function (id) { ex[id] = true; });
    var ids = (order || []).filter(function (id) { return shares.hasOwnProperty(id); });
    var entries = ids.filter(function (id) { return !ex[id]; });
    if (!entries.length) entries = ids; /* 전부 제외되면 제외 무시(최후의 폴백) */
    if (!entries.length) return null;
    var sum = 0;
    entries.forEach(function (id) { sum += shares[id]; });
    if (!(sum > 0)) return entries[Math.floor(rng() * entries.length)];
    var r = rng() * sum;
    for (var i = 0; i < entries.length; i++) {
      r -= shares[entries[i]];
      if (r <= 0) return entries[i];
    }
    return entries[entries.length - 1];
  }

  function argmaxShare(candIds, shares) {
    var best = null, bestV = -1;
    /* 동률이면 id 사전순 */
    candIds.forEach(function (id) {
      var v = shares[id] || 0;
      if (v > bestV || (v === bestV && best !== null && id < best)) { best = id; bestV = v; }
    });
    return best;
  }

  /* ── 상태: 설정·스냅샷·세션 ── */
  var config = clone(DEFAULT_CONFIG);
  var configSource = 'default';
  var statsSnapshot = null;
  var refreshHandler = null;
  var rendered = {};    /* axis → 마지막으로 그린 로테이션 배너 */
  var pendingFade = {};
  var current = null;   /* 지금 화면의 로테이션 배너(필터·포커스·기본 히어로면 null) */
  var sessionId = null;
  var liveTimer = null;

  /* 가중치 DB: Supabase public_set_ranking 집계 + 순위 설정 */
  var rankingMap = null;
  var rankSettings = null;
  var lastCandidateCount = { style: 0, beauty: 0 };

  /* 자동 넘김 상태 */
  var siteSettings = null;   /* Supabase site_settings(ranking 행)의 hero* 저장값 (없으면 null) */
  var autoTimer = null;
  var autoOrder = {};        /* axis → 후보 배너 id 순서(설정 banners 순) */
  var lookByCand = {};       /* axis → { candidateId: look } (다음 배너 이미지 미리 받기용) */
  var preloaded = {};        /* 이미 미리 받은 modelImage 경로 */
  var pendingAuto = null;    /* 다음 autoTick 에서 choose() 에 요구할 배너 */

  function nowMs() { return Date.now(); }

  var ssOk = null;
  function sessionStorageOk() {
    if (ssOk !== null) return ssOk;
    try {
      var k = '__onfit_ss_probe__';
      window.sessionStorage.setItem(k, '1');
      window.sessionStorage.removeItem(k);
      ssOk = true;
    } catch (e) { ssOk = false; }
    return ssOk;
  }
  function getSessionId() {
    if (sessionId) return sessionId;
    var raw = rawGet('ss', SS_SESSION);
    if (raw) { sessionId = raw; return sessionId; }
    /* sessionStorage 자체를 쓸 수 없을 때만 runtime.sessionId 재사용(새로고침해도 같은 방문으로).
       새 탭·새 창은 sessionStorage 가 비어 있는 정상 환경이므로 여기서 새 세션 ID를 만든다. */
    if (!sessionStorageOk()) {
      var rt = loadRuntime();
      if (rt.sessionId) { sessionId = rt.sessionId; return sessionId; }
    }
    sessionId = uid('s');
    try { rawSet('ss', SS_SESSION, sessionId); } catch (e) {}
    return sessionId;
  }

  function loadRuntime() {
    var rt = readJSON('ls', LS_RUNTIME);
    if (!isObj(rt)) rt = {};
    if (!isObj(rt.lastShown)) rt.lastShown = {};
    if (!isObj(rt.recent)) rt.recent = {};
    rt.v = 1;
    return rt;
  }
  function saveRuntime(rt) {
    rt.v = 1;
    rt.updatedAt = new Date(nowMs()).toISOString();
    writeJSON('ls', LS_RUNTIME, rt);
  }
  function loadSeen() {
    var s = readJSON('ss', SS_SEEN);
    if (!isObj(s)) s = {};
    if (!isObj(s.imp)) s.imp = {};
    if (!isObj(s.click)) s.click = {};
    return s;
  }
  function saveSeen(s) { writeJSON('ss', SS_SEEN, s); }

  function loadStatsLocal() {
    var st = readJSON('ls', LS_STATS);
    if (!isObj(st)) st = { v: 1, appliedSnapshotAt: null, events: [] };
    if (!Array.isArray(st.events)) st.events = [];
    st.v = 1;
    return st;
  }
  function saveStatsLocal(st) { writeJSON('ls', LS_STATS, st); }
  function currentDaysMap() {
    return mergeStats(statsSnapshot, loadStatsLocal().events);
  }

  /* ── 후보: looks.json 의 해당 탭 세트 중 대표 모델 컷(modelImage)이 있는 세트 전체 ──
     hero-config.json banners 는 pinned(고정)·수동 우선순위(배열 순서·weight)·label 문구 지정용으로만 쓰고,
     배열에 없는 세트도 후보에 포함한다. banners 에서 enabled:false 로 둔 세트만 후보에서 뺀다. */
  function candidatesFor(axis, data, cfg) {
    var looks = ((data && data.looks) || []).filter(function (l) {
      return l && l.type === axis && l.modelImage && !l.solo && !l.hidden && !l.soldout;
    });
    var byId = {};
    looks.forEach(function (l) { byId[l.id] = l; });
    var bannerByLook = {};
    (cfg.banners || []).forEach(function (b) {
      if (!b || b.axis !== axis) return;
      var lid = b.lookId || b.id;
      if (lid) bannerByLook[lid] = b;
    });
    var out = [];
    var used = {};
    function pushLook(look) {
      if (!look || used[look.id]) return;
      var b = bannerByLook[look.id] || null;
      if (b && b.enabled === false) return;
      var title = look.keyMain || look.hook || look.name || look.id;
      var label = (b && b.label) ? String(b.label).slice(0, 60) : String(title).slice(0, 60);
      var banner = b ? {
        id: b.id, axis: axis, lookId: look.id, enabled: true, weight: b.weight,
        label: label || look.id, minShareOverride: b.minShareOverride, maxShareOverride: b.maxShareOverride, overrides: b.overrides
      } : {
        id: look.id, axis: axis, lookId: look.id, enabled: true, weight: 1.0,
        label: label || look.id, minShareOverride: null, maxShareOverride: null, overrides: null
      };
      used[look.id] = 1;
      out.push({ banner: banner, look: look, id: banner.id });
    }
    /* ① 수동 우선순위: banners 배열 순서 */
    (cfg.banners || []).forEach(function (b) {
      if (!b || b.axis !== axis || b.enabled === false) return;
      var lid = b.lookId || b.id;
      if (lid && byId[lid]) pushLook(byId[lid]);
    });
    /* ② 나머지 전체 세트(looks.json 순서) */
    looks.forEach(pushLook);
    var lmap = {};
    out.forEach(function (c) { lmap[c.id] = c.look; });
    lookByCand[axis] = lmap;
    lastCandidateCount[axis] = out.length;
    return out;
  }

  /* 3초 간격 전환에서도 사진이 텍스트보다 늦게 뜨지 않도록 다음 후보 모델 컷을 미리 받아 둔다 */
  function preloadLook(look) {
    if (!look || !look.modelImage) return;
    var src = look.modelImage;
    if (preloaded[src]) return;
    preloaded[src] = 1;
    try { var im = new Image(); im.decoding = 'async'; im.src = src; } catch (e) {}
  }
  function preloadNext(axis) {
    var order = autoOrder[axis] || [];
    var map = lookByCand[axis] || {};
    if (order.length < 2) return;
    var pos = current && current.axis === axis ? order.indexOf(current.bannerId) : -1;
    var nextId = order[(pos + 1) % order.length];
    if (nextId && map[nextId]) preloadLook(map[nextId]);
  }

  /* 사이트 설정(site_settings)이 있으면 weights 값 일부를 덮어쓴다 */
  function effectiveWeights() {
    var w = clone(config.weights);
    if (siteSettings) {
      var ci = num(siteSettings.heroClickInfluence, NaN);
      if (isFinite(ci)) w.clickInfluence = clamp(ci, 0, 2);
      var mn = num(siteSettings.heroMinShare, NaN);
      if (isFinite(mn)) w.minShare = clamp(mn, 0, 1);
      var mx = num(siteSettings.heroMaxShare, NaN);
      if (isFinite(mx)) w.maxShare = clamp(mx, 0, 1);
      if (w.minShare > w.maxShare) w.maxShare = w.minShare;
    }
    return w;
  }

  function makePick(chosenId, basis, idx, sKey, now, cfg, cands, shares) {
    var hit = null;
    for (var i = 0; i < cands.length; i++) if (cands[i].id === chosenId) { hit = cands[i]; break; }
    if (!hit) return null;
    var cfgNow = cfg || config;
    var si = (idx === undefined) ? slotIndex(now, cfgNow) : idx;
    var key = sKey || slotKey(hit.banner.axis, now, cfgNow);
    return {
      axis: hit.banner.axis,
      bannerId: hit.id,
      lookId: hit.look.id,
      look: hit.look,
      basis: basis,
      slotIndex: si,
      slotKey: key,
      pickedAt: now,
      share: shares && shares[hit.id] != null ? shares[hit.id] : null
    };
  }

  /* ── 고르기: app.js heroLook() 에서 필터·포커스가 없을 때만 호출 ── */
  function choose(axis, data) {
    var now = nowMs();
    var cfg = config;
    var cands = candidatesFor(axis, data, cfg);
    if (!cands.length) return null;
    var candIds = cands.map(function (c) { return c.id; });
    /* 후보 전체 순서 = candidatesFor 순서(설정 배너 수동 우선순위 → 나머지 세트 looks.json 순) */
    var order = candIds.slice();
    autoOrder[axis] = order.slice();

    /* 자동 넘김: autoTick 이 요청한 다음 배너를 먼저 처리 */
    if (pendingAuto && pendingAuto.axis === axis) {
      var wantId = pendingAuto.bannerId;
      pendingAuto = null;
      if (candIds.indexOf(wantId) !== -1) {
        var nowA = nowMs();
        var rtA = loadRuntime();
        var idxA = slotIndex(nowA, cfg);
        var sKeyA = slotKey(axis, nowA, cfg);
        var sidA = getSessionId();
        rtA.lastShown[axis] = { id: wantId, slotKey: sKeyA, pickedAt: nowA, basis: 'auto', sid: sidA, rev: cfg.revision || 1 };
        var recA = Array.isArray(rtA.recent[axis]) ? rtA.recent[axis] : [];
        var keptA = recA.filter(function (r) { return r && r.id && r.id !== wantId; });
        keptA.push({ id: wantId, t: nowA });
        rtA.recent[axis] = keptA.slice(-12);
        rtA.sessionId = sidA;
        rtA.visitAt = nowA;
        saveRuntime(rtA);
        return makePick(wantId, 'auto', idxA, sKeyA, nowA, cfg, cands, null);
      }
    }

    var cfgCands = { banners: cands.map(function (c) { return c.banner; }), weights: effectiveWeights() };
    var res = computeShares(cfgCands, currentDaysMap(), axis, now, rankingMap, rankSettings);
    var shares = {};
    var sum = 0;
    candIds.forEach(function (id) { var v = res.shares[id] || 0; shares[id] = v; sum += v; });
    if (sum > 0) candIds.forEach(function (id) { shares[id] = shares[id] / sum; });

    var rt = loadRuntime();
    var idx = slotIndex(now, cfg);
    var sKey = slotKey(axis, now, cfg);
    var last = rt.lastShown[axis] || null;
    var sessId = getSessionId();
    var cooldownMs = Math.max(0, cfg.rotation.visitCooldownMinutes) * 60000;

    /* 순환 끄기: 고정 배너(pinned) 또는 확률 최대 배너 고정 */
    if (!cfg.rotation.enabled) {
      var pin = cfg.pinned && cfg.pinned[axis];
      var fixedId = (pin && candIds.indexOf(pin) !== -1) ? pin : argmaxShare(candIds, shares);
      if (!fixedId) return null;
      var fixedPick = makePick(fixedId, 'pin', idx, sKey, now, cfg, cands, shares);
      /* 순환 끄기 상태의 고정 노출은 성과 통계에 반영하지 않는다 — 고정 배너가 자기 노출 때문에
         다음 계산에서 밀려나거나 통계가 왜곡되지 않게(또는 관리자가 순환을 다시 켰을 때 기준이 흐려지지 않게) */
      if (fixedPick) fixedPick.noStats = true;
      return fixedPick;
    }

    /* 유지 조건: 같은 슬롯 · 후보에 있음 · 같은 방문(세션) · 30분 쿨다운 안 */
    var keep = false;
    if (last && candIds.indexOf(last.id) !== -1 && last.slotKey === sKey) {
      if (!cfg.rotation.changeOnVisit) keep = true;
      else if (last.sid && last.sid !== sessId) keep = false;       /* 새 탭·새 세션 = 새 방문 */
      else if (now - num(last.pickedAt, 0) >= cooldownMs) keep = false; /* 30분 지나 새 방문 */
      else if (last.rev && last.rev !== (cfg.revision || 1)) keep = false; /* 관리자가 설정 저장(revision 변경) */
      else keep = true;
    }
    if (keep) {
      return makePick(last.id, last.basis || 'slot', idx, sKey, now, cfg, cands, shares);
    }

    /* 새로 추첨 */
    var basis;
    if (!last) basis = 'init';
    else if (last.slotKey !== sKey) basis = 'slot';
    else if (candIds.indexOf(last.id) === -1) basis = 'init';
    else basis = 'visit';

    var rev = cfg.revision || 1;
    var slotStr = idx === null ? 'off' : idx;
    var seed;
    if (basis === 'visit' && cfg.rotation.changeOnVisit) {
      seed = 'onfit|' + axis + '|' + sessId + '|' + slotStr + '|' + rev;
    } else {
      seed = 'onfit|' + axis + '|' + slotStr + '|' + rev;
    }

    /* 직전 배너 + 최근 30분 안에 보여 준 배너는 제외 (후보가 2개 이상일 때) */
    var exclude = [];
    if (last && last.id) exclude.push(last.id);
    var recent = Array.isArray(rt.recent[axis]) ? rt.recent[axis] : [];
    recent.forEach(function (r) {
      if (r && r.id && (now - num(r.t, 0)) < cooldownMs) exclude.push(r.id);
    });

    var pickedId = pickWeighted(shares, order, prng(seed), exclude);
    if (!pickedId) return null;

    rt.lastShown[axis] = {
      id: pickedId,
      slotKey: sKey,
      pickedAt: now,
      basis: basis,
      sid: sessId,
      rev: rev
    };
    var kept = recent.filter(function (r) { return r && r.id && (now - num(r.t, 0)) < cooldownMs && r.id !== pickedId; });
    kept.push({ id: pickedId, t: now });
    rt.recent[axis] = kept.slice(-12);
    rt.sessionId = sessId;
    rt.visitAt = now;
    saveRuntime(rt);

    return makePick(pickedId, basis, idx, sKey, now, cfg, cands, shares);
  }

  /* ── 노출·클릭 기록 ── */
  function recordEvent(kind, pick, now) {
    if (!pick || !pick.bannerId) return;
    var st = loadStatsLocal();
    var ev = {
      k: kind === 'click' ? 'click' : 'imp',
      b: pick.bannerId,
      a: pick.axis,
      t: now,
      d: kstDateStr(now),
      v: visitorId(),
      s: getSessionId(),
      si: pick.slotIndex === null || pick.slotIndex === undefined ? null : pick.slotIndex,
      bas: pick.basis || 'slot'
    };
    st.events.push(ev);
    var cutoff = now - config.weights.windowDays * 86400000;
    st.events = st.events.filter(function (e) { return e && num(e.t, 0) > cutoff; });
    if (st.events.length > MAX_EVENTS) st.events = st.events.slice(-MAX_EVENTS);
    st.updatedAt = new Date(now).toISOString();
    saveStatsLocal(st);
  }

  function recordImpression(axis, pick) {
    if (!pick || pick.noStats || (axis !== 'style' && axis !== 'beauty')) return;
    if (typeof document !== 'undefined' && document.visibilityState && document.visibilityState !== 'visible') return;
    var seen = loadSeen();
    var slotStr = pick.slotIndex === null || pick.slotIndex === undefined ? 'off' : pick.slotIndex;
    var key = pick.bannerId + '|' + slotStr;
    if (seen.imp[key]) return;
    seen.imp[key] = 1;
    saveSeen(seen);
    recordEvent('impression', pick, nowMs());
  }

  function clicked() {
    var p = current;
    if (!p || !p.bannerId || p.noStats) return;
    if (p.axis !== 'style' && p.axis !== 'beauty') return;
    var seen = loadSeen();
    var key = p.bannerId + '|' + kstDateStr(nowMs());
    if (seen.click[key]) return;
    seen.click[key] = 1;
    saveSeen(seen);
    recordEvent('click', p, nowMs());
  }

  /* ── 페이드 CSS 주입(.hero--switching) — style.css 를 건드리지 않기 위해 여기서 한 번만 ── */
  function ensureStyle() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById('onfit-hero-rotate-style')) return;
    var st = document.createElement('style');
    st.id = 'onfit-hero-rotate-style';
    st.textContent =
      '#hero.hero--switching{opacity:.35;transition:opacity .16s ease}' +
      '@media (prefers-reduced-motion: reduce){#hero.hero--switching{opacity:1;transition:none}}';
    document.head.appendChild(st);
  }

  function heroChanged(axis, pick) {
    var prev = rendered[axis];
    if (!pick) return false;
    return !prev || prev.bannerId !== pick.bannerId;
  }

  /* setHero()가 DOM을 바꾸기 직전 호출 */
  function beforeRender(axis, pick, heroEl) {
    ensureStyle();
    if (!heroEl) { pendingFade[axis] = false; return; }
    if (!pick) {
      current = null;
      pendingFade[axis] = false;
      heroEl.classList.remove('hero--switching');
      return;
    }
    var fadeMs = num(config.rotation.transitionFadeMs, 350);
    var reduced = false;
    try { reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}
    if (heroChanged(axis, pick) && fadeMs > 0 && !reduced) {
      heroEl.classList.add('hero--switching');
      pendingFade[axis] = true;
    } else {
      pendingFade[axis] = false;
    }
  }

  /* setHero()가 DOM을 다 채운 뒤 호출 */
  function afterRender(axis, pick, heroEl) {
    if (!pick) { current = null; return; }
    var now = nowMs();
    rendered[axis] = {
      bannerId: pick.bannerId,
      lookId: pick.lookId || pick.look.id,
      basis: pick.basis,
      slotIndex: pick.slotIndex,
      at: now
    };
    current = pick;
    if (heroEl && pendingFade[axis]) {
      pendingFade[axis] = false;
      var done = function () { try { heroEl.classList.remove('hero--switching'); } catch (e) {} };
      if (window.requestAnimationFrame) {
        window.requestAnimationFrame(function () { window.requestAnimationFrame(done); });
      } else {
        setTimeout(done, 30);
      }
    }
    bindHeroInteractions(heroEl);
    recordImpression(axis, pick);
    scheduleLiveSwap(axis, heroEl);
    preloadNext(axis);
    if (!autoTimer) scheduleAuto();
  }

  /* ── 자동 넘김(초 단위) ─────────────────────────────────────────────── */
  function reducedMotion() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }
  function autoRotateEnabled() {
    if (!config.rotation.enabled) return false;
    if (siteSettings && siteSettings.heroRotateOn === false) return false;
    if (reducedMotion()) return false;
    return true;
  }
  function effectiveIntervalSeconds() {
    var s = siteSettings ? num(siteSettings.heroIntervalSec, NaN) : NaN;
    if (isFinite(s) && s >= 1) return clamp(Math.round(s), 1, 600);
    var c = num(config.rotation.intervalSeconds, DEFAULT_CONFIG.rotation.intervalSeconds);
    return clamp(Math.round(isFinite(c) ? c : 3), 1, 600);
  }
  function clearAuto() { if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; } }
  function scheduleAuto() {
    clearAuto();
    if (!autoRotateEnabled()) return;
    if (!current || !current.axis) return;
    autoTimer = setTimeout(autoTick, effectiveIntervalSeconds() * 1000);
  }
  function autoTick() {
    autoTimer = null;
    if (!autoRotateEnabled()) return;
    if (!current || !current.axis) return;
    if (typeof document !== 'undefined' && document.visibilityState && document.visibilityState !== 'visible') { scheduleAuto(); return; }
    var axis = current.axis;
    var order = autoOrder[axis] || [];
    if (order.length > 1) {
      var pos = order.indexOf(current.bannerId);
      var nextId = order[(pos + 1) % order.length];
      var nxtLook = (lookByCand[axis] || {})[nextId];
      if (nxtLook) preloadLook(nxtLook);
      pendingAuto = { axis: axis, bannerId: nextId };
      try { refresh(axis); } catch (e) {}
    }
    scheduleAuto();
  }
  /* 탭·호버·포커스하면 남은 시간을 처음부터 다시 센다 */
  function bindHeroInteractions(heroEl) {
    if (!heroEl || heroEl.__onfitHeroAutoBound) return;
    heroEl.__onfitHeroAutoBound = true;
    var reset = function () { if (autoTimer) scheduleAuto(); };
    ['pointerenter', 'pointerdown', 'touchstart', 'click', 'focusin', 'keydown'].forEach(function (ev) {
      try { heroEl.addEventListener(ev, reset, { passive: true }); } catch (e) { try { heroEl.addEventListener(ev, reset, false); } catch (e2) {} }
    });
  }
  function applySiteSettings(s) {
    var hasAny = isObj(s) && (s.heroIntervalSec != null || typeof s.heroRotateOn === 'boolean' ||
      s.heroClickInfluence != null || s.heroMinShare != null || s.heroMaxShare != null);
    siteSettings = hasAny ? s : null;
    if (autoTimer || (current && current.axis)) scheduleAuto();
  }
  function loadSiteSettings() {
    var R = window.ONFIT_RANKING;
    if (!R) return;
    try {
      if (typeof R.loadHeroSettings === 'function') {
        Promise.resolve(R.loadHeroSettings()).then(applySiteSettings).catch(function () {});
      } else if (typeof R.loadSettings === 'function') {
        Promise.resolve(R.loadSettings()).then(applySiteSettings).catch(function () {});
      }
    } catch (e) {}
  }

  /* ── liveSwap(기본 false): 페이지를 열어 둔 채 슬롯 경계에서만 페이드 교체 ── */
  function scheduleLiveSwap(axis, heroEl) {
    if (liveTimer) { clearTimeout(liveTimer); liveTimer = null; }
    if (!config.rotation.enabled || !config.rotation.liveSwap) return;
    var hours = Number(config.rotation.intervalHours);
    if (!(hours > 0)) return;
    var intervalMs = hours * 3600 * 1000;
    var now = nowMs();
    var nextBoundary = anchorMs(config) + (Math.floor((now - anchorMs(config)) / intervalMs) + 1) * intervalMs;
    var wait = Math.max(1000, nextBoundary - now + 500);
    liveTimer = setTimeout(function () {
      liveTimer = null;
      if (typeof document !== 'undefined' && document.visibilityState && document.visibilityState !== 'visible') {
        scheduleLiveSwap(axis, heroEl);
        return;
      }
      var inView = true;
      try {
        if (heroEl && heroEl.getBoundingClientRect) {
          var r = heroEl.getBoundingClientRect();
          var vh = window.innerHeight || document.documentElement.clientHeight || 0;
          inView = r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < vh;
        }
      } catch (e) {}
      if (!inView) {
        /* 화면 밖이면 1분 뒤 다시 확인 (그때 화면 안이면 교체) */
        liveTimer = setTimeout(function () { liveTimer = null; scheduleLiveSwap(axis, heroEl); }, 60000);
        return;
      }
      refresh(axis);
    }, wait);
  }

  /* ── 설정·스냅샷 로드 ── */
  function fireRefreshAll() {
    if (typeof refreshHandler !== 'function') return;
    AXES.forEach(function (axis) { try { refreshHandler(axis); } catch (e) {} });
  }
  function setRefreshHandler(fn) { refreshHandler = typeof fn === 'function' ? fn : null; }
  function refresh(axis) { if (typeof refreshHandler === 'function') refreshHandler(axis); }

  function loadConfigAsync() {
    if (typeof fetch !== 'function') return;
    var override = readJSON('ls', LS_CONFIG);
    if (override) {
      config = validateConfig(override);
      configSource = 'localStorage';
      return; /* 로컬 저장 설정이 파일보다 우선 */
    }
    fetch(CONFIG_URL, { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (raw) {
        if (override) return;
        var next = validateConfig(raw);
        var changed = JSON.stringify(next) !== JSON.stringify(config);
        config = next;
        configSource = 'file';
        if (changed) fireRefreshAll();
      })
      .catch(function () { /* 파일이 없거나 깨지면 내장 기본값 유지 */ });
  }

  function loadSnapshotAsync() {
    if (typeof fetch !== 'function') return;
    fetch(STATS_URL, { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (snap) {
        if (isObj(snap) && isObj(snap.banners)) statsSnapshot = snap;
      })
      .catch(function () { /* 스냅샷 404·파싱 실패 → 로컬 이벤트만으로 계산 */ });
  }

  function init() {
    var override = readJSON('ls', LS_CONFIG);
    if (override) { config = validateConfig(override); configSource = 'localStorage'; }
    ensureStyle();
    loadConfigAsync();
    loadSnapshotAsync();
    loadSiteSettings();
    try {
      var mq = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
      if (mq) {
        var onMq = function () { if (reducedMotion()) clearAuto(); else if (!autoTimer) scheduleAuto(); };
        if (mq.addEventListener) mq.addEventListener('change', onMq);
        else if (mq.addListener) mq.addListener(onMq);
      }
    } catch (e) {}
    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible' && current) recordImpression(current.axis, current);
      });
    }
  }

  /* ── 진단용(테스트·관리자 확인) ── */
  function debug() {
    var rt = loadRuntime();
    var st = loadStatsLocal();
    return {
      version: VERSION,
      configSource: configSource,
      revision: config.revision,
      lastShown: rt.lastShown,
      recent: rt.recent,
      sessionId: getSessionId(),
      rendered: rendered,
      current: current ? { axis: current.axis, bannerId: current.bannerId, basis: current.basis, slotIndex: current.slotIndex } : null,
      events: st.events.length,
      snapshot: !!statsSnapshot,
      heroAuto: {
        enabled: autoRotateEnabled(),
        intervalSec: effectiveIntervalSeconds(),
        timer: !!autoTimer,
        siteSettings: siteSettings || null,
        order: autoOrder
      },
      candidateCount: { style: lastCandidateCount.style, beauty: lastCandidateCount.beauty },
      rankingRows: rankingMap ? Object.keys(rankingMap).length : 0
    };
  }

  window.ONFIT_HERO_ROTATE = {
    version: VERSION,
    choose: choose,
    beforeRender: beforeRender,
    afterRender: afterRender,
    clicked: clicked,
    refresh: refresh,
    setRefreshHandler: setRefreshHandler,
    getConfig: function () { return config; },
    setRanking: function (map, settings) {
      rankingMap = (map && typeof map === 'object') ? map : null;
      rankSettings = (settings && typeof settings === 'object') ? settings : null;
    },
    getCandidates: function (axis, data) {
      return candidatesFor(axis, data, config).map(function (c) {
        return { id: c.id, lookId: c.look.id, label: c.banner.label, weight: c.banner.weight };
      });
    },
    getAutoInfo: function () {
      return {
        enabled: autoRotateEnabled(),
        intervalSec: effectiveIntervalSeconds(),
        timer: !!autoTimer,
        siteSettings: siteSettings || null,
        current: current ? { axis: current.axis, bannerId: current.bannerId, basis: current.basis } : null,
        candidateCount: { style: lastCandidateCount.style, beauty: lastCandidateCount.beauty },
        rankingRows: rankingMap ? Object.keys(rankingMap).length : 0,
        weights: effectiveWeights()
      };
    },
    resetAutoTimer: function () { if (autoTimer) scheduleAuto(); },
    debug: debug,
    engine: {
      DEFAULT_CONFIG: DEFAULT_CONFIG,
      validateConfig: validateConfig,
      xmur3: xmur3,
      mulberry32: mulberry32,
      prng: prng,
      slotIndex: slotIndex,
      slotKey: slotKey,
      mergeStats: mergeStats,
      computeShares: computeShares,
      pickWeighted: pickWeighted,
      applySiteSettings: applySiteSettings,
      effectiveIntervalSeconds: effectiveIntervalSeconds
    }
  };

  init();
})();

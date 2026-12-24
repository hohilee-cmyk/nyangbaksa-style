/* 온핏 ONFIT — 방문·클릭 집계 (analytics.js)
   ─────────────────────────────────────────────────────────────────────────────
   하는 일
     · 페이지 방문(방문자) 기록 ............ kind = 'visit'
     · 세트 카드 클릭 ...................... kind = 'card_click'
     · 카드 안 상품 링크 클릭 .............. kind = 'buy_click'
     · 공유 링크(s/{세트ID}.html·?set=) 유입 kind = 'set_view'
   저장처
     · assets/analytics-config.js 에 supabaseUrl·supabaseAnonKey 가 채워지면 → Supabase analytics_events 표로 자동 전송
     · 비어 있으면 → 이 브라우저 localStorage(onfit_analytics_v1)에만 저장
   관리자 페이지(admin.html)는 ONFIT_ANALYTICS.fetchRemoteEvents() / localEvents() / summarize() 로 통계를 그린다.
   페이지 역할은 script 태그의 data-page 로 구분한다: 'home'(기본) · 'share'(s/ 세트 페이지, data-set 필요) · 'admin'(기록 안 함) */
(function () {
  'use strict';

  var CFG = window.ONFIT_CONFIG || {};
  var SB_URL = String(CFG.supabaseUrl || window.SUPABASE_URL || '').replace(/\/+$/, '');
  var SB_KEY = String(CFG.supabaseAnonKey || window.SUPABASE_ANON_KEY || '');
  var SB_ON = /^https?:\/\//.test(SB_URL) && SB_KEY.length > 20;
  var SITE = 'onfit';
  var LKEY = 'onfit_analytics_v1';
  var VKEY = 'onfit_visitor_v1';
  var SKEY = 'onfit_session_v1';
  var MAX_EVENTS = 4000;
  var memStore = null; /* localStorage를 못 쓰는 브라우저(시크릿 모드 등) 대비 */

  var scriptEl = document.currentScript;
  var PAGE = (scriptEl && scriptEl.getAttribute('data-page')) || 'home';
  var PAGE_SET = (scriptEl && scriptEl.getAttribute('data-set')) || '';

  function kstDate(ts) {
    var d = new Date((typeof ts === 'number' ? ts : Date.now()) + 9 * 3600 * 1000);
    return d.toISOString().slice(0, 10);
  }

  function uid(prefix) {
    var s = '';
    try {
      var buf = new Uint8Array(8);
      (window.crypto || window.msCrypto).getRandomValues(buf);
      for (var i = 0; i < buf.length; i++) s += ('0' + buf[i].toString(16)).slice(-2);
    } catch (e) {
      s = Math.random().toString(16).slice(2, 10) + Math.random().toString(16).slice(2, 6);
    }
    return prefix + '_' + Date.now().toString(36) + s.slice(0, 10);
  }

  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function ssGet(k) { try { return window.sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { window.sessionStorage.setItem(k, v); } catch (e) {} }
  function ssDel(k) { try { window.sessionStorage.removeItem(k); } catch (e) {} }

  var _vid = lsGet(VKEY) || '';
  function getVisitor() {
    if (!_vid) { _vid = uid('v'); lsSet(VKEY, _vid); }
    return _vid;
  }
  var _sid = ssGet(SKEY) || '';
  function getSession() {
    if (!_sid) { _sid = uid('s'); ssSet(SKEY, _sid); }
    return _sid;
  }

  function load() {
    if (memStore) return memStore;
    try {
      var o = JSON.parse(lsGet(LKEY) || 'null');
      if (o && o.v === 1 && o.events && o.events.length != null) { memStore = o; return o; }
    } catch (e) {}
    memStore = { v: 1, events: [] };
    return memStore;
  }
  function save(s) {
    memStore = s;
    var ok = lsSet(LKEY, JSON.stringify(s));
    if (!ok) {
      /* 저장 공간이 부족하면 오래된 기록부터 절반 버리고 한 번 더 */
      try {
        s.events = s.events.slice(Math.floor(s.events.length / 2));
        lsSet(LKEY, JSON.stringify(s));
      } catch (e) {}
    }
  }

  function post(kind, setId) {
    if (!SB_ON) return;
    try {
      var body = JSON.stringify([{
        site: SITE,
        kind: kind,
        set_id: setId || null,
        visitor_id: getVisitor(),
        session_id: getSession(),
        path: String(window.location.pathname || '').slice(0, 160),
        referrer: (document.referrer || '').slice(0, 200) || null
      }]);
      fetch(SB_URL + '/rest/v1/analytics_events', {
        method: 'POST',
        keepalive: true,
        headers: {
          'Content-Type': 'application/json',
          'apikey': SB_KEY,
          'Authorization': 'Bearer ' + SB_KEY,
          'Prefer': 'return=minimal'
        },
        body: body
      }).catch(function () {});
    } catch (e) {}
  }

  function track(kind, setId) {
    var ev = { k: kind, d: kstDate(), t: Date.now(), id: setId || null, v: getVisitor() };
    var s = load();
    s.events.push(ev);
    if (s.events.length > MAX_EVENTS) s.events = s.events.slice(-MAX_EVENTS);
    save(s);
    post(kind, setId);
  }

  /* ── 주소에서 세트 ID 읽기 (?set= · ?id= · ?look= · #look-<id>) ── */
  function setIdFromUrl() {
    try {
      var q = String(window.location.search || '').replace(/^\?/, '');
      var keys = ['set', 'id', 'look', 'looks'];
      var found = '';
      q.split('&').forEach(function (pair) {
        if (!pair) return;
        var kv = pair.split('=');
        if (keys.indexOf(decodeURIComponent(kv[0]).toLowerCase()) === -1) return;
        var v = decodeURIComponent(kv.slice(1).join('=').replace(/\+/g, ' ')).trim();
        if (v) found = v;
      });
      if (found) return found;
      var h = String(window.location.hash || '').replace(/^#/, '').trim();
      if (!h || h === 'beauty' || h === 'style') return '';
      return h.indexOf('look-') === 0 ? h.slice(5) : h;
    } catch (e) { return ''; }
  }

  /* ── 세트 카드 클릭 측정: 카드(.look) 안 어디를 눌러도 1클릭, 상품 링크(a.buy·.picks a)는 구매 클릭으로 따로 셈.
        같은 페이지에서 같은 카드는 한 번만 센다. 공유 버튼·찜 버튼은 세지 않는다. ── */
  var seen = {};
  function bindClicks() {
    document.addEventListener('click', function (e) {
      try {
        var t = e.target;
        if (t && t.nodeType !== 1) t = t.parentElement;
        if (!t || !t.closest) return;
        if (t.closest('[data-share]') || t.closest('.wish-btn') || t.closest('.member-modal') || t.closest('.member-drawer') || t.closest('.copy-btn')) return;
        /* 생활·핫딜 카드(.lcard) — data-set-id 에 상품 ID(living-...) */
        var lcard = t.closest('.lcard');
        if (lcard) {
          var lid = lcard.getAttribute('data-set-id') || '';
          if (!lid) return;
          if (t.closest('a.lcard-link') || t.closest('[data-copy-link]')) return;
          var lIsBuy = !!(t.closest('a.lcard-go'));
          var lKey = lid + (lIsBuy ? '|buy' : '|card');
          if (seen[lKey]) return;
          seen[lKey] = 1;
          track(lIsBuy ? 'buy_click' : 'card_click', lid);
          return;
        }
        var card = t.closest('.look');
        if (!card || !card.id || card.id.indexOf('look-') !== 0) return;
        var id = card.id.slice(5);
        if (!id) return;
        var isBuy = !!(t.closest('a.buy') || t.closest('.picks a'));
        var key = id + (isBuy ? '|buy' : '|card');
        if (seen[key]) return;
        seen[key] = 1;
        track(isBuy ? 'buy_click' : 'card_click', id);
      } catch (err) {}
    }, true);
  }

  /* ── 집계: 정규화된 이벤트 배열 → 방문자·기간별 세트 클릭 수 ──
        정규화 이벤트 = { kind, date:'YYYY-MM-DD', visitorId, setId }
        기간: 오늘(diff 0) · 7일(diff < 7) · 30일(diff < 30) — 한국 날짜(KST) 기준
        daily: 날짜별 방문자 추이 그래프용 { 'YYYY-MM-DD': { uv, pv } } — 같은 방문 기록(kind='visit')을 한 번 더 세어 만든다 */
  function summarize(events, todayK) {
    var today = todayK || kstDate();
    var t0 = Date.parse(today + 'T00:00:00Z');
    var uv = { today: {}, week: {}, total: {} };
    var pv = { today: 0, week: 0, total: 0 };
    var clicks = { today: {}, '7d': {}, '30d': {} };
    var daily = {};
    var list = events || [];
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (!e || !e.date) continue;
      var diff = Math.round((t0 - Date.parse(e.date + 'T00:00:00Z')) / 86400000);
      if (!(diff >= 0)) continue;
      var vid = e.visitorId || 'x';
      if (e.kind === 'visit') {
        pv.total++; uv.total[vid] = 1;
        if (diff < 7) { pv.week++; uv.week[vid] = 1; }
        if (diff === 0) { pv.today++; uv.today[vid] = 1; }
        var day = daily[e.date];
        if (!day) day = daily[e.date] = { uv: {}, pv: 0 };
        day.pv++; day.uv[vid] = 1;
      } else if (e.setId) {
        var add = function (bucket) {
          var o = clicks[bucket][e.setId];
          if (!o) o = clicks[bucket][e.setId] = { card: 0, buy: 0, view: 0, total: 0 };
          if (e.kind === 'card_click') o.card++;
          else if (e.kind === 'buy_click') o.buy++;
          else if (e.kind === 'set_view') o.view++;
          else return;
          o.total++;
        };
        if (diff === 0) add('today');
        if (diff < 7) add('7d');
        if (diff < 30) add('30d');
      }
    }
    var dailyOut = {};
    Object.keys(daily).forEach(function (d) {
      dailyOut[d] = { uv: Object.keys(daily[d].uv).length, pv: daily[d].pv };
    });
    return {
      uv: { today: Object.keys(uv.today).length, week: Object.keys(uv.week).length, total: Object.keys(uv.total).length },
      pv: pv,
      clicks: clicks,
      daily: dailyOut,
      eventCount: list.length
    };
  }

  /* 로컬(localStorage) 이벤트 → 정규화 이벤트 */
  function localEvents() {
    var s = load();
    var out = [];
    for (var i = 0; i < s.events.length; i++) {
      var e = s.events[i];
      out.push({ kind: e.k, date: e.d, visitorId: e.v || 'local', setId: e.id || null, t: e.t || 0 });
    }
    return out;
  }

  /* Supabase analytics_events → 정규화 이벤트 (관리자 로그인 세션의 access token 필요)
     — analytics_events SELECT 는 관리자만 가능하므로 반드시 accessToken 을 넘긴다. */
  function fetchRemoteEvents(limit, accessToken) {
    if (!SB_ON) return Promise.resolve(null);
    if (!accessToken) return Promise.reject(new Error('관리자 로그인이 필요해요.'));
    var url = SB_URL + '/rest/v1/analytics_events?select=kind,set_id,visitor_id,created_at' +
      '&site=eq.' + encodeURIComponent(SITE) + '&order=created_at.desc&limit=' + (limit || 30000);
    return fetch(url, { cache: 'no-store', headers: { 'apikey': SB_KEY, 'Authorization': 'Bearer ' + accessToken } })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (rows) {
        var out = [];
        (rows || []).forEach(function (r) {
          var t = Date.parse(r.created_at);
          out.push({ kind: r.kind, date: kstDate(isNaN(t) ? Date.now() : t), visitorId: r.visitor_id || 'x', setId: r.set_id || null, t: t || 0 });
        });
        return out;
      });
  }

  /* 공개 순위 집계 RPC — anon key 로 호출 가능. 원본 행 없이 set_id별 집계만 돌려준다. */
  function fetchRanking(days) {
    if (!SB_ON) return Promise.resolve({});
    var d = Math.round(Number(days) || 30);
    if (!(d >= 1)) d = 1;
    if (d > 365) d = 365;
    return fetch(SB_URL + '/rest/v1/rpc/public_set_ranking', {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', 'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY },
      body: JSON.stringify({ days: d })
    }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (rows) {
        var map = {};
        (rows || []).forEach(function (r) {
          if (!r || !r.set_id) return;
          map[r.set_id] = {
            set_id: r.set_id,
            card_click: Number(r.card_click) || 0,
            set_view: Number(r.set_view) || 0,
            buy_click: Number(r.buy_click) || 0,
            card_click_7d: Number(r.card_click_7d) || 0,
            set_view_7d: Number(r.set_view_7d) || 0,
            score: Number(r.score) || 0
          };
        });
        return map;
      });
  }

  function clearLocal() {
    memStore = { v: 1, events: [] };
    lsSet(LKEY, JSON.stringify(memStore));
  }

  window.ONFIT_ANALYTICS = {
    site: SITE,
    sbOn: SB_ON,
    supabaseUrl: SB_URL,
    supabaseKey: SB_KEY,
    kstDate: kstDate,
    sbHeaders: function () {
      return { 'Content-Type': 'application/json', 'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY };
    },
    track: track,
    localEvents: localEvents,
    fetchRemoteEvents: fetchRemoteEvents,
    fetchRanking: fetchRanking,
    summarize: summarize,
    clearLocal: clearLocal
  };

  /* ── 페이지 방문 기록 ── */
  try {
    if (PAGE === 'admin') return; /* 관리자 페이지는 방문으로 세지 않는다 */
    getVisitor(); getSession();
    if (PAGE === 'share' && PAGE_SET) {
      /* s/{세트ID}.html 로 들어왔다 → 곧 ../?set=ID 로 넘어가므로 여기서는 세트 유입(set_view)만 기록 */
      track('set_view', PAGE_SET);
      ssSet('onfit_sv_' + PAGE_SET, String(Date.now()));
    } else {
      track('visit', null);
      var urlSet = setIdFromUrl();
      if (urlSet) {
        var seenAt = Number(ssGet('onfit_sv_' + urlSet) || 0);
        if (seenAt && Date.now() - seenAt < 60000) ssDel('onfit_sv_' + urlSet);
        else track('set_view', urlSet);
      }
      bindClicks();
    }
  } catch (e) {}
})();

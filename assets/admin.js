/* 온핏 ONFIT 관리자 페이지 (admin.html)
   ─────────────────────────────────────────────────────────────────────────────
   · 로그인: Supabase Auth signInWithPassword (관리자 계정 hohilee@gmail.com)
             세션은 sessionStorage(onfit_admin_session_v2)에만 보관하고, 로그아웃 버튼으로 지운다.
             access token 으로 set_edits·analytics_events·site_settings 를 읽고 쓴다.
   · 통계:  오늘/7일/전체 방문자(UV) · 기간별(오늘/7일/30일) 세트별 클릭 수 — Supabase 또는 localStorage
   · 순위:  public_set_ranking 집계 + site_settings(ranking) 설정으로 A/B/C 구간·점수·현재 1등을 보여 준다.
             같은 설정에 히어로 배너 자동 넘김(heroIntervalSec 초 · heroRotateOn)과
             히어로 가중치(heroClickInfluence · heroMinShare · heroMaxShare)도 함께 저장한다.
   · 편집:  세트 목록에서 하나를 골라 제목·카테고리(코디 5 / 뷰티 6)·가격·설명·모델 이미지를 고치고 저장.
             Supabase 가 설정되면 set_edits 표에 저장(사이트가 읽어 반영), 설정 전에는 이 브라우저에 저장 +
             [변경분 JSON 내려받기].
   · 주소:  http://onfit.kro.kr/admin.html  (사이트 어디에도 링크하지 않는다)
             미리보기 샘플 통계: admin.html?demo=1 */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var SESSION_KEY = 'onfit_admin_session_v2';
  var ANALYTICS = window.ONFIT_ANALYTICS || {};
  var EDITS = window.ONFIT_EDITS || {};
  var SB_ON = !!(EDITS.sbOn || ANALYTICS.sbOn);

  var state = {
    data: null, looks: [], items: {}, livingItems: [], edits: {}, loaded: false,
    stats: null, statsSource: 'local',
    period: 'today', statsType: 'all', statsQ: '', statsZero: false,
    editType: 'all', editOnly: false, editQ: '',
    selectedId: null, imgMode: 'keep', newImage: '',
    demo: /[?&]demo=1(&|$)/.test(window.location.search),
    view: 'stats', session: null,
    ranking: {}, rankSettings: null, rankingRows: [], heroCfg: null,
    trend: { preset: '7d', from: '', to: '' }, trendSvgDays: null
  };

  /* ── 인증(Supabase Auth) ───────────────────────────────────────────── */
  function sbCfg() {
    var CFG = window.ONFIT_CONFIG || {};
    return {
      url: String(CFG.supabaseUrl || '').replace(/\/+$/, ''),
      key: String(CFG.supabaseAnonKey || '')
    };
  }
  function loadSession() {
    try {
      var raw = window.sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      var s = JSON.parse(raw);
      return (s && s.access_token) ? s : null;
    } catch (e) { return null; }
  }
  function saveSession(s) {
    try { window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch (e) {}
  }
  function clearSession() {
    try { window.sessionStorage.removeItem(SESSION_KEY); } catch (e) {}
  }
  function authMsg(d, status) {
    if (d) {
      if (d.error === 'invalid_credentials' || d.error_code === 'invalid_credentials') return '이메일 또는 비밀번호가 맞지 않아요.';
      if (d.error === 'email_not_confirmed' || d.error_code === 'email_not_confirmed') return '이메일 인증이 필요해요.';
      if (d.error_description) return String(d.error_description);
      if (d.msg) return String(d.msg);
      if (d.message) return String(d.message);
      if (d.error && typeof d.error === 'string') return d.error;
    }
    return '로그인에 실패했어요. (HTTP ' + status + ')';
  }
  function authPost(path, body) {
    var c = sbCfg();
    return fetch(c.url + path, {
      method: 'POST',
      cache: 'no-store',
      headers: { 'apikey': c.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (d) {
        if (!r.ok) throw new Error(authMsg(d, r.status));
        return d;
      });
    });
  }
  function authLogin(email, password) {
    return authPost('/auth/v1/token?grant_type=password', { email: email, password: password });
  }
  function authRefresh(refreshToken) {
    return authPost('/auth/v1/token?grant_type=refresh_token', { refresh_token: refreshToken });
  }
  function authLogout(token) {
    var c = sbCfg();
    try {
      fetch(c.url + '/auth/v1/logout', {
        method: 'POST',
        headers: { 'apikey': c.key, 'Authorization': 'Bearer ' + token }
      }).catch(function () {});
    } catch (e) {}
  }
  function ensureSession() {
    var s = state.session || loadSession();
    if (!s) return Promise.resolve(null);
    var now = Math.floor(Date.now() / 1000);
    if (s.expires_at && s.expires_at > now + 60) { state.session = s; return Promise.resolve(s); }
    if (!s.refresh_token) { clearSession(); state.session = null; return Promise.resolve(null); }
    return authRefresh(s.refresh_token).then(function (ns) {
      if (!ns || !ns.access_token) throw new Error('세션 갱신 실패');
      var merged = {};
      Object.keys(s).forEach(function (k) { merged[k] = s[k]; });
      Object.keys(ns).forEach(function (k) { merged[k] = ns[k]; });
      saveSession(merged); state.session = merged;
      return merged;
    }).catch(function () {
      clearSession(); state.session = null; return null;
    });
  }
  function activeToken() {
    return ensureSession().then(function (s) {
      if (!s) { showGate(); throw new Error('관리자 로그인이 필요해요.'); }
      return s.access_token;
    });
  }

  /* ── 작은 도우미 ── */
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function norm(s) { return String(s == null ? '' : s).toLowerCase().replace(/[\s\u00a0]+/g, ''); }
  function won(n) { return Number(n || 0).toLocaleString('ko-KR') + '원'; }
  function fmtTime(iso) {
    if (!iso) return '';
    var d = new Date(iso); if (isNaN(d.getTime())) return '';
    return d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate() + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  }
  function lookById(id) { for (var i = 0; i < state.looks.length; i++) if (state.looks[i].id === id) return state.looks[i]; return null; }
  function computeTotal(look) {
    var t = 0;
    (look.items || []).forEach(function (en) {
      var id = typeof en === 'string' ? en : en.id;
      var it = state.items[id];
      if (it) t += Number(it.price) || 0;
    });
    return t;
  }
  function catLabel(k) { return (EDITS.CAT_LABEL && EDITS.CAT_LABEL[k]) ? EDITS.CAT_LABEL[k] : k; }

  var SIT = { daily: '데일리', work: '출근', ceremony: '경조사', interview: '면접', outing: '나들이', travel: '여행', workout: '운동', date: '데이트', blinddate: '소개팅', gather: '파티', inlaws: '상견례', home: '집' };
  var GEN = { women: '여성', men: '남성', unisex: '공용' };
  var BCAT = { base: '베이스·눈매', skin: '스킨케어·클렌징', 'hair-body': '헤어·바디' };
  function siteClassText(look) {
    if (look.type === 'beauty') return '뷰티 · ' + (BCAT[look.beautyCategory] || '분류 없음');
    var s = (look.situation || []).map(function (k) { return SIT[k] || k; }).join('·') || '상황 없음';
    return '코디 · ' + s + (look.gender ? ' · ' + (GEN[look.gender] || look.gender) : '');
  }
  function effective(look) {
    var e = state.edits[look.id] || {};
    var total = computeTotal(look);
    return {
      title: e.title || look.keyMain || look.hook || look.name || '',
      name: e.name || look.name || '',
      hook: e.hook || look.keySub || look.hook || '',
      desc: e.description || look.why || '',
      img: e.modelImage || look.modelImage || '',
      category: e.category || '',
      total: total,
      price: (typeof e.price === 'number' && e.price > 0) ? e.price : total
    };
  }

  /* ══ 로그인 게이트 (Supabase Auth) ══════════════════════════════════════ */
  var gateBusy = false;
  function showGate() {
    $('app').hidden = true;
    $('gate').hidden = false;
    try { $('gate-pw').focus(); } catch (e) {}
  }
  function showApp() {
    $('gate').hidden = true;
    $('app').hidden = false;
    renderConn();
    loadAll();
    loadRankingData();
  }
  function initGate() {
    var form = $('gate-form'), email = $('gate-email'), pw = $('gate-pw'), err = $('gate-err'), btn = $('gate-btn');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (gateBusy) return;
      var em = email.value.trim(), val = pw.value;
      if (!em || !val) { err.hidden = false; err.textContent = '이메일과 비밀번호를 모두 넣어 주세요.'; return; }
      gateBusy = true; btn.disabled = true; err.hidden = true;
      authLogin(em, val).then(function (session) {
        gateBusy = false; btn.disabled = false; pw.value = '';
        if (!session || !session.access_token) throw new Error('로그인 응답에 세션이 없어요.');
        saveSession(session);
        state.session = session; state.loaded = false;
        showApp();
      }).catch(function (e) {
        gateBusy = false; btn.disabled = false; pw.value = '';
        err.hidden = false; err.textContent = String(e && e.message || e);
        try { pw.focus(); } catch (e2) {}
      });
    });
    $('logout-btn').addEventListener('click', function () {
      var s = state.session || loadSession();
      if (s && s.access_token) authLogout(s.access_token);
      clearSession(); state.session = null; state.loaded = false;
      showGate();
    });
  }

  /* ══ 상단 상태·탭 ══════════════════════════════════════════════════════ */
  function renderConn() {
    var pill = $('conn-pill'), note = $('conn-note'), sm = $('save-mode-note'), who = $('admin-who');
    if (who) who.textContent = (state.session && state.session.user && state.session.user.email) ? (state.session.user.email + ' · 관리자') : '김은정 님 전용';
    if (SB_ON) {
      pill.textContent = 'Supabase 연결됨'; pill.className = 'conn conn--sb';
      note.hidden = false;
      note.textContent = '관리자 로그인 세션으로 동작해요. 통계와 세트 편집은 Supabase에 저장되고, 공개 사이트에는 관리자 편집값이 바로 반영돼요.';
      sm.textContent = '저장을 누르면 Supabase에 바로 저장되고 사이트에 반영돼요.';
    } else {
      pill.textContent = '로컬 저장 모드'; pill.className = 'conn conn--local';
      note.hidden = false;
      note.textContent = 'Supabase가 아직 연결되지 않아 통계와 세트 편집이 이 브라우저에만 저장돼요. assets/analytics-config.js 에 URL·anon key 를 넣으면 모든 기기 공통 자동 저장으로 바뀝니다.';
      sm.textContent = '지금은 저장한 내용이 이 브라우저에만 저장돼요. 저장 후 [변경분 JSON 내려받기]로 받아 두환님께 보내 주시면 사이트에 반영돼요. Supabase 연결 시 자동 저장됩니다.';
    }
  }
  function showView(view) {
    state.view = view;
    Array.prototype.forEach.call(document.querySelectorAll('.admtab'), function (t) {
      t.setAttribute('aria-selected', t.getAttribute('data-view') === view ? 'true' : 'false');
    });
    ['stats', 'edit', 'ranking'].forEach(function (v) { $('view-' + v).hidden = (v !== view); });
    if (view === 'ranking' && state.rankSettings) fillRankSettingsForm(state.rankSettings);
  }
  function setPressed(groupId, attr, value) {
    Array.prototype.forEach.call($(groupId).querySelectorAll('[' + attr + ']'), function (b) {
      b.setAttribute('aria-pressed', b.getAttribute(attr) === value ? 'true' : 'false');
    });
  }

  /* ══ 데이터 불러오기 ═══════════════════════════════════════════════════ */
  function loadAll() {
    if (state.loaded) return;
    state.loaded = true;
    activeToken().then(function (tok) {
      var pData = fetch('data/looks.json', { cache: 'no-store' }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      });
      var pLiving = fetch('data/living.json', { cache: 'no-store' }).then(function (r) {
        return r.ok ? r.json() : { items: [] };
      }).catch(function () { return { items: [] }; });
      var pEdits = SB_ON
        ? EDITS.fetchRemoteMap(tok)
        : Promise.resolve(EDITS.localEdits ? EDITS.localEdits() : {});
      return Promise.all([pData, pLiving, pEdits]);
    }).then(function (res) {
      state.data = res[0];
      state.looks = state.data.looks || [];
      state.items = {};
      (state.data.items || []).forEach(function (it) { state.items[it.id] = it; });
      state.livingItems = (res[1] && res[1].items) || [];
      var merged = {};
      var remote = res[2] || {};
      Object.keys(remote).forEach(function (k) { merged[k] = remote[k]; });
      if (!SB_ON) {
        var local = (EDITS.localEdits ? EDITS.localEdits() : {});
        Object.keys(local).forEach(function (k) {
          var r = merged[k], l = local[k];
          if (!r || String(l.updatedAt || '') >= String(r.updatedAt || '')) merged[k] = l;
        });
      }
      state.edits = merged;
      $('demo-note').hidden = !state.demo;
      renderSetList();
      loadStats();
      renderRankTable();
    }).catch(function (err) {
      state.loaded = false;
      var host = $('set-list'); host.innerHTML = '';
      var li = el('li', 'hint', '세트 목록을 불러오지 못했어요: ' + (err && err.message || err));
      host.appendChild(li);
    });
  }

  /* ══ 통계 ═════════════════════════════════════════════════════════════ */
  function loadStats() {
    var A = window.ONFIT_ANALYTICS;
    if (!A || !A.summarize) { state.stats = null; return; }
    if (state.demo) {
      state.stats = A.summarize(demoEvents(state.looks));
      state.statsSource = 'demo';
      renderStats();
      return;
    }
    if (A.sbOn) {
      activeToken().then(function (tok) {
        return A.fetchRemoteEvents(30000, tok);
      }).then(function (ev) {
        state.stats = A.summarize(ev);
        state.statsSource = 'supabase';
        renderStats();
      }).catch(function () {
        state.stats = A.summarize(A.localEvents());
        state.statsSource = 'local-fallback';
        renderStats();
      });
    } else {
      state.stats = A.summarize(A.localEvents());
      state.statsSource = 'local';
      renderStats();
    }
  }

  /* ══ 날짜별 방문자 추이 그래프 (순수 SVG · 외부 라이브러리 없음) ══════════
     state.stats.daily({ 'YYYY-MM-DD': { uv, pv } })를 날짜 축에 0으로 채워 그린다.
     막대 = 방문자(UV) · 선 = 페이지뷰(PV). 기간 버튼(7일/1개월/6개월/1년)과 시작일·종료일 직접 선택. */
  var TREND_RANGE = { '7d': 7, '30d': 30, '180d': 180, '365d': 365 };
  var TREND_MAX_DAYS = 1096; /* 직접 고를 때 한 번에 보여 주는 최대 기간(3년) — 축·렌더 폭주 방지 */
  var TREND_GEOM = { W: 720, H: 230, L: 40, R: 10, T: 14, B: 28 };
  var trendHoverIndex = -1;

  function trendToday() {
    if (ANALYTICS && ANALYTICS.kstDate) return ANALYTICS.kstDate();
    return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  }
  function trendIsKey(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && !isNaN(Date.parse(s + 'T00:00:00Z')); }
  function trendShift(key, deltaDays) {
    var t = Date.parse(key + 'T00:00:00Z');
    if (isNaN(t)) return key;
    return new Date(t + deltaDays * 86400000).toISOString().slice(0, 10);
  }
  function trendDiffDays(from, to) {
    return Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000);
  }
  function trendDot(key) { return String(key).replace(/-/g, '.'); }
  function trendFmtShort(key) { var p = key.split('-'); return Number(p[1]) + '/' + Number(p[2]); }
  function trendFmtAxis(key, longRange) {
    var p = key.split('-');
    return longRange ? (p[0].slice(2) + '.' + p[1] + '.' + p[2]) : (Number(p[1]) + '/' + Number(p[2]));
  }
  function trendFmtFull(key) {
    var t = Date.parse(key + 'T00:00:00Z');
    var wd = ['일', '월', '화', '수', '목', '금', '토'][new Date(t).getUTCDay()];
    var p = key.split('-');
    return Number(p[0]) + '년 ' + Number(p[1]) + '월 ' + Number(p[2]) + '일 (' + wd + ')';
  }
  function trendNiceStep(raw) {
    if (!(raw > 1)) return 1;
    var pow = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
    var f = raw / pow;
    var nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
    return nf * pow;
  }
  function trendSetInputs(from, to) {
    var a = $('trend-from'), b = $('trend-to');
    if (a && a.value !== (from || '')) a.value = from || '';
    if (b && b.value !== (to || '')) b.value = to || '';
  }
  function trendWarn(msg) {
    var w = $('trend-warn'); if (!w) return;
    w.hidden = !msg; w.textContent = msg || '';
  }
  function trendEnsureRange() {
    var tr = state.trend;
    if (!trendIsKey(tr.to)) tr.to = trendToday();
    if (!trendIsKey(tr.from)) tr.from = trendShift(tr.to, -((TREND_RANGE[tr.preset] || 7) - 1));
    return { from: tr.from, to: tr.to };
  }
  function setTrendPreset(key) {
    if (!TREND_RANGE[key]) return;
    var to = trendToday();
    var from = trendShift(to, -(TREND_RANGE[key] - 1));
    state.trend = { preset: key, from: from, to: to };
    trendSetInputs(from, to);
    trendWarn('');
    setPressed('trend-presets', 'data-range', key);
    renderTrend();
  }
  function onTrendDateChange() {
    var today = trendToday();
    var f = $('trend-from').value, t = $('trend-to').value;
    if (!trendIsKey(f) || !trendIsKey(t)) {
      var cur = trendEnsureRange();
      trendSetInputs(cur.from, cur.to);
      trendWarn('시작일과 종료일을 모두 골라 주세요. 지금 보고 있던 기간으로 되돌렸어요.');
      return;
    }
    var msg = '';
    if (f > t) {
      /* 잘못된 범위(시작일 > 종료일) 방어: 두 날짜를 바꿔서 유효한 기간으로 보여 준다 */
      var sw = f; f = t; t = sw;
      msg = '시작일이 종료일보다 늦어서 두 날짜를 바꿔서 보여 드려요.';
    }
    if (t > today) {
      t = today; if (f > t) f = t;
      msg = '아직 오지 않은 날짜는 오늘(' + trendDot(today) + ')까지만 보여 드려요.';
    }
    if (trendDiffDays(f, t) > TREND_MAX_DAYS - 1) {
      f = trendShift(t, -(TREND_MAX_DAYS - 1));
      msg = '한 번에 최대 3년(' + TREND_MAX_DAYS.toLocaleString('ko-KR') + '일)까지 볼 수 있어 시작일을 ' + trendDot(f) + '로 맞췄어요.';
    }
    state.trend = { preset: null, from: f, to: t };
    trendSetInputs(f, t);
    setPressed('trend-presets', 'data-range', '');
    trendWarn(msg);
    renderTrend();
  }
  function renderTrend() {
    var svg = $('trend-svg'), sum = $('trend-summary');
    if (!svg || !sum) return;
    if (!state.stats || !state.stats.daily) { sum.textContent = '방문 기록을 불러오는 중이에요.'; return; }
    var r = trendEnsureRange();
    var from = r.from, to = r.to, today = trendToday();
    if (to > today) { to = today; if (from > to) from = to; }
    if (from > to) { var sw = from; from = to; to = sw; }
    if (trendDiffDays(from, to) > TREND_MAX_DAYS - 1) from = trendShift(to, -(TREND_MAX_DAYS - 1));
    state.trend.from = from; state.trend.to = to;
    trendSetInputs(from, to);

    var n = trendDiffDays(from, to) + 1;
    var daily = state.stats.daily || {};
    var days = [], sumUv = 0, sumPv = 0, maxV = 0, peak = null;
    for (var i = 0; i < n; i++) {
      var k = trendShift(from, i);
      var d = daily[k] || { uv: 0, pv: 0 };
      var uv = Number(d.uv) || 0, pv = Number(d.pv) || 0;
      /* 데이터가 없는 날도 0으로 채워 날짜 축이 끊기지 않게 한다 */
      days.push({ date: k, uv: uv, pv: pv });
      sumUv += uv; sumPv += pv;
      if (uv > maxV) { maxV = uv; peak = days[days.length - 1]; }
      if (pv > maxV) maxV = pv;
    }

    var G = TREND_GEOM, x0 = G.L, x1 = G.W - G.R, y0 = G.T, y1 = G.H - G.B;
    var pw = x1 - x0, ph = y1 - y0;
    var step = trendNiceStep(Math.max(1, maxV) / 4);
    var top = Math.max(step, Math.ceil(Math.max(1, maxV) / step) * step);
    var slot = pw / n;
    var barW = Math.max(1, Math.min(20, slot * 0.62));
    var p = [];
    p.push('<rect x="' + x0 + '" y="' + y0 + '" width="' + pw + '" height="' + ph + '" rx="6" fill="#fbf4ef"/>');
    for (var t = 0; t <= top + 1e-9; t += step) {
      var gy = y1 - (t / top) * ph;
      p.push('<line x1="' + x0 + '" x2="' + x1 + '" y1="' + gy.toFixed(1) + '" y2="' + gy.toFixed(1) + '" stroke="' + (t === 0 ? '#e8d2ca' : '#f0e1da') + '" stroke-width="1"/>');
      p.push('<text x="' + (x0 - 6) + '" y="' + (gy + 3.5).toFixed(1) + '" text-anchor="end">' + t + '</text>');
    }
    p.push('<rect id="trend-cursor" x="0" y="' + y0 + '" width="0" height="' + ph + '" fill="#a85c74" fill-opacity="0.11" visibility="hidden"/>');
    var pts = [];
    for (i = 0; i < n; i++) {
      var cx = x0 + slot * (i + 0.5);
      var bh = (days[i].uv / top) * ph;
      if (bh > 0) {
        var rx = barW >= 4 ? 1.5 : 0;
        p.push('<rect x="' + (cx - barW / 2).toFixed(2) + '" y="' + (y1 - bh).toFixed(2) + '" width="' + barW.toFixed(2) + '" height="' + Math.max(0.8, bh).toFixed(2) + '" rx="' + rx + '" fill="#a85c74" fill-opacity="0.78"/>');
      }
      pts.push(cx.toFixed(2) + ',' + (y1 - (days[i].pv / top) * ph).toFixed(2));
    }
    if (n > 1) p.push('<polyline points="' + pts.join(' ') + '" fill="none" stroke="#6f5a7d" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" stroke-opacity="0.9"/>');
    else p.push('<circle cx="' + (x0 + pw / 2).toFixed(2) + '" cy="' + (y1 - (days[0].pv / top) * ph).toFixed(2) + '" r="3" fill="#6f5a7d"/>');

    /* x축 라벨: 일수가 길수록 간격을 자동으로 벌려 겹치지 않게 (마지막 날 기준으로 뒤에서부터)
       좀은 화면에서는 축 글씨가 커진 만큼 라벨 수를 줄인다 */
    var narrow = !!(window.matchMedia && window.matchMedia('(max-width: 600px)').matches);
    var idxStep = Math.max(1, Math.ceil(n / (narrow ? 5 : 7)));
    var niceIdx = [1, 2, 3, 5, 7, 10, 14, 15, 30, 45, 60, 90, 120, 180, 365];
    for (var a = 0; a < niceIdx.length; a++) { if (niceIdx[a] >= idxStep) { idxStep = niceIdx[a]; break; } }
    var longRange = n > 70;
    for (var j = n - 1; j >= 0; j -= idxStep) {
      var lbl = trendFmtAxis(days[j].date, longRange);
      var lx = x0 + slot * (j + 0.5), half = lbl.length * 4.8;
      var anchor = 'middle';
      /* 첫·마지막 라벨이 그림 밖으로 잘리지 않게 가장자리에서는 정렬을 바꿔 준다 */
      if (lx + half > G.W - 2) { anchor = 'end'; lx = G.W - 2; }
      else if (lx - half < 2) { anchor = 'start'; lx = 2; }
      p.push('<text x="' + lx.toFixed(1) + '" y="' + (y1 + 16) + '" text-anchor="' + anchor + '">' + lbl + '</text>');
    }
    if (sumUv === 0 && sumPv === 0) {
      p.push('<text class="trend-empty" x="' + (x0 + pw / 2).toFixed(1) + '" y="' + (y0 + ph / 2 + 4).toFixed(1) + '" text-anchor="middle">이 기간에는 방문 기록이 없어요</text>');
    }
    svg.innerHTML = p.join('');
    svg.setAttribute('aria-label', '날짜별 방문자 추이 그래프 · ' + from + ' ~ ' + to + ' · 일별 방문자 합 ' + sumUv + '명, 페이지뷰 합 ' + sumPv);
    state.trendSvgDays = { x0: x0, pw: pw, n: n, days: days, narrow: narrow };
    trendHideTip();

    var rangeTxt = trendDot(from) + ' ~ ' + trendDot(to) + ' (' + n.toLocaleString('ko-KR') + '일)';
    if (sumUv === 0 && sumPv === 0) {
      sum.innerHTML = '<b>' + rangeTxt + '</b> · 이 기간에는 방문 기록이 없어요.';
    } else {
      var avgTxt = (Math.round((sumUv / n) * 10) / 10).toLocaleString('ko-KR');
      sum.innerHTML = '<b>' + rangeTxt + '</b> · 일별 방문자 합 <b>' + sumUv.toLocaleString('ko-KR') + '명</b>' +
        ' · 페이지뷰 합 <b>' + sumPv.toLocaleString('ko-KR') + '</b>' +
        ' · 일평균 방문자 <b>' + avgTxt + '명</b>' +
        (peak ? ' · 최고 <b>' + peak.uv + '명</b> (' + trendFmtShort(peak.date) + ')' : '');
    }
  }
  function trendPickIndex(clientX) {
    var svg = $('trend-svg'), g = state.trendSvgDays;
    if (!svg || !g) return -1;
    var rect = svg.getBoundingClientRect();
    if (!rect.width) return -1;
    var vx = ((clientX - rect.left) / rect.width) * TREND_GEOM.W;
    if (vx < g.x0 || vx > g.x0 + g.pw) return -1;
    var idx = Math.floor((vx - g.x0) / (g.pw / g.n));
    if (idx < 0) idx = 0;
    if (idx >= g.n) idx = g.n - 1;
    return idx;
  }
  function trendHideTip() {
    trendHoverIndex = -1;
    var tip = $('trend-tip'), cur = $('trend-cursor');
    if (tip) tip.hidden = true;
    if (cur) cur.setAttribute('visibility', 'hidden');
  }
  function trendShowTip(idx) {
    var g = state.trendSvgDays, tip = $('trend-tip'), wrap = $('trend-wrap'), cur = $('trend-cursor');
    if (!g || !tip || !wrap) return;
    if (idx === trendHoverIndex) return;
    if (idx < 0 || idx >= g.n) { trendHideTip(); return; }
    trendHoverIndex = idx;
    var d = g.days[idx], slot = g.pw / g.n, cx = g.x0 + slot * (idx + 0.5);
    if (cur) {
      cur.setAttribute('x', (g.x0 + slot * idx).toFixed(2));
      cur.setAttribute('width', Math.max(1, slot).toFixed(2));
      cur.setAttribute('visibility', 'visible');
    }
    tip.innerHTML = '<b>' + trendFmtFull(d.date) + '</b><br>방문자 <span class="tt-uv">' + d.uv + '명</span> · 페이지뷰 <span class="tt-pv">' + d.pv + '</span>';
    tip.hidden = false;
    var wrapW = wrap.clientWidth || 1, half = (tip.offsetWidth || 0) / 2;
    var px = (cx / TREND_GEOM.W) * wrapW;
    if (px < half) px = half;
    if (px > wrapW - half) px = wrapW - half;
    tip.style.left = px.toFixed(1) + 'px';
  }

  /* ══ 인기 순위·로테이션 설정 ══════════════════════════════════════════ */
  function rankItemsList() {
    var list = [];
    (state.looks || []).forEach(function (l) {
      list.push({ id: l.id, title: l.keyMain || l.name || l.id, type: l.type === 'beauty' ? '뷰티' : '코디' });
    });
    (state.livingItems || []).forEach(function (it) {
      list.push({ id: it.id, title: it.short || it.name || it.id, type: '생활·핫딜' });
    });
    return list;
  }
  function heroCandidateCounts() {
    var looks = (state.data && state.data.looks) || [];
    var dis = {};
    ((state.heroCfg && state.heroCfg.banners) || []).forEach(function (b) {
      if (b && b.enabled === false) dis[b.lookId || b.id] = 1;
    });
    var out = { style: 0, beauty: 0, total: 0 };
    looks.forEach(function (l) {
      if (!l || (l.type !== 'style' && l.type !== 'beauty')) return;
      if (!l.modelImage || l.solo || l.hidden || l.soldout || dis[l.id]) return;
      out[l.type] += 1;
    });
    out.total = out.style + out.beauty;
    return out;
  }
  function renderHeroCandidateCount() {
    var elx = $('hero-cand-count'); if (!elx) return;
    var c = heroCandidateCounts();
    elx.textContent = '지금 히어로 후보: ' + c.total + '개 (코디 ' + c.style + '개 · 뷰티 ' + c.beauty + '개) — data/looks.json 세트 중 대표 모델 컷이 있는 세트 전체';
  }
  function loadRankingData() {
    var R = window.ONFIT_RANKING, A = window.ONFIT_ANALYTICS;
    if (!R) return;
    var pSettings = R.loadSettings();
    var pRows = (A && A.fetchRanking) ? A.fetchRanking(30).catch(function () { return {}; }) : Promise.resolve({});
    var pCfg = fetch('data/hero-config.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    Promise.all([pSettings, pRows, pCfg]).then(function (res) {
      state.rankSettings = res[0] || R.normalize({});
      state.ranking = res[1] || {};
      state.heroCfg = res[2] || null;
      fillRankSettingsForm(state.rankSettings);
      renderHeroCandidateCount();
      renderRankTable();
    });
  }
  function fillRankSettingsForm(s) {
    var R = window.ONFIT_RANKING; if (!R) return;
    var cfg = R.normalize(s || {});
    ['popularThreshold', 'rotationHours', 'topPoolSize', 'wCardClick7d', 'wSetView7d', 'wCardClick30d', 'wBuyClick30d', 'shuffleMinutes', 'heroIntervalSec', 'heroClickInfluence', 'heroMinShare', 'heroMaxShare'].forEach(function (k) {
      var elm = $('set-' + k); if (elm) elm.value = cfg[k];
    });
    var cb = $('set-rotationOn'); if (cb) cb.checked = !!cfg.rotationOn;
    var hcb = $('set-heroRotateOn'); if (hcb) hcb.checked = !!cfg.heroRotateOn;
    var errs = $('rank-errors'); if (errs) { errs.hidden = true; errs.textContent = ''; }
  }
  function readRankSettingsForm() {
    var out = {};
    ['popularThreshold', 'rotationHours', 'topPoolSize', 'wCardClick7d', 'wSetView7d', 'wCardClick30d', 'wBuyClick30d', 'shuffleMinutes', 'heroIntervalSec', 'heroClickInfluence', 'heroMinShare', 'heroMaxShare'].forEach(function (k) {
      var elm = $('set-' + k); out[k] = elm ? elm.value.trim() : '';
    });
    var cb = $('set-rotationOn'); out.rotationOn = !!(cb && cb.checked);
    var hcb = $('set-heroRotateOn'); out.heroRotateOn = !!(hcb && hcb.checked);
    return out;
  }
  function showRankStatus(kind, msg) {
    var st = $('rank-status'); if (!st) return;
    st.hidden = false;
    st.className = 'ed-status' + (kind === 'warn' ? ' ed-status--warn' : kind === 'bad' ? ' ed-status--bad' : '');
    st.textContent = msg;
  }
  function showRankErrors(errors) {
    var box = $('rank-errors'); if (!box) return;
    box.hidden = !errors || !errors.length;
    box.textContent = (errors && errors.length) ? ('저장하지 않았어요 · ' + errors.join(' / ')) : '';
  }
  function saveRankSettings() {
    var R = window.ONFIT_RANKING; if (!R) return;
    var v = R.validate(readRankSettingsForm());
    if (!v.ok) { showRankErrors(v.errors); var st = $('rank-status'); if (st) st.hidden = true; return; }
    showRankErrors([]);
    showRankStatus('ok', '저장하는 중…');
    activeToken().then(function (tok) {
      var c = sbCfg();
      return fetch(c.url + '/rest/v1/site_settings?on_conflict=site,key', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json', 'apikey': c.key,
          'Authorization': 'Bearer ' + tok,
          'Prefer': 'resolution=merge-duplicates,return=minimal'
        },
        body: JSON.stringify([{ site: 'onfit', key: 'ranking', value: v.value }])
      }).then(function (r) {
        if (!r.ok) return r.text().then(function (t) { throw new Error('HTTP ' + r.status + ' ' + t.slice(0, 240)); });
      });
    }).then(function () {
      state.rankSettings = v.value;
      showRankStatus('ok', '저장됨 · 사이트를 새로고침하면 바로 반영돼요. (브라우저 캐시로 늦어도 최대 5분)');
      loadRankingData();
    }).catch(function (e) {
      showRankStatus('bad', '저장하지 못했어요: ' + String(e && e.message || e));
    });
  }
  function resetRankSettings() {
    if (!confirm('순위·로테이션 설정을 코드 기본값으로 되돌릴까요?')) return;
    activeToken().then(function (tok) {
      var c = sbCfg();
      return fetch(c.url + '/rest/v1/site_settings?site=eq.onfit&key=eq.ranking', {
        method: 'DELETE',
        headers: { 'apikey': c.key, 'Authorization': 'Bearer ' + tok, 'Prefer': 'return=minimal' }
      }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); });
    }).then(function () {
      var R = window.ONFIT_RANKING;
      state.rankSettings = R.normalize({});
      fillRankSettingsForm(state.rankSettings);
      showRankStatus('ok', '기본값으로 되돌렸어요. (사이트 새로고침 시 바로 반영 · 늦어도 최대 5분)');
      loadRankingData();
    }).catch(function (e) {
      showRankStatus('bad', '되돌리지 못했어요: ' + String(e && e.message || e));
    });
  }
  function renderRankTable() {
    var R = window.ONFIT_RANKING, body = $('stats-body-rank'), sum = $('rank-summary');
    if (!R || !body) return;
    var rows = R.analyze(rankItemsList(), function (x) { return x.id; }, state.ranking, state.rankSettings || R.normalize({}), Date.now());
    state.rankingRows = rows;
    var counts = { A: 0, B: 0, C: 0 };
    rows.forEach(function (r) { counts[r.segment]++; });
    var info = R.slotInfo(state.rankSettings || {}, Date.now());
    var top = null;
    for (var i = 0; i < rows.length; i++) if (rows[i].isCurrentTop) { top = rows[i]; break; }
    if (sum) {
      sum.textContent = '지금 1등: ' + (top ? top.item.title : '—') +
        ' · 다음 1등 교대 ' + fmtTime(info.nextRotationAt) +
        ' · B 성장 셔플 다음 변경 ' + fmtTime(info.nextShuffleAt) +
        ' · A 인기 ' + counts.A + ' / B 성장 ' + counts.B + ' / C 무데이터 ' + counts.C;
    }
    body.innerHTML = '';
    var frag = document.createDocumentFragment();
    rows.forEach(function (r, idx) {
      var tr = document.createElement('tr');
      tr.appendChild(el('td', 'rank', String(idx + 1)));
      var tdSet = el('td');
      tdSet.appendChild(el('span', 'set-name', r.item.title));
      tdSet.appendChild(el('span', 'set-id', r.item.id + ' · ' + r.item.type));
      tr.appendChild(tdSet);
      var tdSeg = el('td');
      tdSeg.appendChild(el('span', 'seg seg--' + r.segment.toLowerCase(), r.segment));
      tr.appendChild(tdSeg);
      tr.appendChild(el('td', 'num', String(r.card7)));
      tr.appendChild(el('td', 'num', String(r.card30)));
      tr.appendChild(el('td', 'num', String(r.buy30)));
      tr.appendChild(el('td', 'num', String(Math.round(r.score * 100) / 100)));
      var tdSlot = el('td');
      if (r.isCurrentTop) tdSlot.appendChild(el('span', 'seg seg--top', '지금 1등'));
      else if (r.isTopPool) tdSlot.appendChild(el('span', 'seg seg--pool', '상위 풀'));
      else tdSlot.appendChild(el('span', 'muted', '—'));
      tr.appendChild(tdSlot);
      frag.appendChild(tr);
    });
    body.appendChild(frag);
  }

  function renderStats() {
    var s = state.stats;
    if (!s) return;
    $('kpi-today').textContent = s.uv.today.toLocaleString('ko-KR');
    $('kpi-week').textContent = s.uv.week.toLocaleString('ko-KR');
    $('kpi-total').textContent = s.uv.total.toLocaleString('ko-KR');
    $('kpi-today-pv').textContent = '페이지뷰 ' + s.pv.today.toLocaleString('ko-KR');
    $('kpi-week-pv').textContent = '페이지뷰 ' + s.pv.week.toLocaleString('ko-KR');
    $('kpi-total-pv').textContent = '페이지뷰 ' + s.pv.total.toLocaleString('ko-KR');

    var clicks = s.clicks[state.period] || {};
    var q = norm(state.statsQ);
    var rows = [];
    state.looks.forEach(function (look, idx) {
      if (state.statsType !== 'all' && look.type !== state.statsType) return;
      var c = clicks[look.id] || { card: 0, buy: 0, view: 0, total: 0 };
      /* 기본은 클릭이 있는 세트만. 검색 중이거나 [클릭 없는 세트도 보기]를 켜면 0인 세트까지 보여 준다 */
      if (!state.statsZero && !q && !c.total) return;
      if (q) {
        var ef = effective(look);
        var hay = norm(ef.title + ' ' + ef.name + ' ' + look.id + ' ' + ef.hook);
        if (hay.indexOf(q) === -1) return;
      }
      rows.push({ look: look, c: c, idx: idx });
    });
    rows.sort(function (a, b) { return (b.c.total - a.c.total) || (a.idx - b.idx); });

    var body = $('stats-body');
    body.innerHTML = '';
    var clicked = 0;
    var frag = document.createDocumentFragment();
    rows.forEach(function (r, i) {
      var tr = document.createElement('tr');
      tr.appendChild(el('td', 'rank', r.c.total ? String(i + 1) : '–'));
      var tdSet = el('td');
      var ef = effective(r.look);
      tdSet.appendChild(el('span', 'set-name', ef.title));
      tdSet.appendChild(el('span', 'set-id', r.look.id + (ef.name && ef.name !== ef.title ? ' · ' + ef.name : '')));
      if (r.c.total) {
        tdSet.appendChild(el('span', 'set-sub', '카드 ' + r.c.card + ' · 상품 ' + r.c.buy + ' · 공유유입 ' + r.c.view));
        clicked++;
      }
      tr.appendChild(tdSet);
      tr.appendChild(el('td', 'type ' + (r.look.type === 'beauty' ? 'type--beauty' : 'type--style'), r.look.type === 'beauty' ? '뷰티' : '코디'));
      tr.appendChild(el('td', 'num clicks', String(r.c.total || 0)));
      frag.appendChild(tr);
    });
    if (!rows.length) {
      var tr0 = document.createElement('tr');
      var td0 = el('td', null, (state.statsQ || state.statsZero) ? '조건에 맞는 세트가 없어요.' : '기간 안에 클릭 기록이 있는 세트가 없어요. [클릭 없는 세트도 보기]를 켜면 전체 세트를 볼 수 있어요.');
      td0.colSpan = 4; tr0.appendChild(td0); frag.appendChild(tr0);
    }
    body.appendChild(frag);

    var srcTxt;
    if (state.statsSource === 'demo') srcTxt = '샘플 데이터 미리보기예요. 실제 집계가 아닙니다.';
    else if (state.statsSource === 'supabase') srcTxt = '데이터: Supabase analytics_events 표 · 기록 ' + s.eventCount.toLocaleString('ko-KR') + '건을 읽어 집계';
    else if (state.statsSource === 'local-fallback') srcTxt = 'Supabase를 읽지 못해 이 브라우저(localStorage) 기록으로 집계했어요 · 기록 ' + s.eventCount.toLocaleString('ko-KR') + '건';
    else srcTxt = '데이터: 이 브라우저(localStorage)에 기록된 방문만 집계했어요 · 기록 ' + s.eventCount.toLocaleString('ko-KR') + '건 — Supabase 연결 후 모든 방문자 집계로 바뀝니다.';
    $('stats-src').textContent = srcTxt + (clicked ? ' · 기간 안에 클릭이 있는 세트 ' + clicked + '개' : '') + (state.statsZero || q ? ' · 표시 ' + rows.length + '세트' : '');
    renderTrend();
  }

  /* ══ 세트 목록·편집 ════════════════════════════════════════════════════ */
  function renderEditCounts() {
    if (!state.looks.length) { $('edit-count').textContent = ''; return; }
    $('edit-count').textContent = state.looks.length + '세트 · 수정됨 ' + Object.keys(state.edits).length + '세트';
  }
  function renderSetList() {
    var host = $('set-list');
    host.innerHTML = '';
    var q = norm(state.editQ);
    var frag = document.createDocumentFragment();
    var n = 0;
    state.looks.forEach(function (look) {
      var e = state.edits[look.id];
      if (state.editType !== 'all' && look.type !== state.editType) return;
      if (state.editOnly && !e) return;
      var ef = effective(look);
      if (q) {
        var hay = norm(ef.title + ' ' + ef.name + ' ' + look.id);
        if (hay.indexOf(q) === -1) return;
      }
      var li = document.createElement('li');
      var btn = el('button', 'set-item');
      btn.type = 'button';
      btn.setAttribute('data-id', look.id);
      if (state.selectedId === look.id) btn.setAttribute('aria-current', 'true');
      var img = el('img');
      img.src = ef.img; img.alt = ''; img.loading = 'lazy'; img.width = 44; img.height = 58;
      img.addEventListener('error', function () { this.style.visibility = 'hidden'; });
      btn.appendChild(img);
      var body = el('span', 'si-body');
      body.appendChild(el('span', 'si-title', ef.title));
      body.appendChild(el('span', 'si-sub', look.id + (ef.name ? ' · ' + ef.name : '')));
      var badges = el('span', 'si-badges');
      badges.appendChild(el('span', 'badge' + (look.type === 'beauty' ? ' badge--beauty' : ''), look.type === 'beauty' ? '뷰티' : '코디'));
      if (e && e.category) badges.appendChild(el('span', 'badge badge--cat', catLabel(e.category)));
      if (e) badges.appendChild(el('span', 'badge badge--edited', '수정됨'));
      body.appendChild(badges);
      btn.appendChild(body);
      btn.addEventListener('click', function () { openEditor(look.id); });
      li.appendChild(btn);
      frag.appendChild(li);
      n++;
    });
    host.appendChild(frag);
    if (!n) host.appendChild(el('li', 'hint', '조건에 맞는 세트가 없어요.'));
    renderEditCounts();
  }

  function setPreview(src) {
    var img = $('ed-preview-img');
    img.onerror = function () { this.onerror = null; this.src = 'assets/img/onfit-mark.svg'; };
    img.src = src || 'assets/img/onfit-mark.svg';
  }
  function refreshPreviewFromState() {
    var look = lookById(state.selectedId); if (!look) return;
    var e = state.edits[look.id] || {};
    if (state.imgMode === 'new' && state.newImage) setPreview(state.newImage);
    else if (state.imgMode === 'reset') setPreview(look.modelImage || '');
    else setPreview(e.modelImage || look.modelImage || '');
  }
  function fillCategoryOptions(look, value) {
    var sel = $('ed-category');
    sel.innerHTML = '';
    var o0 = document.createElement('option');
    o0.value = ''; o0.textContent = '그대로 두기 (변경 안 함)';
    sel.appendChild(o0);
    var cats = look.type === 'beauty' ? EDITS.BEAUTY_CATS : EDITS.STYLE_CATS;
    (cats || []).forEach(function (c) {
      var o = document.createElement('option');
      o.value = c.key; o.textContent = c.label + ' (' + c.key + ')';
      sel.appendChild(o);
    });
    sel.value = value || '';
    $('ed-cat-hint').textContent = (look.type === 'beauty' ? '뷰티 6개 카테고리' : '코디 5개 카테고리') +
      ' — 바꾸면 사이트의 분류 칩에도 바로 반영돼요. 지금 사이트 분류: ' + siteClassText(look);
  }

  function openEditor(id) {
    var look = lookById(id);
    if (!look) return;
    state.selectedId = id;
    state.imgMode = 'keep'; state.newImage = '';
    var e = state.edits[id] || {};
    var ef = effective(look);

    $('editor').hidden = false;
    $('ed-id').textContent = '(' + look.id + ')';
    var tb = $('ed-type-badge');
    tb.textContent = look.type === 'beauty' ? '뷰티 세트' : '코디 세트';
    tb.className = 'badge' + (look.type === 'beauty' ? ' badge--beauty' : '');
    $('ed-current').textContent = '지금 사이트 분류: ' + siteClassText(look);

    $('ed-title').value = ef.title;
    $('ed-name').value = ef.name;
    $('ed-hook').value = ef.hook;
    $('ed-desc').value = ef.desc;
    $('ed-price').value = ef.price;
    $('ed-price-hint').textContent = '지금 상품 합계 ' + won(ef.total) + ' · 상품 ' + (look.items || []).length + '종. 바꾼 금액이 카드의 ‘세트 합계’에 표시돼요.' +
      ((e.price && e.price !== ef.total) ? ' (지금은 바꾼 금액 ' + won(e.price) + ' 적용 중)' : '');
    fillCategoryOptions(look, e.category || '');
    setPreview(ef.img);
    $('ed-img-url').value = (e.modelImage && /^https?:/i.test(e.modelImage)) ? e.modelImage : '';
    $('ed-img-file').value = '';
    $('ed-img-hint').textContent = e.modelImage ? '관리자 페이지에서 바꾼 이미지가 지금 적용 중이에요.' : '지금은 원래 모델 컷(data/looks.json)을 쓰고 있어요.';

    var st = $('ed-status'); st.hidden = true; st.textContent = ''; st.className = 'ed-status';
    var lay = document.querySelector('.ed-layout'); if (lay) lay.classList.add('editing');

    Array.prototype.forEach.call(document.querySelectorAll('.set-item'), function (b) {
      if (b.getAttribute('data-id') === id) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
    if (state.view !== 'edit') showView('edit');
    if (window.matchMedia('(max-width: 1019px)').matches) {
      try { $('editor').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      catch (err) { try { $('editor').scrollIntoView(); } catch (e2) {} }
    }
  }
  function closeEditor() {
    state.selectedId = null;
    $('editor').hidden = true;
    var lay = document.querySelector('.ed-layout'); if (lay) lay.classList.remove('editing');
    Array.prototype.forEach.call(document.querySelectorAll('.set-item'), function (b) { b.removeAttribute('aria-current'); });
  }
  function setStatus(kind, msg) {
    var st = $('ed-status');
    st.className = 'ed-status' + (kind === 'warn' ? ' ed-status--warn' : kind === 'bad' ? ' ed-status--bad' : '');
    st.textContent = msg;
    st.hidden = false;
  }

  function saveCurrent() {
    var id = state.selectedId, look = lookById(id);
    if (!look) return;
    var prev = state.edits[id] || {};
    var total = computeTotal(look);
    var titleV = $('ed-title').value.trim();
    var nameV = $('ed-name').value.trim();
    var hookV = $('ed-hook').value.trim();
    var descV = $('ed-desc').value.trim();
    var catV = $('ed-category').value || null;
    var priceRaw = $('ed-price').value.trim();
    var priceV = priceRaw === '' ? null : Math.round(Number(priceRaw));
    if (priceV !== null && !(priceV > 0)) priceV = null;
    if (priceV === total) priceV = null;

    var origTitle = look.keyMain || look.hook || look.name || '';
    var origHook = look.keySub || look.hook || '';
    var modelImage;
    if (state.imgMode === 'new') modelImage = state.newImage || null;
    else if (state.imgMode === 'reset') modelImage = null;
    else modelImage = prev.modelImage || null;
    if (modelImage && modelImage === look.modelImage) modelImage = null;
    var modelAlt = modelImage ? ((titleV || nameV || '온핏 세트') + ' 착용 모델 컷') : null;

    var edit = {
      id: id, type: look.type,
      title: (titleV && titleV !== origTitle) ? titleV : null,
      name: (nameV && nameV !== (look.name || '')) ? nameV : null,
      hook: (hookV && hookV !== origHook) ? hookV : null,
      category: catV,
      price: priceV,
      description: (descV && descV !== (look.why || '')) ? descV : null,
      modelImage: modelImage,
      modelAlt: modelAlt,
      updatedAt: new Date().toISOString()
    };
    var hasAny = !!(edit.title || edit.name || edit.hook || edit.category || edit.price || edit.description || edit.modelImage);
    if (!hasAny) edit = null;

    if (edit) {
      var ok = (EDITS.saveLocal ? EDITS.saveLocal(id, edit) : false);
      if (!ok) {
        setStatus('bad', '브라우저 저장 공간이 부족해 저장하지 못했어요. 모델 이미지는 파일 대신 이미지 주소(URL)로 넣어 보세요.');
        return;
      }
      state.edits[id] = edit;
    } else {
      if (EDITS.removeLocal) EDITS.removeLocal(id);
      delete state.edits[id];
    }
    state.imgMode = 'keep'; state.newImage = '';
    renderSetList();
    /* 저장 뒤 편집칸 값을 실제 적용값으로 다시 맞춘다 */
    var ef = effective(look);
    $('ed-price').value = ef.price;
    $('ed-price-hint').textContent = '지금 상품 합계 ' + won(ef.total) + ' · 상품 ' + (look.items || []).length + '종. 바꾼 금액이 카드의 ‘세트 합계’에 표시돼요.' +
      ((state.edits[id] && state.edits[id].price) ? ' (지금은 바꾼 금액 ' + won(state.edits[id].price) + ' 적용 중)' : '');
    $('ed-img-hint').textContent = (state.edits[id] && state.edits[id].modelImage) ? '관리자 페이지에서 바꾼 이미지가 지금 적용 중이에요.' : '지금은 원래 모델 컷(data/looks.json)을 쓰고 있어요.';
    setPreview(ef.img);

    if (!SB_ON) {
      setStatus('ok', edit
        ? '이 브라우저에 저장했어요. 같은 브라우저에서 사이트를 열면 바로 반영돼요. Supabase 연결 시 자동 저장되며, 지금은 [변경분 JSON 내려받기]로 받아 두환님께 보내 주세요.'
        : '이 세트에는 남은 수정이 없어 원래 내용으로 돌아갔어요.');
      return;
    }
    setStatus('ok', '저장하는 중…');
    activeToken().then(function (tok) {
      return edit ? EDITS.putRemote(edit, tok) : EDITS.deleteRemote(id, tok);
    }).then(function (res) {
      if (res && res.ok) setStatus('ok', edit ? 'Supabase에 저장했어요. 사이트에 바로 반영돼요.' : 'Supabase에서 이 세트의 수정을 지웠어요. 사이트는 원래 내용으로 돌아갑니다.');
      else setStatus('warn', 'Supabase 저장에 실패해 이 브라우저에만 임시 저장했어요' + (res && res.error ? ' (' + res.error + ')' : '') + '. 잠시 뒤 [저장]을 다시 눌러 주세요. 변경분 JSON은 지금도 내려받을 수 있어요.');
    }).catch(function (err) {
      setStatus('bad', '저장하지 못했어요: ' + String(err && err.message || err));
    });
  }

  function exportEdits() {
    var list = Object.keys(state.edits).map(function (k) { return state.edits[k]; });
    if (!list.length) {
      if (!$('editor').hidden) setStatus('warn', '아직 수정한 세트가 없어요. 세트를 고치고 저장한 뒤에 내려받을 수 있어요.');
      else alert('아직 수정한 세트가 없어요.');
      return;
    }
    var payload = {
      site: 'onfit', type: 'onfit-set-edits', exportedAt: new Date().toISOString(), count: list.length,
      note: '온핏 관리자 페이지에서 내려받은 세트 수정본입니다. Supabase set_edits 표에 그대로 넣거나 두환님께 보내면 사이트에 반영됩니다.',
      edits: list
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var d = new Date();
    var stamp = d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '-' + ('0' + d.getHours()).slice(-2) + ('0' + d.getMinutes()).slice(-2);
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'onfit-edits-' + stamp + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { try { URL.revokeObjectURL(a.href); a.remove(); } catch (e) {} }, 500);
    if (!$('editor').hidden) setStatus('ok', '변경분 JSON(' + list.length + '세트)을 내려받았어요. Supabase 연결 전에는 이 파일을 두환님께 보내 주세요.');
  }

  function resizeImage(file, maxW, quality) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight;
        if (w > maxW) { h = Math.round(h * maxW / w); w = maxW; }
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        var out = c.toDataURL('image/webp', quality);
        if (out.indexOf('data:image/webp') !== 0) out = c.toDataURL('image/jpeg', quality);
        resolve({ dataUrl: out, w: w, h: h });
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('이미지를 읽지 못했어요.')); };
      img.src = url;
    });
  }

  /* ══ 미리보기 샘플 데이터 (admin.html?demo=1) ═══════════════════════════ */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function dateMinus(todayKey, days) {
    var t = Date.parse(todayKey + 'T00:00:00Z') - days * 86400000;
    return new Date(t).toISOString().slice(0, 10);
  }
  function demoEvents(looks) {
    var rng = mulberry32(20261219);
    var today = (ANALYTICS && ANALYTICS.kstDate) ? ANALYTICS.kstDate() : new Date().toISOString().slice(0, 10);
    var ev = [];
    var V = 900, visitors = [];
    for (var i = 0; i < V; i++) visitors.push('demo-v' + (i + 1));
    var cursor = 0;
    var ids = looks.slice(0, 24).map(function (l) { return l.id; });
    var w = ids.map(function (_, k) { return 1 / (k + 3.2); });
    var wsum = w.reduce(function (a, b) { return a + b; }, 0);
    function pickSet() {
      var r = rng() * wsum;
      for (var k = 0; k < ids.length; k++) { r -= w[k]; if (r <= 0) return ids[k]; }
      return ids[0];
    }
    /* 날짜별 방문자 추이의 1년 버튼까지 볼 수 있도록 365일치 샘플을 만든다 */
    for (var d = 364; d >= 0; d--) {
      var date = dateMinus(today, d);
      var fresh = d === 0 ? 12 : (d < 7 ? 6 : 1 + Math.floor(rng() * 3));
      var dayVisitors = [];
      for (var k = 0; k < fresh && cursor < V; k++) dayVisitors.push(visitors[cursor++]);
      var ret = (d < 330 && cursor > 0) ? Math.floor(rng() * 3) : 0;
      for (var r = 0; r < ret; r++) dayVisitors.push(visitors[Math.floor(rng() * cursor)]);
      var pClick = d === 0 ? 0.88 : 0.55;
      dayVisitors.forEach(function (v) {
        ev.push({ kind: 'visit', date: date, visitorId: v, setId: null });
        /* 같은 날 다시 본 경우(페이지뷰 > 방문자)도 섞어 PV 선이 보이게 한다 */
        if (rng() < 0.35) ev.push({ kind: 'visit', date: date, visitorId: v, setId: null });
        if (rng() < pClick) {
          var n = 1 + Math.floor(rng() * 2);
          for (var c = 0; c < n; c++) {
            var id = pickSet();
            ev.push({ kind: 'card_click', date: date, visitorId: v, setId: id });
            if (rng() < 0.42) ev.push({ kind: 'buy_click', date: date, visitorId: v, setId: id });
          }
        }
        if (rng() < 0.12) ev.push({ kind: 'set_view', date: date, visitorId: v, setId: pickSet() });
      });
    }
    return ev;
  }

  /* ══ 이벤트 연결 ═══════════════════════════════════════════════════════ */
  function bindUI() {
    Array.prototype.forEach.call(document.querySelectorAll('.admtab'), function (t) {
      t.addEventListener('click', function () { showView(t.getAttribute('data-view')); });
    });

    /* 통계 */
    $('period-chips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-period]'); if (!b) return;
      state.period = b.getAttribute('data-period');
      setPressed('period-chips', 'data-period', state.period);
      renderStats();
    });
    $('stats-type-chips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-type]'); if (!b) return;
      state.statsType = b.getAttribute('data-type');
      setPressed('stats-type-chips', 'data-type', state.statsType);
      renderStats();
    });
    $('stats-q').addEventListener('input', function () { state.statsQ = this.value; renderStats(); });
    $('stats-zero').addEventListener('change', function () { state.statsZero = this.checked; renderStats(); });
    $('refresh-stats').addEventListener('click', function () { loadStats(); });

    /* 날짜별 방문자 추이 */
    $('trend-presets').addEventListener('click', function (e) {
      var b = e.target.closest('[data-range]'); if (!b) return;
      setTrendPreset(b.getAttribute('data-range'));
    });
    $('trend-from').addEventListener('change', onTrendDateChange);
    $('trend-to').addEventListener('change', onTrendDateChange);
    var tsvg = $('trend-svg');
    if (tsvg) {
      tsvg.addEventListener('pointermove', function (e) { trendShowTip(trendPickIndex(e.clientX)); });
      tsvg.addEventListener('pointerdown', function (e) { trendShowTip(trendPickIndex(e.clientX)); });
      tsvg.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') trendHideTip(); });
      tsvg.addEventListener('pointercancel', trendHideTip);
      window.addEventListener('resize', function () {
        var g = state.trendSvgDays;
        var nw = !!(window.matchMedia && window.matchMedia('(max-width: 600px)').matches);
        if (g && g.narrow !== nw) { renderTrend(); return; }
        if (trendHoverIndex >= 0) { var keep = trendHoverIndex; trendHoverIndex = -1; trendShowTip(keep); }
      });
    }

    /* 편집 목록 */
    $('edit-type-chips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-type]'); if (!b) return;
      state.editType = b.getAttribute('data-type');
      setPressed('edit-type-chips', 'data-type', state.editType);
      renderSetList();
    });
    $('edit-only').addEventListener('change', function () { state.editOnly = this.checked; renderSetList(); });
    $('edit-q').addEventListener('input', function () { state.editQ = this.value; renderSetList(); });
    $('export-btn').addEventListener('click', exportEdits);
    $('ed-back').addEventListener('click', closeEditor);
    $('editor').addEventListener('submit', function (ev) { ev.preventDefault(); saveCurrent(); });
    $('ed-revert').addEventListener('click', function () {
      var id = state.selectedId;
      if (!id) return;
      if (!state.edits[id]) { setStatus('warn', '이 세트에는 되돌릴 수정이 없어요.'); return; }
      if (!confirm('이 세트의 관리자 수정을 모두 되돌릴까요? 원래 내용으로 돌아갑니다.')) return;
      if (EDITS.removeLocal) EDITS.removeLocal(id);
      delete state.edits[id];
      renderSetList();
      openEditor(id);
      if (SB_ON && EDITS.deleteRemote) {
        setStatus('ok', '이 세트의 수정을 되돌리는 중…');
        activeToken().then(function (tok) { return EDITS.deleteRemote(id, tok); }).then(function (res) {
          if (res && res.ok) setStatus('ok', '이 세트의 수정을 되돌렸어요. 원래 내용으로 돌아갔어요.');
          else setStatus('warn', 'Supabase 되돌리기 실패' + (res && res.error ? ' (' + res.error + ')' : '') + '. 잠시 뒤 다시 시도해 주세요.');
        }).catch(function (err) { setStatus('bad', '되돌리지 못했어요: ' + String(err && err.message || err)); });
      } else {
        setStatus('ok', '이 세트의 수정을 되돌렸어요. 원래 내용으로 돌아갔어요.');
      }
    });

    /* 모델 이미지 */
    $('ed-img-url').addEventListener('change', function () {
      var v = this.value.trim();
      if (!v) {
        if (state.imgMode === 'new') { state.imgMode = 'keep'; state.newImage = ''; refreshPreviewFromState(); $('ed-img-hint').textContent = '이미지 주소를 비웠어요.'; }
        return;
      }
      if (!/^https?:\/\/[^\s]+$|^data:image\//i.test(v)) {
        $('ed-img-hint').textContent = '이미지 주소는 https:// 로 시작하는 주소여야 해요.';
        return;
      }
      state.imgMode = 'new'; state.newImage = v;
      setPreview(v);
      $('ed-img-hint').textContent = '새 이미지 주소를 담았어요. [저장]을 눌러야 반영돼요.';
    });
    $('ed-img-file').addEventListener('change', function () {
      var f = this.files && this.files[0];
      if (!f) return;
      if (!/^image\//.test(f.type)) { $('ed-img-hint').textContent = '이미지 파일만 고를 수 있어요.'; return; }
      var input = this;
      $('ed-img-hint').textContent = '이미지를 줄이는 중…';
      resizeImage(f, 800, 0.82).then(function (res) {
        state.imgMode = 'new'; state.newImage = res.dataUrl;
        $('ed-img-url').value = '';
        setPreview(res.dataUrl);
        $('ed-img-hint').textContent = '파일을 ' + res.w + '×' + res.h + 'px, 약 ' + Math.max(1, Math.round(res.dataUrl.length * 0.75 / 1024)) + 'KB로 줄여 담았어요. [저장]을 눌러야 반영돼요.';
      }).catch(function (e) {
        $('ed-img-hint').textContent = String(e && e.message || e);
        try { input.value = ''; } catch (e2) {}
      });
    });
    $('ed-img-reset').addEventListener('click', function () {
      var look = lookById(state.selectedId); if (!look) return;
      state.imgMode = 'reset'; state.newImage = '';
      $('ed-img-url').value = ''; $('ed-img-file').value = '';
      setPreview(look.modelImage || '');
      $('ed-img-hint').textContent = '[저장]을 누르면 원래 모델 컷으로 돌아가요.';
    });

    /* 순위·로테이션 설정 */
    $('rank-form').addEventListener('submit', function (ev) { ev.preventDefault(); saveRankSettings(); });
    $('rank-reset').addEventListener('click', resetRankSettings);
    $('rank-reload').addEventListener('click', function () { loadRankingData(); showRankStatus('ok', '서버 값을 다시 읽었어요.'); });
    $('refresh-ranking').addEventListener('click', function () { loadRankingData(); });
  }

  /* ══ 시작 ═════════════════════════════════════════════════════════════ */
  function init() {
    initGate();
    bindUI();
    ensureSession().then(function (s) {
      if (s) { state.session = s; showApp(); }
      else showGate();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

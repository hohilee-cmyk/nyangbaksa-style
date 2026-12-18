/* 온핏 ONFIT 관리자 페이지 (admin.html)
   ─────────────────────────────────────────────────────────────────────────────
   · 로그인: assets/admin-auth.js 의 salt+hash (sha256(salt + ':' + 비밀번호)) 와 비교
             비밀번호를 3회부터 틀리면 3초 동안 다시 시도할 수 없다.
             페이지 안 [비밀번호] 탭에서 바꾼 비밀번호는 localStorage(onfit_admin_pw_v1)에 솔트+해시로만 저장된다.
   · 통계:  오늘/7일/전체 방문자(UV) · 기간별(오늘/7일/30일) 세트별 클릭 수 — Supabase 또는 localStorage
   · 편집:  세트 목록에서 하나를 골라 제목·카테고리(코디 5 / 뷰티 6)·가격·설명·모델 이미지를 고치고 저장.
             Supabase 가 설정되면 set_edits 표에 저장(사이트가 읽어 반영), 설정 전에는 이 브라우저에 저장 +
             [변경분 JSON 내려받기].
   · 주소:  https://hohilee-cmyk.github.io/nyangbaksa-style/admin.html  (사이트 어디에도 링크하지 않는다)
             미리보기 샘플 통계: admin.html?demo=1 */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var AUTH = window.ONFIT_ADMIN_AUTH || null;
  var PWL = 'onfit_admin_pw_v1';
  var SESS = 'onfit_admin_ok_v1';
  var ANALYTICS = window.ONFIT_ANALYTICS || {};
  var EDITS = window.ONFIT_EDITS || {};
  var SB_ON = !!(EDITS.sbOn || ANALYTICS.sbOn);

  var state = {
    data: null, looks: [], items: {}, edits: {}, loaded: false,
    stats: null, statsSource: 'local',
    period: 'today', statsType: 'all', statsQ: '', statsZero: false,
    editType: 'all', editOnly: false, editQ: '',
    selectedId: null, imgMode: 'keep', newImage: '',
    demo: /[?&]demo=1(&|$)/.test(window.location.search),
    view: 'stats'
  };

  /* ── SHA-256 (Web Crypto) ── */
  function sha256Hex(text) {
    if (!(window.crypto && window.crypto.subtle && window.crypto.subtle.digest)) {
      return Promise.reject(new Error('이 브라우저에서는 https 주소로 열어야 비밀번호를 확인할 수 있어요.'));
    }
    var bytes = new TextEncoder().encode(text);
    return window.crypto.subtle.digest('SHA-256', bytes).then(function (buf) {
      var a = new Uint8Array(buf), s = '';
      for (var i = 0; i < a.length; i++) s += ('0' + a[i].toString(16)).slice(-2);
      return s;
    });
  }
  function randomSalt() {
    var b = new Uint8Array(16);
    window.crypto.getRandomValues(b);
    var s = '';
    for (var i = 0; i < b.length; i++) s += ('0' + b[i].toString(16)).slice(-2);
    return s;
  }
  function localAuth() {
    try {
      var o = JSON.parse(window.localStorage.getItem(PWL) || 'null');
      return (o && o.salt && o.hash) ? o : null;
    } catch (e) { return null; }
  }
  function currentAuth() { return localAuth() || AUTH; }
  function checkWith(auth, pw) {
    return sha256Hex(auth.salt + ':' + pw).then(function (h) { return h === auth.hash; });
  }
  function unlocked() { try { return window.sessionStorage.getItem(SESS) === '1'; } catch (e) { return false; } }
  function setUnlocked(on) {
    try { if (on) window.sessionStorage.setItem(SESS, '1'); else window.sessionStorage.removeItem(SESS); } catch (e) {}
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

  /* ══ 로그인 게이트 ═════════════════════════════════════════════════════ */
  var gateBusy = false, gateFails = 0;
  function showGate() {
    $('app').hidden = true;
    $('gate').hidden = false;
    try { $('gate-pw').focus(); } catch (e) {}
  }
  function showApp() {
    $('gate').hidden = true;
    $('app').hidden = false;
    renderConn();
    renderPassState();
    if (!state.loaded) loadAll();
  }
  function initGate() {
    var form = $('gate-form'), pw = $('gate-pw'), err = $('gate-err'), btn = $('gate-btn');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (gateBusy) return;
      if (!AUTH && !localAuth()) {
        err.hidden = false; err.textContent = '비밀번호 설정값(assets/admin-auth.js)을 읽지 못했어요. 두환님께 알려 주세요.';
        return;
      }
      var val = pw.value;
      if (!val) { err.hidden = false; err.textContent = '비밀번호를 넣어 주세요.'; return; }
      gateBusy = true; btn.disabled = true;
      checkWith(currentAuth(), val).then(function (ok) {
        gateBusy = false; btn.disabled = false;
        if (ok) {
          gateFails = 0; pw.value = ''; err.hidden = true;
          setUnlocked(true);
          showApp();
          return;
        }
        gateFails++;
        err.hidden = false;
        pw.value = '';
        if (gateFails >= 3) {
          /* 3회부터는 잠깐 지연 */
          var wait = 3000;
          err.textContent = '비밀번호가 맞지 않아요. ' + (wait / 1000) + '초 뒤에 다시 시도해 주세요. (' + gateFails + '회 실패)';
          gateBusy = true; btn.disabled = true;
          setTimeout(function () { gateBusy = false; btn.disabled = false; }, wait);
        } else {
          err.textContent = '비밀번호가 맞지 않아요. 다시 한번 확인해 주세요. (' + gateFails + '회 실패)';
        }
        try { pw.focus(); } catch (e) {}
      }).catch(function (e) {
        gateBusy = false; btn.disabled = false;
        err.hidden = false; err.textContent = String(e && e.message || e);
      });
    });
    $('lock-btn').addEventListener('click', function () {
      setUnlocked(false);
      showGate();
    });
  }

  /* ══ 상단 상태·탭 ══════════════════════════════════════════════════════ */
  function renderConn() {
    var pill = $('conn-pill'), note = $('conn-note'), sm = $('save-mode-note');
    if (SB_ON) {
      pill.textContent = 'Supabase 연결됨'; pill.className = 'conn conn--sb';
      note.hidden = false;
      note.textContent = 'Supabase가 연결되어 방문·클릭 기록과 세트 편집 내용이 모든 기기에 저장·반영돼요.';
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
    ['stats', 'edit', 'pass'].forEach(function (v) { $('view-' + v).hidden = (v !== view); });
    if (view === 'pass') renderPassState();
  }
  function setPressed(groupId, attr, value) {
    Array.prototype.forEach.call($(groupId).querySelectorAll('[' + attr + ']'), function (b) {
      b.setAttribute('aria-pressed', b.getAttribute(attr) === value ? 'true' : 'false');
    });
  }

  /* ══ 데이터 불러오기 ═══════════════════════════════════════════════════ */
  function loadAll() {
    state.loaded = true;
    var pData = fetch('data/looks.json', { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
    var pEdits = (EDITS.ready && EDITS.ready.then) ? EDITS.ready.catch(function () { return {}; }) : Promise.resolve({});
    Promise.all([pData, pEdits]).then(function (res) {
      state.data = res[0];
      state.looks = state.data.looks || [];
      state.items = {};
      (state.data.items || []).forEach(function (it) { state.items[it.id] = it; });
      var merged = {};
      var remote = res[1] || {};
      Object.keys(remote).forEach(function (k) { merged[k] = remote[k]; });
      var local = (EDITS.localEdits ? EDITS.localEdits() : {});
      Object.keys(local).forEach(function (k) {
        var r = merged[k], l = local[k];
        if (!r || String(l.updatedAt || '') >= String(r.updatedAt || '')) merged[k] = l;
      });
      state.edits = merged;
      $('demo-note').hidden = !state.demo;
      renderSetList();
      loadStats();
    }).catch(function (err) {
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
      A.fetchRemoteEvents().then(function (ev) {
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
    var p = edit ? EDITS.putRemote(edit) : EDITS.deleteRemote(id);
    p.then(function (res) {
      if (res && res.ok) setStatus('ok', edit ? 'Supabase에 저장했어요. 사이트에 바로 반영돼요.' : 'Supabase에서 이 세트의 수정을 지웠어요. 사이트는 원래 내용으로 돌아갑니다.');
      else setStatus('warn', 'Supabase 저장에 실패해 이 브라우저에만 임시 저장했어요' + (res && res.error ? ' (' + res.error + ')' : '') + '. 잠시 뒤 [저장]을 다시 눌러 주세요. 변경분 JSON은 지금도 내려받을 수 있어요.');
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

  /* ══ 비밀번호 탭 ═══════════════════════════════════════════════════════ */
  function renderPassState() {
    var custom = localAuth();
    $('pass-state').textContent = custom
      ? '지금 상태: 이 브라우저에서 바꾼 비밀번호를 쓰고 있어요. (바꾼 시각 ' + fmtTime(custom.updatedAt) + ')'
      : '지금 상태: 기본 비밀번호(두환님 vault 보관)를 쓰고 있어요.';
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
    var V = 96, visitors = [];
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
    for (var d = 29; d >= 0; d--) {
      var date = dateMinus(today, d);
      var fresh = d === 0 ? 12 : (d < 7 ? 6 : 1 + Math.floor(rng() * 3));
      var dayVisitors = [];
      for (var k = 0; k < fresh && cursor < V; k++) dayVisitors.push(visitors[cursor++]);
      var ret = (d < 21 && cursor > 0) ? Math.floor(rng() * 3) : 0;
      for (var r = 0; r < ret; r++) dayVisitors.push(visitors[Math.floor(rng() * cursor)]);
      var pClick = d === 0 ? 0.88 : 0.55;
      dayVisitors.forEach(function (v) {
        ev.push({ kind: 'visit', date: date, visitorId: v, setId: null });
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
      if (SB_ON && EDITS.deleteRemote) EDITS.deleteRemote(id);
      renderSetList();
      openEditor(id);
      setStatus('ok', '이 세트의 수정을 되돌렸어요. 원래 내용으로 돌아갔어요.');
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

    /* 비밀번호 */
    $('pass-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var st = $('pass-status');
      function msg(ok, t) { st.hidden = false; st.className = 'pass-status ' + (ok ? 'pass-status--ok' : 'pass-status--bad'); st.textContent = t; }
      var cur = $('pass-cur').value, nw = $('pass-new').value, nw2 = $('pass-new2').value;
      if (!cur || !nw) { msg(false, '지금 비밀번호와 새 비밀번호를 모두 넣어 주세요.'); return; }
      if (nw.length < 6) { msg(false, '새 비밀번호는 6자 이상으로 정해 주세요.'); return; }
      if (nw !== nw2) { msg(false, '새 비밀번호와 확인 입력이 서로 달라요.'); return; }
      var auth = currentAuth();
      if (!auth) { msg(false, '비밀번호 설정값을 읽지 못했어요.'); return; }
      checkWith(auth, cur).then(function (ok) {
        if (!ok) { msg(false, '지금 비밀번호가 맞지 않아요.'); return; }
        var salt = randomSalt();
        return sha256Hex(salt + ':' + nw).then(function (hash) {
          try {
            window.localStorage.setItem(PWL, JSON.stringify({ salt: salt, hash: hash, updatedAt: new Date().toISOString() }));
          } catch (e) { msg(false, '브라우저 저장 공간에 저장하지 못했어요.'); return; }
          $('pass-cur').value = ''; $('pass-new').value = ''; $('pass-new2').value = '';
          msg(true, '비밀번호를 바꿨어요. 다음부터 새 비밀번호로 들어와요. (이 브라우저에만 적용 — Supabase 연결 시 계정 비밀번호로 바뀝니다)');
          renderPassState();
        });
      }).catch(function (e) { msg(false, String(e && e.message || e)); });
    });
    $('pass-reset-btn').addEventListener('click', function () {
      if (!confirm('이 브라우저에 저장된 바꾼 비밀번호를 지우고 기본 비밀번호로 돌아갈까요?')) return;
      try { window.localStorage.removeItem(PWL); } catch (e) {}
      var st = $('pass-status');
      st.hidden = false; st.className = 'pass-status pass-status--ok';
      st.textContent = '저장값을 지웠어요. 이제 기본 비밀번호(두환님 vault 보관)로 들어옵니다.';
      renderPassState();
    });
  }

  /* ══ 시작 ═════════════════════════════════════════════════════════════ */
  function init() {
    initGate();
    bindUI();
    if (unlocked()) showApp();
    else showGate();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* 온핏 ONFIT — 관리자 편집 반영 (edits.js)
   ─────────────────────────────────────────────────────────────────────────────
   관리자 페이지(admin.html)에서 저장한 세트 수정값을 index.html 의 data/looks.json 위에 덮어쓴다.
     · Supabase 가 설정되면(set_edits 표) → 모든 기기 공통으로 수정값을 읽는다.
     · 설정 전에는 → 이 브라우저 localStorage(onfit_edits_v1)에 저장된 값만 반영한다.
   수정값(edit) 형식
     { id, type, title, name, hook, category, price, description, modelImage, modelAlt, updatedAt }
     — title → 카드 제목(keyMain) / name → 세트 이름 / hook → 한 줄 소개(keySub) / description → 설명(why)
     — category → 카테고리(코디 5: daily·outing·date·formal·home / 뷰티 6: skincare·cleansing·base·eye_lip·hair·body_scent)
     — price → 세트 합계 덮어쓰기(look.priceOverride) / modelImage → 모델 이미지 교체(URL 또는 data:) */
(function () {
  'use strict';

  var CFG = window.ONFIT_CONFIG || {};
  var SB_URL = String(CFG.supabaseUrl || window.SUPABASE_URL || '').replace(/\/+$/, '');
  var SB_KEY = String(CFG.supabaseAnonKey || window.SUPABASE_ANON_KEY || '');
  var SB_ON = /^https?:\/\//.test(SB_URL) && SB_KEY.length > 20;
  var SITE = 'onfit';
  var LKEY = 'onfit_edits_v1';

  var STYLE_CATS = [
    { key: 'daily', label: '데일리·출근' },
    { key: 'outing', label: '나들이·여행' },
    { key: 'date', label: '데이트·모임' },
    { key: 'formal', label: '격식·행사' },
    { key: 'home', label: '집콕·산책' }
  ];
  var BEAUTY_CATS = [
    { key: 'skincare', label: '스킨케어' },
    { key: 'cleansing', label: '클렌징·팩' },
    { key: 'base', label: '베이스' },
    { key: 'eye_lip', label: '아이·립' },
    { key: 'hair', label: '헤어' },
    { key: 'body_scent', label: '바디·향' }
  ];
  var CAT_LABEL = {};
  STYLE_CATS.concat(BEAUTY_CATS).forEach(function (c) { CAT_LABEL[c.key] = c.label; });

  /* 새 카테고리 → 지금 사이트의 분류 칸: 코디는 상황(situation 1차 칩), 뷰티는 beautyCategory(필터 칩) */
  var STYLE_SIT_KEEP = {
    daily: ['work', 'daily'],
    outing: ['outing', 'travel', 'workout'],
    date: ['date', 'blinddate', 'gather'],
    formal: ['ceremony', 'inlaws', 'interview'],
    home: ['home']
  };
  var STYLE_SIT_DEFAULT = { daily: 'daily', outing: 'outing', date: 'date', formal: 'ceremony', home: 'home' };
  var BEAUTY_CAT_MAP = { skincare: 'skin', cleansing: 'skin', base: 'base', eye_lip: 'base', hair: 'hair-body', body_scent: 'hair-body' };

  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; } }

  function localEdits() {
    try {
      var o = JSON.parse(lsGet(LKEY) || '{}');
      return o && typeof o === 'object' ? o : {};
    } catch (e) { return {}; }
  }
  function writeLocalEdits(map) { return lsSet(LKEY, JSON.stringify(map || {})); }
  function saveLocal(id, edit) {
    var m = localEdits();
    if (edit) m[id] = edit; else delete m[id];
    return writeLocalEdits(m);
  }
  function removeLocal(id) { return saveLocal(id, null); }
  function clearLocal() { return writeLocalEdits({}); }

  function rowToEdit(r) {
    return {
      id: r.id,
      type: r.type || null,
      title: r.title || null,
      name: r.name || null,
      hook: r.hook || null,
      category: r.category || null,
      price: (r.price === null || r.price === undefined || r.price === '') ? null : Number(r.price),
      description: r.description || null,
      modelImage: r.model_image || null,
      modelAlt: r.model_alt || null,
      updatedAt: r.updated_at || null
    };
  }
  function editToRow(e) {
    return {
      id: e.id, site: SITE, type: e.type || null,
      title: e.title || null, name: e.name || null, hook: e.hook || null,
      category: e.category || null,
      price: (e.price === null || e.price === undefined) ? null : Math.round(Number(e.price)),
      description: e.description || null,
      model_image: e.modelImage || null,
      model_alt: e.modelAlt || null,
      updated_at: e.updatedAt || new Date().toISOString()
    };
  }

  /* accessToken 이 있으면 관리자 로그인 세션으로 set_edits 표를 직접 읽는다.
     없으면(공개 사이트) 읽기 전용 RPC public_set_edits() 로 공개 표시용 칸만 읽는다.
     — set_edits 표 직접 SELECT 는 anon 에게 닫혀 있다. */
  function fetchRemoteMap(accessToken) {
    if (!SB_ON) return Promise.resolve({});
    var req;
    if (accessToken) {
      var url = SB_URL + '/rest/v1/set_edits?select=*&site=eq.' + SITE + '&limit=1000';
      req = fetch(url, { cache: 'no-store', headers: { 'apikey': SB_KEY, 'Authorization': 'Bearer ' + accessToken } });
    } else {
      req = fetch(SB_URL + '/rest/v1/rpc/public_set_edits', {
        method: 'POST',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json', 'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY },
        body: '{}'
      });
    }
    return req
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (rows) {
        var m = {};
        (rows || []).forEach(function (r) { if (r && r.id) m[r.id] = rowToEdit(r); });
        return m;
      })
      .catch(function () { return {}; });
  }

  /* ready → 수정값 map (키: 세트 ID). 로컬과 Supabase 값을 updatedAt 이 더 새로운 쪽으로 합친다. */
  var ready = Promise.all([fetchRemoteMap(null), Promise.resolve(localEdits())]).then(function (res) {
    var remote = res[0] || {}, local = res[1] || {}, out = {};
    Object.keys(remote).forEach(function (k) { out[k] = remote[k]; });
    Object.keys(local).forEach(function (k) {
      var l = local[k], r = out[k];
      if (!r) { out[k] = l; return; }
      if (String(l.updatedAt || '') >= String(r.updatedAt || '')) out[k] = l;
    });
    return out;
  });

  /* data(looks.json)에 수정값 덮어쓰기 */
  function apply(data, edits) {
    if (!data || !data.looks || !edits) return 0;
    var byId = {};
    data.looks.forEach(function (l) { byId[l.id] = l; });
    var n = 0;
    Object.keys(edits).forEach(function (id) {
      var e = edits[id], look = byId[id];
      if (!e || !look) return;
      if (e.title) look.keyMain = e.title;
      if (e.name) look.name = e.name;
      if (e.hook) look.keySub = e.hook;
      if (e.description) look.why = e.description;
      if (e.category) {
        look.category = e.category;
        if (look.type === 'beauty') {
          if (BEAUTY_CAT_MAP[e.category]) look.beautyCategory = BEAUTY_CAT_MAP[e.category];
        } else if (STYLE_SIT_KEEP[e.category]) {
          var cur = look.situation || [];
          var kept = cur.filter(function (s) { return STYLE_SIT_KEEP[e.category].indexOf(s) !== -1; });
          look.situation = kept.length ? kept : [STYLE_SIT_DEFAULT[e.category]];
        }
      }
      if (typeof e.price === 'number' && e.price > 0) look.priceOverride = e.price;
      if (e.modelImage) {
        look.modelImage = e.modelImage;
        if (e.modelAlt) look.modelAlt = e.modelAlt;
      }
      look.editedByAdmin = true;
      n++;
    });
    return n;
  }

  function putRemote(edit, accessToken) {
    if (!SB_ON) return Promise.resolve({ ok: false, skipped: true });
    if (!accessToken) return Promise.resolve({ ok: false, error: '관리자 로그인이 필요해요.' });
    var row = editToRow(edit);
    return fetch(SB_URL + '/rest/v1/set_edits?on_conflict=id', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SB_KEY,
        'Authorization': 'Bearer ' + accessToken,
        'Prefer': 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify([row])
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return { ok: true };
    }).catch(function (err) { return { ok: false, error: String(err && err.message || err) }; });
  }
  function deleteRemote(id, accessToken) {
    if (!SB_ON) return Promise.resolve({ ok: false, skipped: true });
    if (!accessToken) return Promise.resolve({ ok: false, error: '관리자 로그인이 필요해요.' });
    return fetch(SB_URL + '/rest/v1/set_edits?id=eq.' + encodeURIComponent(id) + '&site=eq.' + SITE, {
      method: 'DELETE',
      headers: { 'apikey': SB_KEY, 'Authorization': 'Bearer ' + accessToken, 'Prefer': 'return=minimal' }
    }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return { ok: true }; })
      .catch(function (err) { return { ok: false, error: String(err && err.message || err) }; });
  }

  window.ONFIT_EDITS = {
    site: SITE,
    sbOn: SB_ON,
    supabaseUrl: SB_URL,
    supabaseKey: SB_KEY,
    STYLE_CATS: STYLE_CATS,
    BEAUTY_CATS: BEAUTY_CATS,
    CAT_LABEL: CAT_LABEL,
    ready: ready,
    apply: apply,
    localEdits: localEdits,
    writeLocalEdits: writeLocalEdits,
    saveLocal: saveLocal,
    removeLocal: removeLocal,
    clearLocal: clearLocal,
    rowToEdit: rowToEdit,
    editToRow: editToRow,
    fetchRemoteMap: fetchRemoteMap,
    putRemote: putRemote,
    deleteRemote: deleteRemote
  };
})();

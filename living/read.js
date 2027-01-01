/* 온핏 ONFIT — 생활 읽는 글 /living/read.html?id=<상품ID>
   ─────────────────────────────────────────────────────────────────────────────
   읽는 데이터: ../data/living.json(상품명·가격·링크·근거 basis) + ../data/living-pros-cons.json(장단점 글)
                + ../data/living-picks.json(카테고리 순환·화자). 화면에서 값을 만들지 않는다.
   · 상품명·가격·할인율·이미지·링크·근거는 living.json 값만 그대로 쓴다.
   · 좋았던 점·아쉬운 점·이런 집에 맞아요·옆에서 보던 온남이 한마디는 living-pros-cons.json 문장만 그대로 쓴다.
   · 판매순위는 living.json basis가 기록된 상품만 그대로 표기하고, 없으면 '온핏 추천'으로 표시한다. */
(function () {
  'use strict';

  var KST_MS = 9 * 3600 * 1000;
  var ROT_START = '2026-12-25';
  var ROT_HOUR = 9;
  var AVATAR_DEFAULT = {
    onsoon: { name: '온순이', avatar: '../assets/img/living/avatar-onsoon.jpg' },
    onnam: { name: '온남이', avatar: '../assets/img/living/avatar-onnam.jpg' }
  };
  var WEEKDAY_KO = ['일', '월', '화', '수', '목', '금', '토'];

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }
  function won(n) { return Number(n).toLocaleString('ko-KR') + '원'; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function kstParts(ms) {
    var t = new Date((ms == null ? Date.now() : ms) + KST_MS);
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), dow: t.getUTCDay() };
  }
  function kstDateKey(ms) { var p = kstParts(ms); return p.y + '-' + pad2(p.m) + '-' + pad2(p.d); }
  function kstDayStartMs(key) {
    var a = String(key).split('-');
    return Date.UTC(Number(a[0]), Number(a[1]) - 1, Number(a[2])) - KST_MS;
  }
  function hasBatchim(s) {
    var c = String(s || '').trim().slice(-1);
    if (!c) return false;
    var code = c.charCodeAt(0);
    if (code < 0xAC00 || code > 0xD7A3) return false;
    return ((code - 0xAC00) % 28) !== 0;
  }
  function josa(word, withB, withoutB) { return word + (hasBatchim(word) ? withB : withoutB); }

  function sellerLabel(item) {
    if (item.network === 'naver') return '네이버';
    return item.seller || '쿠팡';
  }

  /* 사진이 없거나 못 불러온 상품: 용도 이름 + 아이콘 (다른 상품 사진으로 대신하지 않는다) */
  var PH_ICON = '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>';
  function placeholder(item) {
    var box = el('span', 'lcard-ph');
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', (item.short || item.name) + ' — 사진 없음, ' + (item.category || '생활용품') + ' 아이콘');
    box.innerHTML = PH_ICON;
    box.appendChild(el('span', 'lcard-ph-label', item.category || '생활용품'));
    return box;
  }

  function queryId() {
    var out = {};
    String(window.location.search || '').replace(/^\?/, '').split('&').forEach(function (pair) {
      if (!pair) return;
      var kv = pair.split('=');
      try { out[decodeURIComponent(kv[0])] = decodeURIComponent((kv.slice(1).join('=') || '').replace(/\+/g, ' ')); } catch (e) { /* ignore */ }
    });
    if (out.id) return out.id.trim();
    if (out.living) { var v = out.living.trim(); return v.indexOf('living-') === 0 ? v : ('living-' + v); }
    var h = String(window.location.hash || '').replace(/^#/, '');
    if (h.indexOf('living-') === 0) return h;
    if (h.indexOf('item-') === 0) { var w = h.slice(5); return w.indexOf('living-') === 0 ? w : ('living-' + w); }
    return '';
  }

  function rotationIndex(cats, picksData, ms) {
    if (!cats.length) return 0;
    var start = (picksData && picksData.rotation && picksData.rotation.startDate) || ROT_START;
    var key = kstDateKey((ms == null ? Date.now() : ms) - ROT_HOUR * 3600 * 1000);
    var days = Math.round((kstDayStartMs(key) - kstDayStartMs(start)) / 86400000);
    var n = cats.length;
    return ((days % n) + n) % n;
  }

  function speakerInfo(picksData, id) {
    var def = AVATAR_DEFAULT[id] || AVATAR_DEFAULT.onsoon;
    var s = (picksData && picksData.speakers && picksData.speakers[id]) || {};
    var av = s.avatar || def.avatar;
    if (av.indexOf('assets/') === 0) av = '../' + av;
    return { id: id, name: s.name || def.name, avatar: av };
  }
  function otherId(id) { return id === 'onnam' ? 'onsoon' : 'onnam'; }

  function avatarImg(sp) {
    var img = el('img', 'lv-avatar');
    img.src = sp.avatar;
    img.alt = sp.name + ' 아바타';
    img.width = 30; img.height = 30;
    return img;
  }

  function setToday() {
    var n = document.getElementById('today');
    if (!n) return;
    var p = kstParts();
    n.textContent = p.y + '년 ' + p.m + '월 ' + p.d + '일';
  }

  function copyText(text, btn) {
    function done(ok) {
      if (!btn) return;
      var old = btn.getAttribute('data-label') || btn.textContent;
      btn.setAttribute('data-label', old);
      btn.textContent = ok ? '복사됨 ✓' : '주소를 직접 복사해 주세요';
      window.setTimeout(function () { btn.textContent = old; }, 1600);
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
        return;
      }
    } catch (e) { /* fallback */ }
    fallback();
    function fallback() {
      var ok = false;
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (e2) { ok = false; }
      done(ok);
    }
  }

  function fail(msg) {
    var status = document.getElementById('read-status');
    if (status) status.textContent = msg;
  }

  function priceSummary(item) {
    if (typeof item.price !== 'number' || item.price <= 0) return '가격 미확인';
    var out = won(item.price);
    if (item.origPrice) out += ' (정가 ' + won(item.origPrice) + (item.discount ? ' 대비 ' + item.discount + '% 할인' : '') + ')';
    else if (item.discount) out += ' (' + item.discount + '% 할인)';
    return out;
  }

  function render(ctx) {
    var item = ctx.item, entry = ctx.entry, cat = ctx.cat;
    var short = item.short || item.name;
    var pros = (entry && entry.pros) || [];
    var cons = (entry && entry.cons) || [];
    var speaker = speakerInfo(ctx.picksData, ctx.speakerId);
    var other = speakerInfo(ctx.picksData, otherId(ctx.speakerId));
    /* 핫딜 항목의 basis는 내부 조사 근거(실측 불가·403 등)라 고객 화면에 내보내지 않는다 (F-3).
       생활 39개 항목의 basis는 고객용 "고른 기준" 문구라 그대로 표시한다. */
    var isHotdeal = item.axis === 'hotdeal' || (Array.isArray(item.tabs) && item.tabs.indexOf('hotdeal') !== -1) || String(item.id || '').indexOf('hotdeal-') === 0;
    var showBasis = !isHotdeal && !!item.basis;
    var basisLabel = showBasis ? item.basis : '온핏 추천';
    var readChars = entry ? ((entry.pros || []).join(' ') + ' ' + (entry.cons || []).join(' ') + ' ' + (entry.forWhom || '')).length : 0;
    var minutes = Math.max(1, Math.round(readChars / 260));
    var title = short + ', 좋았던 점과 아쉬운 점';
    document.title = title + ' — 온핏 ONFIT';

    var wrap = document.getElementById('read-article');
    wrap.innerHTML = '';

    /* 뒤로가기 바 */
    var back = el('div', 'read-backrow');
    var backA = el('a', 'read-back', '← 생활 탭으로');
    backA.href = '../index.html#living';
    back.appendChild(backA);
    back.appendChild(el('span', 'read-rot', '오늘 09:00 순환 · 매일 한 칸씩'));
    wrap.appendChild(back);

    /* 글 머리 */
    var tags = el('p', 'read-tags');
    tags.appendChild(el('span', 'read-cat', (cat && cat.label) || item.category || '생활'));
    tags.appendChild(el('span', 'read-basis', basisLabel));
    var tp = kstParts();
    tags.appendChild(el('span', 'read-date', tp.y + '. ' + tp.m + '. ' + tp.d + '.'));
    wrap.appendChild(tags);

    wrap.appendChild(el('h1', 'read-title', title));

    var by = el('p', 'read-byline');
    by.appendChild(avatarImg(speaker));
    by.appendChild(el('b', null, speaker.name));
    by.appendChild(document.createTextNode(' · 온핏 생활 편집 · 읽는 데 ' + minutes + '분'));
    wrap.appendChild(by);

    /* 대표 컷 (상품 사진) — 사진은 판매처 제공 실제 상품 이미지 */
    var fig = el('figure', 'read-media');
    if (item.image) {
      var img = el('img');
      img.src = '../' + item.image;
      img.alt = item.name + ' 상품 사진';
      img.width = 800; img.height = 600;
      img.addEventListener('error', function () { if (img.parentNode === fig) fig.replaceChild(placeholder(item), img); });
      fig.appendChild(img);
    } else {
      fig.appendChild(placeholder(item));
    }
    fig.appendChild(el('figcaption', 'read-media-note', '상품 사진 · 판매처 제공'));
    wrap.appendChild(fig);

    /* 도입 */
    var lead = (cat && cat.desc) ? cat.desc : (cat && cat.label ? cat.label + ' 칸의 상품이에요.' : '생활용품 장단점 글입니다.');
    wrap.appendChild(el('p', 'read-lead', lead));
    var intro = (ctx.isTodayPick
      ? '오늘의 차례는 ' + ((cat && cat.label) || item.category || '생활') + ' 칸이에요. '
      : ((cat && cat.label) || item.category || '생활') + ' 칸에서 고른 상품이에요. ') +
      '이 글의 상품은 ' + item.name + '이고, 확인 가격은 ' + priceSummary(item) + '예요. ' +
      (entry ? ('아래에 좋았던 점 ' + pros.length + '가지와 아쉬운 점 ' + cons.length + '가지를 차례로 정리했어요.') : '장단점 문장을 불러오지 못해 상품 정보만 보여 드려요.');
    wrap.appendChild(el('p', 'read-body', intro));

    if (entry) {
      /* 먼저, 좋았던 점 */
      if (pros.length) {
        var secP = el('section', 'read-sec');
        secP.appendChild(el('h2', null, '먼저, 좋았던 점'));
        var ulP = el('ul', 'read-list');
        pros.forEach(function (t) { ulP.appendChild(el('li', null, t)); });
        secP.appendChild(ulP);
        wrap.appendChild(secP);
      }
      /* 아쉬운 점도 있어요 */
      if (cons.length) {
        var secC = el('section', 'read-sec read-sec--cons');
        secC.appendChild(el('h2', null, '아쉬운 점도 있어요'));
        var ulC = el('ul', 'read-list read-list--cons');
        cons.forEach(function (t) { ulC.appendChild(el('li', null, t)); });
        secC.appendChild(ulC);
        wrap.appendChild(secC);
      }
      /* 이런 집에 맞아요 */
      if (entry.forWhom) {
        var forBox = el('p', 'read-for');
        forBox.appendChild(el('b', null, '이런 집에 맞아요'));
        forBox.appendChild(document.createTextNode(entry.forWhom));
        wrap.appendChild(forBox);
      }
    }

    /* 한 줄 정리 */
    var sum = el('div', 'read-summary');
    sum.appendChild(el('p', 'read-summary-k', '한 줄 정리'));
    sum.appendChild(el('p', 'read-summary-t', short + ' — ' + priceSummary(item) + '. ' +
      (showBasis ? ('고른 기준: ' + item.basis + '.') : '온핏이 고른 추천 상품이에요.')));
    sum.appendChild(el('p', 'read-summary-s', (item.checkedAt ? item.checkedAt + ' 확인 기준 · ' : '') + '결제 전 판매처에서 최종 금액을 확인해 주세요.'));
    wrap.appendChild(sum);

    /* 옆에서 보던 온남이(또는 온순이) — 아쉬운 점 문장을 그대로 한마디로 */
    if (cons.length) {
      var voice = el('div', 'read-voice');
      voice.appendChild(avatarImg(other));
      var vBody = el('div', null);
      vBody.appendChild(el('p', 'read-voice-k', '옆에서 보던 ' + other.name));
      vBody.appendChild(el('p', 'read-voice-t', cons[cons.length - 1]));
      voice.appendChild(vBody);
      wrap.appendChild(voice);
    }

    /* 이 글의 상품 */
    if (item.affiliate !== false) {
      wrap.appendChild(el('p', 'aff-line read-aff', '제휴 링크 구매 시 일정액의 수수료를 제공받습니다(구매가 동일).'));
    }
    var prod = el('div', 'read-product');
    var pthumb = el('div', 'read-product-thumb');
    if (item.image) {
      var pimg = el('img');
      pimg.src = '../' + item.image;
      pimg.alt = item.name + ' 상품 사진';
      pimg.width = 84; pimg.height = 84; pimg.loading = 'lazy';
      pimg.addEventListener('error', function () { if (pimg.parentNode === pthumb) pthumb.replaceChild(placeholder(item), pimg); });
      pthumb.appendChild(pimg);
    } else {
      pthumb.appendChild(placeholder(item));
    }
    prod.appendChild(pthumb);

    var pbody = el('div', 'read-product-body');
    pbody.appendChild(el('p', 'read-product-k', '이 글의 상품'));
    pbody.appendChild(el('p', 'read-product-name', short));
    if (item.name && item.name !== short) pbody.appendChild(el('p', 'read-product-full', item.name));
    var pprice = el('p', 'read-product-price');
    pprice.appendChild(el('b', null, (typeof item.price === 'number' && item.price > 0) ? won(item.price) : '가격 미확인'));
    if (item.discount) pprice.appendChild(el('span', null, item.discount + '%'));
    if (item.origPrice) pprice.appendChild(el('s', null, won(item.origPrice)));
    pbody.appendChild(pprice);
    if (item.priceNote) pbody.appendChild(el('p', 'read-product-meta', item.priceNote));
    var pmeta = [sellerLabel(item) + (item.affiliate === false ? '' : ' · 제휴 링크')];
    if (item.rating) pmeta.push('평점 ' + item.rating);
    if (item.reviewCount) pmeta.push('리뷰 ' + Number(item.reviewCount).toLocaleString('ko-KR') + '개');
    if (item.checkedAt) pmeta.push(item.checkedAt + ' 확인');
    pbody.appendChild(el('p', 'read-product-meta', pmeta.join(' · ')));

    var plinks = el('div', 'read-product-links');
    if (item.url) {
      var go = el('a', 'read-product-go', '판매처에서 보기 →');
      go.href = item.url;
      go.target = '_blank';
      go.rel = item.affiliate === false ? 'noopener' : 'sponsored noopener';
      go.setAttribute('aria-label', short + ' 판매처 페이지로 이동 (' + sellerLabel(item) + ')');
      plinks.appendChild(go);
    }
    var alt = el('a', 'read-product-alt', '생활 탭에서 이 상품 카드 보기 →');
    alt.href = '../index.html#' + encodeURIComponent(item.id);
    plinks.appendChild(alt);
    var copyBtn = el('button', 'copy-btn', '이 상품 링크 복사');
    copyBtn.type = 'button';
    copyBtn.setAttribute('data-copy-link', 'http://onfit.kro.kr/p/' + encodeURIComponent(item.id));
    copyBtn.addEventListener('click', function () { copyText(copyBtn.getAttribute('data-copy-link') || '', copyBtn); });
    plinks.appendChild(copyBtn);
    pbody.appendChild(plinks);

    prod.appendChild(pbody);
    wrap.appendChild(prod);

    wrap.hidden = false;
    var status = document.getElementById('read-status');
    if (status) status.hidden = true;

    /* 하단 고정 바 */
    var bar = document.getElementById('read-bar');
    if (bar && item.url) {
      document.getElementById('read-bar-price').textContent = (typeof item.price === 'number' && item.price > 0) ? (won(item.price) + (item.discount ? ' · ' + item.discount + '%' : '')) : '가격 미확인';
      document.getElementById('read-bar-meta').textContent = (item.checkedAt ? item.checkedAt + ' 확인 · ' : '') + '결제 전 판매처에서 최종 금액 확인';
      var bbtn = document.getElementById('read-bar-btn');
      bbtn.href = item.url;
      bbtn.rel = item.affiliate === false ? 'noopener' : 'sponsored noopener';
      bar.hidden = false;
    }
  }

  function init() {
    setToday();
    Promise.all([
      fetch('../data/living.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }),
      fetch('../data/living-pros-cons.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).catch(function () { return null; }),
      fetch('../data/living-picks.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).catch(function () { return null; })
    ]).then(function (res) {
      var living = res[0], pros = res[1], picksData = res[2];
      var items = living.items || [];
      var byId = {};
      items.forEach(function (it) { if (it && it.id) byId[it.id] = it; });
      var tab = null;
      (living.tabs || []).forEach(function (t) { if (t && t.id === 'living') tab = t; });
      var cats = (tab && tab.categories) || [];
      var catById = {};
      cats.forEach(function (c) { catById[c.id] = c; });
      var entries = {};
      ((pros && pros.items) || []).forEach(function (e) { if (e && e.id) entries[e.id] = e; });

      var rotIdx = rotationIndex(cats, picksData, Date.now());
      var todayCat = cats[rotIdx] || null;
      var picks = (picksData && picksData.picks) || [];
      var pickByCat = {}, pickById = {};
      picks.forEach(function (p) { if (p && p.categoryId) pickByCat[p.categoryId] = p; if (p && p.itemId) pickById[p.itemId] = p; });

      var wantId = queryId();
      var item = wantId ? byId[wantId] : null;
      if (!item && !wantId) {
        /* id 없이 열면 오늘 차례 칸의 추천 상품 */
        var p0 = todayCat ? pickByCat[todayCat.id] : null;
        if (p0) item = byId[p0.itemId];
        if (!item) {
          for (var i = 0; i < cats.length; i++) {
            var ids = cats[i].itemIds || [];
            if (ids.length) { item = byId[ids[0]]; break; }
          }
        }
      }
      if (!item) {
        fail('‘' + (wantId || '') + '’ 상품을 찾을 수 없어요. 생활 탭에서 다시 골라 주세요.');
        return;
      }
      var cat = catById[item.categoryId] || null;
      if (!cat) {
        for (var k = 0; k < cats.length; k++) if ((cats[k].itemIds || []).indexOf(item.id) !== -1) { cat = cats[k]; break; }
      }
      var pick = pickById[item.id] || (cat ? pickByCat[cat.id] : null) || null;
      var isTodayPick = !!(todayCat && cat && todayCat.id === cat.id && pick && pick.itemId === item.id);
      var speakerId = (pick && pick.speaker) || 'onsoon';

      render({
        item: item,
        entry: entries[item.id] || null,
        cat: cat,
        picksData: picksData,
        speakerId: speakerId,
        isTodayPick: isTodayPick
      });
    }).catch(function () {
      fail('읽는 글을 불러오지 못했습니다. 잠시 뒤 새로고침해 주세요.');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

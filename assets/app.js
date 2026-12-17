/* 냥박사의 스타일 노트 — 화면 그리기 */
(function () {
  'use strict';

  var won = function (n) { return n.toLocaleString('ko-KR') + '원'; };

  var GENDER_LABEL = { all: '전체', women: '여성', men: '남성', unisex: '공용' };
  var SEASON_LABEL = { winter: '겨울', spring: '봄', summer: '여름', autumn: '가을' };
  var BEAUTY_LABEL = {
    all: '전체', lip: '립', base: '베이스', skin: '스킨케어·클렌징', 'hair-body': '헤어·바디'
  };

  var state = { styleGender: 'all', beautyCat: 'all', data: null };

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

  function renderPosts(data) {
    var host = document.getElementById('post-list');
    if (!host) return;
    host.innerHTML = '';
    data.posts.slice(0, 5).forEach(function (p) {
      var li = el('li');
      var a = el('a');
      a.href = p.path;
      var tag = el('span', 'p-tag ' + p.axis, p.axis === 'beauty' ? '뷰티' : '코디');
      var t = el('span', 'p-title', p.title);
      var s = el('p', 'p-sum', p.summary);
      a.appendChild(tag); a.appendChild(t); a.appendChild(s);
      li.appendChild(a);
      host.appendChild(li);
    });
    var c = document.getElementById('post-count');
    if (c) c.textContent = data.posts.length + '편';
  }

  function buildItem(item) {
    var box = el('div', 'item');
    var img = el('img');
    img.src = item.image;
    img.alt = item.name + ' 상품 사진';
    img.loading = 'lazy';
    img.width = 492; img.height = 492;
    box.appendChild(img);
    box.appendChild(el('p', 'i-cat', item.category));
    box.appendChild(el('p', 'i-name', item.name));
    var price = el('p', 'i-price', won(item.price));
    if (item.discount) price.appendChild(el('small', null, item.discount + '%'));
    box.appendChild(price);
    var go = el('a', 'i-go', '보러 가기');
    go.href = item.url;
    go.target = '_blank';
    go.rel = 'sponsored noopener';
    box.appendChild(go);
    return box;
  }

  function buildLook(look, data) {
    var card = el('article', 'look');
    card.id = look.id;

    var top = el('div', 'look-top');
    top.appendChild(el('h3', null, look.name));
    card.appendChild(top);

    var badges = el('div', 'badges');
    if (look.type === 'style') {
      badges.appendChild(el('span', 'badge', GENDER_LABEL[look.gender]));
      (look.seasons || []).forEach(function (s) {
        badges.appendChild(el('span', 'badge ' + s, SEASON_LABEL[s]));
      });
    } else {
      badges.appendChild(el('span', 'badge', '뷰티'));
      if (look.beautyCategory) badges.appendChild(el('span', 'badge', BEAUTY_LABEL[look.beautyCategory] || look.beautyCategory));
    }
    card.appendChild(badges);
    card.appendChild(el('p', 'concept', look.concept));

    var items = el('div', 'items');
    var total = 0;
    look.items.forEach(function (id) {
      var it = itemById(data, id);
      if (!it) return;
      total += it.price;
      items.appendChild(buildItem(it));
    });
    card.appendChild(items);

    var foot = el('div', 'look-foot');
    var t = el('p', 'total');
    t.appendChild(el('small', null, '세트 합계'));
    t.appendChild(document.createTextNode(won(total)));
    foot.appendChild(t);

    if (look.post) {
      var link = el('a', 'look-link', '관련 글 읽기 →');
      link.href = look.post;
      foot.appendChild(link);
    }
    card.appendChild(foot);
    return card;
  }

  function renderLooks(axis) {
    var data = state.data;
    var host = document.getElementById(axis + '-looks');
    var countEl = document.getElementById(axis + '-count');
    if (!host) return;
    var list = data.looks.filter(function (l) {
      if (l.type !== axis) return false;
      if (axis === 'style') return state.styleGender === 'all' || l.gender === state.styleGender;
      return state.beautyCat === 'all' || l.beautyCategory === state.beautyCat;
    });
    host.innerHTML = '';
    if (!list.length) {
      var msg = document.createElement('p');
      msg.className = 'empty-note';
      msg.textContent = axis === 'style'
        ? '이 조건의 코디 세트는 아직 없습니다. 상품이 더 확보되면 이 자리에 올라옵니다.'
        : '이 카테고리 세트는 아직 없습니다. 상품이 더 확보되면 이 자리에 올라옵니다.';
      host.appendChild(msg);
    } else {
      list.forEach(function (l) { host.appendChild(buildLook(l, data)); });
    }
    if (countEl) {
      countEl.textContent = list.length + '세트 · 가격 확인 ' + data.priceCheckedAt;
    }
  }

  function bindFilters() {
    var chips = document.querySelectorAll('[data-axis] .chip');
    Array.prototype.forEach.call(chips, function (chip) {
      chip.addEventListener('click', function () {
        var axis = chip.parentNode.getAttribute('data-axis');
        var group = chip.parentNode;
        Array.prototype.forEach.call(group.querySelectorAll('.chip'), function (c) {
          c.setAttribute('aria-pressed', c === chip ? 'true' : 'false');
        });
        if (axis === 'style') { state.styleGender = chip.getAttribute('data-filter'); renderLooks('style'); }
        else { state.beautyCat = chip.getAttribute('data-filter'); renderLooks('beauty'); }
      });
    });
  }

  function bindTabs() {
    var tabs = document.querySelectorAll('.tab');
    Array.prototype.forEach.call(tabs, function (tab) {
      tab.addEventListener('click', function () {
        var target = tab.getAttribute('data-tab');
        Array.prototype.forEach.call(tabs, function (t) {
          var on = t === tab;
          t.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        var styleSec = document.getElementById('sec-style');
        var beautySec = document.getElementById('sec-beauty');
        if (!styleSec || !beautySec) return;
        styleSec.hidden = target !== 'style';
        beautySec.hidden = target !== 'beauty';
      });
    });
  }

  function init() {
    var dateEl = document.getElementById('today');
    if (dateEl) dateEl.textContent = today();

    fetch('data/looks.json', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) {
        state.data = data;
        renderPosts(data);
        renderLooks('style');
        renderLooks('beauty');
        bindFilters();
        bindTabs();
        var upd = document.getElementById('updated');
        if (upd) upd.textContent = data.priceCheckedAt;
      })
      .catch(function (err) {
        var host = document.getElementById('load-error');
        if (host) { host.hidden = false; host.textContent = '세트 목록을 불러오지 못했습니다. (' + err.message + ')'; }
      });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

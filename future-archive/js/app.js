/* ============================================================
 * app.js —— 渲染与交互
 *
 * 每页靠 <body data-page="xxx"> 决定渲染什么：
 *   home   / fading / born / museum / method
 * ============================================================ */

(function () {
  'use strict';

  var page = document.body.dataset.page;

  /* ---------- 工具 ---------- */
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ---------- 卡片渲染 ----------
   * mode = 'fading' | 'born'
   * ---------------------------------- */
  function makeCard(job, mode) {
    var card = el('div', 'card');
    card.dataset.id = job.id;
    card.dataset.industry = job.industry;

    /* --- 正面 --- */
    var front = el('div', 'front');
    front.appendChild(el('div', 'tag', esc(job.industry)));
    front.appendChild(el('h3', null, esc(job.name)));
    front.appendChild(el('div', 'mark', esc(job.mark)));
    front.appendChild(el('div', 'flip-hint', mode === 'fading' ? '点开看它的去向' : '点开看它的来路'));
    card.appendChild(front);

    /* --- 背面 --- */
    var back = el('div', 'back');

    back.appendChild(field(mode === 'fading' ? '原来做什么' : '现在做什么', job.what));
    back.appendChild(field(mode === 'fading' ? '为什么消失' : '为什么出现', job.why));

    /* 指向另一页的那张卡片 */
    var linkField = el('div', 'field');
    var k = el('div', 'k', mode === 'fading' ? '它去哪了' : '它从哪来');
    linkField.appendChild(k);

    var target = mode === 'fading' ? job.goesTo : job.fromJob;
    var targetPage = mode === 'fading' ? 'born.html' : 'fading.html';
    var targetName = mode === 'fading' ? job.goesToName : findName(job.fromJob);

    var a = el('a', 'link-btn', esc(targetName) + ' →');
    a.href = targetPage + '#' + target;
    linkField.appendChild(a);
    back.appendChild(linkField);

    /* 有物件的，加一个博物馆入口 */
    if (mode === 'fading' && job.objectId) {
      var obj = getObject(job.objectId);
      if (obj) {
        var of = el('div', 'field');
        of.appendChild(el('div', 'k', '留下的物'));
        var oa = el('a', 'link-btn', esc(obj.name) + ' →');
        oa.href = 'museum.html#' + obj.id;
        of.appendChild(oa);
        back.appendChild(of);
      }
    }

    back.appendChild(el('div', 'back-foot', '再点一次收起'));

    card.appendChild(back);

    /* 点击翻转 */
    card.addEventListener('click', function (e) {
      /* 点链接时不翻转，让它正常跳转 */
      if (e.target.closest('a')) return;
      card.classList.toggle('flipped');
    });

    return card;
  }

  function field(k, v) {
    var f = el('div', 'field');
    f.appendChild(el('div', 'k', k));
    f.appendChild(el('div', 'v', esc(v)));
    return f;
  }

  function findName(id) {
    for (var i = 0; i < FADING.length; i++) {
      if (FADING[i].id === id) return FADING[i].name;
    }
    return '—';
  }

  function getObject(id) {
    for (var i = 0; i < OBJECTS.length; i++) {
      if (OBJECTS[i].id === id) return OBJECTS[i];
    }
    return null;
  }

  /* ---------- 档案页（fading / born） ---------- */
  function renderArchive(mode) {
    var list = mode === 'fading' ? FADING : BORN;
    var grid = document.getElementById('grid');
    var filterBox = document.getElementById('filters');
    if (!grid) return;

    /* 收集行业，生成筛选按钮 */
    var industries = [];
    list.forEach(function (j) {
      if (industries.indexOf(j.industry) === -1) industries.push(j.industry);
    });

    var current = '全部';

    function apply() {
      grid.innerHTML = '';
      var shown = 0;
      list.forEach(function (j) {
        if (current !== '全部' && j.industry !== current) return;
        grid.appendChild(makeCard(j, mode));
        shown++;
      });
      var countEl = document.getElementById('count');
      if (countEl) {
        countEl.textContent = '共 ' + list.length + ' 条 · 当前显示 ' + shown + ' 条';
      }
    }

    function buildChips() {
      filterBox.innerHTML = '';
      filterBox.appendChild(el('span', 'lab', '按行业筛'));

      var all = el('button', 'chip on', '全部');
      all.addEventListener('click', function () {
        current = '全部';
        markOn(all);
        apply();
      });
      filterBox.appendChild(all);

      industries.forEach(function (ind) {
        var b = el('button', 'chip', esc(ind));
        b.addEventListener('click', function () {
          current = ind;
          markOn(b);
          apply();
        });
        filterBox.appendChild(b);
      });

      var cnt = el('span', 'count');
      cnt.id = 'count';
      filterBox.appendChild(cnt);
    }

    function markOn(btn) {
      Array.prototype.forEach.call(
        filterBox.querySelectorAll('.chip'),
        function (c) { c.classList.remove('on'); }
      );
      btn.classList.add('on');
    }

    buildChips();
    apply();

    /* 从别的页面带 #id 跳过来：定位并展开那张卡 */
    if (location.hash) {
      var id = location.hash.slice(1);
      var target = grid.querySelector('[data-id="' + id + '"]');
      if (target) {
        target.classList.add('flipped', 'target');
        setTimeout(function () {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 120);
      }
    }
  }

  /* ---------- 博物馆页 ---------- */
  function renderMuseum() {
    var hall = document.getElementById('hall');
    if (!hall) return;

    OBJECTS.forEach(function (o) {
      var box = el('div', 'vitrine');
      box.id = o.id;

      box.appendChild(el('div', 'obj-name', esc(o.name)));
      box.appendChild(el('div', 'obj-years', esc(o.years)));

      var stage = el('div', 'obj-stage');
      var shape = el('div', 'obj ' + o.shape);
      stage.appendChild(shape);
      box.appendChild(stage);

      var cur = el('div', 'curator');
      o.curator.forEach(function (p) {
        cur.appendChild(el('p', null, esc(p)));
      });
      box.appendChild(cur);

      /* 反向指回职业 */
      var owner = findName(o.ownerJob);
      var ow = el('div', 'owner');
      ow.innerHTML = '它的主人：<a href="fading.html#' + o.ownerJob + '">' +
                     esc(owner) + ' →</a>';
      box.appendChild(ow);

      hall.appendChild(box);
    });

    /* 锚点定位 */
    if (location.hash) {
      var id = location.hash.slice(1);
      var t = document.getElementById(id);
      if (t) {
        setTimeout(function () {
          t.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 120);
      }
    }
  }

  /* ---------- 首页时间轴 ---------- */
  function renderTimeline() {
    var tl = document.getElementById('tl');
    if (!tl) return;

    var nodes = [
      { p: 4,  year: '1980s', label: '电话接线员退场' },
      { p: 24, year: '2007',  label: '寻呼台全面关停' },
      { p: 46, year: '2012',  label: '彩色胶卷停产' },
      { p: 66, year: '2020',  label: '省界收费站取消' },
      { p: 86, year: '2023',  label: '采样点撤除' },
      { p: 98, year: '2050',  label: '今天' }
    ];

    nodes.forEach(function (n) {
      var node = el('div', 'tl-node');
      node.style.left = n.p + '%';
      node.appendChild(el('div', 'tl-year', n.year));
      node.appendChild(el('div', 'tl-dot'));
      node.appendChild(el('div', 'tl-label', n.label));
      tl.appendChild(node);
    });
  }

  /* ---------- 方法页 ---------- */
  function renderMethod() {
    var why = document.getElementById('m-why');
    if (why) {
      METHOD.why.forEach(function (p) {
        why.appendChild(el('p', null, esc(p)));
      });
    }

    var basis = document.getElementById('m-basis');
    if (basis) {
      METHOD.basis.forEach(function (b) {
        var item = el('div', 'item');
        item.appendChild(el('div', 't', esc(b.t)));
        item.appendChild(el('div', 'd', esc(b.d)));
        basis.appendChild(item);
      });
    }

    var caveat = document.getElementById('m-caveat');
    if (caveat) {
      var ul = el('ul');
      METHOD.caveat.forEach(function (c) {
        ul.appendChild(el('li', null, esc(c)));
      });
      caveat.appendChild(ul);
    }

    var src = document.getElementById('m-sources');
    if (src) {
      var ul2 = el('ul');
      METHOD.sources.forEach(function (s) {
        ul2.appendChild(el('li', null, esc(s)));
      });
      src.appendChild(ul2);
    }
  }

  /* ---------- 分发 ---------- */
  if (page === 'fading') renderArchive('fading');
  if (page === 'born')   renderArchive('born');
  if (page === 'museum') renderMuseum();
  if (page === 'method') renderMethod();
  if (page === 'home')   renderTimeline();
})();

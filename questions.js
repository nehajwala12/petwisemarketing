/* Section 04: questions and answers, searchable. Data: window.PW_FAQ (data/faq.js). */
(function () {
  var D = window.PW_FAQ; if (!D) return;
  var $ = function (s) { return document.querySelector(s); };
  var items = D.items, topics = D.topics, n = items.length;
  var qEl = $('#fqq'), list = $('#fqlist'), side = $('#fqtopics'), cnt = $('#fqcount'), retEl = $('#fqret'), brEl = $('#fqbrand'), tsel = $('#fqtopicsel'), openBtn = $('#fqopen'), clr = $('#fqclear'), tryEl = $('#fqtry'), main = $('#fqmain');
  var st = { q: '', topic: -1, ret: -1, brand: -1, all: false }, open = {}, timer = null;
  var STOP = { the: 1, a: 1, an: 1, of: 1, is: 1, are: 1, was: 1, were: 1, what: 1, how: 1, 'do': 1, does: 1, did: 1, we: 1, our: 1, to: 1, 'in': 1, on: 1, and: 1, 'for': 1, why: 1, it: 1, that: 1, this: 1, be: 1, can: 1, much: 1, many: 1, with: 1, at: 1, by: 1, or: 1, us: 1, i: 1, me: 1, there: 1, which: 1, s: 1 };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function rx(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  var fold = function (s) { return s.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/−/g, '-'); };
  items.forEach(function (it, i) {
    it.i = i; it.fq = fold(it.q); it.fa = fold(it.a);
    it.fk = fold(topics[it.c] + ' ' + (it.k || '') + ' ' + it.p.map(function (p) { return 'page ' + p + ' p' + p; }).join(' '));
  });

  /* ---- the words of a search */
  /* a reader's trade terms, and the plain words the analysis uses for them */
  var PH = [['return on ad spend', 'roas'], ['share of voice', 'sov'], ['out of stock', 'oos'], ['out-of-stock', 'oos'], ['lifetime value', 'ltv'], ['break even', 'breakeven'], ['break-even', 'breakeven'], ['cost per click', 'cpc'], ['in stock', 'instock'], ['in-stock', 'instock'], ['sell through', 'sellthrough'], ['sell-through', 'sellthrough'], ['non brand', 'nonbrand'], ['non-brand', 'nonbrand'], ['conversion rate', 'cvr'], ['subscribe and save', 'autoship'], ['first party', '1p'], ['third party', '3p'], ['customer acquisition', 'cac'], ['e-commerce', 'ecommerce']];
  var SYN = { roas: ['reported return', 'reports', 'reported', 'ad report'], acos: ['share of sales', 'share of shopper sales', '% of shopper sales', '% of amazon sales'], organic: ['free placement', 'unpaid'], sov: ['free placement', 'unpaid', 'paid share', 'paid results'],
    rank: ['free placement', 'unpaid', 'placement'], seo: ['free placement', 'unpaid'], dsp: ['display'], programmatic: ['display'], ntb: ['new to brand', 'new-to-brand', 'new customer'], cac: ['new customer'], acquisition: ['new customer'],
    oos: ['short of stock', 'weeks of stock', 'no stock', 'run out', 'running out'], inventory: ['stock'], instock: ['in stock', 'with stock', 'weeks of stock'], availability: ['stock'], cpc: ['click'], bid: ['click'], ltv: ['repeat', 'come back', 'autoship'], retention: ['repeat', 'come back', 'autoship'], loyalty: ['repeat', 'autoship'],
    subscription: ['autoship'], pos: ['shopper sales'], sellthrough: ['shopper sales'], incremental: ['tested', 'extra sales', 'tests suggest'], incrementality: ['tested', 'extra sales', 'tests suggest'], lift: ['extra sales', 'tested'], holdout: ['hold back', 'hold the ads back', 'four-week test', 'trial'], experiment: ['test', 'trial'],
    generic: ['broad'], nonbrand: ['broad'], branded: ['own brand', 'own-brand', 'brand name'], defence: ['own brand', 'own-brand', 'brand name'], defense: ['own brand', 'own-brand', 'brand name'], conquest: ['competitor'], conquesting: ['competitor'], npd: ['launch', 'new item', 'new product'], innovation: ['launch', 'new item'],
    promo: ['price cut', 'deal'], promotion: ['price cut', 'deal'], discount: ['price cut', 'deal', 'lower price'], markdown: ['price cut', 'lower price'], cvr: ['conversion', 'purchases per 100'], traffic: ['page views', 'visits'], session: ['page views', 'visits'],
    sku: ['item', 'range'], assortment: ['range', 'items'], catalog: ['range', 'listing'], catalogue: ['range', 'listing'], delisted: ['stopped selling', 'lost items', 'off sale'], keyword: ['search word', 'broad word', 'broad search'], hero: ['best seller'], ebitda: ['profit'], contribution: ['profit', 'margin'], profitability: ['profit', 'margin'],
    otif: ['fill'], supply: ['fill', 'stock'], vendor: ['1p'], seller: ['3p'], marketplace: ['3p'], excel: ['workbook'], spreadsheet: ['workbook'], slide: ['page'], deck: ['slides'], ecommerce: ['e-commerce', 'shopper sales'], yoy: ['last year', 'a year before'], cannibal: ['would have sold anyway', 'sold anyway'], halo: ['brand halo', 'store sales'], omnichannel: ['omni-channel', 'store'] };
  SYN.tacos = SYN.acos; SYN.ranking = SYN.rank;
  function word(x) {
    var stem = x.length > 3 && /[a-z]s$/.test(x) && !/ss$/.test(x) ? x.slice(0, -1) : x, alts = [stem].concat(SYN[x] || SYN[stem] || []);
    return { w: x, alts: alts, own: new RegExp('(^|[^a-z0-9])' + rx(stem)), re: new RegExp('(^|[^a-z0-9])(?:' + alts.map(rx).join('|') + ')') };
  }
  function words(q) {
    var f = ' ' + fold(q) + ' '; PH.forEach(function (p) { f = f.split(p[0]).join(p[1]); });
    var w = f.split(/[^a-z0-9$%.'&-]+/).map(function (x) { return x.replace(/^[.'-]+|[.'-]+$/g, ''); }).filter(Boolean);
    var keep = w.filter(function (x) { return !STOP[x]; }); if (!keep.length) keep = w;
    var W = keep.map(word); W.phrase = keep.length > 1 ? fold(q).trim() : ''; return W;
  }
  function pageAsked(q) { var m = /^\s*(?:page|pg|p|slide)\.?\s*(\d{1,2})\s*$/i.exec(q); return m ? +m[1] : 0; }
  function score(it, W) {
    var s = 0, hit = 0;
    for (var j = 0; j < W.length; j++) { var r = W[j].re, a = r.test(it.fq), b = r.test(it.fa), c = r.test(it.fk); if (a || b || c) hit++; s += (a ? 10 : 0) + (b ? 3 : 0) + (c ? 1 : 0) + (a && W[j].alts.length > 1 && W[j].own.test(it.fq) ? 6 : 0); }
    if (W.phrase && hit === W.length) s += (it.fq.indexOf(W.phrase) >= 0 ? 25 : 0) + (it.fa.indexOf(W.phrase) >= 0 ? 6 : 0);
    return { s: s, hit: hit };
  }
  function passes(it) {
    return (st.ret < 0 || (it.r && it.r.indexOf(st.ret) >= 0)) && (st.brand < 0 || (it.b && it.b.indexOf(st.brand) >= 0));
  }
  function find() {
    var pg = pageAsked(st.q), W = pg ? [] : words(st.q), out = [], some = [];
    items.forEach(function (it) {
      if (!passes(it)) return;
      if (pg) { if (it.p.indexOf(pg) >= 0) out.push({ it: it, s: (it.p.length === 1 ? 5 : 0) + (it.p[0] === pg ? 2 : 0) + (/^What does page/.test(it.q) ? 20 : 0) }); return; }
      if (!W.length) { out.push({ it: it, s: 0 }); return; }
      var sc = score(it, W);
      if (sc.hit === W.length) out.push({ it: it, s: sc.s }); else if (sc.hit) some.push({ it: it, s: sc.hit * 100 + sc.s });
    });
    var searching = !!(pg || W.length);
    if (searching) out.sort(function (a, b) { return b.s - a.s || a.it.i - b.it.i; });
    some.sort(function (a, b) { return b.s - a.s || a.it.i - b.it.i; });
    return { rows: out, some: some.slice(0, 12), W: W, pg: pg, searching: searching };
  }

  /* ---- drawing */
  function mark(text, W) {
    if (!W.length) return esc(text);
    var parts = []; W.forEach(function (x) { x.alts.forEach(function (a) { parts.push(rx(a)); }); }); parts.sort(function (a, b) { return b.length - a.length; });
    var re = new RegExp('(^|[^A-Za-z0-9])(' + parts.join('|') + ')', 'gi'), out = '', last = 0, m;
    while ((m = re.exec(text))) { var s = m.index + m[1].length; out += esc(text.slice(last, s)) + '<mark>' + esc(m[2]) + '</mark>'; last = s + m[2].length; if (re.lastIndex <= m.index) re.lastIndex = m.index + 1; }
    return out + esc(text.slice(last));
  }
  function row(it, W, showTopic, isOpen) {
    var pg = it.p.map(function (p) { return '<button type="button" data-p="' + p + '" title="' + esc(D.pages[p - 1][0]) + '">Page ' + p + '</button>'; }).join('');
    return '<div class="fq' + (isOpen ? ' open' : '') + '" data-i="' + it.i + '"><button type="button" class="fqq" aria-expanded="' + (isOpen ? 'true' : 'false') + '"><span>' + mark(it.q, W) + '</span><i aria-hidden="true"></i></button>' +
      '<div class="fqa"><p>' + mark(it.a, W) + '</p><div class="fqm">' + (showTopic ? '<span class="tp">' + esc(topics[it.c]) + '</span>' : '') + (pg ? '<span>Evidence</span>' + pg : '') + '</div></div></div>';
  }
  function render() {
    var F = find(), rows = F.rows, by = topics.map(function () { return 0; }), h = [];
    rows.forEach(function (r) { by[r.it.c]++; });
    var shown = st.topic < 0 ? rows : rows.filter(function (r) { return r.it.c === st.topic; });
    var auto = F.searching && shown.length <= 25;
    var isOpen = function (it) { return open[it.i] !== undefined ? open[it.i] : (st.all || auto); };
    if (!shown.length) {
      h.push('<div class="fqnone"><b>No question has all of those words' + (st.topic >= 0 || st.ret >= 0 || st.brand >= 0 ? ' within the filters chosen' : '') + '.</b> Try fewer words, or clear the filters.</div>');
      if (F.some.length && st.topic < 0) { h.push('<h2 class="fqh">Closest matches<span>' + F.some.length + '</span></h2>'); F.some.forEach(function (r) { h.push(row(r.it, F.W, true, false)); }); }
    } else if (F.searching) {
      h.push('<h2 class="fqh">' + (F.pg ? 'Questions that rest on page ' + F.pg : 'Best matches first') + '<span>' + shown.length + '</span></h2>');
      shown.forEach(function (r) { h.push(row(r.it, F.W, true, isOpen(r.it))); });
    } else {
      var last = -1;
      shown.forEach(function (r) { if (r.it.c !== last) { last = r.it.c; h.push('<h2 class="fqh" id="fqt' + last + '">' + esc(topics[last]) + '<span>' + by[last] + '</span></h2>'); } h.push(row(r.it, F.W, false, isOpen(r.it))); });
    }
    list.innerHTML = h.join('');
    cnt.textContent = shown.length === n ? n + ' questions' : shown.length + ' of ' + n + ' questions';
    var tb = side.children; tb[0].classList.toggle('on', st.topic < 0); tb[0].lastChild.textContent = rows.length;
    for (var j = 0; j < topics.length; j++) { tb[j + 1].classList.toggle('on', st.topic === j); tb[j + 1].classList.toggle('zero', !by[j]); tb[j + 1].lastChild.textContent = by[j]; tsel.options[j + 1].textContent = topics[j] + ' (' + by[j] + ')'; }
    tsel.options[0].textContent = 'All topics (' + rows.length + ')'; tsel.value = st.topic;
    [].forEach.call(retEl.children, function (b) { b.classList.toggle('on', +b.dataset.v === st.ret); });
    clr.style.visibility = st.q || st.topic >= 0 || st.ret >= 0 || st.brand >= 0 ? 'visible' : 'hidden';
    var anyOpen = !!list.querySelector('.fq.open'); openBtn.textContent = anyOpen ? 'Hide all answers' : 'Show all answers'; openBtn.dataset.v = anyOpen ? '0' : '1';
    tryEl.style.display = st.q ? 'none' : '';
  }
  function reset(scroll) { open = {}; st.all = false; render(); if (scroll !== false) main.scrollTop = Math.min(main.scrollTop, $('.fqbar').offsetTop); hash(); }
  function hash() { try { if (/view=faq/.test(location.hash) || $('#faq').classList.contains('on')) history.replaceState(null, '', '#view=faq' + (st.q ? '&q=' + encodeURIComponent(st.q) : '')); } catch (e) {} }

  /* ---- controls */
  var tb = ['<button type="button" data-t="-1">All topics<span></span></button>'], so = ['<option value="-1"></option>'];
  topics.forEach(function (t, j) { tb.push('<button type="button" data-t="' + j + '">' + esc(t) + '<span></span></button>'); so.push('<option value="' + j + '"></option>'); });
  side.innerHTML = tb.join(''); tsel.innerHTML = so.join('');
  retEl.innerHTML = '<button type="button" data-v="-1">All retailers</button>' + D.retailers.map(function (r, j) { return '<button type="button" data-v="' + j + '">' + r + '</button>'; }).join('');
  brEl.innerHTML = '<option value="-1">All brands</option>' + D.brands.map(function (b, j) { return '<option value="' + j + '">' + b + '</option>'; }).join('');
  tryEl.innerHTML = '<span>Try</span>' + ['fill rate', 'breakeven', 'new customers', 'free placement', 'goDog', 'Walmart', 'launch', 'what comes out', 'page 41'].map(function (s) { return '<button type="button">' + s + '</button>'; }).join('');
  $('#fqn').textContent = n;

  qEl.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { st.q = qEl.value.trim(); reset(); }, 90); });
  qEl.addEventListener('keydown', function (e) { if (e.key === 'Escape') { qEl.value = ''; st.q = ''; reset(); } });
  side.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; st.topic = +b.dataset.t; reset(); main.scrollTop = $('.fqbar').offsetTop; });
  tsel.addEventListener('change', function () { st.topic = +tsel.value; reset(); });
  retEl.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; st.ret = +b.dataset.v; reset(); });
  brEl.addEventListener('change', function () { st.brand = +brEl.value; reset(); });
  tryEl.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; qEl.value = b.textContent; st.q = b.textContent; reset(); qEl.focus(); });
  clr.addEventListener('click', function () { qEl.value = ''; brEl.value = -1; st.q = ''; st.topic = -1; st.ret = -1; st.brand = -1; reset(); qEl.focus(); });
  openBtn.addEventListener('click', function () { var v = openBtn.dataset.v === '1'; open = {}; st.all = v; if (!v) { [].forEach.call(list.querySelectorAll('.fq'), function (d) { open[d.dataset.i] = false; }); } render(); });
  list.addEventListener('click', function (e) {
    var p = e.target.closest('button[data-p]');
    if (p) { if (window.PWApp && PWApp.goPage) PWApp.goPage(+p.dataset.p); return; }
    var b = e.target.closest('.fqq'); if (!b) return;
    var d = b.parentNode, on = !d.classList.contains('open'); d.classList.toggle('open', on); b.setAttribute('aria-expanded', on ? 'true' : 'false'); open[d.dataset.i] = on;
    var anyOpen = !!list.querySelector('.fq.open'); openBtn.textContent = anyOpen ? 'Hide all answers' : 'Show all answers'; openBtn.dataset.v = anyOpen ? '0' : '1';
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || !$('#faq').classList.contains('on')) return;
    e.preventDefault(); qEl.focus(); qEl.select();
  });
  var m = /[#&]q=([^&]*)/.exec(location.hash); if (m) { try { st.q = decodeURIComponent(m[1]); qEl.value = st.q; } catch (e) {} }
  render();
})();

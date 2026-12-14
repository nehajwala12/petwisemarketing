/* PetWise analysis: the three sections, the simulator's controls and results, and the workbook viewer. */
(function () {
  var B = window.PW_BASE, M = window.PWSim, S, scope = 'all', preset = 'plan', mx = 'p';
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var el = function (tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  var MIN = '−';
  function fm(v, sign) { var a = Math.abs(v), s = a >= 999500 ? '$' + (a / 1e6).toFixed(1) + 'M' : '$' + Math.round(a / 1e3) + 'K'; if (a < 500) return '$0'; return (v < 0 ? MIN : (sign ? '+' : '')) + s; }
  function rg(o, sign) { if (Math.abs(o.lo) < 500 && Math.abs(o.hi) < 500) return 'no change'; if (Math.abs(o.hi - o.lo) < 5e4 && fm(o.lo, sign) === fm(o.hi, sign)) return fm(o.mid, sign); return fm(o.lo, sign) + ' to ' + fm(o.hi, sign); }
  function pct(v, nd) { return (v < 0 ? MIN : '') + Math.abs(v).toFixed(nd == null ? 0 : nd) + '%'; }
  function spct(v) { return v === 0 ? '0%' : (v > 0 ? '+' : MIN) + Math.abs(Math.round(v)) + '%'; }
  function cls(v) { return v > 500 ? 'pos' : (v < -500 ? 'neg' : ''); }

  /* ---------- tabs */
  var tabs = [].slice.call(document.querySelectorAll('.tab'));
  function want() { var m = /view=([a-z]+)/.exec(location.hash); return m ? m[1] : ''; }
  function show(t) {
    if (!document.getElementById(t)) t = 'slides';
    tabs.forEach(function (b) { var on = b.dataset.t === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); var e = b.querySelector('em'); if (e) e.innerHTML = on ? 'You are here' : 'Open &rarr;'; });
    [].forEach.call(document.querySelectorAll('.panel'), function (p) { p.classList.toggle('on', p.id === t); });
    if (want() !== t) history.replaceState(null, '', '#view=' + t);
    if (t === 'faq') return;   // the questions keep their place when the reader comes back from a slide
    window.scrollTo(0, 0); [].forEach.call(document.querySelectorAll('#' + t + ', #' + t + ' .res'), function (p) { p.scrollTop = 0; });
    if (t === 'slides') { var f = $('#slides iframe'); try { f.contentWindow.focus(); } catch (e) {} }
  }
  tabs.forEach(function (b) { b.addEventListener('click', function () { show(b.dataset.t); }); });
  window.addEventListener('hashchange', function () { show(want()); });
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-go]'); if (b) show(b.dataset.go); });
  document.addEventListener('keydown', function (e) {
    if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') { show(['slides', 'simulator', 'workbook', 'faq'][+e.key - 1]); return; }
    if (!$('#slides').classList.contains('on')) return;
    try { var w = $('#slides iframe').contentWindow; if (w && w.deckKey && w.deckKey(e.key)) e.preventDefault(); } catch (x) {}
  });
  var v = document.querySelector('meta[name=cs-version]'); if (v) $('#ver').textContent = 'V' + v.content;

  /* ---------- simulator: reading and writing the settings for the brands in view */
  function inScope() { return scope === 'all' ? B.brands : [scope]; }
  function adBase(r, k) { var t = 0; inScope().forEach(function (b) { t += M.cellSpend(B, r, b, k); }); return t; }
  function wavg(items) { var t = 0, w = 0, seen = {}; items.forEach(function (x) { if (!x[1]) return; t += x[0] * x[1]; w += x[1]; seen[x[0]] = 1; }); return { v: w ? t / w : 0, mixed: Object.keys(seen).length > 1, w: w }; }
  function adGet(r, k) { return wavg(inScope().map(function (b) { return [S.ads[r][b][k], M.cellSpend(B, r, b, k)]; })); }
  function prGet(r) { return wavg(inScope().map(function (b) { return [S.price[r][b], B.sales[r][b] || 0]; })); }
  function rnGet() { return wavg(inScope().map(function (b) { return [S.range[b], B.range.amazon[b] || 0]; })); }
  var syncs = [];
  function slider(host, o) {
    var row = el('div', 'ctl'), top = el('div', null, '<span class="nm">' + o.name + '</span>' + (o.base ? '<span class="bs"></span>' : '')), inp = el('input'), rd = el('div', 'rd');
    inp.type = 'range'; inp.min = o.min; inp.max = o.max; inp.step = o.step; inp.setAttribute('aria-label', o.name);
    row.appendChild(top); row.appendChild(rd); row.appendChild(inp); host.appendChild(row);
    function sync() { var g = o.get(); inp.value = g.v; inp.disabled = g.off === true; row.style.opacity = g.off ? 0.4 : 1; rd.innerHTML = o.read(g) + (g.mixed ? '<em>varies by brand</em>' : ''); if (o.base) $('.bs', top).textContent = o.base(); row.classList.toggle('chg', Math.abs(g.v - o.zero()) > 1e-9 || !!g.mixed); }
    inp.addEventListener('input', function () { o.set(+inp.value); if (!o.keep) preset = null; refresh(); });
    syncs.push(sync); return row;
  }
  function group(title, hint, right) { var g = el('div', 'grp'); g.appendChild(el('div', 'lab', '<span>' + title + '</span>' + (right || ''))); if (hint) g.appendChild(el('p', 'h', hint)); $('#controls').appendChild(g); return g; }
  function build() {
    var host = $('#controls'); host.innerHTML = ''; syncs = [];
    /* fill */
    var g = group('Fill rate', 'Fill is the confirmation rate times the ship rate. Walmart’s is not measured.');
    Object.keys(B.fill).forEach(function (r) {
      var f0 = B.fill[r], sub = el('div', 'sub', B.names[r] + '<span></span>'); g.appendChild(sub);
      syncs.push(function () { var f = S.fill[r]; sub.lastChild.textContent = f.conf.toFixed(1) + '% × ' + f.ship.toFixed(1) + '% = ' + (f.conf * f.ship / 100).toFixed(1) + '%  ·  today ' + (f0.conf * f0.ship / 100).toFixed(1) + '%'; });
      [['conf', 'Orders confirmed'], ['ship', 'Confirmed orders shipped']].forEach(function (p) {
        slider(g, { name: p[1], min: 60, max: 100, step: 0.5, zero: function () { return f0[p[0]]; }, get: function () { return { v: S.fill[r][p[0]] }; }, set: function (x) { S.fill[r][p[0]] = x; }, read: function (q) { return q.v.toFixed(1) + '%'; } });
      });
    });
    /* marketing */
    var opts = '<option value="all">All brands</option>' + B.brands.filter(function (b) { return b !== 'Other'; }).map(function (b) { return '<option>' + b + '</option>'; }).join('');
    g = group('Marketing: ad spend by kind', 'Each slider changes a year of spend on one kind of ad. A cut comes out of the weakest campaigns first.', '<select id="scope" aria-label="Brand">' + opts + '</select>');
    B.retailers.forEach(function (r) {
      var sub = el('div', 'sub', B.names[r] + '<span></span>'); g.appendChild(sub);
      syncs.push(function () { var t0 = 0, t1 = 0; B.kinds[r].forEach(function (k) { inScope().forEach(function (b) { var sp = M.cellSpend(B, r, b, k); t0 += sp; t1 += sp * (1 + S.ads[r][b][k] / 100); }); }); sub.lastChild.textContent = fm(t0) + ' a year today  ·  ' + fm(t1) + ' set'; });
      B.kinds[r].forEach(function (k) {
        slider(g, { name: k, min: -100, max: 100, step: 1, zero: function () { return 0; }, base: function () { return fm(adBase(r, k)); },
          get: function () { var q = adGet(r, k); q.off = !q.w; q.v = Math.round(q.v); return q; }, set: function (x) { inScope().forEach(function (b) { S.ads[r][b][k] = x; }); },
          read: function (q) { return spct(q.v) + '<span>' + fm(adBase(r, k) * (1 + q.v / 100)) + '</span>'; } });
      });
      if ((B.hold || []).indexOf(r) >= 0) {
        var hr = el('div', 'row2', '<span>The ' + B.aside.hold.n + ' campaigns the rule would touch<small>Held in the plan, for the store and omni-channel review</small></span><span class="seg"><button data-v="0">Held</button><button data-v="1">Cut</button></span>'); g.appendChild(hr);
        hr.querySelector('.seg').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; M.holdCuts(B, S, b.dataset.v === '1'); preset = null; refresh(); });
        syncs.push(function () { [].forEach.call(hr.querySelectorAll('button'), function (b) { b.classList.toggle('on', (b.dataset.v === '1') === !!S.wmcuts); }); });
      }
      if (r === 'amazon') slider(g, { name: 'Pause ads on items short of stock', min: 0, max: 6, step: 1, zero: function () { return 0; }, get: function () { return { v: S.pause }; }, set: function (x) { S.pause = x; },
        read: function (q) { return q.v + (q.v === 1 ? ' month' : ' months') + '<span>all brands</span>'; } });
    });
    /* price and deals */
    g = group('Price and deals', 'A lower shopper price sells more units. Whether it pays depends on who carries the cut. Sliders follow the brand chosen above.');
    B.retailers.forEach(function (r) {
      slider(g, { name: 'Shopper price, ' + B.names[r], min: -20, max: 10, step: 1, zero: function () { return 0; }, get: function () { var q = prGet(r); q.v = Math.round(q.v); return q; }, set: function (x) { inScope().forEach(function (b) { S.price[r][b] = x; }); }, read: function (q) { return spct(q.v); } });
    });
    slider(g, { name: 'Share of a price change PetWise carries', min: 0, max: 100, step: 5, zero: function () { return B.price.carry; }, get: function () { return { v: S.carry }; }, set: function (x) { S.carry = x; }, read: function (q) { return q.v + '%<span>all brands</span>'; } });
    slider(g, { name: 'Deep-deal events a year, like November’s', min: 0, max: 4, step: 1, zero: function () { return B.deal.events; }, get: function () { return { v: S.deals }; }, set: function (x) { S.deals = x; }, read: function (q) { return q.v + '<span>today ' + B.deal.events + '</span>'; } });
    /* range */
    g = group('Range and best sellers', 'Amazon only. The 725 items that stopped selling, and the eight FurHaven best sellers that lost their free placement.');
    slider(g, { name: 'Dropped items brought back', min: 0, max: 100, step: 5, zero: function () { return 0; }, get: function () { var q = rnGet(); q.v = Math.round(q.v); return q; }, set: function (x) { inScope().forEach(function (b) { S.range[b] = x; }); }, read: function (q) { return q.v + '%'; } });
    slider(g, { name: 'Best sellers’ 2025 pace won back', min: 0, max: 100, step: 5, zero: function () { return 0; }, get: function () { return { v: S.hero, off: scope !== 'all' && scope !== B.hero.brand }; }, set: function (x) { S.hero = x; }, read: function (q) { return q.v + '%<span>FurHaven</span>'; } });
    /* how to count */
    g = group('How to count', null);
    var r1 = el('div', 'row2', '<span>What $1 of ads is worth</span><span class="seg" id="ev"><button data-v="tested">Tested range</button><button data-v="reported">As reported</button></span>'); g.appendChild(r1);
    var r2 = el('div', 'row2', '<span>What PetWise keeps of $1 of sales</span><select id="mg" aria-label="Margin"><option value="range">12% to 25%</option><option value="workbook">Company workbook</option><option value="low">12%</option><option value="best">25%</option></select>'); g.appendChild(r2);
    slider(g, { name: 'Repeat sales after each ad-driven $1', keep: true, min: 0, max: 200, step: 5, zero: function () { return 0; }, get: function () { return { v: S.ltv || 0 }; }, set: function (x) { S.ltv = x; },
      read: function (q) { return (q.v ? '$' + (q.v / 100).toFixed(2) : 'None') + '<span>' + (q.v ? 'more, with no ad' : 'as in the plan') + '</span>'; } });
    $('#ev').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; S.evidence = b.dataset.v; refresh(); });
    $('#mg').addEventListener('change', function () { S.margin = this.value; refresh(); });
    syncs.push(function () { [].forEach.call($('#ev').children, function (b) { b.classList.toggle('on', b.dataset.v === S.evidence); }); $('#mg').value = S.margin; });
    $('#scope').value = scope;
    $('#scope').addEventListener('change', function () { scope = this.value; refresh(); });
  }
  var PRE = [['today', 'Today'], ['cuts', 'Ad cuts only'], ['fill', 'Fill the orders'], ['plan', 'The plan'], ['more', '20% more on every ad'], ['price', '10% lower prices']];
  function presets() {
    var h = $('#presets'); h.innerHTML = '';
    PRE.forEach(function (p) { var b = el('button', preset === p[0] ? 'on' : '', p[1]); b.addEventListener('click', function () { var ev = S.evidence, mg = S.margin, lt = S.ltv; S = M.preset(B, p[0]); S.evidence = ev; S.margin = mg; S.ltv = lt; preset = p[0]; refresh(); }); h.appendChild(b); });
  }

  /* ---------- simulator: results */
  var LEV = [['fill', 'Fill rate'], ['ads', 'Ad spend by kind'], ['pause', 'Pause on items short of stock'], ['range', 'Dropped items brought back'], ['hero', 'Best sellers'], ['price', 'Shopper price'], ['deals', 'Deal events']];
  function leverChart(T) {
    var W = 820, rowH = 34, top = 30, H = top + LEV.length * rowH + 26, x1 = 250, w1 = 250, x2 = 560, w2 = 250, o = [];
    function scale(key) { var m = 0; LEV.forEach(function (l) { var q = T.lev[l[0]][key]; m = Math.max(m, Math.abs(q.lo), Math.abs(q.hi)); }); var st = [0.25, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 15, 20, 30], i = 0; while (st[i] * 1e6 < m && i < st.length - 1) i++; return st[i] * 1e6; }
    function panel(key, x, w, title, colP, colN) {
      var mxv = scale(key), z = x + w / 2, px = function (v) { return z + v / mxv * (w / 2 - 4); };
      o.push('<text x="' + x + '" y="12" font-size="10" letter-spacing="1.2" fill="#1C4A45" font-weight="500">' + title + '</text>');
      [-1, 0, 1].forEach(function (t) { o.push('<line x1="' + px(t * mxv) + '" y1="' + (top - 6) + '" x2="' + px(t * mxv) + '" y2="' + (H - 22) + '" stroke="rgba(22,33,31,' + (t ? 0.10 : 0.45) + ')"/>');
        o.push('<text x="' + px(t * mxv) + '" y="' + (H - 7) + '" font-size="10" fill="rgba(22,33,31,0.55)" text-anchor="middle">' + (t ? fm(t * mxv, true) : '0') + '</text>'); });
      LEV.forEach(function (l, i) { var q = T.lev[l[0]][key], y = top + i * rowH, a = px(Math.min(q.lo, q.hi)), b = px(Math.max(q.lo, q.hi)), zero = Math.abs(q.lo) < 500 && Math.abs(q.hi) < 500, col = q.mid >= 0 ? colP : colN;
        var lo = Math.min(q.lo, q.hi), hi = Math.max(q.lo, q.hi), near = lo > 0 ? lo : (hi < 0 ? hi : 0);
        if (!zero) { o.push('<rect x="' + a + '" y="' + (y + 4) + '" width="' + Math.max(b - a, 2) + '" height="13" fill="' + col + '" opacity="0.38"/>'); if (near) o.push('<rect x="' + Math.min(z, px(near)) + '" y="' + (y + 4) + '" width="' + Math.abs(px(near) - z) + '" height="13" fill="' + col + '"/>');
          o.push('<line x1="' + px(q.mid) + '" y1="' + (y + 1) + '" x2="' + px(q.mid) + '" y2="' + (y + 20) + '" stroke="#16211F" stroke-width="1.5"/>'); }
        o.push('<text x="' + x + '" y="' + (y + 30) + '" font-size="10.5" fill="rgba(22,33,31,' + (zero ? 0.4 : 0.85) + ')" style="paint-order:stroke;stroke:#F4EFE6;stroke-width:4px">' + rg(q, true) + '</text>'); });
    }
    LEV.forEach(function (l, i) { var y = top + i * rowH; o.push('<line x1="0" y1="' + (y - 3) + '" x2="' + W + '" y2="' + (y - 3) + '" stroke="rgba(22,33,31,0.10)"/>'); o.push('<text x="0" y="' + (y + 15) + '" font-size="12.5" font-weight="500" fill="#16211F" style="font-family:Manrope,sans-serif">' + l[1] + '</text>'); });
    panel('s', x1, w1, 'SHOPPER SALES', '#1C4A45', '#5C2B2E'); panel('p', x2, w2, 'PROFIT AFTER MARKETING', '#A98543', '#5C2B2E');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;max-width:' + W + 'px;height:auto;display:block;margin-top:10px">' + o.join('') + '</svg>';
  }
  function table(rows, first) {
    var h = '<table><thead><tr><th>' + first + '</th><th>Sales today</th><th>Sales with these settings</th><th>Ads today</th><th>Ads set</th><th>Ads, share of sales</th><th>Profit after marketing, change</th></tr></thead><tbody>';
    rows.forEach(function (r) { var t = r[1], s1 = t.sales;
      h += '<tr' + (r[2] ? ' class="tot"' : '') + '><td>' + r[0] + '</td><td>' + fm(t.S0) + '</td><td>' + (Math.abs(s1.hi - s1.lo) < 5e4 ? fm(s1.mid) : fm(s1.lo) + ' to ' + fm(s1.hi)) + '</td><td>' + fm(t.A0) + '</td><td>' + fm(t.A1) + '</td><td>' +
        (t.S0 ? pct(t.A0 / t.S0 * 100, 1) + ' <small>→</small> ' + pct(t.A1 / s1.mid * 100, 1) : '') + '</td><td class="' + cls(t.dprofit.mid) + '">' + rg(t.dprofit, true) + '</td></tr>'; });
    return h + '</tbody></table>';
  }
  function matrix(T) {
    var h = '<table><thead><tr><th>Brand</th>' + B.retailers.map(function (r) { return '<th>' + B.names[r] + '</th>'; }).join('') + '<th>All three</th></tr></thead><tbody>', tot = {};
    function val(c) { return mx === 'p' ? c.dprofit[8] : (mx === 's' ? c.sales[8] - c.S0 : c.dAds); }
    B.brands.concat(['@']).forEach(function (b) { var sum = 0; h += '<tr' + (b === '@' ? ' class="tot"' : '') + '><td>' + (b === '@' ? 'All brands' : b) + '</td>';
      B.retailers.forEach(function (r) { var x = 0; T.cells.forEach(function (c) { if (c.r === r && (b === '@' || c.b === b)) x += val(c); }); sum += x; h += '<td class="' + cls(mx === 'a' ? -x : x) + '">' + (Math.abs(x) < 500 ? '<small>0</small>' : fm(x, true)) + '</td>'; });
      h += '<td class="' + cls(mx === 'a' ? -sum : sum) + '">' + (Math.abs(sum) < 500 ? '<small>0</small>' : fm(sum, true)) + '</td></tr>'; });
    return h + '</tbody></table>';
  }
  var planTitle = null;
  function render() {
    var T = M.summary(B, S), wb = 0, s1 = T.sales, f = S.fill.amazon;
    B.retailers.forEach(function (r) { var m = B.margin.workbook[r][0], t = M.summary(B, M.defaults(B), function (c) { return c.r === r; }); wb += m * t.S0 - t.A0; }); wb -= B.deal.events * (B.deal.fund[0] + B.deal.fund[1]) / 2;
    var Tw = S.margin === 'workbook' ? T : M.summary(B, Object.assign({}, S, { margin: 'workbook' })), wb1 = wb + Tw.dprofit.mid;
    if (!planTitle) { var P = M.summary(B, M.preset(B, 'plan')); planTitle = 'The plan adds ' + fm(P.dprofit.lo) + ' to ' + fm(P.dprofit.hi) + ' of profit a year. Change any setting to test it'; }
    $('#simtitle').textContent = planTitle;
    var nm = preset ? PRE.filter(function (p) { return p[0] === preset; })[0][1] : 'Your settings';
    $('#simdek').innerHTML = '<b style="color:var(--ink)">' + nm + ':</b> shopper sales of ' + (Math.abs(s1.hi - s1.lo) < 5e4 ? fm(s1.mid) : fm(s1.lo) + ' to ' + fm(s1.hi)) + ' a year, ' + fm(T.A1) + ' of ads, and profit after marketing ' +
      (Math.abs(T.dprofit.lo) < 500 && Math.abs(T.dprofit.hi) < 500 ? 'unchanged' : (T.dprofit.hi <= 0 ? 'lower by ' + fm(-T.dprofit.hi) + ' to ' + fm(-T.dprofit.lo) : (T.dprofit.lo >= 0 ? 'higher by ' + fm(T.dprofit.lo) + ' to ' + fm(T.dprofit.hi) : 'between ' + fm(-T.dprofit.lo) + ' lower and ' + fm(T.dprofit.hi) + ' higher'))) +
      '.' + (S.ltv ? ' Each ad-driven $1 is counted with $' + (S.ltv / 100).toFixed(2) + ' of repeat sales.' : '') + (S.wmcuts ? ' Walmart’s held campaigns are cut.' : '') + ' The sliders on the left cover fill, every kind of ad at each retailer, price, deals and range, for all brands or one.';
    $('#kpis').innerHTML =
      '<div class="kpi"><div class="lab">Shopper sales a year</div><div class="v">' + fm(s1.mid) + '</div><div class="d">' + (Math.abs(s1.hi - s1.lo) < 5e4 ? 'Today <b>' + fm(T.S0) + '</b><br>' + (Math.abs(T.dsales.mid) < 500 ? 'No change' : 'Change <b class="' + cls(T.dsales.mid) + '">' + rg(T.dsales, true) + '</b>') : 'Range <b>' + fm(s1.lo) + ' to ' + fm(s1.hi) + '</b><br>Today <b>' + fm(T.S0) + '</b>, change <b class="' + cls(T.dsales.mid) + '">' + rg(T.dsales, true) + '</b>') + '</div></div>' +
      '<div class="kpi"><div class="lab">Ad spend a year</div><div class="v">' + fm(T.A1) + '</div><div class="d">Today <b>' + fm(T.A0) + '</b>, change <b>' + (Math.abs(T.dAds) < 500 ? 'none' : fm(T.dAds, true)) + '</b><br>Share of sales <b>' + pct(T.A0 / T.S0 * 100, 1) + '</b> → <b>' + pct(T.A1 / s1.mid * 100, 1) + '</b></div></div>' +
      '<div class="kpi"><div class="lab">Profit after marketing, change</div><div class="v ' + (T.dprofit.mid > 500 ? 'gold' : cls(T.dprofit.mid)) + '">' + (Math.abs(T.dprofit.mid) < 500 ? '$0' : fm(T.dprofit.mid, true)) + '</div><div class="d">' + (Math.abs(T.dprofit.lo) < 500 && Math.abs(T.dprofit.hi) < 500 ? 'No change' : 'Range <b>' + rg(T.dprofit, true) + '</b>') + '<br>At workbook margins <b>' + fm(wb) + '</b> → <b>' + fm(wb1) + '</b>, or <b>' + pct(wb / T.S0 * 100, 1) + '</b> → <b>' + pct(wb1 / s1.mid * 100, 1) + '</b> of sales</div></div>' +
      '<div class="kpi"><div class="lab">Amazon fill</div><div class="v">' + (f.conf * f.ship / 100).toFixed(0) + '%</div><div class="d"><b>' + f.conf.toFixed(1) + '% × ' + f.ship.toFixed(1) + '%</b><br>confirmed × shipped. Today <b>' + (B.fill.amazon.conf * B.fill.amazon.ship / 100).toFixed(0) + '%</b></div></div>';
    $('#levers').innerHTML = leverChart(T);
    var rows = B.retailers.map(function (r) { return [B.names[r], M.summary(B, S, function (c) { return c.r === r; })]; }); rows.push(['All three', T, true]); $('#byret').innerHTML = table(rows, 'Retailer');
    rows = B.brands.map(function (b) { return [b, M.summary(B, S, function (c) { return c.b === b; })]; }); rows.push(['All brands', T, true]); $('#bybrand').innerHTML = table(rows, 'Brand');
    $('#matrix').innerHTML = matrix(T);
    $('#b_s').textContent = fm(T.S0); $('#b_a').textContent = fm(T.A0);
  }
  function refresh() { syncs.forEach(function (f) { f(); }); presets(); render(); }
  function notes() {
    var a = B.fill.amazon.loss, c = B.fill.chewy.loss, ps = (function () { var t = 0; B.brands.forEach(function (b) { t += (B.pause.wait[b] || 0) + (B.pause.items[b] || 0); }); return t * B.pause.scale; })();
    var N = [['Fill rate.', 'Missing stock costs Amazon ' + a[0] * 100 + '% to ' + a[1] * 100 + '% of its sales and Chewy about ' + c[0] * 100 + '% to ' + c[1] * 100 + '% (indicative). Closing a share of the gap between today’s fill and 100% wins back the same share of that loss.'],
      ['Cutting ads.', 'A cut comes out of the campaigns on the stop list first, then those on the halve list, and only then launch ads in their first 16 weeks and the campaigns that are kept. On Amazon the two lists hold each campaign to what its own products need to break even, as well as to the $2 and $4 lines. Every campaign is judged on its better period with a quarter added as a safety margin. Each $1 cut gives up $0.70 to $2.00 of sales on Amazon search ($2 to $3 on automatic ads), $0 to $2.00 on display, $1.30 to $2.70 on Chewy, and $0.70 up to the reported return on Walmart. A cut never gives up more than the platform reports.'],
      ['Adding ads.', 'An added $1 brings back $0 to $1 on broad search words, competitor pages, launch ads and own-brand names, $1 to $3 on automatic ads, $0 to $1.30 on display, $1.30 to $2.70 on Chewy and $0.70 to $4.00 on Walmart.'],
      ['New launches.', 'The plan leaves ' + B.aside.nurture.n + ' launch campaigns alone for the first ' + B.aside.nurture.weeks + ' weeks an item is on sale: ' + fm(B.aside.nurture.would) + ' a month the rule would otherwise take. Move the launch-ads slider to test another choice.'],
      ['Walmart.', 'Nine tenths of Walmart’s sales of PetWise brands are made in stores, its ads reach store shoppers too, and items are moving from 3P to 1P. So the plan holds the ' + B.aside.hold.n + ' Walmart campaigns the rule would touch, ' + fm(B.aside.hold.would) + ' a month. The switch under Walmart cuts them, to show the size. The simulator counts Walmart’s online sales only.'],
      ['Repeat sales.', 'The plan counts none beyond what the tests saw in two to three months. The slider adds later sales that need no ad to every dollar an ad brings in, for each ad dollar cut or added. No retailer feed shows repeat orders by customer, so this is a what-if.'],
      ['Pause for stock.', 'Pausing Amazon ads on items with under three weeks of stock takes out about ' + fm(ps) + ' a month and gives up $0 to $2 of sales per $1.'],
      ['Price.', 'A 10% lower price lifts units by 10% to 15%, so dollars move by ' + MIN + '1% to +3%. PetWise’s profit then turns on the share of the price change it carries.'],
      ['Deal events.', 'One event like November’s costs ' + fm(B.deal.fund[0]) + ' to ' + fm(B.deal.fund[1]) + ' of funding and adds ' + fm(B.deal.sales[0]) + ' to ' + fm(B.deal.sales[1]) + ' of sales.'],
      ['Dropped items.', 'The 725 items that stopped selling sold $1.3M last autumn. The part in no stock file is worth up to ' + fm(Object.keys(B.range.amazon).reduce(function (t, b) { return t + B.range.amazon[b]; }, 0)) + ' a year on Amazon; half to all of it returns for the share brought back.'],
      ['Best sellers.', 'The eight FurHaven best sellers sold ' + fm(B.hero.value) + ' a year less than in 2025, as they lost their free placement in search.'],
      ['Profit after marketing.', 'What PetWise keeps of each shopper dollar before ads (12% to 25%, or the company workbook’s 20% at Amazon, 19% at Chewy and 14% at Walmart), less ads, less the price cuts and deals it funds.'],
      ['Margin after marketing.', 'Profit after marketing as a share of shopper sales. The tile shows it at the company workbook’s margins, today and with the settings chosen, at the middle of the range.'],
      ['Rivals and the market.', 'The model reads PetWise’s own sales and does not model rivals. With two lower-priced rivals on a third of Amazon’s dog-bed results, the lower half of each range is the one to plan on.'],
      ['Ranges.', 'Every result is a range: the low and high ends of the evidence, the price response and the margin. The lines do not add, because a low margin makes cuts worth more and growth worth less.'],
      ['As reported.', 'This setting credits ads with every sale the ad platforms report. It is there for comparison. Five tests suggest ads add about $1 to $2 of sales per $1, against $3.19 reported for Amazon search.']];
    $('#notes').innerHTML = N.map(function (n) { return '<li><b>' + n[0] + '</b> ' + n[1] + '</li>'; }).join('');
  }
  $('#mxseg').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; mx = b.dataset.v; [].forEach.call(this.children, function (x) { x.classList.toggle('on', x === b); }); render(); });

  /* ---------- workbook viewer */
  var WB = null, cur = 0;
  function sheet(i) {
    cur = i; var sh = WB.sheets[i], q = ($('#wbq').value || '').toLowerCase().trim(), n = 0, tot = 0, h = '';
    [].forEach.call($('#sheets').children, function (b, j) { b.classList.toggle('on', j === i); });
    sh.rows.forEach(function (r) { var c = r[0], cells = r[1];
      if (c === '') { tot++; if (q && cells.join(' ').toLowerCase().indexOf(q) < 0) return; n++; }
      h += '<tr class="' + c + '">' + cells.map(function (x, j) { var num = sh.num[j] && c !== 'h' && c !== 't' && c !== 'i' && /^[−$\d(+]/.test(x); return '<td' + (num ? ' class="n' + (x.charAt(0) === MIN ? ' neg' : '') + '"' : '') + ((c === 't' || c === 'i') && j === 0 ? ' colspan="' + sh.num.length + '"' : '') + '>' + x + '</td>'; }).slice(0, (c === 't' || c === 'i') ? 1 : undefined).join('') + '</tr>'; });
    $('#wbt').innerHTML = h; $('#wbcount').textContent = q ? n + ' of ' + tot + ' rows' : tot + ' rows';
  }
  function workbookReady() {
    WB = window.PW_WB; if (!WB) return;
    $('#sheets').innerHTML = ''; WB.sheets.forEach(function (s, i) { var b = el('button', '', s.name); b.addEventListener('click', function () { $('#wbq').value = ''; sheet(i); }); $('#sheets').appendChild(b); });
    $('#wbq').addEventListener('input', function () { sheet(cur); });
    $('#dlnote').textContent = WB.file + ' · ' + WB.sheets.length + ' sheets · ' + WB.size;
    sheet(0);
  }
  function goPage(p) { show('slides'); var k = 0, f = function () { try { $('#slides iframe').contentWindow.deckGo(p); } catch (e) {} if (++k < 3) setTimeout(f, 180); }; setTimeout(f, 40); }
  window.PWApp = { workbookReady: workbookReady, show: show, goPage: goPage };

  S = M.preset(B, 'plan'); build(); notes(); refresh(); show(want() || 'slides');
})();

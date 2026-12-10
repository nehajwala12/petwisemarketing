/* PetWise simulator model. One function, used by the page and by the checks. Dollars a year. */
(function (root) {
  var ORDER = ['stop', 'halve', 'wait', 'nurture', 'keep'];
  function tierPar(B, r, kind, tier, brand) {
    if (r === 'amazon' && kind === 'Display') { var d = B.tier.display[tier].slice(); if (tier === 'keep' && B.dsp_rep[brand]) d[2] = B.dsp_rep[brand]; return d; }
    var t = B.tier[r][tier];
    return Array.isArray(t) ? t : (t[kind] || t._);
  }
  function addPar(B, r, kind) { return B.add[r][kind] || B.add[r]._; }
  function cellSpend(B, r, b, k) { var c = ((B.ads[r] || {})[b] || {})[k] || {}, s = 0; for (var t in c) s += c[t]; return s * B.yf; }
  function defaults(B) {
    var s = { ads: {}, pause: 0, fill: {}, price: {}, carry: B.price.carry, deals: B.deal.events, range: {}, hero: 0, evidence: 'tested', margin: 'range', ltv: 0, wmcuts: false };
    B.retailers.forEach(function (r) { s.ads[r] = {}; s.price[r] = {};
      B.brands.forEach(function (b) { s.ads[r][b] = {}; B.kinds[r].forEach(function (k) { s.ads[r][b][k] = 0; }); s.price[r][b] = 0; }); });
    for (var r in B.fill) s.fill[r] = { conf: B.fill[r].conf, ship: B.fill[r].ship };
    B.brands.forEach(function (b) { s.range[b] = 0; });
    return s;
  }
  /* the standing cuts of the campaign list: stop what reports under $2, halve what reports $2 to $4.
     Launch ads in their first 16 weeks are a tier of their own and are not cut. A retailer on hold (Walmart) is left alone
     unless its candidates are switched in. */
  function held(B, r) { return (B.hold || []).indexOf(r) >= 0; }
  function cellPlan(B, r, b, k) { var c = ((B.ads[r] || {})[b] || {})[k]; if (!c) return 0; var tot = 0; for (var t in c) tot += c[t]; return tot ? -100 * ((c.stop || 0) + 0.5 * (c.halve || 0)) / tot : 0; }
  function planCuts(B, s) {
    B.retailers.forEach(function (r) { B.brands.forEach(function (b) { B.kinds[r].forEach(function (k) {
      if (!((B.ads[r] || {})[b] || {})[k]) return; s.ads[r][b][k] = held(B, r) && !s.wmcuts ? 0 : cellPlan(B, r, b, k); }); }); });
    return s;
  }
  /* switch a held retailer's candidates in or out, leaving every other setting as it is */
  function holdCuts(B, s, on) {
    s.wmcuts = !!on;
    B.retailers.forEach(function (r) { if (!held(B, r)) return; B.brands.forEach(function (b) { B.kinds[r].forEach(function (k) { if (((B.ads[r] || {})[b] || {})[k]) s.ads[r][b][k] = on ? cellPlan(B, r, b, k) : 0; }); }); });
    return s;
  }
  function adLever(B, r, b, k, pct, rep, ltv) {
    var up = 1 + (ltv || 0) / 100;   /* later, un-advertised orders that follow each $1 an ad really brings in */
    var c = ((B.ads[r] || {})[b] || {})[k] || {}, tot = cellSpend(B, r, b, k);
    if (!tot || !pct) return { cost: 0, lo: 0, hi: 0 };
    if (pct < 0) {
      var rem = Math.min(1, -pct / 100) * tot, cut = rem, lo = 0, hi = 0;
      ORDER.forEach(function (t) { var amt = (c[t] || 0) * B.yf, take = Math.min(rem, amt); if (take <= 0) return; rem -= take;
        var p = tierPar(B, r, k, t, b); lo += take * (rep ? p[2] : p[0]); hi += take * (rep ? p[2] : p[1]); });
      return { cost: -cut, lo: -hi * up, hi: -lo * up };
    }
    var add = pct / 100 * tot, a = addPar(B, r, k);
    return { cost: add, lo: add * (rep ? a[2] : a[0]) * up, hi: add * (rep ? a[2] : a[1]) * up };
  }
  function run(B, s) {
    var rep = s.evidence === 'reported', M = B.margin[s.margin] || B.margin.range, cells = [], phi = s.carry / 100;
    B.retailers.forEach(function (r) { B.brands.forEach(function (b) {
      var S0 = (B.sales[r] || {})[b] || 0, A0 = 0, L = [], dAds = 0;
      B.kinds[r].forEach(function (k) { A0 += cellSpend(B, r, b, k); });
      /* ads, by kind */
      var ad = { key: 'ads', pess: 0, opt: 0, costP: 0, costO: 0 }, searchLeft = 0;
      B.kinds[r].forEach(function (k) { var e = adLever(B, r, b, k, (s.ads[r][b] || {})[k] || 0, rep, s.ltv); ad.pess += e.lo; ad.opt += e.hi; ad.costP += e.cost; ad.costO += e.cost; dAds += e.cost;
        if (r === 'amazon' && k !== 'Display') searchLeft += cellSpend(B, r, b, k) + Math.min(0, e.cost); });
      L.push(ad);
      /* pause on items short of stock: Amazon search only */
      if (r === 'amazon' && s.pause > 0) { var amt = ((B.pause.wait[b] || 0) + (B.pause.items[b] || 0)) * B.pause.scale * s.pause, out = Math.max(0, Math.min(amt, searchLeft * s.pause / 12)), pp = B.pause.per1;
        var up = 1 + (s.ltv || 0) / 100; L.push({ key: 'pause', pess: -out * (rep ? pp[2] : pp[1]) * up, opt: -out * (rep ? pp[2] : pp[0]) * up, costP: -out, costO: -out }); dAds -= out; }
      /* fill: confirmation rate x ship rate */
      if (B.fill[r]) { var f0 = B.fill[r].conf * B.fill[r].ship / 1e4, f = s.fill[r].conf * s.fill[r].ship / 1e4, fr = (f - f0) / (1 - f0), x = [S0 * B.fill[r].loss[0] * fr, S0 * B.fill[r].loss[1] * fr];
        L.push({ key: 'fill', pess: Math.min(x[0], x[1]), opt: Math.max(x[0], x[1]), costP: 0, costO: 0 }); }
      /* dropped items brought back, and the best sellers' pace */
      if (B.range[r] && s.range[b]) { var v = B.range[r][b] * s.range[b] / 100; L.push({ key: 'range', pess: v * B.range.pace[0], opt: v * B.range.pace[1], costP: 0, costO: 0 }); }
      if (r === B.hero.retailer && b === B.hero.brand && s.hero) { var hv = B.hero.value * s.hero / 100; L.push({ key: 'hero', pess: hv, opt: hv, costP: 0, costO: 0 }); }
      /* deep-deal events */
      var F0 = 0;
      if (r === B.deal.retailer && b === B.deal.brand) { F0 = B.deal.events * (B.deal.fund[0] + B.deal.fund[1]) / 2; var dn = s.deals - B.deal.events;
        if (dn) { var sa = [dn * B.deal.sales[0], dn * B.deal.sales[1]], fu = [dn * B.deal.fund[0], dn * B.deal.fund[1]];
          L.push({ key: 'deals', pess: Math.min(sa[0], sa[1]), opt: Math.max(sa[0], sa[1]), costP: Math.max(fu[0], fu[1]), costO: Math.min(fu[0], fu[1]) }); } }
      /* the eight corners: evidence (cautious, generous) x price response (low, high) x margin (low, high); index 8 is the middle */
      var p = 1 + ((s.price[r] || {})[b] || 0) / 100, m2 = M[r], out2 = { r: r, b: b, S0: S0, A0: A0, F0: F0, dAds: dAds, sales: [], dprofit: [], lev: {}, baseProfit: [m2[0] * S0 - A0 - F0, m2[1] * S0 - A0 - F0] };
      function corner(ev, eps, m) {
        var Sb = S0, cost = 0, parts = {};
        L.forEach(function (l) { var sv = ev === 2 ? (l.pess + l.opt) / 2 : (ev ? l.opt : l.pess), cv = ev === 2 ? (l.costP + l.costO) / 2 : (ev ? l.costO : l.costP); Sb += sv; cost += cv; parts[l.key] = [sv, m * sv - cv]; });
        var u = Math.pow(p, -eps);
        parts.price = [Sb * (u * p - 1), Sb * (u * (m - phi * (1 - p)) - m)];
        return { sales: Sb * u * p, dprofit: Sb * u * (m - phi * (1 - p)) - m * S0 - cost, parts: parts };
      }
      var E = B.price.eps, keys = ['ads', 'pause', 'fill', 'range', 'hero', 'deals', 'price']; keys.forEach(function (k) { out2.lev[k] = { s: [], p: [] }; });
      for (var i = 0; i < 9; i++) { var ev = i === 8 ? 2 : (i >> 2) & 1, c = corner(ev, i === 8 ? (E[0] + E[1]) / 2 : E[(i >> 1) & 1], i === 8 ? (m2[0] + m2[1]) / 2 : m2[i & 1]);
        out2.sales.push(c.sales); out2.dprofit.push(c.dprofit); keys.forEach(function (k) { var q = c.parts[k] || [0, 0]; out2.lev[k].s.push(q[0]); out2.lev[k].p.push(q[1]); }); }
      cells.push(out2);
    }); });
    return cells;
  }
  /* add cells up, corner by corner, then take the lowest, the highest and the middle */
  function agg(cells, pick) {
    var a = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    cells.forEach(function (c) { var v = pick(c); for (var i = 0; i < 9; i++) a[i] += v[i]; });
    var c8 = a.slice(0, 8); return { lo: Math.min.apply(null, c8), hi: Math.max.apply(null, c8), mid: a[8] };
  }
  function summary(B, s, filt) {
    var cells = run(B, s).filter(filt || function () { return true; }), S0 = 0, A0 = 0, dA = 0, bp = [0, 0];
    cells.forEach(function (c) { S0 += c.S0; A0 += c.A0; dA += c.dAds; bp[0] += c.baseProfit[0]; bp[1] += c.baseProfit[1]; });
    var sales = agg(cells, function (c) { return c.sales; }), dp = agg(cells, function (c) { return c.dprofit; }), lev = {};
    ['ads', 'pause', 'fill', 'range', 'hero', 'deals', 'price'].forEach(function (k) { lev[k] = { s: agg(cells, function (c) { return c.lev[k].s; }), p: agg(cells, function (c) { return c.lev[k].p; }) }; });
    return { S0: S0, A0: A0, A1: A0 + dA, dAds: dA, sales: sales, dsales: { lo: sales.lo - S0, hi: sales.hi - S0, mid: sales.mid - S0 }, dprofit: dp, baseProfit: bp, lev: lev, cells: cells };
  }
  /* named starting points, shared by the page and the deck */
  function preset(B, name) {
    var s = defaults(B);
    if (name === 'cuts' || name === 'plan' || name === 'cutsfill') planCuts(B, s);
    if (name === 'fill' || name === 'plan' || name === 'cutsfill') for (var r in B.fill) s.fill[r] = { conf: B.plan.conf, ship: B.plan.ship };
    if (name === 'plan' || name === 'cutsfill') s.pause = B.plan.pause;
    if (name === 'plan') { s.hero = B.plan.hero; B.brands.forEach(function (b) { s.range[b] = B.plan.range; }); }
    if (name === 'more') B.retailers.forEach(function (r) { B.brands.forEach(function (b) { B.kinds[r].forEach(function (k) { s.ads[r][b][k] = 20; }); }); });
    if (name === 'price') B.retailers.forEach(function (r) { B.brands.forEach(function (b) { s.price[r][b] = -10; }); });
    return s;
  }
  var api = { preset: preset, defaults: defaults, planCuts: planCuts, holdCuts: holdCuts, cellPlan: cellPlan, run: run, agg: agg, summary: summary, cellSpend: cellSpend };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PWSim = api;
})(this);

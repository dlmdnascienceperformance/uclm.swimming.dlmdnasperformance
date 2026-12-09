/* =========================================================
   engine.js — Motor FMS + estadística (sin DOM, testeable en Node)
   UCLM Swimming Performance · Sport Scientist DanilMedina
   ========================================================= */
(function (root) {
  'use strict';

  /* ---------- Definición de los 7 patrones (orden estándar FMS) ---------- */
  const TESTS = [
    { k: 'ds',     n: 'Sentadilla profunda',        en: 'Deep Squat',        s: 'SP',   bil: false, grp: 'func',   clr: null },
    { k: 'hurdle', n: 'Paso de valla',              en: 'Hurdle Step',       s: 'PV',   bil: true,  grp: 'func',   clr: null },
    { k: 'lunge',  n: 'Zancada en línea',           en: 'Inline Lunge',      s: 'ZL',   bil: true,  grp: 'func',   clr: 'ankle' },
    { k: 'sm',     n: 'Movilidad del hombro',       en: 'Shoulder Mobility', s: 'MH',   bil: true,  grp: 'mov',    clr: 'shoulder' },
    { k: 'aslr',   n: 'Elevación activa pierna recta', en: 'Active Straight-Leg Raise', s: 'EPR', bil: true, grp: 'mov', clr: null },
    { k: 'tspu',   n: 'Flexión con estabilidad de tronco', en: 'Trunk Stability Push-Up', s: 'FT', bil: false, grp: 'motor', clr: 'ext' },
    { k: 'rs',     n: 'Estabilidad rotatoria',      en: 'Rotary Stability',  s: 'ER',   bil: true,  grp: 'motor',  clr: 'flex' }
  ];
  const TMAP = Object.fromEntries(TESTS.map(t => [t.k, t]));
  /* Orden del algoritmo correctivo FMS (manual, p.50): movilidad → control motor → patrones funcionales */
  const ALGORITHM = ['aslr', 'sm', 'rs', 'tspu', 'lunge', 'hurdle', 'ds'];

  const LEVELS = {
    pain: { color: 'red',   label: 'Dolor (0)',       rank: 5 },
    low:  { color: 'red',   label: 'Limitado (1)',    rank: 4 },
    asym: { color: 'amber', label: 'Asimetría',       rank: 3 },
    ok:   { color: 'green', label: 'Aceptable (2)',   rank: 1 },
    opt:  { color: 'green', label: 'Óptimo (3)',      rank: 0 },
    na:   { color: 'grey',  label: 'Sin dato',        rank: -1 }
  };

  /* ---------- Puntuaciones ---------- */
  const isNum = v => typeof v === 'number' && !isNaN(v);
  function fin(sc, k) {
    const v = sc[k];
    if (v && typeof v === 'object') return isNum(v.R) && isNum(v.L) ? Math.min(v.R, v.L) : null;
    return isNum(v) ? v : null;
  }
  function asy(sc, k) {
    const v = sc[k];
    return v && typeof v === 'object' && isNum(v.R) && isNum(v.L) ? Math.abs(v.R - v.L) : null;
  }
  /* Movilidad del hombro: distancia entre puños (cm) vs longitud de mano */
  function fistToScore(fist, hand) {
    if (!isNum(fist) || !isNum(hand)) return null;
    return fist < hand ? 3 : fist < 1.5 * hand ? 2 : 1;
  }

  function levelOf(f, a) {
    if (f == null) return 'na';
    if (f === 0) return 'pain';
    if (f === 1) return 'low';
    if (a > 0) return 'asym';
    return f === 3 ? 'opt' : 'ok';
  }

  /* Resumen completo de una sesión FMS */
  function summarize(session) {
    const sc = session.scores || {}, cl = session.clearing || {};
    const finals = {}, asym = {}, level = {};
    TESTS.forEach(t => {
      finals[t.k] = fin(sc, t.k);
      asym[t.k] = t.bil ? asy(sc, t.k) : null;
      level[t.k] = levelOf(finals[t.k], asym[t.k]);
    });
    const complete = TESTS.every(t => finals[t.k] != null);
    const total = complete ? TESTS.reduce((s, t) => s + finals[t.k], 0) : null;

    /* Dolor: puntuación 0 + descartes positivos */
    const pains = [];
    TESTS.forEach(t => {
      if (t.bil) ['R', 'L'].forEach(sd => { if (sc[t.k] && sc[t.k][sd] === 0) pains.push({ test: t.k, side: sd, via: 'patrón' }); });
      else if (sc[t.k] === 0) pains.push({ test: t.k, side: null, via: 'patrón' });
    });
    const clearing = [];
    ['ankle', 'shoulder'].forEach(c => ['R', 'L'].forEach(sd => {
      const v = (cl[c] || {})[sd];
      clearing.push({ c, side: sd, pos: v === true, rec: v != null });
    }));
    ['ext', 'flex'].forEach(c => clearing.push({ c, side: null, pos: cl[c] === true, rec: cl[c] != null }));
    clearing.filter(x => x.pos).forEach(x => pains.push({ test: x.c, side: x.side, via: 'descarte' }));

    const nAsym = TESTS.filter(t => asym[t.k] > 0).length;
    const nLow = TESTS.filter(t => finals[t.k] === 1).length;
    const nPainTests = TESTS.filter(t => finals[t.k] === 0).length;
    const nClrPos = clearing.filter(x => x.pos).length;
    const belowCutoff = total != null && total <= 14;

    /* Eslabón débil (algoritmo FMS): primer patrón (en orden algoritmo) con 1 o asimetría; el 0 se deriva */
    const weakOrder = ALGORITHM.filter(k => ['pain', 'low', 'asym'].includes(level[k]));
    const weakLink = weakOrder.length ? weakOrder[0] : null;

    /* Índice de Prioridad de Intervención (IPI) — orientativo, NO validado */
    const w = { 0: 6, 1: 4, 2: 1, 3: 0 };
    let pen = 0;
    TESTS.forEach(t => {
      if (finals[t.k] != null) pen += w[finals[t.k]];
      if (asym[t.k] > 0) pen += 2 + (asym[t.k] >= 2 ? 1 : 0);
    });
    pen += 3 * nClrPos + (belowCutoff ? 3 : 0);
    const ipi = complete ? Math.min(100, Math.round(pen / 40 * 100)) : null;
    const ipiLevel = ipi == null ? 'na' : ipi < 25 ? 'low' : ipi < 50 ? 'mid' : 'high';

    /* Calidad de datos */
    const flags = [];
    if (total != null && session.xlsTotal != null && total !== session.xlsTotal)
      flags.push(`Total calculado (${total}) ≠ total del Excel (${session.xlsTotal}). Revisar puntuaciones.`);
    if (cl.shoulder && (cl.shoulder.R === true || cl.shoulder.L === true)) {
      ['R', 'L'].forEach(sd => { if (cl.shoulder[sd] === true && sc.sm && sc.sm[sd] !== 0) flags.push(`Descarte de hombro ${sd === 'R' ? 'D' : 'I'} positivo pero Movilidad del hombro ≠ 0 (el manual exige 0).`); });
    }
    if (cl.ext === true && sc.tspu !== 0) flags.push('Descarte de extensión positivo pero la flexión de brazos no es 0.');
    if (cl.flex === true && !(sc.rs && (sc.rs.R === 0 || sc.rs.L === 0))) flags.push('Descarte de flexión positivo pero Estabilidad rotatoria no es 0.');
    if (cl.ext == null) flags.push('Descarte de extensión no registrado.');
    if (cl.flex == null) flags.push('Descarte de flexión no registrado.');
    (session.notes || []).forEach(n => flags.push('Nota del evaluador — ' + n));

    return { finals, asym, level, total, complete, pains, clearing, nAsym, nLow, nPainTests, nClrPos,
             belowCutoff, weakOrder, weakLink, ipi, ipiLevel, flags };
  }

  /* ---------- Estilos ---------- */
  const STROKE_ES = { back: 'Espalda', fly: 'Mariposa', free: 'Libre (crol)', breast: 'Braza', im: 'Estilos (combinado)' };
  function strokes(a) {
    if (!a || !a.stroke) return [];
    const s = a.stroke.toUpperCase();
    if (s.includes('STYLIST')) return ['im'];
    const out = [];
    [['BACK', 'back'], ['BUTTERFLY', 'fly'], ['FREE', 'free'], ['BREAST', 'breast']].forEach(([m, k]) => { if (s.includes(m)) out.push(k); });
    return out;
  }
  const strokeLabel = a => { const s = strokes(a); return s.length ? s.map(k => STROKE_ES[k]).join(' + ') : 'Sin dato'; };

  /* ---------- Estadística descriptiva ---------- */
  const clean = xs => xs.filter(isNum);
  const mean = xs => { xs = clean(xs); return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null; };
  const sd = xs => { xs = clean(xs); if (xs.length < 2) return null; const m = mean(xs); return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1)); };
  const median = xs => { xs = clean(xs).sort((a, b) => a - b); if (!xs.length) return null; const h = xs.length >> 1; return xs.length % 2 ? xs[h] : (xs[h - 1] + xs[h]) / 2; };

  /* ---------- Distribución t / p-valor (Numerical Recipes) ---------- */
  function lgamma(x) {
    const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t);
    let s = 1.000000000190015; for (let j = 0; j < 6; j++) s += c[j] / ++y;
    return -t + Math.log(2.5066282746310005 * s / x);
  }
  function betacf(a, b, x) {
    const MAXIT = 300, EPS = 3e-12, FPMIN = 1e-300;
    let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN; d = 1 / d; let h = d;
    for (let m = 1; m <= MAXIT; m++) {
      const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d;
      const del = d * c; h *= del; if (Math.abs(del - 1) < EPS) break;
    }
    return h;
  }
  function betai(a, b, x) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  }
  const pFromT = (t, df) => betai(df / 2, 0.5, df / (df + t * t));      // bilateral

  /* ---------- Correlación y regresión ---------- */
  function ranks(xs) {
    const idx = xs.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]); const r = new Array(xs.length);
    for (let i = 0; i < idx.length;) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; const avg = (i + j) / 2 + 1; for (let k = i; k <= j; k++) r[idx[k][1]] = avg; i = j + 1; }
    return r;
  }
  function pearson(x, y) {
    const n = x.length; if (n < 3) return null;
    const mx = mean(x), my = mean(y); let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; }
    if (sxx === 0 || syy === 0) return null;
    const r = sxy / Math.sqrt(sxx * syy), slope = sxy / sxx;
    return { r, n, slope, intercept: my - slope * mx, r2: r * r };
  }
  /* Correlación de Spearman (ρ) + p bilateral aproximado por t, y recta de regresión OLS */
  function correlate(xs, ys) {
    const x = [], y = [];
    xs.forEach((v, i) => { if (isNum(v) && isNum(ys[i])) { x.push(v); y.push(ys[i]); } });
    const n = x.length; if (n < 5) return null;
    const ols = pearson(x, y); if (!ols) return null;
    const rho = pearson(ranks(x), ranks(y)).r;
    const t = rho * Math.sqrt((n - 2) / Math.max(1e-12, 1 - rho * rho));
    const p = Math.abs(rho) >= 0.9999999 ? 0 : pFromT(t, n - 2);
    const tp = ols.r * Math.sqrt((n - 2) / Math.max(1e-12, 1 - ols.r ** 2));
    return { n, rho, p, pearson: ols.r, pPearson: Math.abs(ols.r) >= 0.9999999 ? 0 : pFromT(tp, n - 2),
             slope: ols.slope, intercept: ols.intercept, r2: ols.r2, x, y };
  }

  /* ---------- Análisis de equipo ---------- */
  function lastSession(a) { return a.sessions && a.sessions.length ? a.sessions[a.sessions.length - 1] : null; }
  function firstSession(a) { return a.sessions && a.sessions.length ? a.sessions[0] : null; }

  const VARS = [
    { k: 'height', n: 'Altura (cm)' }, { k: 'hand', n: 'Long. mano (cm)' },
    ...TESTS.map(t => ({ k: t.k, n: t.n })),
    { k: 'total', n: 'Puntuación total' }, { k: 'nAsym', n: 'Nº asimetrías' }, { k: 'ipi', n: 'IPI' }
  ];
  function rowFor(a) {
    const s = lastSession(a); const sm = s ? summarize(s) : null;
    const r = { height: a.height, hand: a.hand };
    TESTS.forEach(t => r[t.k] = sm ? sm.finals[t.k] : null);
    r.total = sm ? sm.total : null; r.nAsym = sm ? sm.nAsym : null; r.ipi = sm ? sm.ipi : null;
    return r;
  }
  const DERIVED = new Set(['total', 'nAsym', 'ipi']);
  const isTrivial = (a, b) => (DERIVED.has(a) && DERIVED.has(b)) || ((DERIVED.has(a) && TMAP[b]) || (DERIVED.has(b) && TMAP[a]));

  function correlations(athletes, minN = 8) {
    const rows = athletes.map(rowFor); const out = [];
    for (let i = 0; i < VARS.length; i++) for (let j = i + 1; j < VARS.length; j++) {
      const a = VARS[i].k, b = VARS[j].k;
      const c = correlate(rows.map(r => r[a]), rows.map(r => r[b]));
      if (c && c.n >= minN) out.push({ a, b, trivial: isTrivial(a, b), ...c });
    }
    const m = out.filter(o => !o.trivial).length;
    out.forEach(o => { o.bonf = !o.trivial && o.p < 0.05 / m; o.m = m; });
    return { list: out, rows, m };
  }
  function corrMatrix(athletes) {
    const rows = athletes.map(rowFor); const M = {};
    VARS.forEach(a => { M[a.k] = {}; VARS.forEach(b => { M[a.k][b.k] = a.k === b.k ? { rho: 1, p: 0, n: 0 } : correlate(rows.map(r => r[a.k]), rows.map(r => r[b.k])); }); });
    return M;
  }

  function teamStats(athletes) {
    const sums = athletes.map(a => ({ a, s: lastSession(a) ? summarize(lastSession(a)) : null })).filter(x => x.s);
    const totals = sums.map(x => x.s.total).filter(isNum);
    const perTest = {};
    TESTS.forEach(t => {
      const f = sums.map(x => x.s.finals[t.k]);
      perTest[t.k] = {
        mean: mean(f), sd: sd(f), median: median(f), n: clean(f).length,
        dist: [0, 1, 2, 3].map(v => f.filter(x => x === v).length),
        asymN: sums.filter(x => x.s.asym[t.k] > 0).length,
        painN: sums.filter(x => x.s.finals[t.k] === 0).length,
        lowN: sums.filter(x => x.s.finals[t.k] === 1).length
      };
    });
    const weakCount = {}; sums.forEach(x => { if (x.s.weakLink) weakCount[x.s.weakLink] = (weakCount[x.s.weakLink] || 0) + 1; });
    return { n: sums.length, sums, totals, totalMean: mean(totals), totalSd: sd(totals), totalMedian: median(totals),
             totalMin: totals.length ? Math.min(...totals) : null, totalMax: totals.length ? Math.max(...totals) : null,
             nBelow: sums.filter(x => x.s.belowCutoff).length, perTest, weakCount,
             nPain: sums.filter(x => x.s.pains.length).length, ipiMean: mean(sums.map(x => x.s.ipi)) };
  }

  /* Histograma simple */
  const hist = (xs, lo, hi) => { const o = []; for (let v = lo; v <= hi; v++) o.push(clean(xs).filter(x => x === v).length); return o; };

  const api = { TESTS, TMAP, ALGORITHM, LEVELS, fin, asy, fistToScore, levelOf, summarize, strokes, strokeLabel, STROKE_ES,
                mean, sd, median, pFromT, ranks, pearson, correlate, correlations, corrMatrix, VARS, rowFor, teamStats,
                lastSession, firstSession, hist, isNum };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FMS = api;
})(typeof window !== 'undefined' ? window : globalThis);

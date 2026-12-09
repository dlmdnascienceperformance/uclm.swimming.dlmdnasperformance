/* =========================================================
   core.js — estado, autenticación, utilidades y gráficos
   ========================================================= */
(function (root) {
  'use strict';
  const F = root.FMS, C = root.CONTENT, R = root.ROUTINE;
  const APP = root.APP = { S: { edits: { athletes: {} } }, view: {}, charts: [] };
  const KEY = 'uclm_fms_edits_v2';

  /* ---------- utilidades ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const nf = (v, d = 1) => v == null || isNaN(v) ? '—' : Number(v).toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
  const SHORT = { ds: 'Sentadilla', hurdle: 'Paso valla', lunge: 'Zancada', sm: 'Mov. hombro', aslr: 'Pierna recta', tspu: 'Flexión tronco', rs: 'Rotatoria' };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const today = () => new Date().toISOString().slice(0, 10);
  const fmtDate = d => { if (!d) return 'Sin fecha'; const [y, m, dd] = String(d).split('-'); return dd ? `${dd}/${m}/${y}` : d; };
  const clone = o => JSON.parse(JSON.stringify(o));
  Object.assign(APP, { esc, $, $$, nf, SHORT, uid, today, fmtDate, clone });

  APP.toast = msg => { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 3200); };
  APP.modal = html => { const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = '<div role="dialog" aria-modal="true">' + html + '</div>'; m.addEventListener('mousedown', e => { if (e.target === m) m.remove(); }); document.body.appendChild(m); return m; };

  /* ---------- semáforo ---------- */
  APP.pill = lv => { const L = F.LEVELS[lv] || F.LEVELS.na; return `<span class="pill ${L.color}">${L.label}</span>`; };
  APP.cell = (sum, k) => {
    const f = sum.finals[k]; if (f == null) return '<span class="cell grey">—</span>';
    const L = F.LEVELS[sum.level[k]]; const a = sum.asym[k];
    return `<span class="cell ${L.color}" title="${L.label}">${f}${a > 0 ? '<small> ±' + a + '</small>' : ''}</span>`;
  };

  /* ---------- almacenamiento de ediciones (solo en este navegador) ---------- */
  APP.loadEdits = () => { try { const e = JSON.parse(localStorage.getItem(KEY)); if (e && e.athletes) return e; } catch (e) { /* sin acceso */ } return { athletes: {} }; };
  APP.saveEdits = () => { try { localStorage.setItem(KEY, JSON.stringify(APP.S.edits)); } catch (e) { APP.toast('No se pudo guardar en el navegador. Exporta el JSON para no perder datos.'); } };
  APP.athletes = () => { const s = APP.S.session; if (!s) return []; if (s.role === 'athlete') return [APP.athlete(s.id)]; return s.athletes.map(a => APP.S.edits.athletes[a.id] || a); };
  APP.athlete = id => { const s = APP.S.session; const base = s.role === 'athlete' ? s.athlete : s.athletes.find(a => a.id === id); return base && (APP.S.edits.athletes[id] || base); };
  APP.update = (id, fn) => { const a = clone(APP.athlete(id)); fn(a); APP.S.edits.athletes[id] = a; APP.saveEdits(); };
  APP.isEdited = id => !!APP.S.edits.athletes[id];
  APP.teamRef = () => {
    const s = APP.S.session;
    if (s.role === 'athlete') return { ...s.team, source: 'vault' };
    const ts = F.teamStats(APP.athletes());
    return { n: ts.n, mean: Object.fromEntries(F.TESTS.map(t => [t.k, ts.perTest[t.k].mean])), totalMean: ts.totalMean, totalSd: ts.totalSd };
  };

  /* ---------- autenticación (PBKDF2 + AES-256-GCM) ---------- */
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  APP.normUser = u => {
    u = String(u || '').trim().toUpperCase().replace(/\s+/g, '');
    const m = /^UCLM_?SW[-_]?0*(\d{1,2})$/.exec(u); if (m) return 'UCLM_SW_' + m[1].padStart(2, '0');
    return u;
  };
  APP.login = async (user, pass) => {
    if (!root.crypto || !crypto.subtle) throw new Error('nocrypto');
    const V = root.VAULT; const u = APP.normUser(user); const entry = V && V.users[u];
    pass = String(pass || '').replace(/\s+/g, '').toUpperCase();
    if (!entry) { await new Promise(r => setTimeout(r, 350)); throw new Error('bad'); }
    try {
      const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
      const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(entry.s), iterations: V.iter, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(entry.i) }, key, b64(entry.c));
      return JSON.parse(new TextDecoder().decode(pt));
    } catch (e) { throw new Error('bad'); }
  };

  /* ---------- gráficos ---------- */
  const TH = {
    dark:  { tx: '#e4e4e7', mut: '#a1a1aa', grid: 'rgba(255,255,255,.09)', ath: '#f0454f', team: '#1fa2de', ret: '#d08a0a', vio: '#9575f0', g: '#34c26b', a: '#f5a524', r: '#ff4d4f', surf: '#121214' },
    light: { tx: '#16161a', mut: '#5b5b66', grid: 'rgba(0,0,0,.10)', ath: '#d7263d', team: '#1b7fb8', ret: '#b8780a', vio: '#7a5ad8', g: '#0d8a43', a: '#b8780a', r: '#c4122a', surf: '#ffffff' }
  };
  APP.TH = TH;
  APP.destroyCharts = () => { APP.charts.forEach(c => { try { c.destroy(); } catch (e) { /* ya destruido */ } }); APP.charts = []; };
  const mk = (canvas, cfg) => { if (typeof canvas === 'string') canvas = document.getElementById(canvas); if (!canvas) return null; const c = new Chart(canvas, cfg); APP.charts.push(c); return c; };
  APP.mk = mk;
  const base = th => ({ responsive: true, maintainAspectRatio: false, animation: { duration: 500 }, font: { family: 'Inter, system-ui, sans-serif' },
    plugins: { legend: { position: 'bottom', labels: { color: th.mut, usePointStyle: true, boxWidth: 8, font: { size: 12 } } }, tooltip: { backgroundColor: th.surf, titleColor: th.tx, bodyColor: th.tx, borderColor: th.grid, borderWidth: 1, padding: 10 } } });
  const axis = (th, extra) => Object.assign({ grid: { color: th.grid }, ticks: { color: th.mut }, border: { color: th.grid } }, extra || {});

  /* línea de referencia en y=valor (mínimo funcional) y etiquetas de valor sobre las barras */
  const refPlugin = (th, v, text) => ({ id: 'ref' + v, afterDatasetsDraw(ch) { const y = ch.scales.y; if (!y) return; const { ctx, chartArea: a } = ch; const py = y.getPixelForValue(v);
    ctx.save(); ctx.strokeStyle = th.a; ctx.setLineDash([6, 5]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(a.left, py); ctx.lineTo(a.right, py); ctx.stroke();
    ctx.setLineDash([]); ctx.fillStyle = th.a; ctx.font = '600 11px Inter, sans-serif'; ctx.textAlign = 'right'; ctx.fillText(text, a.right - 4, py - 5); ctx.restore(); } });
  const valuePlugin = th => ({ id: 'vals', afterDatasetsDraw(ch) { const { ctx } = ch; ctx.save(); ctx.font = '700 12px Inter, sans-serif'; ctx.textAlign = 'center';
    ch.data.datasets.forEach((ds, i) => { if (ds.hideVals) return; ch.getDatasetMeta(i).data.forEach((b, j) => { const v = ds.data[j]; if (v == null) return; ctx.fillStyle = v === 0 ? th.r : th.tx; ctx.fillText(v === 0 ? '0 !' : String(v), b.x, b.y - 6); }); }); ctx.restore(); } });

  const SERIES_DASH = [[], [6, 4], [2, 3]];
  APP.radar = (canvas, series, th) => {
    th = th || TH.dark;
    const ds = series.map((s, i) => ({ label: s.label, data: F.TESTS.map(t => s.data[t.k]), borderColor: s.color, backgroundColor: s.fill === false ? 'transparent' : s.color + '33',
      pointBackgroundColor: s.color, pointRadius: s.fill === false ? 0 : 4, borderWidth: s.fill === false ? 1.5 : 2.5, borderDash: s.dash || [], spanGaps: true }));
    return mk(canvas, { type: 'radar', data: { labels: F.TESTS.map(t => SHORT[t.k]), datasets: ds },
      options: { ...base(th), scales: { r: { min: 0, max: 3, ticks: { stepSize: 1, color: th.mut, backdropColor: 'transparent', showLabelBackdrop: false }, grid: { color: th.grid }, angleLines: { color: th.grid }, pointLabels: { color: th.tx, font: { size: 12, weight: '600' } } } } } });
  };
  /* barras D vs I */
  APP.barsLR = (canvas, sc, th) => {
    th = th || TH.dark; const ts = F.TESTS.filter(t => t.bil);
    return mk(canvas, { type: 'bar', plugins: [refPlugin(th, 2, 'Mínimo funcional (2)'), valuePlugin(th)],
      data: { labels: ts.map(t => SHORT[t.k]), datasets: [
        { label: 'Derecho', data: ts.map(t => sc[t.k] ? sc[t.k].R : null), backgroundColor: th.ath, borderRadius: 4, maxBarThickness: 34 },
        { label: 'Izquierdo', data: ts.map(t => sc[t.k] ? sc[t.k].L : null), backgroundColor: th.team, borderRadius: 4, maxBarThickness: 34 }] },
      options: { ...base(th), layout: { padding: { top: 18 } }, scales: { x: axis(th, { grid: { display: false } }), y: axis(th, { min: 0, max: 3.4, ticks: { stepSize: 1, color: th.mut, callback: v => v <= 3 ? v : '' } }) } } });
  };
  /* puntuación final: atleta vs media del equipo */
  APP.barsFinal = (canvas, sum, ref, th, label) => {
    th = th || TH.dark;
    return mk(canvas, { type: 'bar', plugins: [refPlugin(th, 2, 'Mínimo funcional (2)'), valuePlugin(th)],
      data: { labels: F.TESTS.map(t => SHORT[t.k]), datasets: [
        { label: label || 'Atleta', data: F.TESTS.map(t => sum.finals[t.k]), backgroundColor: th.ath, borderRadius: 4, maxBarThickness: 34 },
        { label: 'Media del equipo', data: F.TESTS.map(t => ref && ref.mean[t.k] != null ? Math.round(ref.mean[t.k] * 100) / 100 : null), backgroundColor: th.team, borderRadius: 4, maxBarThickness: 34, hideVals: true }] },
      options: { ...base(th), layout: { padding: { top: 18 } }, scales: { x: axis(th, { grid: { display: false } }), y: axis(th, { min: 0, max: 3.4, ticks: { stepSize: 1, color: th.mut, callback: v => v <= 3 ? v : '' } }) } } });
  };
  /* dispersión + recta de regresión */
  APP.scatter = (canvas, o, th) => {
    th = th || TH.dark; const jit = (v, i, amp) => Number.isInteger(v) ? v + (((i * 37) % 11) - 5) / 5 * amp : v;
    const px = o.x.map((v, i) => ({ x: jit(v, i, o.jx || 0), y: jit(o.y[i], i + 3, o.jy || 0), id: (o.ids || [])[i] || '' }));
    const xs = o.x, lo = Math.min(...xs), hi = Math.max(...xs);
    const ds = [{ type: 'scatter', label: 'Atletas', data: px, backgroundColor: th.ath, borderColor: th.surf, borderWidth: 2, pointRadius: 6, pointHoverRadius: 8 }];
    if (o.reg) ds.push({ type: 'line', label: 'Recta de regresión', data: [{ x: lo, y: o.reg.intercept + o.reg.slope * lo }, { x: hi, y: o.reg.intercept + o.reg.slope * hi }], borderColor: th.team, borderWidth: 2.5, pointRadius: 0, borderDash: [] });
    return mk(canvas, { type: 'scatter', data: { datasets: ds }, options: { ...base(th),
      plugins: { ...base(th).plugins, tooltip: { ...base(th).plugins.tooltip, callbacks: { label: c => c.dataset.type === 'line' ? 'Regresión' : `${c.raw.id}: ${o.xn} ${nf(o.x[c.dataIndex], 1)} · ${o.yn} ${nf(o.y[c.dataIndex], 1)}` } } },
      scales: { x: axis(th, { title: { display: true, text: o.xn, color: th.mut } }), y: axis(th, { title: { display: true, text: o.yn, color: th.mut } }) } } });
  };
  /* serie temporal */
  APP.line = (canvas, o, th) => {
    th = th || TH.dark; const cols = [th.ath, th.team, th.ret, th.vio];
    return mk(canvas, { type: 'line', data: { labels: o.labels, datasets: o.sets.map((s, i) => ({ label: s.label, data: s.data, borderColor: s.color || cols[i % 4], backgroundColor: (s.color || cols[i % 4]), tension: .25, pointRadius: 5, pointHoverRadius: 7, borderWidth: 2.5, spanGaps: true, borderDash: s.dash || [] })) },
      options: { ...base(th), scales: { x: axis(th, { grid: { display: false } }), y: axis(th, { title: { display: !!o.yn, text: o.yn, color: th.mut }, reverse: !!o.reverse, min: o.min, max: o.max }) } } });
  };
  APP.barsGeneric = (canvas, o, th) => {
    th = th || TH.dark; const cols = o.colors || [th.ath, th.team, th.ret, th.vio];
    return mk(canvas, { type: 'bar', data: { labels: o.labels, datasets: o.sets.map((s, i) => ({ label: s.label, data: s.data, backgroundColor: s.color || cols[i % 4], borderRadius: 4, maxBarThickness: 40, stack: o.stacked ? 's' : undefined })) },
      options: { ...base(th), indexAxis: o.horizontal ? 'y' : 'x', scales: { x: axis(th, { stacked: !!o.stacked, grid: { display: !!o.horizontal }, title: { display: !!o.xn, text: o.xn, color: th.mut } }), y: axis(th, { stacked: !!o.stacked, beginAtZero: true, grid: { display: !o.horizontal }, ticks: { color: th.mut, precision: 0 } }) } } });
  };
})(window);

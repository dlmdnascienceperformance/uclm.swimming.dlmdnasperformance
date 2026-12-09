/* =========================================================
   coach.js — panel de equipo, informe profesional, calidad de datos, exportación
   ========================================================= */
(function (root) {
  'use strict';
  const F = root.FMS, C = root.CONTENT, R = root.ROUTINE, APP = root.APP;
  const { esc, $, $$, nf, SHORT, fmtDate } = APP;
  const pct = (a, b) => b ? Math.round(a / b * 100) + ' %' : '—';
  const sgn = v => (v < 0 ? '−' : '+') + ' ' + nf(Math.abs(v), 3);
  const fp = p => p < 0.001 ? '< 0,001' : nf(p, 3);

  const primaryStroke = a => {
    const s = (a.stroke || '').toUpperCase(); const keys = [['BACK', 'back'], ['BUTTERFLY', 'fly'], ['FREE', 'free'], ['BREAST', 'breast'], ['STYLIST', 'im']];
    const f = keys.map(([m, k]) => [s.indexOf(m), k]).filter(x => x[0] >= 0).sort((x, y) => x[0] - y[0]); return f.length ? f[0][1] : null;
  };
  /* test exacto del signo (binomial, bilateral, p0 = 0,5) */
  const binomP = (k, n) => { if (!n) return 1; const m = Math.min(k, n - k); let s = 0, c = 1; for (let i = 0; i <= m; i++) { if (i > 0) c = c * (n - i + 1) / i; s += c; } return Math.min(1, 2 * s / Math.pow(2, n)); };

  /* datos agregados del equipo (última evaluación de cada atleta) */
  function analyse() {
    const ath = APP.athletes().filter(a => a.sessions.length), ts = F.teamStats(ath), co = F.correlations(ath);
    const sums = ts.sums.map(x => ({ a: x.a, s: x.s, sess: F.lastSession(x.a) }));
    /* lateralidad de las asimetrías */
    const lat = F.TESTS.filter(t => t.bil).map(t => { let r = 0, l = 0; sums.forEach(x => { if (x.s.asym[t.k] > 0) { const w = R.weakSide(x.sess.scores, t.k); if (w === 'R') r++; else if (w === 'L') l++; } }); return { k: t.k, n: r + l, weakR: r, weakL: l, p: binomP(Math.min(r, l), r + l) }; });
    /* por estilo */
    const groups = {}; sums.forEach(x => { const k = primaryStroke(x.a) || 'na'; (groups[k] = groups[k] || []).push(x); });
    const byStroke = Object.keys(groups).map(k => ({ k, name: k === 'na' ? 'Sin dato' : C.STROKE_INFO[k].n, n: groups[k].length, total: F.mean(groups[k].map(x => x.s.total)), ipi: F.mean(groups[k].map(x => x.s.ipi)), asym: F.mean(groups[k].map(x => x.s.nAsym)), pain: groups[k].filter(x => x.s.pains.length).length }));
    const bySex = ['M', 'F'].map(sx => { const g = sums.filter(x => x.a.sex === sx); return { sx, n: g.length, total: F.mean(g.map(x => x.s.total)), sd: F.sd(g.map(x => x.s.total)), ipi: F.mean(g.map(x => x.s.ipi)) }; });
    return { ath, ts, co, sums, lat, byStroke, bySex };
  }

  /* hallazgos automáticos (se recalculan al cambiar los datos) */
  function findings(A) {
    const { ts, co, sums, lat, byStroke, bySex } = A, out = [];
    out.push(`<b>Nivel global.</b> Puntuación FMS total media de <b>${nf(ts.totalMean, 1)} ± ${nf(ts.totalSd, 1)}</b> (mediana ${nf(ts.totalMedian, 1)}; rango ${ts.totalMin}–${ts.totalMax}) en ${ts.n} atletas. <b>${ts.nBelow}</b> (${pct(ts.nBelow, ts.n)}) obtienen ≤14, umbral descrito en la literatura como bandera de mayor riesgo de lesión (valor predictivo limitado y no validado en natación).`);
    const tests = F.TESTS.map(t => ({ t, m: ts.perTest[t.k].mean })).sort((a, b) => a.m - b.m);
    const wk = Object.entries(ts.weakCount).sort((a, b) => b[1] - a[1])[0];
    out.push(`<b>Patrón más débil.</b> La menor media corresponde a <b>${esc(tests[0].t.n)}</b> (${nf(tests[0].m, 2)}) y la mayor a ${esc(tests[tests.length - 1].t.n)} (${nf(tests[tests.length - 1].m, 2)}). ${wk ? 'Según el algoritmo FMS, el eslabón débil prioritario más frecuente es <b>' + esc(F.TMAP[wk[0]].n) + '</b> (' + wk[1] + ' de ' + ts.n + ' atletas, ' + pct(wk[1], ts.n) + ').' : ''}`);
    const anyAsym = sums.filter(x => x.s.nAsym > 0).length, topA = F.TESTS.filter(t => t.bil).map(t => ({ t, n: ts.perTest[t.k].asymN })).sort((a, b) => b.n - a.n)[0];
    out.push(`<b>Asimetrías.</b> ${anyAsym} atletas (${pct(anyAsym, ts.n)}) presentan al menos una asimetría D/I. El patrón con más asimetrías es <b>${esc(topA.t.n)}</b> (${topA.n} atletas, ${pct(topA.n, ts.n)}).`);
    const latS = lat.filter(l => l.n >= 4 && Math.max(l.weakR, l.weakL) / l.n >= 0.7).sort((a, b) => a.p - b.p);
    if (latS.length) latS.forEach(l => out.push(`<b>Lateralidad en ${esc(F.TMAP[l.k].n)}.</b> En ${l.weakL >= l.weakR ? l.weakL : l.weakR} de ${l.n} asimetrías el lado limitante es el <b>${l.weakL >= l.weakR ? 'izquierdo' : 'derecho'}</b> (test del signo bilateral, p ${l.p < 0.001 ? '< 0,001' : '= ' + nf(l.p, 3)}${l.p < 0.05 ? ', significativo' : ', no significativo'}).`));
    out.push(`<b>Dolor.</b> ${ts.nPain} atletas (${pct(ts.nPain, ts.n)}) presentan dolor en algún patrón o descarte; el manual FMS indica derivación sanitaria y no entrenar el patrón doloroso.${ts.nPain ? ' Atletas: ' + sums.filter(x => x.s.pains.length).map(x => x.a.id.replace('UCLM_SW_', 'SW_')).join(', ') + '.' : ''}`);
    const sig = co.list.filter(o => !o.trivial && o.p < 0.05).sort((a, b) => a.p - b.p);
    const nm = k => F.VARS.find(v => v.k === k).n;
    if (sig.length) out.push(`<b>Correlaciones significativas.</b> ${sig.length} de ${co.m} pares evaluados con p &lt; 0,05 (Spearman). ` + sig.slice(0, 4).map(o => `${esc(nm(o.a))} ↔ ${esc(nm(o.b))}: ρ = ${nf(o.rho, 2)}, p = ${fp(o.p)}, n = ${o.n}${o.bonf ? ' ★' : ''}`).join('; ') + `. ★ = resiste la corrección de Bonferroni (α = ${nf(0.05 / co.m, 4)}). Con ${co.m} comparaciones se esperan ≈ ${nf(co.m * 0.05, 1)} falsos positivos por azar: interpretar con cautela.`);
    else out.push(`<b>Correlaciones.</b> Ningún par alcanza p &lt; 0,05 con los datos actuales (${co.m} pares).`);
    const bs = byStroke.filter(g => g.n >= 2 && g.total != null).sort((a, b) => a.total - b.total);
    if (bs.length > 1) out.push(`<b>Por especialidad.</b> Media FMS más baja en <b>${esc(bs[0].name)}</b> (${nf(bs[0].total, 1)}, n = ${bs[0].n}) y más alta en ${esc(bs[bs.length - 1].name)} (${nf(bs[bs.length - 1].total, 1)}, n = ${bs[bs.length - 1].n}). Grupos pequeños: descriptivo, sin inferencia.`);
    const m = bySex[0], f = bySex[1]; if (m.n && f.n) out.push(`<b>Por sexo.</b> Hombres ${nf(m.total, 1)} ± ${nf(m.sd, 1)} (n = ${m.n}) · Mujeres ${nf(f.total, 1)} ± ${nf(f.sd, 1)} (n = ${f.n}). Sexo sin registrar en ${ts.n - m.n - f.n} atletas.`);
    return out;
  }

  /* =========================================================
     PANEL DE EQUIPO
     ========================================================= */
  function panel(host) {
    const A = analyse(), { ts, sums } = A, T = APP.TH.dark; const v = APP.view; v.sort = v.sort || 'ipi'; v.q = v.q || ''; v.sf = v.sf || '';
    const rows = sums.filter(x => (!v.q || x.a.id.toLowerCase().includes(v.q.toLowerCase())) && (!v.sf || primaryStroke(x.a) === v.sf)).sort((a, b) => v.sort === 'ipi' ? b.s.ipi - a.s.ipi : v.sort === 'total' ? a.s.total - b.s.total : a.a.num - b.a.num);
    host.innerHTML = `<div class="grid g4"><div class="kpi"><div class="v">${ts.n}</div><div class="l">Atletas evaluados</div><div class="s">${APP.athletes().filter(a => a.sessions.length > 1).length} con reevaluación</div></div>
      <div class="kpi"><div class="v">${nf(ts.totalMean, 1)}<small style="font-size:18px;color:var(--mut)"> ±${nf(ts.totalSd, 1)}</small></div><div class="l">FMS total medio</div><div class="s">Rango ${ts.totalMin}–${ts.totalMax}</div></div>
      <div class="kpi"><div class="v" style="color:var(--a)">${ts.nBelow}</div><div class="l">Con total ≤ 14</div><div class="s">${pct(ts.nBelow, ts.n)} del equipo</div></div>
      <div class="kpi"><div class="v" style="color:var(--r)">${ts.nPain}</div><div class="l">Con dolor (derivar)</div><div class="s">${pct(ts.nPain, ts.n)} del equipo</div></div></div>
      <div class="grid g2" style="margin-top:16px"><div class="card chart-wrap"><h4>Araña del equipo · media por patrón</h4><div class="chart"><canvas id="p1"></canvas></div></div>
      <div class="card chart-wrap"><h4>Distribución de la puntuación total</h4><div class="chart"><canvas id="p2"></canvas></div></div></div>
      <div class="sec-title"><h3>Mapa de calor del equipo</h3><small>Clic en una fila para abrir al atleta · ± = asimetría</small></div>
      <div class="toolbar"><input id="q" placeholder="Buscar ID…" style="width:180px" value="${esc(v.q)}"><select id="sf" style="width:auto"><option value="">Todos los estilos</option>${Object.keys(C.STROKE_INFO).map(k => `<option value="${k}" ${v.sf === k ? 'selected' : ''}>${C.STROKE_INFO[k].n}</option>`).join('')}</select>
      <select id="so" style="width:auto"><option value="ipi" ${v.sort === 'ipi' ? 'selected' : ''}>Orden: prioridad (IPI)</option><option value="total" ${v.sort === 'total' ? 'selected' : ''}>Orden: total FMS ↑</option><option value="id" ${v.sort === 'id' ? 'selected' : ''}>Orden: ID</option></select></div>
      <div class="tblwrap"><table class="tbl heat"><thead><tr><th>Atleta</th><th>Estilo</th><th>Altura</th>${F.TESTS.map(t => `<th title="${esc(t.n)}">${SHORT[t.k]}</th>`).join('')}<th>Total</th><th>IPI</th><th>Dolor</th><th>Eslabón débil</th></tr></thead><tbody>
      ${rows.map(x => { const ic = x.s.ipiLevel === 'high' ? 'var(--r)' : x.s.ipiLevel === 'mid' ? 'var(--a)' : 'var(--g)'; return `<tr class="click" data-id="${x.a.id}"><td><b>${esc(x.a.id)}</b></td><td class="small">${esc(F.strokeLabel(x.a))}</td><td class="mono">${x.a.height || '—'}</td>${F.TESTS.map(t => `<td>${APP.cell(x.s, t.k)}</td>`).join('')}<td><b>${x.s.total == null ? '—' : x.s.total}</b></td><td style="min-width:110px"><div class="bar"><i style="width:${x.s.ipi}%;background:${ic}"></i></div><span class="small mono">${x.s.ipi}</span></td><td>${x.s.pains.length ? '<span class="pill red">' + x.s.pains.length + '</span>' : '<span class="pill green">0</span>'}</td><td class="small">${x.s.weakLink ? esc(SHORT[x.s.weakLink]) : '—'}</td></tr>`; }).join('')}</tbody></table></div>
      <p class="small dim" style="margin-top:10px">IPI = Índice de Prioridad de Intervención (0–100): suma ponderada de puntuaciones bajas, asimetrías, dolor y descartes positivos. Es un indicador interno orientativo, no validado.</p>`;
    $$('tr.click', host).forEach(r => r.onclick = () => APP.go({ name: 'athlete', id: r.dataset.id, tab: 'resumen' }));
    $('#q', host).oninput = e => { v.q = e.target.value; panel(host); const i = $('#q', host); i.focus(); i.setSelectionRange(v.q.length, v.q.length); };
    $('#sf', host).onchange = e => { v.sf = e.target.value; APP.destroyCharts(); panel(host); }; $('#so', host).onchange = e => { v.sort = e.target.value; APP.destroyCharts(); panel(host); };
    APP.destroyCharts();
    APP.radar('p1', [{ label: 'Media del equipo', data: Object.fromEntries(F.TESTS.map(t => [t.k, ts.perTest[t.k].mean])), color: T.ath }, { label: 'Mínimo funcional (2)', data: Object.fromEntries(F.TESTS.map(t => [t.k, 2])), color: T.a, dash: [4, 4], fill: false }], T);
    const lo = 0, hi = 21; const labs = []; for (let i = 6; i <= 18; i++) labs.push(i);
    APP.barsGeneric('p2', { labels: labs, sets: [{ label: 'Atletas', data: labs.map(l => ts.totals.filter(x => x === l).length) }], xn: 'Puntuación total FMS' }, T);
  }

  /* =========================================================
     LISTA DE ATLETAS
     ========================================================= */
  function athletesList(host) {
    const ath = APP.athletes();
    host.innerHTML = `<div class="grid g-a">${ath.map(a => { const s = a.sessions.length ? F.summarize(F.lastSession(a)) : null; const ic = !s ? 'grey' : s.ipiLevel === 'high' ? 'red' : s.ipiLevel === 'mid' ? 'amber' : 'green';
      return `<button class="card" data-id="${a.id}" style="text-align:left;border-left:5px solid var(--${ic === 'red' ? 'r' : ic === 'amber' ? 'a' : ic === 'green' ? 'g' : 'n'})"><div class="muted small" style="letter-spacing:.15em;font-weight:700">${esc(a.id)}</div><div style="font-family:var(--f-head);font-size:22px;font-weight:700;text-transform:uppercase;margin:2px 0 6px">${esc(F.strokeLabel(a))}</div>
        <div class="small muted">${a.height || '—'} cm${a.sex ? ' · ' + a.sex : ''}</div><div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">${s ? `<span class="pill grey">FMS ${s.total ?? '—'}</span><span class="pill ${ic}">IPI ${s.ipi}</span>${s.pains.length ? '<span class="pill red">Dolor ' + s.pains.length + '</span>' : ''}${a.sessions.length > 1 ? '<span class="pill amber">' + a.sessions.length + ' eval.</span>' : ''}` : '<span class="pill grey">Sin evaluar</span>'}</div></button>`; }).join('')}</div>`;
    $$('[data-id]', host).forEach(b => b.onclick = () => APP.go({ name: 'athlete', id: b.dataset.id, tab: 'resumen' }));
  }

  /* =========================================================
     INFORME PROFESIONAL
     ========================================================= */
  function corrHeat(co) {
    const vars = F.VARS, get = (a, b) => co.list.find(o => (o.a === a && o.b === b) || (o.a === b && o.b === a));
    const colr = r => r >= 0 ? `rgba(215,38,61,${Math.min(1, Math.abs(r)) * .85})` : `rgba(27,127,184,${Math.min(1, Math.abs(r)) * .85})`;
    return `<div class="tblwrap"><table class="tbl heat" style="font-size:11px"><thead><tr><th></th>${vars.map(v => `<th style="writing-mode:vertical-rl;transform:rotate(180deg);height:92px;padding:4px">${esc(SHORT[v.k] || v.n)}</th>`).join('')}</tr></thead><tbody>
      ${vars.map(a => `<tr><th style="white-space:nowrap">${esc(SHORT[a.k] || a.n)}</th>${vars.map(b => { if (a.k === b.k) return '<td class="hc" style="background:#eee">—</td>'; const o = get(a.k, b.k); if (!o) return '<td class="hc" style="background:#fafafa;color:#aaa">·</td>'; return `<td class="hc" title="${esc(a.n)} ↔ ${esc(b.n)} · ρ=${nf(o.rho, 2)} · p=${fp(o.p)} · n=${o.n}" style="background:${colr(o.rho)};${Math.abs(o.rho) > .6 ? 'color:#fff' : ''}">${nf(o.rho, 2)}${o.p < 0.05 && !o.trivial ? '*' : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="small muted" style="margin-top:6px">ρ de Spearman (rojo = positiva, azul = negativa). * p &lt; 0,05 (sin corregir). "·" = n insuficiente o variable constante. Se muestran también relaciones triviales (p. ej. total con sus componentes) que se excluyen de los hallazgos.</p>`;
  }

  function report(host) {
    const A = analyse(), { ts, co, sums, lat, byStroke, bySex } = A, TL = APP.TH.light; const meta = APP.S.session.meta || {};
    const ath = A.ath; const fnd = findings(A); const sig = co.list.filter(o => !o.trivial && o.p < 0.05).sort((a, b) => a.p - b.p); const nm = k => F.VARS.find(v => v.k === k).n;
    const pain = sums.filter(x => x.s.pains.length), top = sums.slice().sort((a, b) => b.s.ipi - a.s.ipi).slice(0, 8);
    const retest = ath.filter(a => a.sessions.length > 1);
    const eq = o => `${nm(o.b)} = ${nf(o.intercept, 2)} ${sgn(o.slope)}·${nm(o.a)}`;
    host.innerHTML = `<div class="toolbar noprint"><button class="btn pri" id="print">🖨 Imprimir / guardar PDF</button><span class="muted small">El informe se recalcula con los datos actuales (incluidas reevaluaciones y ediciones).</span></div>
    <article class="paper"><div class="rhead"><img src="assets/logo.png" alt="Logo UCLM FNCLM"><div><div class="k">Informe técnico · Sport Science</div><h1>Cribado de movimiento funcional (FMS)</h1><div style="color:#d4d4d8">UCLM Swimming Performance · Temporada ${esc(meta.season || '')} · ${ts.n} atletas</div><div style="color:#a1a1aa;font-size:12px;margin-top:4px">Sport Scientist DanilMedina · Investigador · Emitido ${fmtDate(APP.today())}</div></div></div>
    <div class="rbody">
      <h2>1. Resumen ejecutivo</h2>
      <div class="grid g4"><div class="kpi"><div class="v">${nf(ts.totalMean, 1)}</div><div class="l">FMS total medio ± ${nf(ts.totalSd, 1)}</div></div><div class="kpi"><div class="v">${ts.nBelow}/${ts.n}</div><div class="l">Total ≤ 14</div></div><div class="kpi"><div class="v">${ts.nPain}</div><div class="l">Con dolor · derivar</div></div><div class="kpi"><div class="v">${nf(ts.ipiMean, 0)}</div><div class="l">IPI medio</div></div></div>
      <div style="margin-top:12px">${fnd.map((f, i) => `<div class="finding"><div class="n">${i + 1}</div><div>${f}</div></div>`).join('')}</div>

      <h2>2. Perfil de movimiento del equipo</h2>
      <div class="grid g2"><div class="card chart-wrap"><h4>Araña · media del equipo y atletas seleccionados</h4><select id="r-ath" style="width:auto;margin-bottom:6px"><option value="">+ Superponer atleta…</option>${ath.map(a => `<option value="${a.id}">${a.id}</option>`).join('')}</select><div class="chart"><canvas id="r1"></canvas></div></div>
      <div class="card chart-wrap"><h4>Distribución de puntuaciones por patrón (n atletas)</h4><div class="chart"><canvas id="r2"></canvas></div></div>
      <div class="card chart-wrap"><h4>Asimetrías y dolor por patrón (n atletas)</h4><div class="chart"><canvas id="r3"></canvas></div></div>
      <div class="card chart-wrap"><h4>Distribución del FMS total</h4><div class="chart"><canvas id="r4"></canvas></div></div></div>
      <h3 style="margin:18px 0 8px">Estadística descriptiva por patrón</h3>
      <div class="tblwrap"><table class="tbl"><thead><tr><th>Patrón</th><th>Media</th><th>DE</th><th>Mediana</th><th>0</th><th>1</th><th>2</th><th>3</th><th>Asim.</th></tr></thead><tbody>${F.TESTS.map(t => { const p = ts.perTest[t.k]; return `<tr><td>${esc(t.n)}</td><td class="mono">${nf(p.mean, 2)}</td><td class="mono">${nf(p.sd, 2)}</td><td class="mono">${nf(p.median, 1)}</td>${p.dist.map(d => `<td class="mono">${d}</td>`).join('')}<td class="mono">${t.bil ? p.asymN : '—'}</td></tr>`; }).join('')}</tbody></table></div>

      <h2>3. Lateralidad de las asimetrías</h2>
      <div class="tblwrap"><table class="tbl"><thead><tr><th>Patrón</th><th>Atletas con asimetría</th><th>Lado derecho limitante</th><th>Lado izquierdo limitante</th><th>Test del signo (p)</th></tr></thead><tbody>${lat.map(l => `<tr><td>${esc(F.TMAP[l.k].n)}</td><td class="mono">${l.n}</td><td class="mono">${l.weakR}</td><td class="mono">${l.weakL}</td><td class="mono ${l.p < 0.05 && l.n >= 4 ? 'sig' : ''}">${l.n ? fp(l.p) : '—'}</td></tr>`).join('')}</tbody></table></div>
      <p class="small muted" style="margin-top:6px">H0: el lado limitante es D o I con igual probabilidad (binomial exacto bilateral). Con pocas asimetrías la potencia es baja.</p>

      <h2>4. Mapa de calor atleta × patrón</h2>
      <div class="tblwrap"><table class="tbl heat"><thead><tr><th>Atleta</th><th>Estilo</th>${F.TESTS.map(t => `<th>${SHORT[t.k]}</th>`).join('')}<th>Total</th><th>IPI</th></tr></thead><tbody>${sums.slice().sort((a, b) => a.a.num - b.a.num).map(x => `<tr><td><b>${esc(x.a.id)}</b></td><td class="small">${esc(F.strokeLabel(x.a))}</td>${F.TESTS.map(t => `<td>${APP.cell(x.s, t.k)}</td>`).join('')}<td><b>${x.s.total ?? '—'}</b></td><td class="mono">${x.s.ipi}</td></tr>`).join('')}</tbody></table></div>

      <h2>5. Dolor y derivaciones</h2>
      ${pain.length ? `<div class="alert red"><div class="ic">▲</div><div>Manual FMS: puntuación 0 por dolor → no entrenar el patrón y derivar a un profesional sanitario. Se propone seguimiento conjunto y reevaluación tras valoración.</div></div><div class="tblwrap" style="margin-top:10px"><table class="tbl"><thead><tr><th>Atleta</th><th>Estilo</th><th>Hallazgos con dolor</th><th>Zona(s)</th></tr></thead><tbody>${pain.map(x => `<tr><td><b>${esc(x.a.id)}</b></td><td class="small">${esc(F.strokeLabel(x.a))}</td><td class="small">${x.s.pains.map(p => esc((F.TMAP[p.test] ? F.TMAP[p.test].n : C.CLEARING_INFO[p.test].n) + (p.side ? ' (' + (p.side === 'R' ? 'D' : 'I') + ')' : '') + (p.via === 'descarte' ? ' [descarte]' : ''))).join('; ')}</td><td class="small">${esc([...new Set(x.s.pains.map(p => (C.PAIN_PROTOCOL[p.test] || {}).zone).filter(Boolean))].join(', '))}</td></tr>`).join('')}</tbody></table></div>` : '<p>Ningún atleta con dolor.</p>'}

      <h2>6. Estilo de nado y antropometría</h2>
      <div class="grid g2"><div class="card chart-wrap"><h4>FMS total medio por especialidad principal</h4><div class="chart short"><canvas id="r5"></canvas></div></div>
      <div class="card chart-wrap"><h4>Altura vs FMS total · recta de regresión</h4><div class="chart short"><canvas id="r6"></canvas></div><div id="r6eq" class="small" style="margin-top:6px"></div></div></div>
      <div class="tblwrap" style="margin-top:12px"><table class="tbl"><thead><tr><th>Especialidad</th><th>n</th><th>FMS medio</th><th>Asimetrías (media)</th><th>IPI medio</th><th>Con dolor</th></tr></thead><tbody>${byStroke.map(g => `<tr><td>${esc(g.name)}</td><td class="mono">${g.n}</td><td class="mono">${nf(g.total, 1)}</td><td class="mono">${nf(g.asym, 1)}</td><td class="mono">${nf(g.ipi, 0)}</td><td class="mono">${g.pain}</td></tr>`).join('')}</tbody></table></div>
      <p class="small muted" style="margin-top:6px">Especialidad = primer estilo listado en el Excel (atletas con varios estilos se asignan al principal). Grupos de 1–4 atletas: solo descriptivo.</p>

      <h2>7. Correlaciones y ecuaciones de la recta</h2>
      <p class="small muted">Se usa ρ de Spearman (adecuado para puntuaciones ordinales 0–3) con p bilateral aproximado por t; la recta es de mínimos cuadrados (OLS) sobre los valores brutos. Se evalúan ${co.m} pares no triviales (n ≥ 8).</p>
      ${corrHeat(co)}
      <h3 style="margin:18px 0 8px">Pares significativos (p &lt; 0,05)</h3>
      ${sig.length ? `<div class="tblwrap"><table class="tbl"><thead><tr><th>Variable X</th><th>Variable Y</th><th>n</th><th>ρ</th><th>p</th><th>R²</th><th>Ecuación (OLS)</th><th></th></tr></thead><tbody>${sig.map(o => `<tr><td>${esc(nm(o.a))}</td><td>${esc(nm(o.b))}</td><td class="mono">${o.n}</td><td class="mono"><b>${nf(o.rho, 2)}</b></td><td class="mono sig">${fp(o.p)}</td><td class="mono">${nf(o.r2, 2)}</td><td><span class="eq">${esc(eq(o))}</span></td><td>${o.bonf ? '<span class="pill green">★ Bonferroni</span>' : '<span class="pill amber">exploratorio</span>'}</td></tr>`).join('')}</tbody></table></div>` : '<p>Sin pares significativos con los datos actuales.</p>'}
      <h3 style="margin:18px 0 8px">Explorador interactivo</h3>
      <div class="toolbar"><select id="x-var" style="width:auto">${F.VARS.map(v => `<option value="${v.k}">${esc(v.n)}</option>`).join('')}</select><span>→</span><select id="y-var" style="width:auto">${F.VARS.map(v => `<option value="${v.k}">${esc(v.n)}</option>`).join('')}</select></div>
      <div class="grid g2"><div class="card chart-wrap"><div class="chart"><canvas id="r7"></canvas></div></div><div class="card" id="r7txt"></div></div>

      <h2>8. Prioridades de intervención</h2>
      <div class="tblwrap"><table class="tbl"><thead><tr><th>#</th><th>Atleta</th><th>Estilo</th><th>IPI</th><th>Total</th><th>Eslabón débil (algoritmo FMS)</th><th>Primera acción propuesta</th></tr></thead><tbody>${top.map((x, i) => { const r = R.buildRoutine(x.a, x.sess, x.s); const first = r.referrals.length ? 'Derivación sanitaria + proteger el patrón doloroso' : (r.blocks[0] && r.blocks[0].items[0] ? C.EXMAP[r.blocks[0].items[0].ex].n : '—'); return `<tr><td class="mono">${i + 1}</td><td><b>${esc(x.a.id)}</b></td><td class="small">${esc(F.strokeLabel(x.a))}</td><td class="mono"><b>${x.s.ipi}</b></td><td class="mono">${x.s.total ?? '—'}</td><td>${x.s.weakLink ? esc(F.TMAP[x.s.weakLink].n) : '—'}</td><td class="small">${esc(first)}</td></tr>`; }).join('')}</tbody></table></div>

      <h2>9. Seguimiento y reevaluación</h2>
      ${retest.length ? `<div class="grid g2"><div class="card chart-wrap"><h4>Cambio medio por patrón (última − primera evaluación)</h4><div class="chart short"><canvas id="r8"></canvas></div></div><div class="card" id="r8txt"></div></div>` : '<div class="alert blue"><div class="ic">⟳</div><div>Aún no hay reevaluaciones. Tras el test de mitad/final de temporada (pestaña <b>FMS / reevaluación</b> de cada atleta) aparecerán aquí los cambios por patrón, el número de atletas que mejoran y el radar comparativo.</div></div>'}

      <h2>10. Metodología, límites y referencias</h2>
      <ul style="padding-left:18px;line-height:1.7"><li><b>Puntuación.</b> Final = lado más bajo; total = suma de 7 finales (0–21). Dolor = 0 (manual FMS v3.0). Descartes de tobillo y hombro: (+) = dolor; extensión y flexión: en esta hoja (+) = sin dolor (convención del evaluador).</li>
      <li><b>Algoritmo del eslabón débil.</b> Orden: elevación activa de pierna recta → movilidad de hombro → estabilidad rotatoria → flexión con estabilidad de tronco → zancada → paso de valla → sentadilla; se prioriza el primer patrón con 1 o asimetría; los 0 se derivan.</li>
      <li><b>IPI.</b> Penalización por patrón (0→6, 1→4, 2→1), +2 por asimetría (+1 si ≥2 puntos), +3 por descarte positivo y +3 si total ≤14; normalizado a 0–100 (÷40, tope 100). Indicador interno, no validado.</li>
      <li><b>Límites.</b> Muestra pequeña (n = ${ts.n}), datos ordinales, múltiples comparaciones y cribado en una sola sesión: los resultados son exploratorios. El FMS no diagnostica ni predice lesiones individuales; la relación con lesiones en natación no está establecida. Relevancia por estilo y asociaciones lesionales = hipótesis del autor.</li></ul>
      <p class="small muted" style="margin-top:10px"><b>Referencias.</b> Functional Movement Systems. <i>FMS Nivel 1 – Manual v3.0</i>. · Cook G, Burton L, Hoogenboom BJ, Voight M. Functional movement screening: the use of fundamental movements as an assessment of function – Parts 1 and 2. <i>Int J Sports Phys Ther</i> 2014;9(3):396-409 y 9(4):549-563. · Kiesel K, Plisky PJ, Voight ML. Can serious injury in professional football be predicted by a preseason functional movement screen? <i>N Am J Sports Phys Ther</i> 2007;2(3):147-158.</p>
    </div></article>`;

    $('#print', host).onclick = () => window.print();
    APP.destroyCharts();
    const mean = Object.fromEntries(F.TESTS.map(t => [t.k, ts.perTest[t.k].mean]));
    const drawRadar = extra => { const prev = APP.charts.find(c => c.canvas.id === 'r1'); if (prev) { prev.destroy(); APP.charts = APP.charts.filter(c => c !== prev); }
      const cols = [TL.vio, TL.ret, TL.ath]; const ser = [{ label: 'Media del equipo', data: mean, color: TL.team }, { label: 'Mínimo funcional (2)', data: Object.fromEntries(F.TESTS.map(t => [t.k, 2])), color: TL.a, dash: [4, 4], fill: false }];
      extra.forEach((id, i) => { const a = APP.athlete(id); ser.push({ label: id, data: F.summarize(F.lastSession(a)).finals, color: cols[i % 3], fill: false }); }); APP.radar('r1', ser, TL); };
    const sel = []; drawRadar(sel);
    $('#r-ath', host).onchange = e => { const v = e.target.value; if (v && !sel.includes(v)) { sel.push(v); if (sel.length > 3) sel.shift(); } e.target.value = ''; drawRadar(sel); };
    APP.barsGeneric('r2', { labels: F.TESTS.map(t => SHORT[t.k]), stacked: true, sets: [0, 1, 2, 3].map(sc => ({ label: 'Puntuación ' + sc, data: F.TESTS.map(t => ts.perTest[t.k].dist[sc]), color: [TL.r, TL.a, TL.team, TL.g][sc] })) }, TL);
    APP.barsGeneric('r3', { labels: F.TESTS.map(t => SHORT[t.k]), sets: [{ label: 'Asimetría D/I', data: F.TESTS.map(t => t.bil ? ts.perTest[t.k].asymN : 0), color: TL.a }, { label: 'Dolor (0)', data: F.TESTS.map(t => ts.perTest[t.k].painN), color: TL.r }, { label: 'Puntuación 1', data: F.TESTS.map(t => ts.perTest[t.k].lowN), color: TL.vio }] }, TL);
    const labs = []; for (let i = 6; i <= 18; i++) labs.push(i); APP.barsGeneric('r4', { labels: labs, sets: [{ label: 'Atletas', data: labs.map(l => ts.totals.filter(x => x === l).length), color: TL.ath }], xn: 'FMS total' }, TL);
    const bs = byStroke.filter(g => g.total != null); APP.barsGeneric('r5', { labels: bs.map(g => g.name + ' (n=' + g.n + ')'), sets: [{ label: 'FMS medio', data: bs.map(g => Math.round(g.total * 10) / 10), color: TL.ath }], horizontal: true }, TL);
    const rows = co.rows, hx = [], tx = [], ids = []; ath.forEach((a, i) => { if (F.isNum(rows[i].height) && F.isNum(rows[i].total)) { hx.push(rows[i].height); tx.push(rows[i].total); ids.push(a.id); } });
    const reg = F.correlate(hx, tx); if (reg) { APP.scatter('r6', { x: hx, y: tx, ids, xn: 'Altura (cm)', yn: 'FMS total', reg, jy: 0.12 }, TL); $('#r6eq', host).innerHTML = `<span class="eq">FMS = ${nf(reg.intercept, 2)} ${sgn(reg.slope)}·Altura</span> · ρ = ${nf(reg.rho, 2)} · p = ${fp(reg.p)} · R² = ${nf(reg.r2, 2)} · n = ${reg.n}`; }
    /* explorador */
    const xs = $('#x-var', host), ys = $('#y-var', host); const best = sig[0]; xs.value = best ? best.a : 'height'; ys.value = best ? best.b : 'total';
    const draw = () => { const prev = APP.charts.find(c => c.canvas.id === 'r7'); if (prev) { prev.destroy(); APP.charts = APP.charts.filter(c => c !== prev); }
      const X = rows.map(r => r[xs.value]), Y = rows.map(r => r[ys.value]); const o = F.correlate(X, Y);
      if (!o || xs.value === ys.value) { $('#r7txt', host).innerHTML = '<p class="muted">Datos insuficientes o variables iguales.</p>'; return; }
      const px = [], py = [], pid = []; X.forEach((x, i) => { if (F.isNum(x) && F.isNum(Y[i])) { px.push(x); py.push(Y[i]); pid.push(ath[i].id); } });
      APP.scatter('r7', { x: px, y: py, ids: pid, xn: nm(xs.value), yn: nm(ys.value), reg: o, jx: F.TMAP[xs.value] ? .1 : 0, jy: F.TMAP[ys.value] ? .1 : 0 }, TL);
      $('#r7txt', host).innerHTML = `<h4>${esc(nm(ys.value))} en función de ${esc(nm(xs.value))}</h4><p style="margin:8px 0"><span class="eq">y = ${nf(o.intercept, 3)} ${sgn(o.slope)}·x</span></p><table class="tbl"><tbody><tr><td>n</td><td class="mono">${o.n}</td></tr><tr><td>ρ de Spearman</td><td class="mono"><b>${nf(o.rho, 3)}</b></td></tr><tr><td>p (Spearman)</td><td class="mono ${o.p < 0.05 ? 'sig' : ''}">${fp(o.p)}</td></tr><tr><td>r de Pearson</td><td class="mono">${nf(o.pearson, 3)} (p ${fp(o.pPearson)})</td></tr><tr><td>R² (OLS)</td><td class="mono">${nf(o.r2, 3)}</td></tr></tbody></table><p class="small muted" style="margin-top:8px">${o.p < 0.05 ? 'Asociación estadísticamente significativa (sin corregir por comparaciones múltiples).' : 'Sin evidencia de asociación con estos datos.'} Correlación no implica causalidad. Los puntos con valores enteros se separan visualmente (jitter) sin alterar el cálculo.</p>`; };
    xs.onchange = ys.onchange = draw; draw();
    /* reevaluación */
    if (retest.length) {
      const d = F.TESTS.map(t => { const dl = retest.map(a => (F.lastSession(a) && F.summarize(F.lastSession(a)).finals[t.k]) - F.summarize(F.firstSession(a)).finals[t.k]).filter(F.isNum); return { t, mean: F.mean(dl), up: dl.filter(x => x > 0).length, dn: dl.filter(x => x < 0).length }; });
      APP.barsGeneric('r8', { labels: d.map(x => SHORT[x.t.k]), sets: [{ label: 'Δ medio', data: d.map(x => Math.round(x.mean * 100) / 100), color: TL.ath }] }, TL);
      const dt = retest.map(a => F.summarize(F.lastSession(a)).total - F.summarize(F.firstSession(a)).total).filter(F.isNum);
      $('#r8txt', host).innerHTML = `<h4>Cambio del FMS total</h4><p>Media Δ = <b>${nf(F.mean(dt), 2)}</b> puntos (n = ${retest.length}); mejoran ${dt.filter(x => x > 0).length}, empeoran ${dt.filter(x => x < 0).length}.</p><table class="tbl" style="margin-top:8px"><thead><tr><th>Patrón</th><th>↑</th><th>↓</th></tr></thead><tbody>${d.map(x => `<tr><td>${esc(x.t.n)}</td><td class="mono">${x.up}</td><td class="mono">${x.dn}</td></tr>`).join('')}</tbody></table>`;
    }
  }

  /* =========================================================
     CALIDAD DE DATOS
     ========================================================= */
  function quality(host) {
    const ath = APP.athletes(); let n = 0;
    const rows = ath.map(a => { const s = a.sessions.length ? F.summarize(a.sessions[0]) : null; const issues = []; if (!a.sex) issues.push('Sexo sin registrar (afecta al criterio de la flexión de brazos).'); if (!a.hand) issues.push('Longitud de mano sin registrar (necesaria para validar Movilidad del hombro).'); if (!a.height) issues.push('Altura sin registrar.'); if (s) s.flags.forEach(f => issues.push(f)); n += issues.length; return { a, issues }; });
    host.innerHTML = `<div class="alert blue"><div class="ic">ⓘ</div><div><b>Revisión automática de la hoja original.</b> Se detectan incoherencias con el manual FMS y celdas sin registrar. Corrígelas en la pestaña <i>FMS / reevaluación</i> de cada atleta.</div></div>
      <div class="tblwrap" style="margin-top:14px"><table class="tbl"><thead><tr><th>Atleta</th><th>Evaluaciones</th><th>Incidencias</th></tr></thead><tbody>${rows.map(r => `<tr class="click" data-id="${r.a.id}"><td><b>${esc(r.a.id)}</b></td><td>${r.a.sessions.length}</td><td>${r.issues.length ? '<ul style="padding-left:16px">' + r.issues.map(i => `<li class="small">${esc(i)}</li>`).join('') + '</ul>' : '<span class="pill green">Sin incidencias</span>'}</td></tr>`).join('')}</tbody></table></div>
      <p class="small dim" style="margin-top:10px">Total de incidencias: ${n}. Nota: en el Excel original los totales de SW_01, SW_11 y SW_12 no coinciden con la suma de sus puntuaciones por patrón; la app usa siempre la suma calculada con la regla FMS (lado más bajo).</p>`;
    $$('tr.click', host).forEach(r => r.onclick = () => APP.go({ name: 'athlete', id: r.dataset.id, tab: 'fms' }));
  }

  /* =========================================================
     DATOS: exportar / importar
     ========================================================= */
  const download = (name, text, type) => { const b = new Blob([text], { type }); const u = URL.createObjectURL(b); const l = document.createElement('a'); l.href = u; l.download = name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 500); };
  function csvRows() {
    const head = ['athlete_id', 'evaluacion', 'fecha', 'estilo', 'altura_cm', 'sexo', 'mano_cm'];
    F.TESTS.forEach(t => { if (t.bil) head.push(t.k + '_R', t.k + '_L', t.k + '_final'); else head.push(t.k + '_final'); });
    head.push('total', 'n_asimetrias', 'n_dolor', 'ipi'); const out = [head];
    APP.athletes().forEach(a => a.sessions.forEach(s => { const m = F.summarize(s); const r = [a.id, s.label, s.date || '', a.stroke || '', a.height ?? '', a.sex || '', a.hand ?? '']; F.TESTS.forEach(t => { if (t.bil) r.push(s.scores[t.k].R ?? '', s.scores[t.k].L ?? '', m.finals[t.k] ?? ''); else r.push(m.finals[t.k] ?? ''); }); r.push(m.total ?? '', m.nAsym, m.pains.length, m.ipi ?? ''); out.push(r); }));
    return out.map(r => r.map(v => /[",;\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : v).join(',')).join('\n');
  }
  function dataView(host) {
    const edits = Object.keys(APP.S.edits.athletes).length;
    host.innerHTML = `<div class="grid g2"><div class="card"><h3>Exportar</h3><p class="muted">Descarga los datos actuales (datos base + ediciones locales).</p><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px"><button class="btn pri" id="xj">⬇ JSON completo</button><button class="btn" id="xc">⬇ CSV para pandas</button></div>
      <p class="small dim" style="margin-top:10px">El CSV contiene una fila por atleta y evaluación (puntuaciones D/I, finales, total, asimetrías, dolor e IPI), listo para <code>pandas.read_csv()</code>.</p></div>
      <div class="card"><h3>Importar</h3><p class="muted">Carga un JSON exportado previamente (sustituye las ediciones locales de los atletas incluidos).</p><input type="file" id="imp" accept=".json" style="margin-top:12px"></div>
      <div class="card"><h3>Publicar cambios a los atletas</h3><ol style="padding-left:18px;line-height:1.7"><li>Exporta el <b>JSON completo</b>.</li><li>Guárdalo como <code>data.json</code> junto a tu <code>credenciales.csv</code> (nunca en GitHub).</li><li>Ejecuta <code>python tools/build_vault.py --data data.json --credentials credenciales.csv --out js/vault.js</code>.</li><li>Sube a GitHub el nuevo <code>js/vault.js</code>.</li></ol><p class="small dim">Las ediciones se guardan en este navegador; los atletas solo ven lo que esté en el vault cifrado publicado.</p></div>
      <div class="card"><h3>Ediciones locales</h3><p>${edits ? edits + ' atleta(s) con ediciones sin publicar.' : 'Sin ediciones locales.'}</p><button class="btn danger" id="reset" style="margin-top:10px">Descartar ediciones locales</button></div></div>`;
    $('#xj', host).onclick = () => download('uclm_fms_datos.json', JSON.stringify({ meta: { ...APP.S.session.meta, exported: new Date().toISOString() }, athletes: APP.athletes() }, null, 1), 'application/json');
    $('#xc', host).onclick = () => download('uclm_fms_features.csv', '﻿' + csvRows(), 'text/csv;charset=utf-8');
    $('#imp', host).onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(r.result); if (!Array.isArray(d.athletes)) throw 0; d.athletes.forEach(a => { if (APP.athlete(a.id)) APP.S.edits.athletes[a.id] = a; }); APP.saveEdits(); APP.toast('Importado'); APP.render(); } catch (x) { APP.toast('Archivo no válido.'); } }; r.readAsText(f); };
    $('#reset', host).onclick = () => { if (!edits || !confirm('¿Descartar todas las ediciones locales?')) return; APP.S.edits = { athletes: {} }; APP.saveEdits(); APP.render(); };
  }

  APP.coachViews = { panel, athletes: athletesList, report, quality, data: dataView, analyse, findings };
})(window);

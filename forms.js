/* =========================================================
   forms.js — pestañas editables (solo entrenador)
   FMS/reevaluación · Lactato · Competición · CMJ y métricas · Seguimiento
   ========================================================= */
(function (root) {
  'use strict';
  const F = root.FMS, C = root.CONTENT, APP = root.APP;
  const { esc, $, $$, nf, SHORT, fmtDate, uid, today } = APP;
  const T = () => APP.TH.dark;

  /* ---------- tiempos ---------- */
  const parseTime = s => { s = String(s == null ? '' : s).trim().replace(',', '.'); if (!s) return null; const m = /^(?:(\d+):)?(\d+(?:\.\d+)?)$/.exec(s); if (!m) return null; return (m[1] ? +m[1] * 60 : 0) + parseFloat(m[2]); };
  const fmtTime = sec => { if (sec == null || isNaN(sec)) return '—'; const m = Math.floor(sec / 60), s = sec - m * 60; return (m ? m + ':' + (s < 10 ? '0' : '') : '') + s.toFixed(2); };
  APP.parseTime = parseTime; APP.fmtTime = fmtTime;
  const num = v => { v = String(v == null ? '' : v).trim().replace(',', '.'); return v === '' || isNaN(+v) ? null : +v; };
  const byDate = (x, y) => x.date > y.date ? 1 : x.date < y.date ? -1 : 0;
  const del = (id, key, rid) => { if (!confirm('¿Eliminar este registro?')) return; APP.update(id, a => { a[key] = (a[key] || []).filter(r => r.id !== rid); }); APP.render(); };

  const field = (lbl, inner) => `<div><label>${lbl}</label>${inner}</div>`;
  const sel = (id, opts, v) => `<select id="${id}">${opts.map(o => { const [val, tx] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}" ${val === v ? 'selected' : ''}>${esc(tx)}</option>`; }).join('')}</select>`;
  const ZONE_OPTS = [['', 'Sin dolor'], ...Object.keys(C.ZONES).map(z => [C.ZONES[z].n, C.ZONES[z].n]), ['Otra', 'Otra zona']];
  const STROKES = [...Object.values(F.STROKE_ES), 'Otro'];
  const EVENTS = ['50 libre', '100 libre', '200 libre', '400 libre', '800 libre', '1500 libre', '50 espalda', '100 espalda', '200 espalda', '50 braza', '100 braza', '200 braza', '50 mariposa', '100 mariposa', '200 mariposa', '100 estilos', '200 estilos', '400 estilos'];

  /* =========================================================
     FMS / REEVALUACIÓN
     ========================================================= */
  APP.tabs.fms = ctx => {
    const { a, body } = ctx; const S = a.sessions.map(s => F.summarize(s));
    body.innerHTML = `<div class="toolbar"><button class="btn pri" id="newS">➕ Nueva evaluación (reevaluación)</button><span class="muted small">Para el test de mitad o final de temporada. Se conserva la evaluación inicial y el app calcula cambios, radar comparativo y estadística de equipo con la última evaluación.</span></div>
      <div class="tblwrap"><table class="tbl"><thead><tr><th>Evaluación</th><th>Fecha</th><th>Total</th>${F.TESTS.map(t => `<th>${SHORT[t.k]}</th>`).join('')}<th>Dolor</th><th></th></tr></thead><tbody>
      ${a.sessions.map((s, i) => `<tr><td><b>${esc(s.label)}</b></td><td>${fmtDate(s.date)}</td><td><b>${S[i].total == null ? '—' : S[i].total}</b></td>${F.TESTS.map(t => `<td>${APP.cell(S[i], t.k)}</td>`).join('')}<td>${S[i].pains.length ? '<span class="pill red">' + S[i].pains.length + '</span>' : '<span class="pill green">0</span>'}</td>
      <td style="white-space:nowrap"><button class="btn sm" data-ed="${i}">Editar</button> ${a.sessions.length > 1 ? `<button class="btn sm danger" data-rm="${i}">Eliminar</button>` : ''}</td></tr>`).join('')}</tbody></table></div>
      <div class="alert blue" style="margin-top:14px"><div class="ic">ⓘ</div><div>Convención del manual FMS: <b>dolor = 0</b> en el patrón y descarte <b>positivo (+) = dolor</b>. En este editor el dolor se marca de forma explícita (Sí/No) para evitar la inversión de signos que existe en el Excel para los descartes de extensión y flexión.</div></div>`;
    $('#newS', body).onclick = () => fmsEditor(a, null);
    $$('[data-ed]', body).forEach(b => b.onclick = () => fmsEditor(a, +b.dataset.ed));
    $$('[data-rm]', body).forEach(b => b.onclick = () => { if (!confirm('¿Eliminar esta evaluación?')) return; APP.update(a.id, x => { x.sessions.splice(+b.dataset.rm, 1); }); APP.view.si = null; APP.render(); });
  };

  function fmsEditor(a, idx) {
    const src = idx == null ? null : a.sessions[idx];
    const d = src ? APP.clone(src) : { label: a.sessions.length === 1 ? 'Mitad de temporada' : 'Final de temporada', date: today(), scores: {}, clearing: { ankle: {}, shoulder: {}, ext: null, flex: null }, fist: { R: null, L: null }, notes: [] };
    d.fist = d.fist || { R: null, L: null }; d.clearing = d.clearing || { ankle: {}, shoulder: {} }; d.clearing.ankle = d.clearing.ankle || {}; d.clearing.shoulder = d.clearing.shoulder || {};
    F.TESTS.forEach(t => { if (d.scores[t.k] === undefined) d.scores[t.k] = t.bil ? { R: null, L: null } : null; });
    const m = APP.modal(''); const box = m.firstElementChild;
    const segScore = (k, side, v) => `<div class="seg" data-k="${k}" data-s="${side || ''}">${[0, 1, 2, 3].map(n => `<button type="button" data-v="${n}" class="${v === n ? 'on' + (n === 0 ? ' pain' : '') : ''}" title="${n === 0 ? 'Dolor' : ''}">${n}</button>`).join('')}</div>`;
    const segPain = (key, side, v) => `<div class="seg" data-c="${key}" data-s="${side || ''}"><button type="button" data-v="0" class="${v === false ? 'on' : ''}">Sin dolor</button><button type="button" data-v="1" class="${v === true ? 'on pain' : ''}">Dolor</button></div>`;
    const draw = () => {
      const tmp = { scores: d.scores, clearing: d.clearing, notes: [] }, sm = F.summarize(tmp);
      box.innerHTML = `<h2>${idx == null ? 'Nueva evaluación FMS' : 'Editar evaluación'} · ${esc(a.id)}</h2>
        <div class="form" style="margin:12px 0"><div><label>Nombre</label><input id="f-label" value="${esc(d.label)}"></div><div><label>Fecha</label><input id="f-date" type="date" value="${esc(d.date || '')}"></div>
        <div><label>Total calculado</label><div class="kpi" style="padding:6px 12px"><span class="v" style="font-size:28px">${sm.total == null ? '—' : sm.total}</span> <span class="muted">/ 21 · ${sm.pains.length} dolor(es)</span></div></div></div>
        <h4>Puntuación directa (0 = dolor)</h4>
        ${F.TESTS.map(t => { const v = d.scores[t.k]; return `<div class="fmsrow"><div><b>${esc(t.n)}</b><div class="small dim">${esc(t.en)}${t.k === 'tspu' ? ' · criterio distinto según sexo' : ''}</div></div>${t.bil ? `<div><span class="small muted">Derecho</span><br>${segScore(t.k, 'R', v.R)}</div><div><span class="small muted">Izquierdo</span><br>${segScore(t.k, 'L', v.L)}</div>` : `<div>${segScore(t.k, '', v)}</div><div></div>`}</div>`; }).join('')}
        <h4 style="margin-top:16px">Movilidad del hombro · distancia entre puños (opcional)</h4>
        <div class="form"><div><label>Puño D (cm)</label><input id="f-fR" inputmode="decimal" value="${d.fist.R ?? ''}"></div><div><label>Puño I (cm)</label><input id="f-fL" inputmode="decimal" value="${d.fist.L ?? ''}"></div>
        <div class="small muted">Longitud de mano: <b>${a.hand ? nf(a.hand, 1) + ' cm' : 'sin dato'}</b>. &lt;1 mano = 3 · &lt;1,5 manos = 2 · resto = 1.<br><button type="button" class="btn sm" id="calcF" style="margin-top:6px">Calcular puntuación con puños</button></div></div>
        <h4 style="margin-top:16px">Pruebas de descarte (¿hay dolor?)</h4>
        ${[['ankle', 'R'], ['ankle', 'L'], ['shoulder', 'R'], ['shoulder', 'L'], ['ext', ''], ['flex', '']].map(([c, s]) => `<div class="fmsrow"><div>${esc(C.CLEARING_INFO[c].n)}${s ? ' ' + (s === 'R' ? 'derecho' : 'izquierdo') : ''}</div><div>${segPain(c, s, s ? d.clearing[c][s] : d.clearing[c])}</div><div></div></div>`).join('')}
        <div style="margin-top:14px"><label class="small muted">Notas del evaluador</label><textarea id="f-notes" rows="2" placeholder="Compensaciones observadas, incidencias…">${esc((d.notes || []).join('\n'))}</textarea></div>
        <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:18px"><button class="btn" id="cancel">Cancelar</button><button class="btn pri" id="save">Guardar evaluación</button></div>`;
      $$('.seg[data-k]', box).forEach(sg => $$('button', sg).forEach(b => b.onclick = () => { const k = sg.dataset.k, s = sg.dataset.s, v = +b.dataset.v; if (s) d.scores[k][s] = v; else d.scores[k] = v; keep(); draw(); }));
      $$('.seg[data-c]', box).forEach(sg => $$('button', sg).forEach(b => b.onclick = () => { const c = sg.dataset.c, s = sg.dataset.s, v = b.dataset.v === '1'; if (s) d.clearing[c][s] = v; else d.clearing[c] = v; keep(); draw(); }));
      $('#calcF', box).onclick = () => { keep(); ['R', 'L'].forEach(s => { const sc = F.fistToScore(d.fist[s], a.hand); if (sc != null && d.scores.sm[s] !== 0) d.scores.sm[s] = sc; }); draw(); };
      $('#cancel', box).onclick = () => m.remove();
      $('#save', box).onclick = () => {
        keep(); const ns = $('#f-notes', box).value.split('\n').map(x => x.trim()).filter(Boolean);
        const rec = { id: src ? src.id : uid(), date: d.date || null, label: d.label || 'Evaluación', scores: d.scores, clearing: d.clearing, fist: d.fist, notes: ns, xlsTotal: src ? src.xlsTotal ?? null : null };
        /* dolor marcado en un descarte → el manual exige 0 en el patrón asociado */
        const warn = [];
        ['R', 'L'].forEach(s => { if (rec.clearing.shoulder[s] === true && rec.scores.sm[s] !== 0) warn.push('Descarte de hombro ' + s + ' con dolor: Movilidad del hombro debería ser 0.'); });
        if (rec.clearing.ext === true && rec.scores.tspu !== 0) warn.push('Descarte de extensión con dolor: la flexión de brazos debería ser 0.');
        if (rec.clearing.flex === true && !(rec.scores.rs.R === 0 || rec.scores.rs.L === 0)) warn.push('Descarte de flexión con dolor: la estabilidad rotatoria debería ser 0.');
        if (warn.length && !confirm('Incoherencias con el manual FMS:\n\n' + warn.join('\n') + '\n\n¿Guardar igualmente?')) return;
        APP.update(a.id, x => { if (idx == null) x.sessions.push(rec); else x.sessions[idx] = rec; });
        APP.view.si = null; m.remove(); APP.toast('Evaluación guardada'); APP.render();
      };
    };
    const keep = () => { const l = $('#f-label', box); if (l) { d.label = l.value; d.date = $('#f-date', box).value; d.fist.R = num($('#f-fR', box).value); d.fist.L = num($('#f-fL', box).value); d.notes = $('#f-notes', box).value.split('\n'); } };
    draw();
  }

  /* =========================================================
     LACTATO
     ========================================================= */
  APP.tabs.lactato = ctx => {
    const { a, body } = ctx; const L = a.lactate.slice().sort(byDate);
    body.innerHTML = `<div class="card"><h3>Nueva medición de lactato</h3><div class="form">
      ${field('Fecha', `<input id="l-date" type="date" value="${today()}">`)}${field('Tipo de prueba', sel('l-type', ['Test escalonado', 'Serie', 'Recuperación', 'Competición', 'Otro']))}${field('Estilo', sel('l-stroke', STROKES, F.STROKE_ES[F.strokes(a)[0]]))}
      ${field('Distancia (m)', '<input id="l-dist" inputmode="numeric" placeholder="200">')}${field('Tiempo (m:ss.cc)', '<input id="l-time" placeholder="2:15.30">')}${field('Lactato (mmol/L)', '<input id="l-la" inputmode="decimal" placeholder="4,2">')}
      ${field('FC (lpm)', '<input id="l-hr" inputmode="numeric">')}${field('RPE (1–10)', '<input id="l-rpe" inputmode="numeric">')}${field('Notas', '<input id="l-note" placeholder="Nº de repetición, minuto post-esfuerzo…">')}
      <div><button class="btn pri" id="l-add">Añadir</button></div></div><p class="small dim" style="margin-top:8px">La velocidad (m/s) se calcula automáticamente. Un test escalonado (varias series a ritmo creciente el mismo día) permite estimar la velocidad a 4 mmol/L (OBLA).</p></div>
      <div class="grid g2" style="margin-top:16px"><div class="card chart-wrap"><h4>Curva lactato–velocidad</h4><div class="row" style="margin-bottom:8px"><select id="l-day" style="width:auto"></select></div><div class="chart short"><canvas id="lh1"></canvas></div><div id="l-obla" class="small muted" style="margin-top:8px"></div></div>
      <div class="card chart-wrap"><h4>Evolución del lactato</h4><div class="chart short"><canvas id="lh2"></canvas></div></div></div>
      <div class="tblwrap" style="margin-top:16px"><table class="tbl"><thead><tr><th>Fecha</th><th>Tipo</th><th>Estilo</th><th>Dist.</th><th>Tiempo</th><th>m/s</th><th>Lactato</th><th>FC</th><th>RPE</th><th>Notas</th><th></th></tr></thead><tbody>
      ${L.length ? L.map(r => `<tr><td>${fmtDate(r.date)}</td><td>${esc(r.type)}</td><td>${esc(r.stroke)}</td><td>${r.dist ?? '—'}</td><td>${fmtTime(r.seconds)}</td><td>${r.v ? nf(r.v, 2) : '—'}</td><td><b>${nf(r.la, 1)}</b></td><td>${r.hr ?? '—'}</td><td>${r.rpe ?? '—'}</td><td class="small muted">${esc(r.note || '')}</td><td><button class="btn sm danger" data-del="${r.id}">✕</button></td></tr>`).join('') : '<tr><td colspan="11" class="muted" style="padding:18px">Sin mediciones todavía.</td></tr>'}</tbody></table></div>`;
    $('#l-add', body).onclick = () => {
      const sec = parseTime($('#l-time', body).value), dist = num($('#l-dist', body).value), la = num($('#l-la', body).value);
      if (la == null) return APP.toast('Introduce el lactato (mmol/L).');
      const rec = { id: uid(), date: $('#l-date', body).value || today(), type: $('#l-type', body).value, stroke: $('#l-stroke', body).value, dist, seconds: sec, v: dist && sec ? dist / sec : null, la, hr: num($('#l-hr', body).value), rpe: num($('#l-rpe', body).value), note: $('#l-note', body).value };
      APP.update(a.id, x => { x.lactate.push(rec); }); APP.render();
    };
    $$('[data-del]', body).forEach(b => b.onclick = () => del(a.id, 'lactate', b.dataset.del));
    const days = [...new Set(L.filter(r => r.v && r.type === 'Test escalonado').map(r => r.date))];
    const daySel = $('#l-day', body); daySel.innerHTML = days.length ? days.map(d => `<option value="${d}">${fmtDate(d)}</option>`).join('') : '<option>Sin test escalonado</option>';
    const drawCurve = () => {
      const pts = L.filter(r => r.v && r.type === 'Test escalonado' && r.date === daySel.value).sort((x, y) => x.v - y.v); if (!pts.length) { $('#l-obla', body).textContent = 'Registra al menos 3 series de un test escalonado para ver la curva.'; return; }
      let obla = null; for (let i = 1; i < pts.length; i++) { if (pts[i - 1].la < 4 && pts[i].la >= 4) { const f = (4 - pts[i - 1].la) / (pts[i].la - pts[i - 1].la); obla = pts[i - 1].v + f * (pts[i].v - pts[i - 1].v); } }
      const th = T(); const ch = APP.mk('lh1', { type: 'scatter', data: { datasets: [{ type: 'line', label: 'Lactato', data: pts.map(p => ({ x: p.v, y: p.la })), borderColor: th.ath, backgroundColor: th.ath, tension: .3, pointRadius: 6, borderWidth: 2.5 }, { type: 'line', label: 'OBLA (4 mmol/L)', data: [{ x: pts[0].v, y: 4 }, { x: pts[pts.length - 1].v, y: 4 }], borderColor: th.a, borderDash: [6, 4], pointRadius: 0, borderWidth: 1.5 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: th.mut, usePointStyle: true } } }, scales: { x: { type: 'linear', title: { display: true, text: 'Velocidad (m/s)', color: th.mut }, ticks: { color: th.mut }, grid: { color: th.grid } }, y: { title: { display: true, text: 'mmol/L', color: th.mut }, ticks: { color: th.mut }, grid: { color: th.grid }, beginAtZero: true } } } });
      $('#l-obla', body).innerHTML = obla ? `Velocidad estimada a 4 mmol/L (interpolación lineal): <b>${nf(obla, 2)} m/s</b> · ritmo ≈ <b>${fmtTime(100 / obla)}</b> /100 m.` : 'La curva no cruza 4 mmol/L en este test: no se puede interpolar la OBLA.';
    };
    daySel.onchange = () => { APP.destroyCharts(); drawCurve(); APP.line('lh2', { labels: L.map(r => fmtDate(r.date)), yn: 'mmol/L', sets: [{ label: 'Lactato', data: L.map(r => r.la) }] }, T()); };
    drawCurve(); if (L.length) APP.line('lh2', { labels: L.map(r => fmtDate(r.date)), yn: 'mmol/L', sets: [{ label: 'Lactato', data: L.map(r => r.la) }] }, T());
  };

  /* =========================================================
     COMPETICIÓN
     ========================================================= */
  APP.tabs.competicion = ctx => {
    const { a, body } = ctx; const Cm = a.competitions.slice().sort(byDate);
    const pb = {}; Cm.forEach(c => { if (c.seconds != null && (pb[c.event] == null || c.seconds < pb[c.event])) pb[c.event] = c.seconds; });
    const evs = [...new Set(Cm.map(c => c.event).filter(Boolean))];
    body.innerHTML = `<div class="card"><h3>Nueva competición</h3><div class="form">
      ${field('Fecha', `<input id="c-date" type="date" value="${today()}">`)}${field('Competición', '<input id="c-name" placeholder="Campeonato…">')}${field('Lugar', '<input id="c-place" placeholder="Ciudad / piscina">')}
      ${field('Piscina', sel('c-pool', ['25 m', '50 m']))}${field('Prueba', `<input id="c-event" list="evlist" placeholder="100 espalda"><datalist id="evlist">${EVENTS.map(e => `<option value="${e}">`).join('')}</datalist>`)}${field('Tiempo (m:ss.cc)', '<input id="c-time" placeholder="1:02.45">')}
      ${field('Posición', '<input id="c-pos" inputmode="numeric">')}${field('Dolor EVA (0–10)', '<input id="c-pain" inputmode="numeric" placeholder="0">')}${field('Zona del dolor', sel('c-zone', ZONE_OPTS))}
      ${field('Notas', '<input id="c-note">')}<div><button class="btn pri" id="c-add">Añadir</button></div></div></div>
      <div class="grid g2" style="margin-top:16px"><div class="card chart-wrap"><h4>Evolución de tiempos por prueba</h4><div class="chart short"><canvas id="ch1"></canvas></div></div><div class="card chart-wrap"><h4>Dolor percibido por competición (EVA)</h4><div class="chart short"><canvas id="ch2"></canvas></div></div></div>
      ${Object.keys(pb).length ? '<div class="card" style="margin-top:16px"><h4>Mejores marcas (PB)</h4><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">' + Object.keys(pb).map(e => `<span class="chip">${esc(e)} <b>${fmtTime(pb[e])}</b></span>`).join('') + '</div></div>' : ''}
      <div class="tblwrap" style="margin-top:16px"><table class="tbl"><thead><tr><th>Fecha</th><th>Competición</th><th>Lugar</th><th>Piscina</th><th>Prueba</th><th>Tiempo</th><th>Pos.</th><th>Dolor</th><th>Zona</th><th>Notas</th><th></th></tr></thead><tbody>
      ${Cm.length ? Cm.map(c => `<tr><td>${fmtDate(c.date)}</td><td>${esc(c.name)}</td><td>${esc(c.place)}</td><td>${esc(c.pool)}</td><td>${esc(c.event)}</td><td><b>${fmtTime(c.seconds)}</b>${c.seconds != null && c.seconds === pb[c.event] ? ' <span class="pill green">PB</span>' : ''}</td><td>${c.pos ?? '—'}</td><td>${c.pain == null ? '—' : `<span class="pill ${c.pain >= 5 ? 'red' : c.pain >= 2 ? 'amber' : 'green'}">${c.pain}/10</span>`}</td><td class="small">${esc(c.zone || '')}</td><td class="small muted">${esc(c.note || '')}</td><td><button class="btn sm danger" data-del="${c.id}">✕</button></td></tr>`).join('') : '<tr><td colspan="11" class="muted" style="padding:18px">Sin competiciones registradas.</td></tr>'}</tbody></table></div>`;
    $('#c-add', body).onclick = () => {
      const ev = $('#c-event', body).value.trim(); const sec = parseTime($('#c-time', body).value);
      if (!ev || sec == null) return APP.toast('Indica la prueba y el tiempo (p. ej. 1:02.45).');
      const rec = { id: uid(), date: $('#c-date', body).value || today(), name: $('#c-name', body).value, place: $('#c-place', body).value, pool: $('#c-pool', body).value, event: ev, seconds: sec, pos: num($('#c-pos', body).value), pain: num($('#c-pain', body).value), zone: $('#c-zone', body).value, note: $('#c-note', body).value };
      APP.update(a.id, x => { x.competitions.push(rec); }); APP.render();
    };
    $$('[data-del]', body).forEach(b => b.onclick = () => del(a.id, 'competitions', b.dataset.del));
    if (Cm.length) {
      const labels = [...new Set(Cm.map(c => c.date))].sort();
      APP.line('ch1', { labels: labels.map(fmtDate), yn: 'segundos (menor = mejor)', reverse: true, sets: evs.map(e => ({ label: e, data: labels.map(d => { const c = Cm.find(x => x.event === e && x.date === d); return c ? c.seconds : null; }) })) }, T());
      APP.barsGeneric('ch2', { labels: Cm.map(c => fmtDate(c.date) + ' ' + (c.event || '')), sets: [{ label: 'EVA', data: Cm.map(c => c.pain) }], colors: [T().r] }, T());
    }
  };

  /* =========================================================
     CMJ Y MÉTRICAS
     ========================================================= */
  const METRICS = [['Masa corporal', 'kg'], ['% grasa corporal', '%'], ['Fuerza de prensión', 'kg'], ['Potencia pico (salto)', 'W'], ['RSI-mod', 'm/s'], ['Dominadas máx.', 'rep'], ['Sentadilla 1RM', 'kg'], ['Press banca 1RM', 'kg'], ['Rotación externa isométrica', 'N'], ['Dorsiflexión de tobillo (WBLT)', 'cm'], ['Otra', '']];
  APP.tabs.cmj = ctx => {
    const { a, body } = ctx; const J = a.cmj.slice().sort(byDate), M = (a.metrics || []).slice().sort(byDate);
    body.innerHTML = `<div class="card"><h3>Saltos · CMJ / SJ</h3><div class="form">
      ${field('Fecha', `<input id="j-date" type="date" value="${today()}">`)}${field('CMJ (cm)', '<input id="j-cmj" inputmode="decimal" placeholder="38,5">')}${field('SJ (cm)', '<input id="j-sj" inputmode="decimal">')}${field('Tiempo de vuelo (ms)', '<input id="j-ft" inputmode="numeric">')}${field('Masa (kg)', '<input id="j-m" inputmode="decimal">')}${field('Notas', '<input id="j-note" placeholder="Plataforma, con/sin brazos…">')}<div><button class="btn pri" id="j-add">Añadir</button></div></div>
      <p class="small dim" style="margin-top:8px">Se calcula el índice de utilización elástica (CMJ/SJ) si se registran ambos saltos.</p></div>
      <div class="grid g2" style="margin-top:16px"><div class="card chart-wrap"><h4>Evolución del CMJ</h4><div class="chart short"><canvas id="cj1"></canvas></div></div><div class="card chart-wrap"><h4>Otras métricas</h4><select id="m-sel" style="width:auto;margin-bottom:8px"></select><div class="chart short"><canvas id="cj2"></canvas></div></div></div>
      <div class="tblwrap" style="margin-top:16px"><table class="tbl"><thead><tr><th>Fecha</th><th>CMJ</th><th>SJ</th><th>CMJ/SJ</th><th>Vuelo</th><th>Masa</th><th>Notas</th><th></th></tr></thead><tbody>${J.length ? J.map(r => `<tr><td>${fmtDate(r.date)}</td><td><b>${r.cmj == null ? '—' : nf(r.cmj, 1)}</b></td><td>${r.sj == null ? '—' : nf(r.sj, 1)}</td><td>${r.cmj && r.sj ? nf(r.cmj / r.sj, 2) : '—'}</td><td>${r.ft ?? '—'}</td><td>${r.mass == null ? '—' : nf(r.mass, 1)}</td><td class="small muted">${esc(r.note || '')}</td><td><button class="btn sm danger" data-del="${r.id}">✕</button></td></tr>`).join('') : '<tr><td colspan="8" class="muted" style="padding:18px">Sin saltos registrados.</td></tr>'}</tbody></table></div>
      <div class="card" style="margin-top:16px"><h3>Otras mediciones</h3><div class="form">${field('Fecha', `<input id="m-date" type="date" value="${today()}">`)}${field('Métrica', sel('m-name', METRICS.map(m => m[0])))}${field('Nombre (si "Otra")', '<input id="m-custom">')}${field('Valor', '<input id="m-val" inputmode="decimal">')}${field('Unidad', '<input id="m-unit" placeholder="kg">')}${field('Notas', '<input id="m-note">')}<div><button class="btn pri" id="m-add">Añadir</button></div></div>
      <div class="tblwrap" style="margin-top:12px"><table class="tbl"><thead><tr><th>Fecha</th><th>Métrica</th><th>Valor</th><th>Notas</th><th></th></tr></thead><tbody>${M.length ? M.map(r => `<tr><td>${fmtDate(r.date)}</td><td>${esc(r.name)}</td><td><b>${nf(r.value, 1)}</b> ${esc(r.unit || '')}</td><td class="small muted">${esc(r.note || '')}</td><td><button class="btn sm danger" data-delm="${r.id}">✕</button></td></tr>`).join('') : '<tr><td colspan="5" class="muted" style="padding:14px">Sin mediciones.</td></tr>'}</tbody></table></div></div>`;
    $('#j-add', body).onclick = () => {
      const cmj = num($('#j-cmj', body).value), sj = num($('#j-sj', body).value); if (cmj == null && sj == null) return APP.toast('Introduce CMJ o SJ.');
      APP.update(a.id, x => { x.cmj.push({ id: uid(), date: $('#j-date', body).value || today(), cmj, sj, ft: num($('#j-ft', body).value), mass: num($('#j-m', body).value), note: $('#j-note', body).value }); }); APP.render();
    };
    const mn = $('#m-name', body), unit = $('#m-unit', body); const setU = () => { const m = METRICS.find(x => x[0] === mn.value); unit.value = m ? m[1] : ''; }; mn.onchange = setU; setU();
    $('#m-add', body).onclick = () => {
      const name = mn.value === 'Otra' ? ($('#m-custom', body).value.trim() || 'Otra') : mn.value, v = num($('#m-val', body).value); if (v == null) return APP.toast('Introduce el valor.');
      APP.update(a.id, x => { x.metrics = x.metrics || []; x.metrics.push({ id: uid(), date: $('#m-date', body).value || today(), name, value: v, unit: unit.value, note: $('#m-note', body).value }); }); APP.render();
    };
    $$('[data-del]', body).forEach(b => b.onclick = () => del(a.id, 'cmj', b.dataset.del)); $$('[data-delm]', body).forEach(b => b.onclick = () => del(a.id, 'metrics', b.dataset.delm));
    if (J.length) APP.line('cj1', { labels: J.map(r => fmtDate(r.date)), yn: 'cm', sets: [{ label: 'CMJ', data: J.map(r => r.cmj) }, { label: 'SJ', data: J.map(r => r.sj) }] }, T());
    const names = [...new Set(M.map(r => r.name))], ms = $('#m-sel', body); ms.innerHTML = names.length ? names.map(n => `<option>${esc(n)}</option>`).join('') : '<option>—</option>';
    const drawM = () => { const rows = M.filter(r => r.name === ms.value); if (!rows.length) return; APP.destroyCharts(); if (J.length) APP.line('cj1', { labels: J.map(r => fmtDate(r.date)), yn: 'cm', sets: [{ label: 'CMJ', data: J.map(r => r.cmj) }, { label: 'SJ', data: J.map(r => r.sj) }] }, T()); APP.line('cj2', { labels: rows.map(r => fmtDate(r.date)), yn: rows[0].unit, sets: [{ label: ms.value, data: rows.map(r => r.value) }] }, T()); };
    ms.onchange = drawM; if (names.length) drawM();
  };

  /* =========================================================
     SEGUIMIENTO: notas, adherencia, molestias
     ========================================================= */
  APP.tabs.seg = ctx => {
    const { a, body } = ctx; const AD = (Array.isArray(a.adherence) ? a.adherence : []).slice().sort(byDate), PL = (a.painLog || []).slice().sort(byDate);
    body.innerHTML = `<div class="grid g2"><div class="card"><h3>Notas del entrenador</h3><textarea id="s-notes" rows="7" placeholder="Observaciones, decisiones, acuerdos con el atleta…">${esc(a.notes || '')}</textarea><div style="margin-top:10px"><button class="btn pri" id="s-save">Guardar notas</button></div></div>
      <div class="card"><h3>Adherencia a la rutina preventiva</h3><div class="form">${field('Fecha', `<input id="a-date" type="date" value="${today()}">`)}${field('Sesiones hechas', '<input id="a-done" inputmode="numeric">')}${field('Sesiones previstas', '<input id="a-plan" inputmode="numeric" value="3">')}${field('Comentario', '<input id="a-note">')}<div><button class="btn pri" id="a-add">Añadir</button></div></div>
      <div class="chart short" style="margin-top:12px"><canvas id="sg1"></canvas></div></div></div>
      <div class="card" style="margin-top:16px"><h3>Registro de molestias / dolor</h3><div class="form">${field('Fecha', `<input id="p-date" type="date" value="${today()}">`)}${field('Zona', sel('p-zone', ZONE_OPTS.slice(1)))}${field('EVA (0–10)', '<input id="p-eva" inputmode="numeric">')}${field('Contexto', '<input id="p-note" placeholder="Durante series de mariposa, al despertar…">')}<div><button class="btn pri" id="p-add">Añadir</button></div></div>
      <div class="grid g2" style="margin-top:12px"><div class="chart short"><canvas id="sg2"></canvas></div><div class="tblwrap"><table class="tbl"><thead><tr><th>Fecha</th><th>Zona</th><th>EVA</th><th>Contexto</th><th></th></tr></thead><tbody>${PL.length ? PL.map(r => `<tr><td>${fmtDate(r.date)}</td><td>${esc(r.zone)}</td><td><span class="pill ${r.eva >= 5 ? 'red' : r.eva >= 2 ? 'amber' : 'green'}">${r.eva}/10</span></td><td class="small muted">${esc(r.note || '')}</td><td><button class="btn sm danger" data-delp="${r.id}">✕</button></td></tr>`).join('') : '<tr><td colspan="5" class="muted" style="padding:14px">Sin molestias registradas.</td></tr>'}</tbody></table></div></div></div>`;
    $('#s-save', body).onclick = () => { APP.update(a.id, x => { x.notes = $('#s-notes', body).value; }); APP.toast('Notas guardadas'); };
    $('#a-add', body).onclick = () => { const done = num($('#a-done', body).value), plan = num($('#a-plan', body).value); if (done == null || !plan) return APP.toast('Indica sesiones hechas y previstas.'); APP.update(a.id, x => { if (!Array.isArray(x.adherence)) x.adherence = []; x.adherence.push({ id: uid(), date: $('#a-date', body).value || today(), done, plan, note: $('#a-note', body).value }); }); APP.render(); };
    $('#p-add', body).onclick = () => { const eva = num($('#p-eva', body).value); if (eva == null) return APP.toast('Indica la EVA (0–10).'); APP.update(a.id, x => { x.painLog = x.painLog || []; x.painLog.push({ id: uid(), date: $('#p-date', body).value || today(), zone: $('#p-zone', body).value, eva, note: $('#p-note', body).value }); }); APP.render(); };
    $$('[data-delp]', body).forEach(b => b.onclick = () => del(a.id, 'painLog', b.dataset.delp));
    if (AD.length) APP.barsGeneric('sg1', { labels: AD.map(r => fmtDate(r.date)), sets: [{ label: '% adherencia', data: AD.map(r => Math.round(r.done / r.plan * 100)) }], colors: [T().g] }, T());
    if (PL.length) APP.line('sg2', { labels: PL.map(r => fmtDate(r.date)), yn: 'EVA', min: 0, max: 10, sets: [{ label: 'Dolor (EVA)', data: PL.map(r => r.eva), color: T().r }] }, T());
  };
})(window);

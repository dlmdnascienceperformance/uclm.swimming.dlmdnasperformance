/* =========================================================
   athlete.js — vista individual (atleta y entrenador)
   ========================================================= */
(function (root) {
  'use strict';
  const F = root.FMS, C = root.CONTENT, R = root.ROUTINE, APP = root.APP;
  const { esc, $, $$, nf, SHORT, fmtDate } = APP;
  APP.tabs = {};

  const sideN = s => s === 'R' ? 'D' : s === 'L' ? 'I' : '';
  const where = p => { const t = F.TMAP[p.test]; const nm = t ? t.n : (C.CLEARING_INFO[p.test] || {}).n || p.test; return nm + (p.side ? ' (' + sideN(p.side) + ')' : '') + (p.via === 'descarte' ? ' · descarte' : ''); };

  /* ---------- estado local de la rutina (casillas) ---------- */
  const ckKey = id => 'uclm_chk_' + id;
  const getChk = id => { try { return JSON.parse(localStorage.getItem(ckKey(id))) || {}; } catch (e) { return {}; } };
  const setChk = (id, k, v) => { try { const c = getChk(id); if (v) c[k] = 1; else delete c[k]; localStorage.setItem(ckKey(id), JSON.stringify(c)); } catch (e) { /* sin almacenamiento */ } };

  /* ---------- tarjeta de ejercicio ---------- */
  APP.exHtml = (exId, extra, athId, blockId) => {
    const e = C.EXMAP[exId]; if (!e) return '';
    const key = (blockId || 'x') + ':' + exId; const on = athId ? !!getChk(athId)[key] : false;
    return `<div class="ex"><input type="checkbox" class="chk" data-ck="${esc(key)}" ${on ? 'checked' : ''} aria-label="Completado: ${esc(e.n)}">
      <div><div class="cat">${C.CAT[e.cat]}</div><div class="nm">${esc(e.n)}</div><div class="dose">${esc(e.dose)}${extra ? ' · <b>' + esc(extra) + '</b>' : ''}</div>
      <div class="det"><p>${esc(e.how)}</p><p class="small" style="margin-top:6px"><b>Clave:</b> ${esc(e.cue)}</p></div></div>
      <button class="btn sm ghost" data-toggle aria-label="Ver detalle">Detalle</button></div>`;
  };
  APP.bindEx = (host, athId) => {
    $$('.ex [data-toggle]', host).forEach(b => b.onclick = () => b.closest('.ex').classList.toggle('open'));
    $$('.chk', host).forEach(c => c.onchange = () => setChk(athId, c.dataset.ck, c.checked));
  };

  /* ---------- interpretación breve de cada patrón ---------- */
  function interp(k, sum, sc) {
    const lv = sum.level[k], T = C.TEST_INFO[k];
    if (lv === 'pain') return 'Dolor durante el patrón → puntúa 0. Derivar a un profesional sanitario; no cargar este patrón.';
    if (lv === 'low') return T.low;
    if (lv === 'asym') { const ws = R.weakSide(sc, k); return `Asimetría entre lados (${sc[k].R}/${sc[k].L} D/I): el lado ${R.sideName(ws)} es el limitante. Se corrige antes de progresar en carga.`; }
    if (lv === 'opt') return 'Patrón óptimo: sin limitación ni compensación relevante.';
    if (lv === 'ok') return 'Patrón aceptable (2): cumple con compensación leve. Margen de mejora hacia 3.';
    return 'Sin datos.';
  }

  /* =========================================================
     Cabecera + enrutado de pestañas
     ========================================================= */
  APP.renderAthlete = function (host, id) {
    const a = APP.athlete(id), coach = APP.S.session.role === 'coach', v = APP.view;
    if (!a.sessions.length) { host.innerHTML = '<div class="card">Este atleta aún no tiene evaluaciones FMS.</div>'; return; }
    if (v.si == null || v.si >= a.sessions.length || v.aid !== id) { v.si = a.sessions.length - 1; v.aid = id; }
    const sess = a.sessions[v.si], sum = F.summarize(sess), ref = APP.teamRef();
    const ctx = { a, sess, sum, coach, ref, base: F.summarize(a.sessions[0]), prof: R.profile(a, sess, sum) };
    ctx.zones = R.zoneLevels(sess, sum); ctx.routine = R.buildRoutine(a, sess, sum);
    const ringC = sum.pains.length ? 'var(--r)' : sum.total != null && sum.total <= 14 ? 'var(--a)' : 'var(--g)';
    const ipiC = sum.ipiLevel === 'high' ? 'red' : sum.ipiLevel === 'mid' ? 'amber' : 'green', ipiT = { high: 'Prioridad alta', mid: 'Prioridad moderada', low: 'Prioridad baja', na: '—' }[sum.ipiLevel];
    const tabs = [['resumen', 'Resumen'], ['graficos', 'Radar y barras'], ['cuerpo', 'Mapa corporal'], ['comp', 'Compensaciones'], ['rutina', 'Mi rutina'], ['evol', 'Evolución']];
    if (coach) tabs.push(['fms', '✎ FMS / reevaluación'], ['lactato', '✎ Lactato'], ['competicion', '✎ Competición'], ['cmj', '✎ CMJ y métricas'], ['seg', '✎ Seguimiento']);
    const tab = tabs.some(t => t[0] === v.tab) ? v.tab : 'resumen';
    host.innerHTML = `
      ${coach ? '<div class="toolbar noprint"><button class="btn sm" id="back">← Atletas</button>' + (APP.isEdited(id) ? '<span class="pill amber">Con ediciones locales</span>' : '') + '</div>' : ''}
      <section class="card hl hero">
        <div class="ring" style="--p:${(sum.total || 0) / 21 * 100};--c:${ringC}"><b>${sum.total == null ? '—' : sum.total}</b><i>/ 21</i></div>
        <div>
          <div class="muted small" style="letter-spacing:.2em;font-weight:700">${esc(a.id)}</div>
          <h2 style="margin:4px 0 8px">${esc(F.strokeLabel(a))}</h2>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <span class="chip">Altura <b>${a.height ? a.height + ' cm' : '—'}</b></span>
            ${a.hand ? '<span class="chip">Longitud de mano <b>' + nf(a.hand, 1) + ' cm</b></span>' : ''}
            ${a.sex ? '<span class="chip">Sexo <b>' + (a.sex === 'M' ? 'M' : 'F') + '</b></span>' : ''}
            <span class="chip">Evaluación <b>${esc(sess.label)} · ${fmtDate(sess.date)}</b></span>
          </div>
          ${a.sessions.length > 1 ? '<div style="margin-top:10px"><label class="small muted">Evaluación mostrada&nbsp;</label><select id="sessSel" style="width:auto">' + a.sessions.map((s, i) => `<option value="${i}" ${i === v.si ? 'selected' : ''}>${esc(s.label)} (${fmtDate(s.date)})</option>`).join('') + '</select></div>' : ''}
        </div>
        <div style="text-align:center"><div class="muted small">Índice de prioridad (IPI)</div><div class="kpi" style="border:0;background:none;padding:0"><div class="v" style="color:var(--${ipiC === 'red' ? 'r' : ipiC === 'amber' ? 'a' : 'g'})">${sum.ipi == null ? '—' : sum.ipi}</div></div><span class="pill ${ipiC}">${ipiT}</span></div>
      </section>
      <div class="tabs" role="tablist">${tabs.map(t => `<button class="tab ${t[0] === tab ? 'on' : ''}" data-tab="${t[0]}" role="tab">${t[1]}</button>`).join('')}</div>
      <div id="tabbody"></div>`;
    if ($('#back', host)) $('#back', host).onclick = () => APP.go({ name: 'athletes' });
    $$('.tab', host).forEach(b => b.onclick = () => { APP.view.tab = b.dataset.tab; APP.render(); });
    if ($('#sessSel', host)) $('#sessSel', host).onchange = e => { APP.view.si = +e.target.value; APP.render(); };
    ctx.body = $('#tabbody', host);
    APP.tabs[{ resumen: 'resumen', graficos: 'graficos', cuerpo: 'cuerpo', comp: 'comp', rutina: 'rutina', evol: 'evol', fms: 'fms', lactato: 'lactato', competicion: 'competicion', cmj: 'cmj', seg: 'seg' }[tab]](ctx);
  };

  /* =========================================================
     RESUMEN
     ========================================================= */
  APP.tabs.resumen = ctx => {
    const { a, sess, sum, ref, body, prof } = ctx, sc = sess.scores;
    const cards = F.TESTS.map(t => {
      const L = F.LEVELS[sum.level[t.k]], v = sc[t.k], fv = sum.finals[t.k];
      const sides = t.bil ? `<div class="sides">${['R', 'L'].map(s => `<div class="side s${v && v[s]}">${sideN(s)}<b>${v && F.isNum(v[s]) ? (v[s] === 0 ? '0 !' : v[s]) : '—'}</b></div>`).join('')}</div>` : `<div class="sides"><div class="side s${v}">Global<b>${F.isNum(v) ? (v === 0 ? '0 !' : v) : '—'}</b></div></div>`;
      const rm = ref.mean[t.k];
      return `<div class="tcard ${L.color}"><div class="top"><div><div class="nm">${esc(t.n)}</div><div class="en">${esc(t.en)}</div></div><div class="big" style="color:var(--${L.color === 'red' ? 'r' : L.color === 'amber' ? 'a' : L.color === 'green' ? 'g' : 'mut'})">${fv == null ? '—' : fv}</div></div>
        ${sides}<div>${APP.pill(sum.level[t.k])}${rm != null ? ' <span class="small muted">media equipo ' + nf(rm, 1) + '</span>' : ''}</div><div class="small muted">${esc(interp(t.k, sum, sc))}</div></div>`;
    }).join('');
    const clr = sum.clearing.map(c => {
      const nm = C.CLEARING_INFO[c.c].n + (c.side ? ' ' + sideN(c.side) : ''); const cl = !c.rec ? 'grey' : c.pos ? 'red' : 'green';
      return `<span class="pill ${cl}" title="${esc(C.CLEARING_INFO[c.c].note)}">${esc(nm)}: ${!c.rec ? 'sin registro' : c.pos ? 'DOLOR' : 'sin dolor'}</span>`;
    }).join(' ');
    const alerts = [];
    if (sum.pains.length) alerts.push(`<div class="alert red"><div class="ic">▲</div><div><b>Dolor detectado en el cribado.</b> Según el manual FMS, una puntuación 0 por dolor <b>no se entrena</b>: se deriva a un profesional sanitario (médico/fisioterapeuta) para una evaluación completa.<ul>${sum.pains.map(p => `<li>${esc(where(p))}</li>`).join('')}</ul></div></div>`);
    if (sum.belowCutoff) alerts.push(`<div class="alert amber"><div class="ic">◆</div><div><b>Puntuación total ≤ 14.</b> Umbral descrito en la literatura como señal de mayor riesgo de lesión (p. ej. Kiesel et al., 2007, fútbol americano profesional). Su valor predictivo es limitado y no está validado específicamente en natación: úsalo como bandera para priorizar la intervención, no como diagnóstico.</div></div>`);
    if (sum.weakLink) alerts.push(`<div class="alert blue"><div class="ic">⚑</div><div><b>Eslabón débil según el algoritmo FMS: ${esc(F.TMAP[sum.weakLink].n)}.</b> El manual propone abordar ese patrón primero (movilidad → control motor → patrones funcionales) en lugar de intentar corregirlo todo a la vez.</div></div>`);
    body.innerHTML = `<div class="grid" style="gap:12px">${alerts.join('')}</div>
      <div class="sec-title"><h3>Los 7 patrones</h3><small>Puntuación final = lado más bajo (regla FMS)</small></div>
      <div class="grid g-a">${cards}</div>
      <div class="sec-title"><h3>Pruebas de descarte (clearing)</h3><small>Detectan dolor; un positivo anula el patrón asociado</small></div>
      <div class="card" style="display:flex;gap:8px;flex-wrap:wrap">${clr}</div>
      <div class="sec-title"><h3>Fortalezas y puntos a mejorar</h3></div>
      <div class="grid g2">
        <div class="card"><h4>Fortalezas</h4>${prof.strengths.length || prof.solid.length ? '<ul style="padding-left:18px;margin-top:8px">' + prof.strengths.map(s => `<li><b>${esc(s.name)}</b> · óptimo (3). Relevancia para tu estilo: ${s.relTxt}.</li>`).join('') + prof.solid.map(s => `<li>${esc(s.name)} · aceptable (2) simétrico.</li>`).join('') + '</ul>' : '<p class="muted" style="margin-top:8px">Aún sin patrones óptimos: el objetivo es consolidar ≥2 en todos.</p>'}</div>
        <div class="card"><h4>Puntos a mejorar (orden de prioridad)</h4>${prof.weaknesses.length ? '<ul style="padding-left:18px;margin-top:8px">' + prof.weaknesses.map(w => `<li><b>${esc(w.name)}</b> · ${F.LEVELS[w.level].label}${w.asym > 0 ? ' · asimetría ±' + w.asym : ''}. Relevancia para tu estilo: <b>${w.relTxt}</b>.</li>`).join('') + '</ul>' : '<p class="muted" style="margin-top:8px">Sin limitaciones ni asimetrías relevantes.</p>'}</div>
      </div>
      <p class="small dim" style="margin-top:14px">Las asociaciones con lesiones son hipótesis de trabajo para orientar la prevención; el FMS es una herramienta de cribado y no diagnostica ni predice lesiones de forma individual.</p>`;
  };

  /* =========================================================
     RADAR Y BARRAS
     ========================================================= */
  APP.tabs.graficos = ctx => {
    const { a, sess, sum, ref, body, base } = ctx; const T = APP.TH.dark;
    body.innerHTML = `<div class="grid g2">
      <div class="card chart-wrap"><h4>Gráfico de araña · patrones FMS</h4><div class="chart tall"><canvas id="c1"></canvas></div></div>
      <div class="card chart-wrap"><h4>Derecho vs izquierdo (asimetrías)</h4><div class="chart tall"><canvas id="c2"></canvas></div></div>
      <div class="card chart-wrap" style="grid-column:1/-1"><h4>Puntuación final vs media del equipo</h4><div class="chart"><canvas id="c3"></canvas></div></div></div>
      <p class="small dim" style="margin-top:12px">Línea ámbar = mínimo funcional del manual FMS (puntuación 2 en cada patrón). Un "0 !" indica dolor.</p>`;
    const ser = [{ label: 'Atleta', data: sum.finals, color: T.ath }];
    if (a.sessions.length > 1 && sess !== a.sessions[0]) ser.push({ label: a.sessions[0].label, data: base.finals, color: T.ret, dash: [6, 4], fill: false });
    ser.push({ label: 'Media del equipo', data: ref.mean, color: T.team, dash: [2, 3], fill: false });
    ser.push({ label: 'Mínimo funcional (2)', data: Object.fromEntries(F.TESTS.map(t => [t.k, 2])), color: T.a, dash: [4, 4], fill: false });
    APP.radar('c1', ser, T); APP.barsLR('c2', sess.scores, T); APP.barsFinal('c3', sum, ref, T);
  };

  /* =========================================================
     MAPA CORPORAL (semáforo)
     ========================================================= */
  function bodySvg(zones) {
    const part = (ox, back) => `<g transform="translate(${ox},0)">
      <circle class="bodypart" cx="130" cy="42" r="26"/><rect class="bodypart" x="120" y="64" width="20" height="26" rx="8"/>
      <path class="bodypart" d="M80 100 Q130 86 180 100 L172 190 Q168 250 166 302 L94 302 Q92 250 88 190 Z"/>
      <path class="bodypart" d="M76 106 L58 192 L50 268" fill="none" stroke="#26262b" stroke-width="22" stroke-linecap="round"/><path class="bodypart" d="M184 106 L202 192 L210 268" fill="none" stroke="#26262b" stroke-width="22" stroke-linecap="round"/>
      <path d="M108 304 L104 432 L102 550" fill="none" stroke="#26262b" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/><path d="M152 304 L156 432 L158 550" fill="none" stroke="#26262b" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>
      <ellipse class="bodypart" cx="98" cy="590" rx="20" ry="9"/><ellipse class="bodypart" cx="162" cy="590" rx="20" ry="9"/>
      <text class="zlabel" x="30" y="30" text-anchor="middle">${back ? 'I' : 'D'}</text><text class="zlabel" x="230" y="30" text-anchor="middle">${back ? 'D' : 'I'}</text>
      <text class="zlabel" x="130" y="630" text-anchor="middle" fill="#a1a1aa" style="fill:#a1a1aa">${back ? 'VISTA POSTERIOR' : 'VISTA ANTERIOR'}</text></g>`;
    const sh = (z, tag, attrs) => { const o = zones[z]; const pain = o.items.some(i => i.level === 'pain'); return `<g data-z="${z}" tabindex="0" role="button" aria-label="${esc(C.ZONES[z].n)}: ${F.LEVELS[o.level].label}"><title>${esc(C.ZONES[z].n)} — ${F.LEVELS[o.level].label}</title><${tag} class="zone ${o.color}${pain ? ' pain' : ''}" ${attrs}/></g>`; };
    return `<svg class="body" viewBox="0 0 540 640" role="img" aria-label="Mapa corporal con semáforo por zonas">
      ${part(0, false)}${part(280, true)}
      ${sh('shR', 'circle', 'cx="80" cy="112" r="20"')}${sh('shL', 'circle', 'cx="180" cy="112" r="20"')}
      ${sh('core', 'rect', 'x="104" y="172" width="52" height="74" rx="18"')}
      ${sh('hipR', 'circle', 'cx="110" cy="298" r="23"')}${sh('hipL', 'circle', 'cx="150" cy="298" r="23"')}
      ${sh('kneeR', 'circle', 'cx="104" cy="432" r="21"')}${sh('kneeL', 'circle', 'cx="156" cy="432" r="21"')}
      ${sh('ankR', 'circle', 'cx="102" cy="550" r="17"')}${sh('ankL', 'circle', 'cx="158" cy="550" r="17"')}
      ${sh('thor', 'rect', 'x="380" y="112" width="60" height="72" rx="18"')}
      ${sh('lumbar', 'rect', 'x="384" y="190" width="52" height="52" rx="16"')}
    </svg>`;
  }
  APP.tabs.cuerpo = ctx => {
    const { zones, body, sum, routine } = ctx; if (!APP.view.zone || !zones[APP.view.zone]) APP.view.zone = Object.keys(zones).find(z => ['red', 'amber'].includes(zones[z].color)) || 'shR';
    body.innerHTML = `<div class="bodywrap"><div class="card">${bodySvg(zones)}
        <div class="legend"><span><i style="background:var(--r)"></i>Rojo · dolor o patrón limitado (≤1)</span><span><i style="background:var(--a)"></i>Ámbar · asimetría / influencia</span><span><i style="background:var(--g)"></i>Verde · sin limitación (≥2)</span><span><i style="background:var(--n)"></i>Sin dato</span></div></div>
      <div><div class="card" id="zpanel"></div><div class="card" style="margin-top:14px"><h4>Todas las zonas</h4><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${Object.keys(zones).map(z => `<button class="pill ${zones[z].color}" data-zb="${z}">${esc(C.ZONES[z].n)}</button>`).join('')}</div></div></div></div>
      <p class="small dim" style="margin-top:12px">Mapa orientativo: cada zona toma el peor resultado de los patrones que más la exigen (primarios); un patrón secundario limitado la marca en ámbar. No es un diagnóstico por imagen.</p>`;
    const show = z => {
      APP.view.zone = z; const o = zones[z];
      $$('.zone', body).forEach(s => s.classList.remove('sel')); const g = $(`[data-z="${z}"] .zone`, body); if (g) g.classList.add('sel');
      const weakTests = new Set(o.items.filter(i => i.test && ['pain', 'low', 'asym'].includes(i.level)).map(i => i.test));
      const exs = C.EX.filter(e => e.cat !== 'rehab' && e.tests.some(t => weakTests.has(t))).slice(0, 4);
      $('#zpanel', body).innerHTML = `<h3>${esc(C.ZONES[z].n)}</h3><div style="margin:6px 0 10px">${APP.pill(o.level)}</div>
        <table class="tbl"><thead><tr><th>Prueba</th><th>Resultado</th><th>Peso</th></tr></thead><tbody>${o.items.map(i => `<tr><td>${esc(i.label)}</td><td>${APP.pill(i.level)} <span class="mono">${esc(i.val == null ? '' : i.val)}</span></td><td class="small muted">${i.primary ? 'Primario' : 'Secundario'}</td></tr>`).join('')}</tbody></table>
        ${['red', 'amber'].includes(o.color) ? `<h4 style="margin-top:14px">Qué conviene vigilar</h4><p>${esc(C.ZONES[z].inj)}</p><h4 style="margin-top:12px">Ejercicios para compensar</h4><ul style="padding-left:18px">${exs.map(e => `<li><b>${esc(e.n)}</b> <span class="small muted">· ${esc(e.dose)}</span></li>`).join('') || '<li class="muted">Ver pestaña Mi rutina.</li>'}</ul>` : '<p class="muted" style="margin-top:12px">Zona sin limitaciones en esta evaluación.</p>'}`;
    };
    $$('[data-z]', body).forEach(g => { g.onclick = () => show(g.dataset.z); g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(g.dataset.z); } }; });
    $$('[data-zb]', body).forEach(b => b.onclick = () => show(b.dataset.zb));
    show(APP.view.zone);
  };

  /* =========================================================
     COMPENSACIONES Y EJERCICIOS
     ========================================================= */
  APP.tabs.comp = ctx => {
    const { prof, sess, sum, body, a, routine } = ctx, sc = sess.scores;
    const items = prof.weaknesses.concat([]);
    const refs = routine.referrals;
    const exFor = k => C.EX.filter(e => e.cat !== 'rehab' && e.tests.includes(k)).slice(0, 4);
    let html = '';
    if (refs.length) {
      html += `<div class="alert red" style="margin-bottom:14px"><div class="ic">▲</div><div><b>Casos con dolor: derivación sanitaria primero.</b><p style="margin-top:4px">${esc(C.PAIN_PROTOCOL.common)}</p></div></div>
      ${refs.map(r => { const pp = C.PAIN_PROTOCOL[r.test]; return `<details class="fold" open><summary><span>▲ ${esc(where(r))}</span>${APP.pill('pain')}</summary><div class="in"><p><b>Zona:</b> ${esc(r.zone)}.</p><p style="margin-top:6px"><b>Mientras tanto:</b> ${esc(r.avoid)}</p>
        <h4 style="margin-top:12px">Opciones sin dolor (solo con visto bueno sanitario)</h4>${(r.ex || []).map(id => APP.exHtml(id, '', a.id, 'rehab-' + r.test)).join('')}</div></details>`; }).join('')}`;
    }
    if (!items.length && !refs.length) html += '<div class="card">Sin limitaciones ni asimetrías en esta evaluación: la rutina propone mantener y mejorar los patrones de mayor relevancia para tu estilo.</div>';
    items.forEach(w => {
      const T = C.TEST_INFO[w.test], k = w.test, ws = R.weakSide(sc, k);
      html += `<details class="fold" open><summary><span><b>${esc(w.name)}</b> · ${esc(F.TMAP[k].en)}</span><span>${APP.pill(w.level)} <span class="pill grey">Relevancia en tu estilo: ${w.relTxt}</span></span></summary><div class="in">
        <div class="cols2"><div><h4>Qué indica</h4><p>${esc(w.level === 'asym' ? 'Asimetría D/I (' + sc[k].R + '/' + sc[k].L + '): el lado ' + R.sideName(ws) + ' limita. ' : '')}${esc(T.low)}</p><h4 style="margin-top:12px">Por qué importa en natación</h4><p>${esc(T.swim)}</p></div>
        <div><h4>Lesiones que conviene vigilar (hipótesis)</h4><ul>${T.injuries.map(i => `<li>${esc(i)}</li>`).join('')}</ul><h4 style="margin-top:12px">Adaptaciones de entrenamiento</h4><ul>${T.adapt.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div></div>
        <h4 style="margin-top:14px">Ejercicios para compensar</h4>${exFor(k).map(e => APP.exHtml(e.id, ws ? 'extra por lado ' + R.sideName(ws) : '', a.id, 'comp-' + k)).join('')}</div></details>`;
    });
    html += `<div class="sec-title"><h3>Criterios del manual</h3><small>Qué hace falta para cada puntuación</small></div>` + F.TESTS.map(t => `<details class="fold"><summary><span>${esc(t.n)}</span>${APP.pill(sum.level[t.k])}</summary><div class="in"><p><b>Evalúa:</b> ${esc(C.TEST_INFO[t.k].measures)}</p><table class="tbl" style="margin-top:8px"><tbody>${[3, 2, 1, 0].map(s => `<tr><td style="width:46px"><span class="cell ${s === 3 ? 'green' : s === 2 ? 'green' : 'red'}">${s}</span></td><td>${esc(C.TEST_INFO[t.k].criteria[s])}</td></tr>`).join('')}</tbody></table></div></details>`).join('');
    body.innerHTML = html; APP.bindEx(body, a.id);
  };

  /* =========================================================
     RUTINA PERSONALIZADA
     ========================================================= */
  APP.tabs.rutina = ctx => {
    const { routine: r, body, a, sum, coach } = ctx; const S = r.semaforo;
    let html = `<div class="alert blue"><div class="ic">★</div><div><b>${r.maintenance ? 'Rutina de consolidación' : 'Rutina preventiva personalizada'}</b> para ${esc(a.id)} · ${esc(F.strokeLabel(a))}. Se <b>añade</b> a tu rutina de entrenamiento ya desarrollada. ${esc(r.plan.freq)}</div></div>`;
    if (r.referrals.length) html += `<div class="alert red" style="margin-top:12px"><div class="ic">▲</div><div><b>Pendiente de valoración sanitaria:</b> ${r.referrals.map(x => esc(where(x))).join(' · ')}. No entrenes esos patrones hasta tener el visto bueno; consulta la pestaña Compensaciones.</div></div>`;
    html += `<div class="sec-title"><h3>Bloques de la sesión</h3><small>Marca cada ejercicio al completarlo (se guarda en este dispositivo)</small></div><div class="grid" style="gap:16px">` +
      r.blocks.map(b => `<div class="block"><header><h3>${esc(b.title)}</h3><div class="small muted" style="margin-top:4px">${esc(b.why)}</div></header>${b.items.map(i => APP.exHtml(i.ex, i.extra, a.id, b.id)).join('')}</div>`).join('') + '</div>';
    html += `<div class="sec-title"><h3>Semáforo de ejercicio</h3><small>Manual FMS · "no añadir entrenamiento a la disfunción"</small></div>`;
    if (S.none) html += '<div class="card">Sin eslabones débiles: todos los patrones de ejercicio están en <b style="color:var(--g)">verde</b>.</div>';
    else html += `<div class="sem"><div class="r"><h4>▲ Luz roja · evitar temporalmente</h4><ul>${S.red.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div class="a"><h4>◆ Luz amarilla · con precaución</h4><ul>${S.amber.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div class="g"><h4>● Luz verde · permitido</h4><ul>${S.green.map(x => `<li>${esc(x)}</li>`).join('') || '<li class="muted">Revisar con tu entrenador.</li>'}</ul></div></div>
      <p class="small dim" style="margin-top:8px">Las luces rojas son temporales: cuando el patrón alcance 2–3 y sea simétrico, vuelven a verde. Basado en los patrones débiles: ${S.keys.map(k => F.TMAP[k].n).join(', ')}.</p>`;
    html += `<div class="sec-title"><h3>Progresión y reevaluación</h3></div><div class="card"><p>${esc(r.plan.progression)}</p><p style="margin-top:8px">${esc(r.plan.retest)}</p>${coach ? '<p class="small dim" style="margin-top:8px">Coach: la selección de ejercicios sigue el algoritmo FMS (movilidad → control motor → patrón) y es una propuesta base; ajústala con tu criterio.</p>' : ''}</div>`;
    body.innerHTML = html; APP.bindEx(body, a.id);
  };

  /* =========================================================
     EVOLUCIÓN + registros (solo lectura para el atleta)
     ========================================================= */
  APP.logCharts = (a, host, th) => {
    th = th || APP.TH.dark; let html = '';
    if (a.competitions.length) html += '<div class="card chart-wrap"><h4>Competición · tiempos</h4><div class="chart short"><canvas id="lc1"></canvas></div></div>';
    if (a.lactate.length) html += '<div class="card chart-wrap"><h4>Lactato</h4><div class="chart short"><canvas id="lc2"></canvas></div></div>';
    if (a.cmj.length) html += '<div class="card chart-wrap"><h4>CMJ</h4><div class="chart short"><canvas id="lc3"></canvas></div></div>';
    return html;
  };
  APP.tabs.evol = ctx => {
    const { a, body, sum } = ctx; const T = APP.TH.dark; const S = a.sessions.map(s => F.summarize(s));
    let html = `<div class="card"><h3>Historial de evaluaciones FMS</h3><div class="tblwrap" style="margin-top:8px"><table class="tbl"><thead><tr><th>Evaluación</th><th>Fecha</th><th>Total</th>${F.TESTS.map(t => `<th>${SHORT[t.k]}</th>`).join('')}<th>IPI</th></tr></thead><tbody>${a.sessions.map((s, i) => `<tr><td>${esc(s.label)}</td><td>${fmtDate(s.date)}</td><td><b>${S[i].total == null ? '—' : S[i].total}</b></td>${F.TESTS.map(t => `<td>${APP.cell(S[i], t.k)}</td>`).join('')}<td>${S[i].ipi == null ? '—' : S[i].ipi}</td></tr>`).join('')}</tbody></table></div></div>`;
    if (a.sessions.length < 2) html += '<div class="alert blue" style="margin-top:14px"><div class="ic">⟳</div><div><b>Pendiente de reevaluación.</b> El FMS se repetirá a mitad y a final de temporada. Aquí aparecerá la comparación de tu radar, el cambio por patrón y la evolución de tu puntuación total.</div></div>';
    else {
      const first = S[0], last = S[S.length - 1];
      html += `<div class="grid g2" style="margin-top:16px"><div class="card chart-wrap"><h4>Radar · primera vs última evaluación</h4><div class="chart"><canvas id="e1"></canvas></div></div><div class="card chart-wrap"><h4>Puntuación total e IPI por evaluación</h4><div class="chart"><canvas id="e2"></canvas></div></div></div>
      <div class="card" style="margin-top:16px"><h3>Cambio por patrón</h3><div class="tblwrap" style="margin-top:8px"><table class="tbl"><thead><tr><th>Patrón</th><th>Primera</th><th>Última</th><th>Δ</th></tr></thead><tbody>${F.TESTS.map(t => { const d = (last.finals[t.k] ?? 0) - (first.finals[t.k] ?? 0); return `<tr><td>${esc(t.n)}</td><td>${first.finals[t.k] ?? '—'}</td><td>${last.finals[t.k] ?? '—'}</td><td><span class="pill ${d > 0 ? 'green' : d < 0 ? 'red' : 'grey'}">${d > 0 ? '+' : ''}${d}</span></td></tr>`; }).join('')}</tbody></table></div></div>`;
    }
    const lc = APP.logCharts(a); if (lc) html += `<div class="sec-title"><h3>Registros de seguimiento</h3></div><div class="grid g2">${lc}</div>`;
    body.innerHTML = html;
    if (a.sessions.length > 1) {
      const first = S[0], last = S[S.length - 1];
      APP.radar('e1', [{ label: a.sessions[0].label, data: first.finals, color: T.ret, dash: [6, 4], fill: false }, { label: a.sessions[a.sessions.length - 1].label, data: last.finals, color: T.ath }], T);
      APP.line('e2', { labels: a.sessions.map(s => s.label), sets: [{ label: 'Total FMS', data: S.map(s => s.total) }, { label: 'IPI', data: S.map(s => s.ipi) }] }, T);
    }
    APP.drawLogs(a, T);
  };
  /* dibuja los gráficos de registros si existen los canvas */
  APP.drawLogs = (a, th) => {
    if (document.getElementById('lc1')) { const ev = [...new Set(a.competitions.map(c => c.event).filter(Boolean))]; const ds = ev.map(e => a.competitions.filter(c => c.event === e && c.seconds != null).sort((x, y) => x.date > y.date ? 1 : -1));
      const labels = [...new Set(a.competitions.map(c => c.date))].sort(); APP.line('lc1', { labels: labels.map(fmtDate), yn: 'segundos', reverse: true, sets: ev.map((e, i) => ({ label: e, data: labels.map(d => { const c = ds[i].find(x => x.date === d); return c ? c.seconds : null; }) })) }, th); }
    if (document.getElementById('lc2')) { const L = a.lactate.slice().sort((x, y) => x.date > y.date ? 1 : -1); APP.line('lc2', { labels: L.map(x => fmtDate(x.date)), yn: 'mmol/L', sets: [{ label: 'Lactato', data: L.map(x => x.la) }] }, th); }
    if (document.getElementById('lc3')) { const L = a.cmj.slice().sort((x, y) => x.date > y.date ? 1 : -1); APP.line('lc3', { labels: L.map(x => fmtDate(x.date)), yn: 'cm', sets: [{ label: 'CMJ', data: L.map(x => x.cmj) }] }, th); }
  };
})(window);

/* =========================================================
   routine.js — Perfil, semáforo corporal y rutina personalizada por atleta
   Depende de: FMS (engine.js) y CONTENT (content.js)
   ========================================================= */
(function (root) {
  'use strict';
  const F = root.FMS, C = root.CONTENT;
  const REL_TXT = { 3: 'Alta', 2: 'Media', 1: 'Baja' };

  /* relevancia de cada patrón para el/los estilos del atleta (máximo entre estilos) */
  function relevance(athlete) {
    const st = F.strokes(athlete); const rel = {};
    F.TESTS.forEach(t => { rel[t.k] = st.length ? Math.max(...st.map(s => C.STROKE_INFO[s].rel[t.k])) : 2; });
    return rel;
  }

  /* nivel de una zona para un lado concreto */
  function sideLevel(sc, k, side, asym) {
    const v = sc[k] && sc[k][side];
    if (!F.isNum(v)) return 'na';
    return v === 0 ? 'pain' : v === 1 ? 'low' : v === 2 ? (asym > 0 ? 'asym' : 'ok') : 'opt';
  }

  /* Semáforo por zona corporal */
  function zoneLevels(session, sum) {
    const sc = session.scores || {}, out = {};
    const contrib = (key, side) => {
      if (key.startsWith('clr:')) {
        const c = key.slice(4); const rec = sum.clearing.find(x => x.c === c && (side ? x.side === side : true));
        if (!rec || !rec.rec) return null;
        const cinf = C.CLEARING_INFO[c];
        return { label: cinf.n + (side ? (side === 'R' ? ' (D)' : ' (I)') : ''), level: rec.pos ? 'pain' : 'opt', val: rec.pos ? 'Dolor (+)' : 'Sin dolor' };
      }
      const t = F.TMAP[key];
      const lvl = side ? sideLevel(sc, key, side, sum.asym[key]) : sum.level[key];
      const val = side ? sc[key] && sc[key][side] : sum.finals[key];
      if (lvl === 'na') return null;
      return { label: t.n + (side ? (side === 'R' ? ' (D)' : ' (I)') : ''), level: lvl, val: val, test: key };
    };
    Object.keys(C.ZONE_MAP).forEach(z => {
      const zm = C.ZONE_MAP[z]; const items = [];
      zm.p.forEach(([k, s]) => { const c = contrib(k, s); if (c) items.push({ ...c, primary: true }); });
      zm.s.forEach(([k, s]) => { const c = contrib(k, s); if (c) items.push({ ...c, primary: false }); });
      let worst = 'na', rank = -1;
      items.filter(i => i.primary).forEach(i => { if (F.LEVELS[i.level].rank > rank) { rank = F.LEVELS[i.level].rank; worst = i.level; } });
      if (rank < F.LEVELS.asym.rank && items.some(i => !i.primary && ['pain', 'low'].includes(i.level))) { worst = 'asym'; }
      if (worst === 'na' && items.length) worst = 'opt';
      out[z] = { level: worst, color: F.LEVELS[worst].color, items };
    });
    return out;
  }

  /* Perfil: fortalezas y debilidades */
  function profile(athlete, session, sum) {
    const rel = relevance(athlete); const strengths = [], weaknesses = [];
    F.TESTS.forEach(t => {
      const lv = sum.level[t.k], f = sum.finals[t.k]; if (f == null) return;
      const item = { test: t.k, name: t.n, final: f, asym: sum.asym[t.k], level: lv, rel: rel[t.k], relTxt: REL_TXT[rel[t.k]] };
      if (lv === 'opt') strengths.push(item);
      else if (['pain', 'low', 'asym'].includes(lv)) weaknesses.push(item);
    });
    const order = k => F.ALGORITHM.indexOf(k);
    weaknesses.sort((a, b) => (F.LEVELS[b.level].rank - F.LEVELS[a.level].rank) || (order(a.test) - order(b.test)));
    const solid = F.TESTS.filter(t => sum.level[t.k] === 'ok').map(t => ({ test: t.k, name: t.n, final: 2 }));
    return { strengths, weaknesses, solid, rel };
  }

  /* qué lado es el débil (para asimetrías) */
  const weakSide = (sc, k) => { const v = sc[k]; if (!v || !F.isNum(v.R) || !F.isNum(v.L) || v.R === v.L) return null; return v.R < v.L ? 'R' : 'L'; };
  const sideName = s => s === 'R' ? 'derecho' : s === 'L' ? 'izquierdo' : '';

  /* elige ejercicios para un patrón débil siguiendo la lógica FMS: movilidad → control motor → patrón */
  function pickFor(testKey, taken) {
    const grp = F.TMAP[testKey].grp;
    const pool = C.EX.filter(e => e.cat !== 'rehab' && e.cat !== 'swim' && e.tests.includes(testKey) && !taken.has(e.id));
    const by = cat => pool.filter(e => e.cat === cat);
    let want;
    if (grp === 'mov') want = [['mov', 2], ['est', 1]];
    else if (grp === 'motor') want = [['mov', 1], ['est', 2]];
    else want = [['mov', 1], ['est', 1], ['pat', 1]];
    const res = [];
    want.forEach(([cat, n]) => by(cat).slice(0, n).forEach(e => { res.push(e); taken.add(e.id); }));
    return res;
  }

  /* Semáforo de ejercicio (manual FMS) a partir de los eslabones débiles */
  function semaforo(sum) {
    const keys = sum.weakOrder.filter(k => ['pain', 'low', 'asym'].includes(sum.level[k]));
    const lists = keys.map(k => C.SEMAFORO[k]);
    if (sum.clearing.some(c => c.c === 'ankle' && c.pos)) lists.push(C.SEMAFORO.ankle);
    if (!lists.length) return { red: [], amber: [], green: [], none: true, keys };
    const red = [...new Set(lists.flatMap(l => l.red))];
    const amber = [...new Set(lists.flatMap(l => l.amber))].filter(x => !red.includes(x));
    let green = lists[0].green.filter(g => lists.every(l => l.green.includes(g)));
    green = green.filter(g => !red.includes(g) && !amber.includes(g));
    return { red, amber, green, keys };
  }

  /* Rutina completa */
  function buildRoutine(athlete, session, sum) {
    const sc = session.scores || {}, prof = profile(athlete, session, sum), taken = new Set();
    const strokes = F.strokes(athlete);
    const referrals = [];
    sum.pains.forEach(p => {
      const key = p.via === 'descarte' ? p.test : p.test;
      const pp = C.PAIN_PROTOCOL[key] || C.PAIN_PROTOCOL[p.test];
      referrals.push({ test: p.test, side: p.side, via: p.via, zone: pp ? pp.zone : '', avoid: pp ? pp.avoid : '', ex: pp ? pp.ex : [] });
    });
    /* patrones foco: los débiles sin dolor, en orden de algoritmo (máx. 3); si no hay, los 2 de mayor relevancia para el estilo */
    let focus = sum.weakOrder.filter(k => sum.level[k] !== 'pain').slice(0, 3);
    let maintenance = false;
    if (!focus.length) {
      maintenance = true;
      focus = F.TESTS.filter(t => sum.finals[t.k] === 2).sort((a, b) => prof.rel[b.k] - prof.rel[a.k]).slice(0, 2).map(t => t.k);
    }
    const blocks = [];
    /* Bloque A – corrección de eslabones débiles */
    focus.forEach((k, i) => {
      const ws = weakSide(sc, k), items = pickFor(k, taken);
      if (!items.length) return;
      blocks.push({ id: 'focus-' + k, title: (i === 0 && !maintenance ? 'Prioridad 1 · ' : maintenance ? 'Mejora a 3 · ' : 'Prioridad ' + (i + 1) + ' · ') + F.TMAP[k].n,
        why: maintenance ? 'Sin limitaciones ni asimetrías: se propone consolidar el patrón con mayor relevancia para tu estilo.' :
          (sum.level[k] === 'low' ? 'Puntuación 1: patrón limitado. Movilidad primero, luego control motor (algoritmo FMS).' : 'Asimetría ' + (sc[k] ? sc[k].R + '/' + sc[k].L + ' (D/I)' : '') + ': nivela el lado ' + sideName(ws) + ' antes de progresar.'),
        weakSide: ws, items: items.map(e => ({ ex: e.id, extra: ws ? 'Añade 1 serie extra por el lado ' + sideName(ws) + '.' : '' })) });
    });
    /* Bloque B – base preventiva de natación */
    const base = ['er_band', 'y_t_w', 'thor_ext_roller', 'dead_bug', 'wall_slide'].filter(id => !taken.has(id)).slice(0, 3);
    base.forEach(id => taken.add(id));
    blocks.push({ id: 'base', title: 'Base preventiva del nadador', why: 'Hombro, escápula, torácica y core: se mantiene en todo el ciclo para proteger la propulsión.', items: base.map(id => ({ ex: id })) });
    /* Bloque C – específico del estilo */
    const stEx = [];
    strokes.forEach(s => C.STROKE_INFO[s].ex.forEach(id => { if (!taken.has(id) && !stEx.includes(id) && stEx.length < 3) stEx.push(id); }));
    if (stEx.length) { stEx.forEach(id => taken.add(id)); blocks.push({ id: 'stroke', title: 'Específico de tu estilo · ' + strokes.map(s => C.STROKE_INFO[s].n).join(' + '), why: strokes.map(s => C.STROKE_INFO[s].demands).join(' '), items: stEx.map(id => ({ ex: id })) }); }
    /* Bloque D – en el agua */
    const sw = ['streamline_wall', strokes.includes('free') || strokes.includes('back') ? 'bodyroll_drill' : 'vertical_kick'];
    blocks.push({ id: 'swim', title: 'Integración en agua / en seco específico', why: 'Traslada la mejora de movilidad y control al gesto técnico.', items: sw.filter(id => !taken.has(id)).map(id => ({ ex: id })) });

    return { focus, maintenance, referrals, blocks, semaforo: semaforo(sum), profile: prof,
      plan: { freq: '3–4 sesiones por semana, 15–20 min, antes del entrenamiento o en seco.',
              progression: 'Progresa cuando ejecutes todas las series sin compensación (valgo, arqueo lumbar, encogimiento de hombros) y sin dolor. El manual FMS recomienda no entrenar sobre el patrón disfuncional: protege → corrige → desarrolla.',
              retest: 'Repetir el FMS a mitad y final de temporada; el objetivo no es un 21 sino alcanzar al menos 2 en cada patrón y eliminar asimetrías y dolor.' } };
  }

  root.ROUTINE = { relevance, zoneLevels, profile, buildRoutine, semaforo, weakSide, sideName, REL_TXT };
})(typeof window !== 'undefined' ? window : globalThis);

/* =========================================================
   main.js — portada/login, estructura de la app y navegación
   ========================================================= */
(function (root) {
  'use strict';
  const F = root.FMS, APP = root.APP; const { esc, $, $$ } = APP;
  const app = document.getElementById('app');

  APP.go = v => { APP.view = Object.assign({}, APP.view, v); APP.render(); window.scrollTo(0, 0); };
  APP.logout = () => { APP.S.session = null; APP.S.edits = { athletes: {} }; APP.view = {}; APP.render(); };

  /* ---------- portada con login ---------- */
  function cover() {
    app.innerHTML = `<div class="cover"><div class="cover-inner">
      <div class="cover-logo"><img src="assets/logo.png" alt="Escudo UCLM FNCLM Swimming Performance"></div>
      <div><div class="cover-kicker">UCLM · FNCLM · Swimming Performance</div><h1>FMS <span>Movement Lab</span></h1>
        <p class="lead">Cribado de movimiento funcional, asimetrías y prevención de lesiones del equipo. Accede con tu código de atleta para ver tu perfil, tu mapa corporal y tu rutina.</p>
        <form class="login" id="lf" autocomplete="off"><label for="u">Usuario</label><input id="u" name="u" placeholder="UCLM_SW_01" autocapitalize="characters" spellcheck="false" required>
          <label for="p">Contraseña</label><div class="row"><input id="p" name="p" type="password" placeholder="XXXX-XXXX-XXXX" autocapitalize="characters" spellcheck="false" required><button type="button" class="eye" id="eye">Ver</button></div>
          <div class="err" id="err" role="alert"></div><button class="btn pri" id="go" type="submit">Entrar</button></form></div></div>
      <div class="cover-foot">Sport Scientist DanilMedina · Investigación en alto rendimiento y prevención de lesiones · Datos protegidos: cada usuario solo puede descifrar su propio perfil</div></div>`;
    $('#eye').onclick = () => { const p = $('#p'); const show = p.type === 'password'; p.type = show ? 'text' : 'password'; $('#eye').textContent = show ? 'Ocultar' : 'Ver'; };
    $('#lf').onsubmit = async e => {
      e.preventDefault(); const btn = $('#go'), err = $('#err'); err.textContent = ''; btn.disabled = true; btn.textContent = 'Verificando…';
      try {
        const data = await APP.login($('#u').value, $('#p').value);
        APP.S.session = data; APP.S.edits = data.role === 'coach' ? APP.loadEdits() : { athletes: {} };
        APP.view = data.role === 'coach' ? { name: 'panel' } : { name: 'athlete', id: data.id, tab: 'resumen' }; APP.render();
      } catch (x) {
        err.textContent = x.message === 'nocrypto' ? 'Tu navegador no admite cifrado seguro. Abre la app desde HTTPS (GitHub Pages) o actualiza el navegador.' : 'Usuario o contraseña incorrectos.';
        btn.disabled = false; btn.textContent = 'Entrar'; const f = $('#lf'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake');
      }
    };
    $('#u').focus();
  }

  /* ---------- estructura ---------- */
  const NAV = [['panel', 'Panel de equipo'], ['report', 'Informe'], ['athletes', 'Atletas'], ['quality', 'Calidad de datos'], ['data', 'Datos y exportación']];
  APP.render = () => {
    const y = window.scrollY; APP.destroyCharts();
    const S = APP.S.session; if (!S) { cover(); return; }
    const coach = S.role === 'coach', v = APP.view, cur = v.name === 'athlete' ? 'athletes' : v.name;
    app.innerHTML = `<header class="topbar"><div class="brand"><img src="assets/logo.png" alt=""><div>UCLM <span>FMS Lab</span></div></div><div class="spacer"></div>
        <span class="chip">${coach ? 'Entrenador' : 'Atleta'} · <b>${esc(S.id)}</b></span><button class="btn sm" id="out">Salir</button></header>
      ${coach ? '<nav class="nav" aria-label="Secciones">' + NAV.map(n => `<button data-n="${n[0]}" class="${cur === n[0] ? 'on' : ''}">${n[1]}</button>`).join('') + '</nav>' : ''}
      <main id="main"></main>`;
    $('#out').onclick = APP.logout; $$('.nav button').forEach(b => b.onclick = () => APP.go({ name: b.dataset.n }));
    const main = $('#main');
    try {
      if (v.name === 'athlete') APP.renderAthlete(main, coach ? v.id : S.id);
      else APP.coachViews[v.name](main);
    } catch (e) { console.error(e); main.innerHTML = '<div class="card alert red">Error al dibujar la vista: ' + esc(e.message) + '</div>'; }
    window.scrollTo(0, y);
  };

  APP.render();
})(window);

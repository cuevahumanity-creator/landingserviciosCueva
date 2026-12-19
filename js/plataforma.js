/* CUEVA · Plataforma viva (v4)
   El equipo de agentes (cerebro propio), el diagnóstico TRIAT Pro y el genoma que adapta la página a cada visita. */
(function (global) {
  'use strict';
  const doc = document, html = doc.documentElement;
  const $ = (s, r) => (r || doc).querySelector(s), $$ = (s, r) => Array.from((r || doc).querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CORREO = 'info@cueva.info'; // confirmar antes de publicar
  const NOMBRE_SRV = { consultoria: 'Consultoría', analitica: 'Analítica', implantacion: 'Implantación', licencia: 'Licencia', franquicia: 'Franquicia', laboratorio: 'Laboratorio' };
  const ESCENA_FORMA = { sala: 'ciudad', fabrica: 'obra', centro: 'red', sistema: 'capas', emergencias: 'ciudad' };
  const verEnMundo = id => { const m = ESCENA_FORMA[id] || id; if (global.CuevaMundo) { global.CuevaMundo.explorar(true); setTimeout(() => global.CuevaMundo.irMundo(m), 60); } };
  const ordenarServicios = () => { if (global.CuevaMundo) global.CuevaMundo.reordenar(); };
  const actualizarTu = () => { };

  // ═════════ GENOMA: el tono de esta visita ═════════
  const listoGenoma = global.CuevaGenomaListo = (global.Genoma ? global.Genoma.iniciar() : Promise.resolve('sistema')).then(aplicarTono).catch(() => { });
  function aplicarTono(k) {
    const T = global.Genoma.TONOS[k] || global.Genoma.TONOS.sistema;
    html.dataset.tono = k;
    const h1 = $('.titular');
    if (h1) {
      h1.innerHTML = T.lineas.map((l, i) => {
        const ult = i === T.lineas.length - 1;
        const txt = esc(l);
        return '<span class="linea"><span>' + txt + (ult ? '<i class="punto-final">.</i>' : '') + '</span></span>';
      }).join('');
      h1.setAttribute('aria-label', T.lineas.join(' '));
    }
    const ey = $('.heroe .etiqueta'); if (ey) ey.innerHTML = '<span class="punto"></span>' + esc(T.eyebrow);
    const en = $('.heroe .entradilla'); if (en) en.textContent = T.entradilla;
    const ini = $('#inicio'); if (ini) ini.dataset.forma = T.forma === 'ciudad' ? 'ciudad' : T.forma;
    $('#genoma-chip-t').textContent = 'Tu versión · ' + T.nombre;
    if (global.Agentes) global.Agentes.actual = T.agente;
    pintarDock();
  }

  // ═════════ AGENTES: dock y conversación ═════════
  const dock = $('#dock');
  function avatar(k, tam) {
    const A = global.Agentes.AGENTES[k];
    return '<svg class="av" viewBox="0 0 40 40" width="' + (tam || 34) + '" height="' + (tam || 34) + '" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="none" stroke="' + A.color + '" stroke-width="1.6"/><circle cx="20" cy="20" r="12" fill="none" stroke="' + A.color + '" stroke-opacity=".45"/><polygon points="20,13 26,16.5 26,23.5 20,27 14,23.5 14,16.5" fill="none" stroke="' + A.color + '" stroke-width="1.2"/><circle cx="20" cy="20" r="2.4" fill="#F59E0B"/></svg>';
  }
  function pintarDock() {
    if (!dock || !global.Agentes) return;
    const A = global.Agentes.AGENTES, act = global.Agentes.actual;
    $('#dock-avatares').innerHTML = Object.keys(A).map(k => '<button type="button" data-ag="' + k + '" title="' + esc(A[k].nombre) + '" aria-label="Hablar con ' + esc(A[k].nombre) + '"' + (k === act ? ' class="activo"' : '') + '>' + avatar(k, 30) + '</button>').join('');
    $$('#dock-avatares button').forEach(b => b.addEventListener('click', () => abrirDock(b.dataset.ag, true)));
    $('#dock-cab').innerHTML = avatar(act, 40) + '<div><b>' + esc(A[act].nombre) + '</b><small>agente CUEVA · modelo propio en tu navegador</small></div>';
    dock.style.setProperty('--ag', A[act].color);
  }
  function mensaje(quien, texto, acciones) {
    const p = doc.createElement('div'); p.className = 'msg ' + quien;
    if (quien === 'ag') { const A = global.Agentes.AGENTES[global.Agentes.actual]; p.style.setProperty('--ag', A.color); }
    p.textContent = texto;
    if (acciones && acciones.length) {
      const fila = doc.createElement('div'); fila.className = 'msg-acc';
      acciones.forEach(a => { const b = doc.createElement('button'); b.type = 'button'; b.textContent = a.etiqueta; b.addEventListener('click', () => accion(a)); fila.appendChild(b); });
      p.appendChild(fila);
    }
    $('#dock-registro').appendChild(p); $('#dock-registro').scrollTop = 1e9;
  }
  function abrirDock(k, foco, texto) {
    if (!dock || !global.Agentes) return;
    const cambio = k && k !== global.Agentes.actual;
    if (k) global.Agentes.actual = k;
    dock.classList.add('abierto'); pintarDock();
    if (texto) mensaje('ag', texto);
    else if (cambio || !$('#dock-registro').children.length) mensaje('ag', global.Agentes.AGENTES[global.Agentes.actual].saludo);
    if (foco) setTimeout(() => $('#dock-entrada').focus(), 60);
  }
  function enviarMensaje(t) {
    t = t.trim(); if (!t) return;
    mensaje('tu', t);
    if (global.CuevaSonido) global.CuevaSonido.tic(1320);
    $('#dock').classList.add('pensando');
    setTimeout(() => {
      $('#dock').classList.remove('pensando');
      const r = global.Agentes.responder(t);
      pintarDock();
      r.textos.forEach((x, i) => setTimeout(() => mensaje('ag', x, i === r.textos.length - 1 ? r.acciones : null), i * 380));
      if (r.analisis) actualizarTu(r.analisis);
      if (global.Genoma) global.Genoma.recompensa('agente', r.agente);
      ordenarServiciosSuave();
    }, 380);
  }
  let reordenado = 0;
  function ordenarServiciosSuave() { if (Date.now() - reordenado > 20000) { reordenado = Date.now(); ordenarServicios(); } }
  function accion(a) {
    const salir = () => { if (global.CuevaMundo && global.CuevaMundo.explorando) global.CuevaMundo.explorar(false); };
    if (a.tipo === 'escena') verEnMundo(a.id);
    else if (a.tipo === 'servicio') { salir(); setTimeout(() => global.CuevaMundo && global.CuevaMundo.elegirServicio(a.id, true), 200); }
    else if (a.tipo === 'triat') { salir(); setTimeout(() => { if (a.texto) $('#tr-texto').value = a.texto; global.CuevaSitio && global.CuevaSitio.ir('triat'); if (a.texto) setTimeout(analizarTriat, 900); }, 250); }
    else if (a.tipo === 'ir') { salir(); setTimeout(() => global.CuevaSitio && global.CuevaSitio.ir(a.seccion), 250); }
    else if (a.tipo === 'contacto') { salir(); prepararContacto(); }
  }
  function prepararContacto() {
    const R = global.Agentes.resumen();
    const perfilTxt = { construccion: 'Constructora o industrializador', vivienda: 'Promotora o propiedad', publica: 'Administración pública', industria: 'Industria y logística', territorio: 'Operador territorial', inversion: 'Inversor o socio tecnológico' };
    const intTxt = { consultoria: 'Consultoría', analitica: 'Analítica', implantacion: 'Implantación', licencia: 'Licencia', franquicia: 'Franquicia', laboratorio: 'Laboratorio' };
    const f = $('#formulario'); if (!f) return;
    if (R.sector && perfilTxt[R.sector] && R.pSector > .4) f.perfil.value = perfilTxt[R.sector];
    if (R.servicio && intTxt[R.servicio] && R.pServicio > .3) f.interes.value = intTxt[R.servicio];
    const lineas = $$('#dock-registro .msg.tu').map(x => '· ' + x.firstChild.textContent).slice(-6);
    if (lineas.length) f.mensaje.value = 'Lo que hablé con el agente CUEVA:\n' + lineas.join('\n');
    if (global.Genoma) global.Genoma.recompensa('contacto', R.servicio);
    global.CuevaSitio && global.CuevaSitio.ir('contacto');
  }
  if (dock) {
    $('#dock-boton').addEventListener('click', () => { if (dock.classList.contains('abierto')) return dock.classList.remove('abierto'); const p = dock.classList.contains('tiene-aviso') && pistaPendiente; dock.classList.remove('tiene-aviso', 'nota'); p ? abrirDock(p[0], true, p[1]) : abrirDock(null, true); });
    $('#dock-cerrar').addEventListener('click', () => dock.classList.remove('abierto'));
    $('#dock-form').addEventListener('submit', e => { e.preventDefault(); const v = $('#dock-entrada').value; $('#dock-entrada').value = ''; enviarMensaje(v); });
    $$('#dock-chips button').forEach(b => b.addEventListener('click', () => enviarMensaje(b.textContent)));
  }
  // agente de contexto: al llegar a cada sección se ofrece el especialista adecuado (una vez)
  const SEC_AGENTE = { servicios: 'consultoria', triat: 'analitica', nucleo: 'licencia', construccion: 'implantacion', edificios: 'analitica', ecosistema: 'laboratorio', red: 'franquicia' };
  const PISTAS = {
    triat: 'Si me cuentas tu caso, en tres minutos tienes un diagnóstico con hoja de ruta.',
    nucleo: '¿Quieres saber qué incluye la licencia de CUEVA OS?',
    construccion: 'Pincha en la placa o en la neurona: cada punto tiene su ficha.',
    edificios: '¿Te explico cómo funciona el mantenimiento predictivo?',
    ecosistema: '¿Te cuento cómo encaja cada pieza del ecosistema?',
    red: '¿Te interesa operar CUEVA en tu territorio? Te explico los tres niveles.'
  };
  const sugeridos = new Set(); let pistaPendiente = null;
  const ioSec = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting || !dock || dock.classList.contains('abierto')) return;
    const id = e.target.id, ag = SEC_AGENTE[id];
    if (!ag || sugeridos.has(id) || !PISTAS[id]) return;
    sugeridos.add(id); global.Agentes.actual = ag; pintarDock();
    const n = $('#dock-nota'); n.textContent = PISTAS[id];
    pistaPendiente = [ag, PISTAS[id]];
    n.style.visibility = 'hidden'; dock.classList.add('nota');
    const r = n.getBoundingClientRect();
    const choca = $$('main > section').some(s => { const q = s.getBoundingClientRect(); if (q.bottom < 0 || q.top > innerHeight) return false; return $$('h1, h2, h3, .parrafo, .mundo-ficha, .constelacion, .srv-col > *, .capas, .niveles, .incluye, .tr-col, .formulario, .terminal, .faq, .cinta', s).some(e => { const z = e.getBoundingClientRect(); return r.left < z.right && r.right > z.left && r.top < z.bottom && r.bottom > z.top; }); }) || !!$('#fichas .ficha');
    n.style.visibility = '';
    if (choca) { dock.classList.remove('nota'); dock.classList.add('tiene-aviso'); return; }
    n.onclick = () => { dock.classList.remove('nota'); abrirDock(ag, true, PISTAS[id]); };
    clearTimeout(n._t); n._t = setTimeout(() => dock.classList.remove('nota'), 9000);
  }), { threshold: .45 });
  Object.keys(SEC_AGENTE).forEach(id => { const s = doc.getElementById(id); if (s) ioSec.observe(s); });

  // ═════════ TRIAT Pro ═════════
  const T = global.Triat;
  ['Constructora: perdemos el rastro de las piezas y vamos con retrasos', 'Ayuntamiento: los avisos tardan en cerrarse y decidimos sin datos', 'Planta industrial: averías sin aviso y queremos previsiones', 'Queremos ser franquicia en nuestra región'].forEach(t => {
    const b = doc.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', () => { $('#tr-texto').value = t; analizarTriat(); });
    $('#tr-chips') && $('#tr-chips').appendChild(b);
  });
  function analizarTriat() {
    if (!T || !global.Cerebro) return;
    const txt = $('#tr-texto').value.trim(); if (!txt) { $('#tr-texto').focus(); return; }
    const E = T.interpretar(txt), A = E.analisis;
    global.Agentes && global.Agentes.responder(txt);
    if (global.Genoma) global.Genoma.recompensa('triat', E.servicio);
    sugeridos.add('triat'); if (dock) dock.classList.remove('nota');
    const barra = (n, p, col) => '<div class="tr-bar"><span>' + esc(n) + '</span><i style="--p:' + Math.round(p * 100) + '%;--c:' + col + '"></i><b>' + Math.round(p * 100) + '%</b></div>';
    const SECT = { construccion: 'Construcción', vivienda: 'Vivienda', publica: 'Administración pública', industria: 'Industria y logística', territorio: 'Operador territorial', inversion: 'Inversión', desconocido: 'Sin determinar' };
    const DOL = { trazabilidad: 'Trazabilidad', coordinacion: 'Coordinación', mantenimiento: 'Mantenimiento', datos: 'Datos y decisiones', seguridad: 'Seguridad y continuidad', crecimiento: 'Crecimiento' };
    $('#tr-entendido').hidden = false;
    $('#tr-entendido').innerHTML = '<h4>Lo que he entendido <small>transformer propio · ' + A.palabras + ' palabras</small></h4>' +
      barra('Sector · ' + SECT[A.sector.clase], A.sector.p, '#56DCE6') +
      barra('Busca · ' + (NOMBRE_SRV[A.servicio.clase] || 'Orientación general'), A.servicio.p, '#FF6B4A') +
      A.dolores.filter((d, i) => i === 0 || d.p > .35).slice(0, 3).map(d => barra('Dolor · ' + DOL[d.clase], d.p, '#F59E0B')).join('') +
      barra('Urgencia · ' + A.urgencia.clase, A.urgencia.p, '#00D4AA');
    $('#tr-paso2').hidden = false; $('#tr-preguntas').hidden = false;
    $('#tr-preguntas').innerHTML = T.DIM.map((d, i) => '<div class="tr-q"><p><b>' + d.nombre + '</b> ' + esc(d.pregunta) + '</p><div class="tr-esc" role="group" aria-label="' + esc(d.nombre) + '">' +
      T.NIVELES.map((n, j) => '<button type="button" data-i="' + i + '" data-j="' + j + '" aria-pressed="' + (E.respuestas[i] === j) + '">' + n + '</button>').join('') + '</div></div>').join('');
    $$('#tr-preguntas button').forEach(b => b.addEventListener('click', () => { E.respuestas[+b.dataset.i] = +b.dataset.j; $$('button', b.parentNode).forEach(x => x.setAttribute('aria-pressed', String(x === b))); resultadosTriat(false); }));
    E.supuestos = T.supuestosBase();
    construirSliders();
    resultadosTriat(true);
  }
  function construirSliders() {
    const S = T.E.supuestos, defs = [
      ['volumen', 'Unidades o eventos al mes', 20, 5000, 10, ''], ['sinEvidencia', 'Sin evidencia hoy', 0, 80, 1, '%'], ['probIncidencia', 'Acaban en incidencia', 1, 50, 1, '%'],
      ['costeIncidencia', 'Coste medio por incidencia', 50, 10000, 50, ' €'], ['horasIncidencia', 'Horas por incidencia', 1, 40, 1, ' h']];
    $('#tr-sliders').innerHTML = defs.map(([k, n, mn, mx, st, u]) => '<label><span>' + n + ' <b id="sv-' + k + '">' + S[k] + u + '</b></span><input type="range" min="' + mn + '" max="' + mx + '" step="' + st + '" value="' + S[k] + '" data-k="' + k + '" data-u="' + u + '"></label>').join('') +
      '<p class="tr-sup">Supuestos de CUEVA: elimina entre <b>' + S.reduccion[0] + '–' + S.reduccion[1] + ' %</b> de los casos sin evidencia y anticipa <b>' + S.deteccion[0] + '–' + S.deteccion[1] + ' %</b> de las incidencias.</p>';
    $$('#tr-sliders input').forEach(r => r.addEventListener('input', () => { S[r.dataset.k] = +r.value; $('#sv-' + r.dataset.k).textContent = r.value + r.dataset.u; clearTimeout(construirSliders.t); construirSliders.t = setTimeout(simularTriat, 120); }));
  }
  function resultadosTriat(primera) {
    const m = T.madurez();
    $('#tr-vacio').hidden = true; $('#tr-bloques').hidden = false;
    T.radar($('#tr-radar'), m.valores, T.DIM.map(d => d.nombre), '#56DCE6');
    $('#tr-ind').textContent = m.indice; $('#tr-nivel').textContent = m.nivel;
    $('#tr-proceso').innerHTML = T.proceso().map(e => '<li style="--k:' + e.calor.toFixed(2) + '"><span>' + esc(e.n) + '</span>' + (e.calor > .55 ? '<em>punto crítico</em>' : '') + '</li>').join('');
    $('#tr-ruta').innerHTML = T.hojaDeRuta().map(f => '<li><span class="f">Fase ' + f.fase + '</span><b>' + esc(f.nombre) + '</b><small>' + f.entregables.map(esc).join(' · ') + '</small></li>').join('');
    simularTriat();
    if (primera) $('#tr-res').scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'nearest' });
  }
  function simularTriat() {
    const r = T.simular(T.E.supuestos, 3000);
    const eur = v => Math.round(v).toLocaleString('es-ES') + ' €';
    T.histograma($('#tr-hist'), r.ahorro.muestras, '#00D4AA', [[r.ahorro.p10, 'p10'], [r.ahorro.p50, 'p50'], [r.ahorro.p90, 'p90']]);
    $('#tr-cifras').innerHTML = '<div><small>Incidencias evitadas al mes</small><b>' + r.evitadas.p50 + '</b><span>' + r.evitadas.p10 + '–' + r.evitadas.p90 + '</span></div>' +
      '<div><small>Coste evitado al mes</small><b>' + eur(r.ahorro.p50) + '</b><span>' + eur(r.ahorro.p10) + '–' + eur(r.ahorro.p90) + '</span></div>' +
      '<div><small>Horas liberadas al mes</small><b>' + Math.round(r.horas.p50) + ' h</b><span>' + Math.round(r.horas.p10) + '–' + Math.round(r.horas.p90) + ' h</span></div>';
    T.E.ultimo = r;
  }
  if (T) {
    $('#tr-analizar').addEventListener('click', analizarTriat);
    $('#tr-texto').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) analizarTriat(); });
    $('#tr-informe').addEventListener('click', informeTriat);
    $('#tr-enviar').addEventListener('click', () => { const f = $('#formulario'), m = T.madurez(); if (f) f.mensaje.value = 'Diagnóstico TRIAT · madurez ' + m.indice + '/100 (' + m.nivel + ')\nHoja de ruta: ' + T.hojaDeRuta().map(x => x.nombre).join(' → ') + '\n\nMi caso: ' + T.E.texto; prepararContacto(); });
  }
  function informeTriat() {
    const m = T.madurez(), r = T.E.ultimo, ruta = T.hojaDeRuta(), fecha = new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
    const radar = $('#tr-radar').toDataURL('image/png');
    const htmlDoc = '<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Diagnóstico TRIAT · CUEVA</title><style>body{margin:0;background:#05070A;color:#EEF2F7;font:15px/1.6 "Segoe UI",system-ui,sans-serif}main{max-width:860px;margin:auto;padding:56px 32px}h1{font-weight:300;font-size:44px;margin:.2em 0}small,.k{font:12px Consolas,monospace;letter-spacing:.14em;text-transform:uppercase;color:#56DCE6}.g{display:grid;grid-template-columns:320px 1fr;gap:32px;align-items:center}.b{border-top:1px solid #222a35;padding:18px 0}li{margin:6px 0}b{color:#fff}.n{color:#A9B3C2;font-size:13px}</style></head><body><main>' +
      '<small>CUEVA · Diagnóstico TRIAT · ' + esc(fecha) + '</small><h1>Madurez ' + m.indice + '/100 · ' + esc(m.nivel) + '</h1>' +
      '<div class="g"><img src="' + radar + '" width="320" alt="Radar de madurez"><div><p class="k">Tu caso</p><p>' + esc(T.E.texto) + '</p><p class="k">Dimensiones más débiles</p><p>' + m.debiles.map(x => esc(x.d.nombre)).join(' y ') + '</p></div></div>' +
      '<div class="b"><p class="k">Proceso y puntos críticos</p><p>' + T.proceso().map(e => (e.calor > .55 ? '<b>' + esc(e.n) + ' ⚠</b>' : esc(e.n))).join(' → ') + '</p></div>' +
      '<div class="b"><p class="k">Hoja de ruta</p><ol>' + ruta.map(f => '<li><b>' + esc(f.nombre) + '</b> — ' + f.entregables.map(esc).join(' · ') + '</li>').join('') + '</ol></div>' +
      (r ? '<div class="b"><p class="k">Simulación orientativa (Monte Carlo, 3.000 escenarios)</p><p>Incidencias evitadas al mes: <b>' + r.evitadas.p50 + '</b> (p10–p90: ' + r.evitadas.p10 + '–' + r.evitadas.p90 + ')<br>Coste evitado al mes: <b>' + Math.round(r.ahorro.p50).toLocaleString('es-ES') + ' €</b> (' + Math.round(r.ahorro.p10).toLocaleString('es-ES') + '–' + Math.round(r.ahorro.p90).toLocaleString('es-ES') + ' €)</p><p class="n">Supuestos: ' + Object.entries(T.E.supuestos).map(([k, v]) => k + ' = ' + v).join(' · ') + '. Es una simulación con supuestos editables, no un compromiso de resultados.</p></div>' : '') +
      '<p class="n">Generado en el navegador por TRIAT (modelo propio entrenado con ejemplos sintéticos). Contacto: ' + CORREO + '</p></main></body></html>';
    const a = doc.createElement('a'); a.href = URL.createObjectURL(new Blob([htmlDoc], { type: 'text/html' })); a.download = 'diagnostico-triat-cueva.html'; doc.body.appendChild(a); a.click(); a.remove();
  }

  // ═════════ PANEL DEL GENOMA ═════════
  const dlg = $('#genoma');
  function abrirGenoma() {
    if (!dlg || !global.Genoma) return;
    const G = global.Genoma, k = G.tono, T0 = G.TONOS[k], P = G.posteriores(), ctx = G.contexto() || {};
    $('#genoma-cuerpo').innerHTML = '<p class="cap-k">Tu versión de CUEVA</p><h3>' + esc(T0.nombre) + '</h3>' +
      '<p>La base es siempre la misma: los servicios. Lo que cambia es cómo te los presentamos. Esta página aprende de cómo se usa y evoluciona con el tiempo.</p>' +
      '<ul class="g-motivos">' + G.motivos.map(m => '<li>' + esc(m) + '</li>').join('') + '<li>franja: ' + esc(ctx.franja || '—') + ' · visitas en este equipo: ' + (G.datos ? G.datos.visitas : 1) + (G.servidor ? ' · aprendizaje compartido con el servidor' : ' · aprendizaje local') + '</li></ul>' +
      '<p class="cap-k">Tonos · probabilidad de éxito estimada (Beta)</p>' + Object.keys(G.TONOS).map(t => { const v = P.tonos[t] || { media: .5, n: 0, e: 0 }; return '<div class="tu-f' + (t === k ? ' yo' : '') + '"><span>' + esc(G.TONOS[t].nombre) + ' · ' + v.e + '/' + v.n + '</span><i style="--p:' + Math.round(v.media * 100) + '%;--c:#56DCE6"></i></div>'; }).join('') +
      '<div class="g-acc">' + Object.keys(G.TONOS).filter(t => t !== k).map(t => '<a href="?tono=' + t + '#inicio">Ver tono ' + esc(G.TONOS[t].nombre) + '</a>').join('') + '</div>' +
      '<button type="button" class="boton boton-fantasma" id="genoma-borrar">Borrar lo que esta web ha aprendido en mi equipo</button>';
    $('#genoma-borrar').addEventListener('click', () => { G.borrar(); $('#genoma-borrar').textContent = 'Borrado. Se aplicará en la próxima visita.'; });
    dlg.showModal();
  }
  $('#genoma-chip') && $('#genoma-chip').addEventListener('click', abrirGenoma);
  $('#genoma-cerrar') && $('#genoma-cerrar').addEventListener('click', () => dlg.close());
  dlg && dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

  // pregunta directa a un agente (desde una ficha del mundo o un servicio)
  function preguntar(agente, texto) {
    abrirDock(agente, false);
    setTimeout(() => enviarMensaje(texto), 260);
  }
  function contacto(servicio) {
    const f = $('#formulario');
    if (global.CuevaMundo && global.CuevaMundo.explorando) global.CuevaMundo.explorar(false);
    setTimeout(() => { prepararContacto(); if (f && servicio && NOMBRE_SRV[servicio]) f.interes.value = NOMBRE_SRV[servicio]; }, 120);
  }
  global.CuevaPlataforma = { abrirDock, analizarTriat, abrirGenoma, preguntar, contacto, pintarDock };
})(window);

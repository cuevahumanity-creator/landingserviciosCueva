/* CUEVA · Mundo vivo
   La página es el mundo: puntos vivos anclados a la materia, fichas al estilo OS Smart City con hilo y retícula,
   servicios que reordenan el mundo, modo explorar (órbita libre, zoom, brújula, mundos) y temas de fondo. */
(function (global) {
  'use strict';
  const doc = document, html = doc.documentElement;
  const $ = (s, r) => (r || doc).querySelector(s), $$ = (s, r) => Array.from((r || doc).querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const Motor = global.Motor, P = global.CuevaPuntos;
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ESTADO = { ok: '#00D4AA', aviso: '#F59E0B', alerta: '#FF6B4A', info: '#56DCE6', off: '#5B6678' };
  const ancho = () => innerWidth >= 1000;

  // ═════════ TEMAS ═════════
  const TEMAS = { noche: 0, grafito: 1, niebla: 2 };
  const META = { noche: '#05070A', grafito: '#1C232C', niebla: '#E7ECF0' };
  function tema(t, guardar) {
    if (!(t in TEMAS)) t = 'niebla';
    html.dataset.tema = t;
    if (Motor && Motor.listo) Motor.tema(TEMAS[t]);
    $$('.temas button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tema === t)));
    const m = $('meta[name="theme-color"]'); if (m) m.content = META[t];
    if (guardar) try { localStorage.setItem('cueva.tema.v5', t); } catch (e) { }
    global.dispatchEvent(new CustomEvent('cueva:tema', { detail: t }));
  }
  $$('.temas button').forEach(b => b.addEventListener('click', () => { tema(b.dataset.tema, true); if (global.CuevaSonido) global.CuevaSonido.tic(880); }));
  tema(html.dataset.tema);
  (function esperarMotor() { if (Motor && Motor.listo) Motor.tema(TEMAS[html.dataset.tema] != null ? TEMAS[html.dataset.tema] : 2, true); else setTimeout(esperarMotor, 50); })();

  // ═════════ FICHAS (estilo OS Smart City) ═════════
  const icono = (n, c) => '<svg viewBox="0 0 24 24" fill="none" stroke="' + (c || 'currentColor') + '" stroke-width="1.5" stroke-linecap="square">' + (P.ICONOS[n] || P.ICONOS.nucleo) + '</svg>';
  function htmlFicha(d, o) {
    o = o || {};
    const col = d.color || '#56DCE6';
    let h = '<i class="esq a"></i><i class="esq b"></i><i class="esq c"></i><i class="esq d"></i><i class="acento"></i>';
    h += '<header class="f-cab"><span class="f-ico">' + icono(d.icono, col) + '</span><div class="f-tit"><h4>' + esc(d.nombre) + '</h4><p>' + esc(d.sub || '') + '</p></div>';
    h += '<span class="f-tag">ilustrativo</span>' + (d.chip ? '<span class="f-chip" style="--e:' + d.chip[1] + '"><i></i>' + esc(d.chip[0]) + '</span>' : '') + '</header>';
    if (d.texto) h += '<p class="f-sec">qué resolvemos</p><p class="f-texto">' + esc(d.texto) + '</p>';
    if (d.filas && d.filas.length) {
      h += '<p class="f-sec">' + esc(d.seccion || 'datos') + '</p><ul class="f-filas">' +
        d.filas.map(f => '<li style="--e:' + (ESTADO[f[2]] || f[2] || ESTADO.info) + '"><span>' + esc(f[0]) + '</span><b>' + esc(f[1]) + '</b></li>').join('') + '</ul>';
    }
    if (d.proceso && d.proceso.length) {
      const k = d.paso == null ? -1 : d.paso;
      h += '<p class="f-sec">' + esc(d.tituloProceso || 'proceso') + '</p><ol class="f-proc" style="--n:' + d.proceso.length + '">' +
        d.proceso.map((p, i) => '<li class="' + (i < k ? 'hecho' : i === k ? 'ahora' : '') + '"><i></i><span>' + esc(p) + '</span></li>').join('') + '</ol>';
    }
    if (d.extra) h += d.extra;
    if (d.dato) h += '<p class="f-sec">¿sabías que?</p><p class="f-dato">' + esc(d.dato) + '</p>';
    if (o.acciones && o.acciones.length) h += '<div class="f-acc">' + o.acciones.map((a, i) => '<button type="button" data-a="' + i + '"' + (i === 0 ? ' class="prim"' : '') + '>' + esc(a.t) + '</button>').join('') + '</div>';
    h += '<footer class="f-pie"><span>CUEVA OS · ' + esc(o.pie || 'ficha') + '</span><span>' + (o.fija ? '' : 'esc · cerrar') + '</span></footer>';
    if (!o.fija) h += '<button type="button" class="f-cerrar" aria-label="Cerrar la ficha">×</button>';
    return h;
  }

  const capaFichas = $('#fichas'), svg = $('#hilos'), capaPuntos = $('#puntos');
  const NS = 'http://www.w3.org/2000/svg';
  const abiertas = [];   // { el, d, ancla (3D) | anclaFn, linea, ret, fija, vence, sobre }
  function crearHilo(col) {
    const g = doc.createElementNS(NS, 'g'); g.setAttribute('class', 'hilo'); g.style.setProperty('--c', col);
    g.innerHTML = '<polyline class="h-l"/><g class="h-ret"><path d="M-14 -7V-14H-7M7 -14H14V-7M14 7V14H7M-7 14H-14V7"/><rect x="-2.5" y="-2.5" width="5" height="5"/></g>';
    svg.appendChild(g); return g;
  }
  function abrirFicha(d, ancla, o) {
    o = o || {};
    if (!o.fija) cerrarFichas(false);
    const el = doc.createElement('article');
    el.className = 'ficha' + (o.fija ? ' fija' : '') + (o.clase ? ' ' + o.clase : '');
    el.style.setProperty('--c', d.color || '#56DCE6');
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', d.nombre);
    el.innerHTML = htmlFicha(d, o);
    (o.contenedor || capaFichas).appendChild(el);
    const f = { el, d, ancla, fija: !!o.fija, vence: performance.now() + 14000, sobre: false, hilo: o.contenedor ? null : crearHilo(d.color || '#56DCE6'), pos: null, en: o.contenedor ? 'movil' : 'mundo', o };
    el.addEventListener('pointerenter', () => { f.sobre = true; }); el.addEventListener('pointerleave', () => { f.sobre = false; f.vence = performance.now() + 9000; });
    const x = $('.f-cerrar', el); if (x) x.addEventListener('click', () => cerrar(f));
    $$('.f-acc button', el).forEach(b => b.addEventListener('click', () => { const a = o.acciones[+b.dataset.a]; if (a && a.fn) a.fn(); }));
    abiertas.push(f);
    if (d.grupo && Motor.listo) Motor.resaltar(d.grupo);
    requestAnimationFrame(() => el.classList.add('abierta'));
    if (global.CuevaSonido) global.CuevaSonido.tic(1180);
    return f;
  }
  function cerrar(f) {
    const i = abiertas.indexOf(f); if (i < 0) return;
    abiertas.splice(i, 1);
    f.el.classList.remove('abierta'); f.el.classList.add('cerrando');
    if (f.hilo) f.hilo.remove();
    setTimeout(() => f.el.remove(), 320);
    if (f.d.grupo && Motor.listo) Motor.resaltar(0);
    $$('.punto.activo', capaPuntos).forEach(p => p.classList.remove('activo'));
  }
  function cerrarFichas(incluirFijas) { abiertas.slice().forEach(f => { if (incluirFijas || !f.fija) cerrar(f); }); }

  // colocación: cerca del ancla, fuera del texto de la sección y dentro de la ventana
  function zonasTexto() {
    if (html.classList.contains('explorando')) return Array.from(doc.querySelectorAll('.ex-rotulo, .ex-salir, .ex-brujula, .ex-mundos, .ex-ayuda, .dock')).map(e => e.getBoundingClientRect()).map(r => ({ left: r.left - 12, top: r.top - 12, right: r.right + 12, bottom: r.bottom + 12 }));
    const act = doc.getElementById(html.dataset.seccion || 'inicio'); if (!act) return [];
    return $$('.contenedor > *, .srv-col > *, .nucleo-texto > *, .mundo-ficha', act).map(e => e.getBoundingClientRect()).filter(r => r.width > 0 && r.bottom > 0 && r.top < innerHeight);
  }
  const solape = (a, b) => Math.max(0, Math.min(a.r, b.right) - Math.max(a.l, b.left)) * Math.max(0, Math.min(a.b, b.bottom) - Math.max(a.t, b.top));
  function colocar(f, ax, ay) {
    const W = f.el.offsetWidth, H = f.el.offsetHeight, m = 14, top = 84, bot = innerHeight - 16;
    const zt = zonasTexto(), cand = [];
    [70, 130].forEach(dx => [-.2, -.6, -.95, .05].forEach(fy => { cand.push([ax + dx, ay + fy * H]); cand.push([ax - dx - W, ay + fy * H]); }));
    cand.push([ax - W / 2, ay + 60], [ax - W / 2, ay - 60 - H]);
    for (let x = m; x <= innerWidth - W - m; x += 60) for (let y = top; y <= bot - H; y += 50) cand.push([x, y]);
    let mejor = null, mc = 1e18;
    for (let [x, y] of cand) {
      x = Math.max(m, Math.min(innerWidth - W - m, x)); y = Math.max(top, Math.min(bot - H, y));
      const r = { l: x, t: y, r: x + W, b: y + H };
      let c = Math.hypot(x + W / 2 - ax, y + H / 2 - ay) * .5;
      zt.forEach(z => { c += solape(r, z) * (html.classList.contains('explorando') ? .5 : .08); });
      if (ax > r.l - 8 && ax < r.r + 8 && ay > r.t - 8 && ay < r.b + 8) c += 60000;   // nunca tapar el propio punto
      abiertas.forEach(o => { if (o !== f && o.pos && o.en === 'mundo') c += solape(r, { left: o.pos[0], top: o.pos[1], right: o.pos[0] + o.el.offsetWidth, bottom: o.pos[1] + o.el.offsetHeight }) * .1; });
      if (c < mc) { mc = c; mejor = [x, y]; }
    }
    f.pos = mejor;
    f.el.style.transform = 'translate3d(' + mejor[0].toFixed(0) + 'px,' + mejor[1].toFixed(0) + 'px,0)';
  }

  // ═════════ PUNTOS VIVOS ═════════
  let puntos = [];   // { d, el, forma, origen, servicio }
  function crearPunto(d, forma, origen) {
    const el = doc.createElement('button'); el.type = 'button'; el.className = 'punto'; el.tabIndex = -1;
    el.style.setProperty('--c', d.color || '#56DCE6');
    el.innerHTML = '<span class="p-ret"><i></i><i></i><i></i><i></i></span><span class="p-nucleo"></span><span class="p-et"><b></b><small>clic · ver su ficha</small></span>';
    $('b', el).textContent = d.nombre;
    el.addEventListener('click', e => { e.stopPropagation(); abrirPunto(pt); });
    capaPuntos.appendChild(el);
    const pt = { d, el, forma, origen, v: 0 };
    return pt;
  }
  function abrirPunto(pt) {
    $$('.punto.activo', capaPuntos).forEach(p => p.classList.remove('activo')); pt.el.classList.add('activo');
    const d = pt.d;
    const acciones = [];
    if (d.agente) acciones.push({ t: 'Preguntar al agente', fn: () => global.CuevaPlataforma && global.CuevaPlataforma.preguntar(d.agente, d.pregunta || ('Cuéntame más sobre ' + d.nombre)) });
    if (pt.servicio) acciones.push({ t: 'Ver el servicio', fn: () => elegirServicio(pt.servicio, true) });
    acciones.push({ t: 'Pedir propuesta', fn: () => { cerrarFichas(false); if (global.CuevaPlataforma) global.CuevaPlataforma.contacto(d.agente || (pt.servicio && pt.servicio)); } });
    const f = abrirFicha(d, pt.d.p, { acciones, pie: pt.origen });
    f.punto = pt;
    if (pt.q) colocar(f, pt.q[0], pt.q[1]);
    if (global.Genoma) global.Genoma.recompensa('escena', d.agente || pt.servicio);
  }
  function construirPuntos() {
    puntos.forEach(p => p.el.remove()); puntos = [];
    Object.keys(P.PUNTOS).forEach(forma => P.PUNTOS[forma].forEach(d => puntos.push(crearPunto(d, forma, 'mundo ' + NOMBRES[forma].toLowerCase()))));
    P.SERVICIOS.forEach(s => {
      let lista = s.puntos;
      if (s.id === 'franquicia' && global.Formas && global.Formas.ciudades) {
        const cs = global.Formas.ciudades().sort((a, b) => b.t - a.t).slice(0, 3);
        const niv = [['Nivel III · franquicia territorial', 'operación completa de un territorio'], ['Nivel II · implantador', 'equipo propio y cartera'], ['Nivel I · partner certificado', 'proyectos con soporte central']];
        lista = cs.map((c, i) => ({ p: c.p, nombre: c.n, sub: niv[i][0], icono: 'mapa', filas: [['Nivel', niv[i][0].split(' · ')[0], i === 0 ? 'aviso' : 'info'], ['Alcance', niv[i][1], 'info'], ['Estado', 'territorio ilustrativo', 'off']], proceso: ['Nivel I', 'Nivel II', 'Nivel III'], paso: 2 - i, dato: 'La disponibilidad de cada territorio se estudia caso a caso.' }));
      }
      lista.forEach(d => { const dd = Object.assign({ color: s.color, agente: s.id, pregunta: '¿Qué incluye ' + s.nombre.toLowerCase() + '?' }, d); const pt = crearPunto(dd, s.forma, 'servicio · ' + s.nombre.toLowerCase()); pt.servicio = s.id; puntos.push(pt); });
    });
  }
  const NOMBRES = { nucleo: 'Núcleo', flujo: 'Materia en movimiento', capas: 'Cinco capas', obra: 'Obra', neuronas: 'Edificio vivo', ciudad: 'Ciudad', industria: 'Industria', red: 'Red de servicios', territorio: 'Territorio', orbitas: 'Ecosistema', texto: 'Firma' };
  // en qué secciones se ven los puntos sin entrar en el modo explorar
  const SECCIONES_PUNTOS = { inicio: 1, servicios: 1, nucleo: 1, mundos: 1, construccion: 1, edificios: 1, ciudad: 1, industria: 1 };

  // ═════════ SERVICIOS (la base fija) ═════════
  const lista = $('#srv-lista'), seccionSrv = $('#servicios');
  let srvActual = null, fichaSrv = null, perfil = null;
  function construirServicios(orden) {
    if (!lista) return;
    lista.innerHTML = '';
    orden.forEach((id, i) => {
      const s = P.SERVICIOS.find(x => x.id === id); if (!s) return;
      const li = doc.createElement('li');
      li.innerHTML = '<button type="button" data-srv="' + s.id + '" style="--c:' + s.color + '"><span class="s-n">' + String(i + 1).padStart(2, '0') + '</span><span class="s-ico">' + icono(s.icono, s.color) + '</span><span class="s-t">' + esc(s.nombre) + '<small>' + esc(s.lema) + '</small></span><span class="s-paso" aria-hidden="true"></span></button>';
      $('button', li).addEventListener('click', () => elegirServicio(s.id, true));
      $('button', li).addEventListener('pointerenter', () => { if (global.CuevaSonido) global.CuevaSonido.tic(700 + i * 60); });
      lista.appendChild(li);
    });
    if (perfil) marcarRuta();
    if (srvActual) marcarLista();
  }
  function marcarLista() { $$('button', lista).forEach(b => b.setAttribute('aria-current', String(b.dataset.srv === srvActual))); }
  function datosServicio(s) {
    return {
      nombre: s.titulo, sub: s.lema, icono: s.icono, color: s.color, chip: s.chip, texto: s.resuelve,
      seccion: 'qué entregamos', filas: s.entregables.map((e, i) => ['0' + (i + 1), e, 'ok']),
      tituloProceso: 'cómo trabajamos', proceso: s.proceso, paso: -1,
      extra: '<p class="f-sec">cómo lo medimos</p><p class="f-texto">' + esc(s.mide) + '</p><p class="f-sec">para quién</p><p class="f-texto">' + esc(s.para) + '</p>',
      dato: s.dato
    };
  }
  function elegirServicio(id, usuario) {
    const s = P.SERVICIOS.find(x => x.id === id); if (!s) return;
    srvActual = id; marcarLista();
    if (seccionSrv) seccionSrv.dataset.forma = s.forma;
    const enSeccion = html.dataset.seccion === 'servicios' || !usuario;
    if (Motor.listo && (html.dataset.seccion === 'servicios' || html.classList.contains('explorando'))) Motor.forma(s.forma, { dur: 1.9 });
    if (fichaSrv) { cerrar(fichaSrv); fichaSrv = null; }
    const acciones = [
      { t: 'Hablar con su agente', fn: () => global.CuevaPlataforma && global.CuevaPlataforma.preguntar(s.id, '¿Qué incluye ' + s.nombre.toLowerCase() + ' y por dónde empezaríamos?') },
      { t: 'Diagnóstico TRIAT', fn: () => global.CuevaSitio && global.CuevaSitio.ir('triat') },
      { t: 'Pedir propuesta', fn: () => global.CuevaPlataforma && global.CuevaPlataforma.contacto(s.id) }
    ];
    const movil = !ancho();
    fichaSrv = abrirFicha(datosServicio(s), null, { fija: true, acciones, pie: 'servicio ' + s.n + ' / 06', clase: 'ficha-servicio', contenedor: movil ? $('#srv-movil') : null });
    fichaSrv.servicio = s;
    if (usuario) {
      if (global.Genoma) global.Genoma.recompensa('servicio', id);
      if (global.CuevaSonido) global.CuevaSonido.tic(990);
      if (!enSeccion && global.CuevaSitio) global.CuevaSitio.ir('servicios');
    }
    if (global.Agentes) global.Agentes.actual = id;
    if (global.CuevaPlataforma) global.CuevaPlataforma.pintarDock();
  }
  function marcarRuta() {
    const r = P.RUTAS[perfil]; if (!r) return;
    $$('button', lista).forEach(b => { const k = r[0].indexOf(b.dataset.srv); b.classList.toggle('en-ruta', k >= 0); $('.s-paso', b).textContent = k >= 0 ? 'paso ' + (k + 1) : ''; });
    $('#ruta-texto').innerHTML = r[1];
  }
  function elegirPerfil(p, silencio) {
    perfil = p;
    $$('#perfiles button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.perfil === p)));
    marcarRuta();
    if (!silencio) elegirServicio(P.RUTAS[p][0][0], true);
  }
  $$('#perfiles button').forEach(b => b.addEventListener('click', () => elegirPerfil(b.dataset.perfil)));

  // la ficha del servicio solo vive mientras la sección está a la vista
  let seccionAntes = null;
  function alCambiarSeccion(id) {
    if (id === seccionAntes) return; seccionAntes = id;
    if (html.classList.contains('explorando')) return;
    cerrarFichas(false);
    if (Motor.listo) Motor.zoom(id === 'servicios' && ancho() ? 1.3 : 1);
    if (id === 'servicios') {
      if (!srvActual) { const orden = ordenActual(); elegirServicio(orden[0], false); }
      else if (!fichaSrv) elegirServicio(srvActual, false);
      else if (Motor.listo) { const s = P.SERVICIOS.find(x => x.id === srvActual); Motor.forma(s.forma, { dur: 1.6 }); }
    } else if (fichaSrv && fichaSrv.en === 'mundo') { cerrar(fichaSrv); fichaSrv = null; }
  }
  function ordenActual() {
    const tono = global.Genoma && global.Genoma.TONOS && global.Genoma.TONOS[global.Genoma.tono];
    const perfilAg = global.Agentes ? global.Agentes.perfil.servicio : null;
    return global.Genoma && global.Genoma.ordenServicios ? global.Genoma.ordenServicios(perfilAg, tono && tono.agente) : P.SERVICIOS.map(s => s.id);
  }

  // ═════════ MODO EXPLORAR ═════════
  const hud = $('#explorar-hud');
  let explorando = false, scrollGuardado = 0, formaEx = 'nucleo';
  const MUNDOS = ['nucleo', 'flujo', 'capas', 'obra', 'neuronas', 'ciudad', 'industria', 'red', 'territorio', 'orbitas'];
  const nav = $('#ex-mundos');
  if (nav) MUNDOS.forEach((m, i) => {
    const b = doc.createElement('button'); b.type = 'button'; b.dataset.m = m;
    b.innerHTML = '<span>' + (i + 1 < 10 ? i + 1 : 0) + '</span>' + esc(NOMBRES[m]);
    b.addEventListener('click', () => irMundo(m));
    nav.appendChild(b);
  });
  function irMundo(m) {
    formaEx = m; cerrarFichas(false);
    if (Motor.listo) Motor.forma(m, { dur: 2.1 });
    $$('button', nav).forEach(b => b.setAttribute('aria-current', String(b.dataset.m === m)));
    $('#ex-mundo').textContent = NOMBRES[m];
    const n = puntos.filter(p => p.forma === m && (!p.servicio || m === 'territorio' || !(P.PUNTOS[m] && P.PUNTOS[m].length))).length;
    $('#ex-puntos').textContent = n + (n === 1 ? ' punto vivo' : ' puntos vivos');
  }
  function explorar(on) {
    if (!Motor || !Motor.listo || on === explorando) return;
    explorando = on;
    if (on) {
      scrollGuardado = scrollY;
      formaEx = Motor.estado().forma; if (formaEx === 'caos' || formaEx === 'texto') formaEx = 'nucleo';
      cerrarFichas(true); fichaSrv = null;
      html.classList.add('explorando');
      hud.hidden = false;
      Motor.explorar(true); Motor.lado(0); Motor.intensidad(1);
      irMundo(formaEx);
      if (global.CuevaSonido) global.CuevaSonido.transicion();
      if (global.Genoma) global.Genoma.recompensa('escena', null);
    } else {
      cerrarFichas(true); fichaSrv = null;
      html.classList.remove('explorando');
      hud.hidden = true;
      Motor.explorar(false);
      scrollTo(0, scrollGuardado);
      seccionAntes = null;
      if (global.CuevaSitio && global.CuevaSitio.reanudar) global.CuevaSitio.reanudar();
    }
  }
  $('#btn-explorar') && $('#btn-explorar').addEventListener('click', () => explorar(true));
  $$('[data-explorar]').forEach(b => b.addEventListener('click', () => explorar(true)));
  $('#ex-salir') && $('#ex-salir').addEventListener('click', () => explorar(false));
  addEventListener('wheel', e => {
    if (!explorando) return;
    if (e.target.closest && e.target.closest('.ficha, .dock')) return;
    e.preventDefault();
    Motor.zoom(Motor.zoomActual * Math.exp(e.deltaY * .0011));
  }, { passive: false, capture: true });
  // pellizco en móvil
  let pinza = null;
  addEventListener('touchstart', e => { if (explorando && e.touches.length === 2) pinza = { d: Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY), z: Motor.zoomActual }; }, { passive: true });
  addEventListener('touchmove', e => { if (pinza && e.touches.length === 2) { const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); Motor.zoom(pinza.z * pinza.d / d); } }, { passive: true });
  addEventListener('touchend', () => { pinza = null; }, { passive: true });
  // en táctil, arrastrar orbita dentro del modo explorar
  let toque = null;
  addEventListener('touchstart', e => { if (explorando && e.touches.length === 1 && !e.target.closest('button, .ficha, .dock')) toque = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now() }; }, { passive: true });
  addEventListener('touchmove', e => { if (!toque || e.touches.length !== 1) return; const x = e.touches[0].clientX, y = e.touches[0].clientY, t = performance.now(); Motor.orbitar(-(x - toque.x), y - toque.y, (t - toque.t) / 1000); toque = { x, y, t }; }, { passive: true });
  addEventListener('touchend', () => { if (toque) { Motor.soltar(); toque = null; } }, { passive: true });

  addEventListener('keydown', e => {
    if (e.target && e.target.closest && e.target.closest('input, textarea, select, dialog')) return;
    if (e.key === 'Escape') {
      const noFija = abiertas.filter(f => !f.fija);
      if (noFija.length) { cerrar(noFija[noFija.length - 1]); e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (explorando) { explorar(false); e.preventDefault(); e.stopImmediatePropagation(); }
      return;
    }
    if ((e.key === 'e' || e.key === 'E') && !e.ctrlKey && !e.metaKey && !e.altKey && html.classList.contains('listo') && !html.classList.contains('cine')) { explorar(!explorando); e.preventDefault(); return; }
    if (!explorando) return;
    if (/^[0-9]$/.test(e.key)) { const i = e.key === '0' ? 9 : +e.key - 1; if (MUNDOS[i]) irMundo(MUNDOS[i]); e.preventDefault(); }
    else if (e.key === '+' || e.key === '=') Motor.zoom(Motor.zoomActual * .85);
    else if (e.key === '-') Motor.zoom(Motor.zoomActual / .85);
    else if (e.key === 'ArrowLeft') { Motor.orbitar(-40, 0, .05); Motor.soltar(); }
    else if (e.key === 'ArrowRight') { Motor.orbitar(40, 0, .05); Motor.soltar(); }
    else if (e.key === 'ArrowUp') { Motor.orbitar(0, -30, .05); Motor.soltar(); }
    else if (e.key === 'ArrowDown') { Motor.orbitar(0, 30, .05); Motor.soltar(); }
  }, true);

  // ═════════ ZONAS OCUPADAS: nada del mundo se dibuja encima del contenido ═════════
  const SEL_CONTENIDO = 'h1, h2, h3, .parrafo, .entradilla, .acciones-heroe, .genoma-chip, .etiqueta, .mundo-ficha, .constelacion, .srv-col > *, .capas, .niveles, .incluye, .tr-col, .formulario, .terminal, .faq, .cinta, .manifiesto-texto, .tres-verbos, .nota, .ruta-texto, .lista-accesible, .cabecera-seccion';
  const zc = { t: 0, contenido: [], fijos: [] }, rango = doc.createRange(), TEXTOS = /^H[1-3]$/;
  const caja = r => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
  function zonas() {
    const ahora = performance.now(); if (ahora - zc.t < 140) return zc; zc.t = ahora;
    const contenido = [];
    if (!html.classList.contains('explorando')) {
      $$('main > section').forEach(s => {
        const r = s.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
        $$(SEL_CONTENIDO, s).forEach(e => {
          const q = e.getBoundingClientRect(); if (q.width <= 2 || q.bottom < 0 || q.top > innerHeight) return;
          // en los textos cuenta lo que ocupan sus líneas, no la caja entera del bloque
          if (TEXTOS.test(e.tagName) || e.classList.contains('parrafo') || e.classList.contains('entradilla') || e.classList.contains('etiqueta')) {
            rango.selectNodeContents(e); for (const l of rango.getClientRects()) if (l.width > 1) contenido.push({ left: l.left - 6, right: l.right + 6, top: l.top - 2, bottom: l.bottom + 2 });
          } else contenido.push(caja(q));
        });
      });
    }
    const fijos = $$('.barra, .rail, #dock, .ex-rotulo, .ex-salir, .ex-brujula, .ex-mundos, .ex-ayuda, #fichas .ficha').map(e => caja(e.getBoundingClientRect())).filter(r => r.right - r.left > 2);
    if (global.CuevaMovil && CuevaMovil.activo) contenido.push(...CuevaMovil.hojas());   // móvil: la hoja de contenido entera
    zc.contenido = contenido; zc.fijos = fijos;
    // las etiquetas de ciudad del mapa tampoco se ponen encima del texto
    document.querySelectorAll('.anot-ciudad').forEach(el => {
      const r = el.querySelector('.anot-texto').getBoundingClientRect(), c = el.querySelector('i').getBoundingClientRect();
      const q = r.width > 0 ? { left: Math.min(r.left, c.left), right: Math.max(r.right, c.right), top: Math.min(r.top, c.top), bottom: Math.max(r.bottom, c.bottom) } : caja(c);   // sin nombre visible cuenta solo el punto
      el.classList.toggle('tapada', contenido.some(z => solapa(q, z, 4)));
    });
    // el botón del equipo de agentes se aparta al borde si el contenido pasa por debajo
    const dk = $('#dock');
    if (dk) {
      const r = dk.getBoundingClientRect(), choca = !dk.classList.contains('abierto') && contenido.some(z => solapa(r, z, 6)); dk.classList.toggle('apartado', choca);
      // la nota del agente tampoco tapa: si el contenido o una ficha pasan por debajo, se recoge en un aviso sobre el botón
      const n = $('#dock-nota');
      if (n && dk.classList.contains('nota')) { const q = n.getBoundingClientRect(); if (contenido.concat($$('#fichas .ficha').map(e => caja(e.getBoundingClientRect()))).some(z => solapa(q, z, 4))) { dk.classList.remove('nota'); dk.classList.add('tiene-aviso'); } }
    }
    return zc;
  }
  const solapa = (a, b, m) => a.left - m < b.right && a.right + m > b.left && a.top - m < b.bottom && a.bottom + m > b.top;
  function libre(x, y, r) { const z = zonas(), q = { left: x - r, right: x + r, top: y - r, bottom: y + r }; return !z.contenido.some(c => solapa(q, c, 4)) && !z.fijos.some(c => solapa(q, c, 2)); }

  // ═════════ BUCLE: proyectar puntos, hilos y fichas ═════════
  const aguja = $('#ex-aguja'), zoomTxt = $('#ex-zoom');
  function bucle() {
    requestAnimationFrame(bucle);
    if (!Motor || !Motor.listo || !html.classList.contains('listo') || html.classList.contains('cine')) { capaPuntos.style.opacity = '0'; return; }
    capaPuntos.style.opacity = '';
    zonas();   // zonas ocupadas, dock que se aparta y etiquetas de ciudad (también sin puntos en pantalla)
    const sec = html.dataset.seccion, pagina = SECCIONES_PUNTOS[sec] && ancho();
    const formaVis = Motor.estado().forma;
    const c0 = Motor.proyectar([0, 0, 0]), prof0 = c0 ? c0[2] : 18;
    for (const pt of puntos) {
      let w = Motor.peso(pt.forma);
      // puntos de servicio: solo con su servicio elegido (o en el modo explorar para territorio/órbitas)
      if (pt.servicio) {
        const enSrv = sec === 'servicios' && srvActual === pt.servicio && !explorando;
        const exSolo = explorando && !(P.PUNTOS[pt.forma] && P.PUNTOS[pt.forma].length) && pt.forma === formaVis;
        if (!enSrv && !exSolo) w = 0;
      } else if (!explorando && (!pagina || sec === 'servicios')) w = 0;
      pt.v += (w - pt.v) * .14;
      if (pt.v < .03) { if (pt.el.style.visibility !== 'hidden') pt.el.style.visibility = 'hidden'; continue; }
      const q = Motor.proyectar(pt.d.p);
      if (!q || q[0] < 20 || q[0] > innerWidth - 20 || q[1] < 80 || q[1] > innerHeight - 30) { pt.el.style.visibility = 'hidden'; continue; }
      if (!libre(q[0], q[1], 18) && !(pt.el.classList.contains('activo') && abiertas.some(f => f.punto === pt))) { pt.v *= .6; if (pt.v < .05) { pt.el.style.visibility = 'hidden'; continue; } }
      const prof = Math.max(.35, Math.min(1, 1.25 - (q[2] - prof0) / 9));
      pt.el.style.visibility = 'visible';
      pt.el.style.opacity = (pt.v * prof).toFixed(3);
      pt.el.style.transform = 'translate3d(' + q[0].toFixed(1) + 'px,' + q[1].toFixed(1) + 'px,0) scale(' + (.78 + .22 * prof).toFixed(3) + ')';
      pt.el.classList.toggle('izq', q[0] > innerWidth - 260);
      pt.q = q;
    }
    // fichas y hilos
    const ahora = performance.now();
    for (const f of abiertas.slice()) {
      if (!f.fija && !f.sobre && ahora > f.vence) { cerrar(f); continue; }
      if (f.en !== 'mundo') continue;
      let a = null;
      if (f.punto) a = f.punto.el.style.visibility === 'visible' ? f.punto.q : null;
      else if (f.servicio) {
        const pts = puntos.filter(p => p.servicio === f.servicio.id && p.q && p.el.style.visibility === 'visible');
        a = pts.length ? pts[0].q : Motor.proyectar([0, 0, 0]);
      }
      if (f.fija) {
        // ficha del servicio: anclada a la derecha, a media altura
        const W = f.el.offsetWidth, H = f.el.offsetHeight, x = innerWidth - W - Math.max(58, innerWidth * .05), y = Math.max(88, Math.min(innerHeight - H - 96, (innerHeight - H) / 2 + 8));
        if (!f.pos || Math.abs(f.pos[0] - x) > 1 || Math.abs(f.pos[1] - y) > 1) { f.pos = [x, y]; f.el.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'; }
      } else if (a && (!f.pos || Math.hypot(f.pos[0] + f.el.offsetWidth / 2 - a[0], f.pos[1] + f.el.offsetHeight / 2 - a[1]) > 640)) colocar(f, a[0], a[1]);
      if (!f.hilo) continue;
      if (!a || !f.pos) { f.hilo.style.opacity = '0'; continue; }
      f.hilo.style.opacity = '1';
      const W = f.el.offsetWidth, H = f.el.offsetHeight;
      const lado = a[0] < f.pos[0] ? f.pos[0] : a[0] > f.pos[0] + W ? f.pos[0] + W : null;
      let ex, ey;
      if (lado != null) { ex = lado; ey = Math.max(f.pos[1] + 24, Math.min(f.pos[1] + H - 24, a[1])); }
      else { ex = Math.max(f.pos[0] + 24, Math.min(f.pos[0] + W - 24, a[0])); ey = a[1] < f.pos[1] ? f.pos[1] : f.pos[1] + H; }
      const mx = lado != null ? ex + (a[0] < ex ? -28 : 28) : ex, my = lado != null ? ey : ey + (a[1] < ey ? -28 : 28);
      $('.h-l', f.hilo).setAttribute('points', a[0].toFixed(1) + ',' + a[1].toFixed(1) + ' ' + mx.toFixed(1) + ',' + my.toFixed(1) + ' ' + ex.toFixed(1) + ',' + ey.toFixed(1));
      $('.h-ret', f.hilo).setAttribute('transform', 'translate(' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + ')');
    }
    // brújula y escala del modo explorar
    if (explorando && aguja) {
      const o = Motor.orbita; const ang = -((o.yawCam + o.yaw) * 180 / Math.PI) % 360;
      aguja.parentNode.style.transform = 'rotate(' + ang.toFixed(1) + 'deg)';
      zoomTxt.textContent = (1 / Motor.zoomActual).toFixed(1).replace('.', ',') + '×';
    }
    if (sec !== seccionAntes) alCambiarSeccion(sec);
  }
  // clic en el vacío del modo explorar: cierra la ficha abierta
  addEventListener('click', e => { if (explorando && !e.target.closest('.ficha, .punto, button, .dock, a')) cerrarFichas(false); });
  addEventListener('resize', () => { abiertas.forEach(f => { f.pos = null; }); if (fichaSrv && ((fichaSrv.en === 'movil') === ancho())) { const id = srvActual; cerrar(fichaSrv); fichaSrv = null; if (html.dataset.seccion === 'servicios' || !ancho()) elegirServicio(id, false); } });

  // escuadras y barra de acento en todas las tarjetas (mismo lenguaje que las fichas)
  const ESQ = '<i class="esq a"></i><i class="esq b"></i><i class="esq c"></i><i class="esq d"></i><i class="acento"></i>';
  function tarjetas() { $$('.tarjeta').forEach(t => { if (!t.querySelector(':scope > .esq')) t.insertAdjacentHTML('beforeend', ESQ); }); }
  function iniciar() {
    tarjetas();
    construirPuntos();
    construirServicios(ordenActual());
    if (!ancho()) elegirServicio(ordenActual()[0], false);
    bucle();
  }
  // espera a que el genoma haya elegido el tono (ordena los servicios)
  const arrancar = () => (global.CuevaGenomaListo || Promise.resolve()).then(iniciar, iniciar);
  if (doc.readyState === 'complete') arrancar(); else addEventListener('load', arrancar);

  global.CuevaMundo = { tema, abrirFicha, cerrarFichas, elegirServicio, elegirPerfil, explorar, irMundo, reordenar: () => construirServicios(ordenActual()), get servicio() { return srvActual; }, get explorando() { return explorando; } };
})(window);

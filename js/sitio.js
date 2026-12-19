/* CUEVA · Orquestación de la página
   Arranque, desplazamiento → materia, raíl, HUD, cursor, consola, modelos, red y contacto. */
(function (global) {
  'use strict';

  // Correo de destino del formulario. Confirmar antes de publicar.
  const CORREO = 'info@cueva.info';

  const doc = document, html = doc.documentElement;
  const $ = (s, r) => (r || doc).querySelector(s);
  const $$ = (s, r) => Array.from((r || doc).querySelectorAll(s));
  const reducido = global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tactil = global.matchMedia('(pointer: coarse)').matches;
  const Motor = global.Motor;
  let motorOk = false;

  // ───────── motor 3D ─────────
  try { motorOk = Motor.iniciar($('#lienzo'), { reducido }); } catch (e) { console.warn(e); motorOk = false; }
  if (!motorOk) html.classList.add('sin-gl');
  // Una forma elegida a mano (arranque, consola) manda hasta que la persona vuelve a desplazarse
  let manual = false, recorrido = 0;
  if (motorOk) { const original = Motor.forma; Motor.forma = (n, o) => { manual = true; recorrido = 0; original(n, o); }; }
  const suave = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;

  // ───────── arranque ─────────
  const LOG = [
    ['montando núcleo', 'cueva-os 4.0'],
    ['capa de materia', 'placas · tags'],
    ['neuronas de campo', 'vector · órbita · titán · atlas'],
    ['gemelo vivo', 'sincronizado'],
    ['agentes', 'la IA propone · tú apruebas'],
    ['red de territorios', 'abierta']
  ];
  let arrancado = false;
  function arrancar() {
    const capa = $('#arranque'), log = $('.arranque-log'), barra = $('.arranque-barra i');
    let i = 0, fin = false;
    const terminar = () => {
      if (fin) return; fin = true;
      capa.classList.add('fin');
      html.classList.add('listo');
      arrancado = true;
      if (estado.actual && estado.actual.id !== 'inicio') manual = false;
      revisar(true);
      setTimeout(() => { if (scrollY < 10) manual = false; revisar(true); }, 2600);
      removeEventListener('keydown', saltar); capa.removeEventListener('pointerdown', saltar);
    };
    const saltar = () => { while (i < LOG.length) paso(true); terminar(); };
    const paso = (ya) => {
      if (i >= LOG.length) return;
      const l = LOG[i++];
      const li = doc.createElement('li');
      li.innerHTML = '<span>›</span><b></b><span></span>';
      li.querySelector('b').textContent = l[0];
      li.lastChild.textContent = l[1];
      li.dataset.ok = 'ok';
      log.appendChild(li);
      barra.style.width = (i / LOG.length * 100) + '%';
      if (!ya) { if (i < LOG.length) setTimeout(paso, 260); else setTimeout(terminar, 520); }
    };
    addEventListener('keydown', saltar); capa.addEventListener('pointerdown', saltar);
    if (Motor.listo) setTimeout(() => Motor.forma('nucleo', { dur: 3.4 }), reducido ? 0 : 350);
    if (reducido) { saltar(); return; }
    setTimeout(paso, 420);
  }

  // ───────── secciones, raíl y HUD ─────────
  const secciones = $$('[data-forma]');
  const rail = $('.rail');
  secciones.forEach(s => {
    const a = doc.createElement('a'); a.href = '#' + s.id; a.innerHTML = '<span></span>';
    a.firstChild.textContent = s.dataset.cap; a.setAttribute('aria-label', s.dataset.cap);
    rail.appendChild(a); s._rail = a;
  });
  const enlacesMenu = $$('.menu a');
  const estado = { actual: null };
  const movil = () => innerWidth < 960;

  function revisar(forzar) {
    if (html.classList.contains('explorando')) return;
    const mid = innerHeight * .5;
    let act = null;
    for (const s of secciones) { const r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom >= mid) { act = s; break; } }
    if (!act) act = secciones[0];
    const r = act.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (mid - r.top) / r.height));
    if (Motor.listo) Motor.scroll(reducido ? 0 : (p - .5) * 2);
    // materia guiada por el desplazamiento: entre dos secciones, la forma se transforma con el scroll
    if (Motor.listo && arrancado && !manual) {
      const Z = innerHeight * .75;
      let par = null;
      for (let i = 0; i < secciones.length - 1; i++) {
        const lim = secciones[i + 1].getBoundingClientRect().top;
        const d = (mid - (lim - Z / 2)) / Z;
        if (d > 0 && d < 1) { par = [secciones[i], secciones[i + 1], d]; break; }
      }
      const intDe = s => { const v = +s.dataset.int || 1; return movil() && s.classList.contains('mundo') ? v * .8 : v; };
      if (par) {
        const t = suave(0, 1, par[2]);
        Motor.par(par[0].dataset.forma, par[1].dataset.forma, t);
        Motor.lado(lerp(+par[0].dataset.lado || 0, +par[1].dataset.lado || 0, t));
        Motor.intensidad(lerp(intDe(par[0]), intDe(par[1]), t));
        estado.transicion = par[0].dataset.forma !== par[1].dataset.forma ? par[0].dataset.forma + ' → ' + par[1].dataset.forma + ' ' + Math.round(t * 100) + '%' : '';
      } else {
        Motor.par(act.dataset.forma, act.dataset.forma, 1);
        Motor.lado(+act.dataset.lado || 0);
        Motor.intensidad(intDe(act));
        estado.transicion = '';
      }
    }
    if (act !== estado.actual || forzar) {
      const antes = estado.actual;
      estado.actual = act;
      html.dataset.seccion = act.id;
      if (Motor.listo && arrancado) Motor.resaltar(0);
      if (antes && antes.dataset.forma !== act.dataset.forma && global.CuevaSonido && !manual) global.CuevaSonido.transicion();
      secciones.forEach(s => s._rail.classList.toggle('activo', s === act));
      const id = act.id === 'construccion' || act.id === 'edificios' || act.id === 'ciudad' || act.id === 'industria' ? 'mundos' : act.id === 'manifiesto' ? 'servicios' : act.id;
      enlacesMenu.forEach(a => a.classList.toggle('activo', a.getAttribute('href') === '#' + id));
    }
    const hf = $('#hud-forma'); if (hf) hf.textContent = estado.transicion || (Motor.listo ? Motor.estado().forma : act.dataset.forma);
    manifiesto();
    $('.barra').classList.toggle('solida', scrollY > 40);
    const pr = $('.progreso i'); if (pr) pr.style.transform = 'scaleX(' + Math.max(0, Math.min(1, scrollY / Math.max(1, doc.documentElement.scrollHeight - innerHeight))).toFixed(4) + ')';
  }
  let pendiente = false;
  let ultimoY = scrollY;
  addEventListener('scroll', () => {
    // el desplazamiento suave avanza en pasos pequeños: se acumula la distancia recorrida desde la última forma manual
    if (arrancado && manual) { recorrido += Math.abs(scrollY - ultimoY); if (recorrido > 48) manual = false; }
    ultimoY = scrollY;
    if (!pendiente) { pendiente = true; requestAnimationFrame(() => { pendiente = false; revisar(); }); }
  }, { passive: true });
  addEventListener('resize', () => { revisar(true); });

  setInterval(() => {
    const h = $('#hud-hora'); if (h) h.textContent = new Date().toLocaleTimeString('es-ES');
    if (Motor.listo) { const e = Motor.estado(); $('#hud-fps').textContent = e.fps; $('#hud-part').textContent = e.particulas.toLocaleString('es-ES'); }
    else { $('#hud-fps').textContent = '—'; $('#hud-part').textContent = 'estática'; }
  }, 500);

  // ───────── manifiesto: palabra a palabra ─────────
  const man = $('#manifiesto'), manTexto = $('#manifiesto-texto');
  const CLAVE = /^(memoria\.|mudo\.|decide)$/i;
  const palabras = manTexto.textContent.trim().split(/\s+/).map(w => {
    const s = doc.createElement('span'); s.className = 'p' + (CLAVE.test(w) ? ' clave' : ''); s.textContent = w; return s;
  });
  manTexto.textContent = '';
  palabras.forEach((s, i) => { manTexto.appendChild(s); if (i < palabras.length - 1) manTexto.appendChild(doc.createTextNode(' ')); });
  const verbos = $$('.tres-verbos span');
  function manifiesto() {
    const r = man.getBoundingClientRect();
    const p = reducido ? 1 : Math.max(0, Math.min(1, -r.top / (r.height - innerHeight)));
    const n = Math.round(Math.min(1, p / .78) * palabras.length);
    palabras.forEach((s, i) => s.classList.toggle('on', i < n));
    verbos.forEach((v, i) => v.classList.toggle('on', p > .8 + i * .05));
  }

  // ───────── revelado y descifrado ─────────
  const GLIFOS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·/<>#*';
  function descifrar(el) {
    const nodos = Array.from(el.childNodes).filter(n => n.nodeType === 3 && n.textContent.trim());
    const nodo = nodos[nodos.length - 1];
    if (!nodo || reducido) return;
    const final = nodo.textContent; let f = 0; const total = 26;
    const paso = () => {
      f++;
      nodo.textContent = final.split('').map((c, i) => (c === ' ' || i < (f / total) * final.length) ? c : GLIFOS[(Math.random() * GLIFOS.length) | 0]).join('');
      if (f < total) requestAnimationFrame(paso); else nodo.textContent = final;
    };
    paso();
  }
  const revelables = $$('.sec:not(.heroe) .h2, .sec .h3, .sec:not(.heroe) .parrafo, .capas, .chips, .perfiles, .modelos-rejilla, .niveles, .incluye, .rejilla-consola .terminal, .formulario, .constelacion, .cabecera-seccion');
  revelables.forEach(el => el.classList.add('revelar'));
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('visto');
    if (e.target.hasAttribute('data-descifrar')) descifrar(e.target);
    io.unobserve(e.target);
  }), { threshold: .15, rootMargin: '0px 0px -8% 0px' });
  revelables.concat($$('.sec:not(.heroe) [data-descifrar]')).forEach(el => io.observe(el));

  // ───────── puntero → materia, cursor, imanes ─────────
  const cursor = $('.cursor');
  let cx = innerWidth / 2, cy = innerHeight / 2, rx = cx, ry = cy;
  const INTERACTIVO = 'a, button, input, select, textarea, label, summary, .terminal, .constelacion, dialog, .modelo, .nivel';
  addEventListener('pointermove', e => {
    cx = e.clientX; cy = e.clientY;
    if (Motor.listo) Motor.raton(cx / innerWidth * 2 - 1, -(cy / innerHeight * 2 - 1), !e.target.closest('.terminal, .constelacion, .formulario, dialog'));
    if (!tactil) {
      cursor.classList.add('activo');
      cursor.classList.toggle('sobre', !!e.target.closest('a, button, summary, select, .modelo'));
      cursor.classList.toggle('libre', arrancado && motorOk && !e.target.closest(TEXTO + ', .pulso, .cinta'));
    }
  }, { passive: true });
  doc.addEventListener('pointerleave', () => { if (Motor.listo) Motor.raton(0, 0, false); cursor.classList.remove('activo'); });
  addEventListener('blur', () => { if (Motor.listo) Motor.raton(0, 0, false); });
  // Arrastrar en un espacio libre orbita la escena; un clic sin arrastre lanza una onda
  const TEXTO = 'p, h1, h2, h3, h4, li, a, button, input, select, textarea, label, summary, details, form, .terminal, .constelacion, dialog, .anot-ciudad, .cine-salir, .punto, .ficha, .dock, .explorar-hud, .tarjeta';
  let arrastre = null;
  addEventListener('pointerdown', e => {
    cursor.classList.add('pulsa');
    if (e.button !== 0 || e.target.closest(TEXTO) || !Motor.listo || !arrancado) return;
    arrastre = { x: e.clientX, y: e.clientY, t: performance.now(), movido: 0, raton: e.pointerType === 'mouse' };
    if (arrastre.raton) e.preventDefault();
  });
  addEventListener('pointermove', e => {
    if (!arrastre || !arrastre.raton) return;
    const dx = e.clientX - arrastre.x, dy = e.clientY - arrastre.y, ahora = performance.now();
    arrastre.movido += Math.abs(dx) + Math.abs(dy);
    if (arrastre.movido > 6) { html.classList.add('orbitando'); Motor.orbitar(-dx, dy, (ahora - arrastre.t) / 1000); }
    arrastre.x = e.clientX; arrastre.y = e.clientY; arrastre.t = ahora;
  });
  addEventListener('pointerup', e => {
    cursor.classList.remove('pulsa');
    if (!arrastre) return;
    if (arrastre.movido <= 6) {
      Motor.raton(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight * 2 - 1), true);
      Motor.onda(1);
      if (global.CuevaSonido) global.CuevaSonido.onda();
    }
    Motor.soltar(); html.classList.remove('orbitando'); arrastre = null;
  });
  if (tactil) addEventListener('touchend', () => { if (Motor.listo) Motor.raton(0, 0, false); }, { passive: true });
  (function moverCursor() {
    rx += (cx - rx) * .2; ry += (cy - ry) * .2;
    cursor.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
    requestAnimationFrame(moverCursor);
  })();
  if (!tactil && !reducido) {
    $$('.magnetico').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.transform = 'translate(' + (e.clientX - r.left - r.width / 2) * .22 + 'px,' + (e.clientY - r.top - r.height / 2) * .32 + 'px)';
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
    $$('.modelo').forEach(m => {
      m.addEventListener('pointermove', e => {
        const r = m.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        m.style.transform = 'perspective(900px) rotateY(' + x * 8 + 'deg) rotateX(' + -y * 8 + 'deg) translateY(-4px)';
      });
      m.addEventListener('pointerleave', () => { m.style.transform = ''; });
    });
  }

  // ───────── capas del núcleo ─────────
  const botonesCapa = $$('#capas button');
  let ultimaInteraccion = 0, capaAuto = 0;
  function marcarCapa(n, auto) {
    botonesCapa.forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.capa === n)));
    if (Motor.listo && estado.actual && estado.actual.id === 'nucleo') Motor.resaltar(n);
    if (!auto && global.CuevaSonido) global.CuevaSonido.tic(660 + n * 110);
  }
  botonesCapa.forEach(b => {
    const n = +b.dataset.capa;
    const ir = () => { ultimaInteraccion = performance.now(); marcarCapa(n); };
    b.addEventListener('pointerenter', ir); b.addEventListener('focus', ir); b.addEventListener('click', ir);
  });
  $('#capas').addEventListener('pointerleave', () => { ultimaInteraccion = performance.now() - 3000; });
  setInterval(() => {
    if (!estado.actual || estado.actual.id !== 'nucleo' || performance.now() - ultimaInteraccion < 6000 || reducido) return;
    capaAuto = capaAuto % 5 + 1; marcarCapa(capaAuto, true);
  }, 2600);

  // ───────── niveles de la red ─────────
  $$('#niveles button').forEach(b => {
    const n = +b.dataset.nivel;
    const on = () => { $$('#niveles button').forEach(x => x.classList.toggle('on', x === b)); if (Motor.listo) Motor.resaltar(n); };
    b.addEventListener('pointerenter', on); b.addEventListener('focus', on); b.addEventListener('click', on);
  });
  $('#niveles').addEventListener('pointerleave', () => { $$('#niveles button').forEach(x => x.classList.remove('on')); if (Motor.listo) Motor.resaltar(0); });

  // ───────── formulario ─────────
  const form = $('#formulario');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(form);
    const nombre = (d.get('nombre') || '').trim();
    if (!nombre) { form.nombre.classList.add('invalido'); form.nombre.focus(); $('#formulario-nota').textContent = 'Escribe tu nombre para preparar el mensaje.'; return; }
    form.nombre.classList.remove('invalido');
    const asunto = 'CUEVA · ' + d.get('interes') + (d.get('organizacion') ? ' · ' + d.get('organizacion') : '');
    const cuerpo = ['Nombre: ' + nombre, 'Organización: ' + (d.get('organizacion') || '—'), 'Perfil: ' + d.get('perfil'), 'Interés: ' + d.get('interes'), '', (d.get('mensaje') || '')].join('\n');
    location.href = 'mailto:' + CORREO + '?subject=' + encodeURIComponent(asunto) + '&body=' + encodeURIComponent(cuerpo);
    $('#formulario-nota').textContent = 'Mensaje preparado en tu gestor de correo. Si no se abrió, escríbenos a ' + CORREO + '.';
    if (Motor.listo) { Motor.liberar(1); setTimeout(() => Motor.forma('texto', { forzar: true }), 900); }
  });
  const PERFIL_TXT = { constructora: 'Constructora o industrializador', promotora: 'Promotora o propiedad', publica: 'Administración pública', industria: 'Industria y logística', operador: 'Operador territorial', socio: 'Inversor o socio tecnológico' };
  const INTERES_TXT = { 'Consultoría': 'Consultoría', 'Analítica': 'Analítica', 'Implantación': 'Implantación', 'Licencia': 'Licencia', 'Franquicia': 'Franquicia', 'Laboratorio': 'Laboratorio' };

  // ───────── consola y paleta ─────────
  const paleta = $('#paleta');
  const cerrarPaleta = () => { if (paleta.open) paleta.close(); };
  new global.Consola($('#terminal-sec'), { titulo: 'sesión local' });
  const consolaPaleta = new global.Consola($('#terminal-paleta'), { titulo: 'paleta · Esc para cerrar', cerrar: cerrarPaleta });
  function abrirPaleta() { if (paleta.open) return; paleta.showModal(); consolaPaleta.input.focus(); setTimeout(() => consolaPaleta.input.focus(), 60); if (global.CuevaSonido) global.CuevaSonido.tic(1200); }
  $('#btn-paleta').addEventListener('click', abrirPaleta);
  paleta.addEventListener('click', e => { if (e.target === paleta) cerrarPaleta(); });
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); paleta.open ? cerrarPaleta() : abrirPaleta(); }
    else if (e.key === '/' && !e.target.closest('input, textarea, select, [contenteditable]') && arrancado) { e.preventDefault(); abrirPaleta(); }
  });

  // ───────── sonido y menú ─────────
  $('#btn-sonido').addEventListener('click', e => {
    const v = global.CuevaSonido.alternar();
    e.currentTarget.setAttribute('aria-pressed', String(!!v));
    e.currentTarget.setAttribute('aria-label', v ? 'Silenciar sonido' : 'Activar sonido');
  });
  const btnMenu = $('#btn-menu'), menu = $('#menu');
  btnMenu.addEventListener('click', () => { const ab = menu.classList.toggle('abierto'); btnMenu.setAttribute('aria-expanded', String(ab)); });
  enlacesMenu.forEach(a => a.addEventListener('click', () => { menu.classList.remove('abierto'); btnMenu.setAttribute('aria-expanded', 'false'); }));

  // ───────── pulso del sistema (demostración) ─────────
  const EVENTOS = [
    ['#FF6B4A', 'placa J4', 'identidad verificada'], ['#00D4AA', 'neurona vector', 'lectura sincronizada'], ['#0EA5E9', 'gemelo', 'posición actualizada'],
    ['#F59E0B', 'aviso urbano', 'cierre validado'], ['#56DCE6', 'agente', 'propuesta en revisión'], ['#00D4AA', 'neurona titán', 'operando sin red'],
    ['#FF6B4A', 'lote 12', 'custodia transferida'], ['#0EA5E9', 'nexo', 'entrega de vivienda'], ['#F59E0B', 'territorio', 'nodo incorporado'], ['#56DCE6', 'persona', 'aprobó la propuesta']
  ];
  const listaPulso = $('#pulso-lista');
  function latir() {
    const e = EVENTOS[(Math.random() * EVENTOS.length) | 0];
    const li = doc.createElement('li');
    li.innerHTML = '<span style="color:#4F5A6C"></span> <b></b> <span></span>';
    li.children[0].textContent = new Date().toLocaleTimeString('es-ES');
    li.children[1].textContent = e[1]; li.children[1].style.color = e[0];
    li.children[2].textContent = '· ' + e[2];
    listaPulso.appendChild(li);
    while (listaPulso.children.length > 5) listaPulso.firstChild.remove();
  }
  if (!reducido) { latir(); setInterval(latir, 1900); } else latir();

  // ───────── constelación ─────────
  if (global.Constelacion) global.Constelacion.iniciar($('#constelacion-lienzo'), $('#nodo-ficha'), $('#ecosistema-lista'));

  // ───────── aviso breve ─────────
  const aviso = $('#aviso');
  let avisoT = 0;
  function avisar(htmlTexto, ms) {
    aviso.innerHTML = htmlTexto;
    aviso.classList.add('ver');
    clearTimeout(avisoT);
    avisoT = setTimeout(() => aviso.classList.remove('ver'), ms || 4200);
  }

  // ───────── desplazamiento inercial ─────────
  const inercial = !tactil && !reducido;
  let objetivo = scrollY, actual = scrollY, animando = false, cine = false, cineV = 0, ultimoPaso = 0;
  const maxY = () => doc.documentElement.scrollHeight - innerHeight;
  if (inercial) html.classList.add('js-scroll');
  function paso(ahora) {
    const dt = Math.min(.05, (ahora - (ultimoPaso || ahora)) / 1000); ultimoPaso = ahora;
    if (cine) {
      const sec = estado.actual;
      const lento = sec && (sec.id === 'manifiesto') ? .55 : 1;
      objetivo = Math.min(maxY(), objetivo + innerHeight * .16 * lento * dt);
      $('.cine-barra i').style.width = (scrollY / maxY() * 100) + '%';
      if (objetivo >= maxY() - 1 && Math.abs(actual - objetivo) < 2) salirCine();
    }
    actual += (objetivo - actual) * (cine ? .2 : .11);
    if (Math.abs(objetivo - actual) < .4 && !cine) { actual = objetivo; animando = false; }
    global.scrollTo(0, actual);
    if (animando) requestAnimationFrame(paso); else ultimoPaso = 0;
  }
  function arrancarPaso() { if (!animando) { animando = true; ultimoPaso = 0; requestAnimationFrame(paso); } }
  function desplazarA(el) {
    const y = Math.max(0, Math.min(maxY(), el.getBoundingClientRect().top + scrollY - (el.id === 'inicio' ? 0 : 0)));
    if (!inercial) { global.scrollTo({ top: y, behavior: reducido ? 'auto' : 'smooth' }); return; }
    objetivo = y; actual = scrollY; arrancarPaso();
  }
  if (inercial) {
    addEventListener('wheel', e => {
      if (e.ctrlKey || e.defaultPrevented || html.classList.contains('explorando')) return;
      if (e.target.closest('dialog, .terminal-cuerpo, textarea, select, .menu.abierto, .ficha, .dock-panel, #puerta, .lista-scroll')) return;
      e.preventDefault();
      if (cine) salirCine();
      const k = e.deltaMode === 1 ? 36 : e.deltaMode === 2 ? innerHeight : 1;
      if (!animando) actual = scrollY;
      objetivo = Math.max(0, Math.min(maxY(), (animando ? objetivo : scrollY) + e.deltaY * k));
      arrancarPaso();
    }, { passive: false });
    addEventListener('scroll', () => { if (!animando) { actual = objetivo = scrollY; } }, { passive: true });
  }
  doc.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    const el = id && doc.getElementById(id);
    if (!el) return;
    e.preventDefault();
    desplazarA(el);
    history.replaceState(null, '', '#' + id);
  });

  // ───────── modo cine: la web se recorre sola ─────────
  function iniciarCine() {
    if (cine) return;
    cine = true;
    html.classList.add('cine');
    if (scrollY > maxY() - 10) { global.scrollTo(0, 0); }
    objetivo = actual = scrollY;
    animando = false; arrancarPaso();
    if (global.CuevaSonido && !global.CuevaSonido.activo) { /* el sonido sigue siendo decisión de quien mira */ }
    avisar('Modo cine · <b>Esc</b> o cualquier tecla para salir', 3000);
  }
  function salirCine() {
    if (!cine) return;
    cine = false;
    html.classList.remove('cine');
    objetivo = actual = scrollY;
  }
  $('#btn-cine').addEventListener('click', e => { e.stopPropagation(); iniciarCine(); });
  $('#cine-salir').addEventListener('click', salirCine);
  addEventListener('keydown', e => { if (cine && e.key !== 'Shift') salirCine(); }, true);
  addEventListener('touchstart', () => { if (cine) salirCine(); }, { passive: true });
  if (!inercial) {
    // sin inercia (táctil o movimiento reducido) el cine usa su propio bucle
    $('#btn-cine').hidden = reducido;
  }

  // ───────── titulares que emergen palabra a palabra ─────────
  function partir(el) {
    let i = 0, ultima = null;
    const envolver = nodo => { const o = doc.createElement('span'); o.className = 'pal'; const d = doc.createElement('span'); d.style.setProperty('--i', i++); nodo.parentNode.insertBefore(o, nodo); d.appendChild(nodo); o.appendChild(d); };
    const recorrer = nodo => {
      Array.from(nodo.childNodes).forEach(ch => {
        if (ch.nodeType === 3) {
          const trozos = ch.textContent.split(/(\s+)/).filter(Boolean);
          const frag = doc.createDocumentFragment();
          trozos.forEach(t => {
            if (/^\s+$/.test(t)) frag.appendChild(doc.createTextNode(t));
            else { const o = doc.createElement('span'); o.className = 'pal'; const d = doc.createElement('span'); d.style.setProperty('--i', i++); d.textContent = t; o.appendChild(d); frag.appendChild(o); ultima = d; }
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1 && ch.tagName !== 'BR') {
          if (ch.classList.contains('punto-final')) { if (ultima) ultima.appendChild(ch); else envolver(ch); } else recorrer(ch);
        }
      });
    };
    recorrer(el);
    el.classList.add('partido');
  }
  if (!reducido) $$('.sec:not(.heroe) .h2, .sec .h3').forEach(partir);

  // ───────── anotaciones ancladas a la escena 3D ─────────
  const ANOT = {};
  const capaAnot = $('#anotaciones');
  const anots = [];
  Object.keys(ANOT).forEach(f => ANOT[f].forEach(a => {
    const el = doc.createElement('div'); el.className = 'anot';
    el.innerHTML = '<i></i><span class="anot-linea"></span><span class="anot-texto"><b></b> <span></span></span>';
    el.querySelector('b').textContent = a[3]; el.querySelector('.anot-texto > span').textContent = a[4];
    capaAnot.appendChild(el);
    anots.push({ f, p: a.slice(0, 3), el, v: 0 });
  }));
  if (global.Formas && global.Formas.ciudades) global.Formas.ciudades().forEach(c => {
    const el = doc.createElement('button'); el.type = 'button'; el.tabIndex = -1; el.className = 'anot anot-ciudad t' + c.t;
    el.innerHTML = '<i></i><span class="anot-texto"><b></b><span>Territorio abierto · solicitar</span></span>';
    el.querySelector('b').textContent = c.n;
    el.addEventListener('click', () => {
      anots.forEach(a => a.el.classList.toggle('elegida', a.el === el));
      if (global.CuevaSitio) global.CuevaSitio.preparar('operador', 'Franquicia', 'Me interesa operar CUEVA en el territorio de ' + c.n + '.', c.n);
      if (global.CuevaSonido) global.CuevaSonido.tic(1480);
      avisar('Solicitud preparada para <b>' + c.n + '</b> · <a href="#contacto">Ir al contacto</a>', 6000);
    });
    capaAnot.appendChild(el);
    anots.push({ f: 'territorio', p: c.p, el, v: 0, ciudad: true });
  });
  (function anotar() {
    requestAnimationFrame(anotar);
    if (!Motor.listo || !arrancado) return;
    const estrecho = innerWidth < 960;
    for (const a of anots) {
      let w = Motor.peso(a.f);
      if (estrecho && !a.ciudad) w = 0;
      if (cine && a.ciudad) w *= .6;
      a.v += (w - a.v) * .12;
      if (a.v < .02) { if (a.el.style.opacity !== '0') a.el.style.opacity = '0'; a.el.style.pointerEvents = 'none'; continue; }
      const q = Motor.proyectar(a.p);
      if (!q || q[0] < -50 || q[0] > innerWidth + 50 || q[1] < 60 || q[1] > innerHeight - 20) { a.el.style.opacity = '0'; a.el.style.pointerEvents = 'none'; continue; }
      a.el.style.opacity = a.v.toFixed(3);
      a.el.style.pointerEvents = a.ciudad && a.v > .6 ? 'auto' : 'none';
      a.el.style.transform = 'translate3d(' + q[0].toFixed(1) + 'px,' + q[1].toFixed(1) + 'px,0)';
      a.el.classList.toggle('izq', q[0] > innerWidth - (a.ciudad ? 240 : 300));
    }
  })();

  // ───────── API para la consola ─────────
  global.CuevaSitio = {
    ir(id, cerrar) { const el = doc.getElementById(id); if (!el) return; if (cerrar) cerrar(); desplazarA(el); },
    cine: () => iniciarCine(),
    preparar(p, interes, mensaje, territorio) {
      if (territorio && form.territorio) form.territorio.value = territorio;
      if (form.perfil && PERFIL_TXT[p]) form.perfil.value = PERFIL_TXT[p];
      if (form.interes && INTERES_TXT[interes]) form.interes.value = INTERES_TXT[interes];
      if (form.mensaje && mensaje) form.mensaje.value = mensaje;
      if (global.CuevaMundo && global.CuevaPuntos.RUTAS[p]) global.CuevaMundo.elegirPerfil(p, true);
    },
    reanudar() { manual = false; revisar(true); },
    revisar: () => revisar(true)
  };

  revisar(true);
  // la portada de acceso manda: el motor espera en pausa y el arranque empieza al abrirla
  if (global.CuevaPuerta && !html.classList.contains('puerta-abierta')) {
    if (Motor.listo) Motor.pausar(true);
    global.CuevaPuerta.then(() => { if (Motor.listo) Motor.pausar(false); arrancar(); });
  } else arrancar();
})(window);

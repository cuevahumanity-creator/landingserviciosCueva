/* CUEVA · Consola del núcleo
   Intérprete de órdenes local. Todo ocurre en la memoria de la página: no se envía ni se guarda nada. */
(function (global) {
  'use strict';

  const historial = [];
  const lento = () => global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const SECCIONES = { inicio: 'inicio', preguntas: 'preguntas', territorios: 'red', manifiesto: 'manifiesto', nucleo: 'nucleo', capas: 'nucleo', mundos: 'mundos', construccion: 'construccion', obra: 'construccion', edificios: 'edificios', ciudad: 'ciudad', industria: 'industria', ecosistema: 'ecosistema', modelos: 'servicios', servicios: 'servicios', triat: 'triat', diagnostico: 'triat', red: 'red', franquicia: 'red', consola: 'consola', contacto: 'contacto' };

  const AYUDA = [
    ['tit', 'Órdenes disponibles'],
    ['', '  cueva          qué es CUEVA'],
    ['', '  capas          las cinco capas del sistema operativo'],
    ['', '  mundos         dónde opera el núcleo'],
    ['', '  ecosistema     piezas del ecosistema'],
    ['', '  servicios      seis formas de trabajar con nosotros'],
    ['', '  explorar       entra en el mundo (tecla E)'],
    ['', '  tema <t>       fondo: noche, grafito o niebla'],
    ['', '  franquicia     la red territorial y sus niveles'],
    ['', '  diagnostico    tres preguntas y te damos tu camino'],
    ['', '  forma <n>      reordena la materia (prueba: forma ciudad)'],
    ['', '  formas         lista de formas disponibles'],
    ['', '  onda           envía una onda de choque'],
    ['', '  cine           recorre la web sola, como una película'],
    ['', '  territorio     el mapa de la red territorial'],
    ['', '  ir <sección>   navega (inicio, mundos, red, contacto…)'],
    ['', '  sonido         activa o silencia el sonido'],
    ['', '  estado         telemetría del motor'],
    ['', '  limpiar        limpia la pantalla'],
    ['dim', 'Tab completa · ↑ ↓ recorren el historial · Esc cierra']
  ];

  const ORDENES = {
    ayuda: () => AYUDA,
    help: () => AYUDA,
    cueva: () => [
      ['tit', 'CUEVA · sistema operativo del mundo físico'],
      ['', 'Un núcleo que une piezas, máquinas, edificios y ciudades.'],
      ['', 'Recuerda cómo se hizo cada cosa, entiende lo que pasa y ayuda a decidir.'],
      ['', 'Nace del sistema constructivo EDRO: piezas que se montan, se desmontan y vuelven a usarse.'],
      ['dim', '→ prueba «capas» o «diagnostico»']
    ],
    capas: (a, c) => { c.ir('nucleo'); return [
      ['tit', 'CUEVA OS · cinco capas'],
      ['', '01 Materia       identidad de cada pieza, de la fábrica a su segunda vida'],
      ['', '02 Neuronas      hardware de campo que lee, mide y avisa, con o sin red'],
      ['', '03 Gemelo        el modelo vivo que cambia con la obra y la calle'],
      ['', '04 Inteligencia  agentes que proponen, personas que aprueban'],
      ['', '05 Red           operadores y territorios sobre el mismo núcleo']
    ]; },
    mundos: () => [
      ['tit', 'Cuatro mundos'],
      ['', '01 Construcción industrializada · forma obra'],
      ['', '02 Edificios vivos             · forma neuronas'],
      ['', '03 Ciudad                      · forma ciudad'],
      ['', '04 Industria y logística       · forma industria'],
      ['dim', '→ «forma obra» transforma la materia aquí mismo']
    ],
    ecosistema: () => [
      ['tit', 'Ecosistema CUEVA'],
      ['', 'Materia       EDRO · Tags · Robótica'],
      ['', 'Neuronas      Vector · Órbita · Titán · Atlas'],
      ['', 'Software      Gemelo · Nexo · CUEVA Hogar · Galaxia'],
      ['', 'Inteligencia  TRIAT · Agentes'],
      ['', 'Red           NANCA · OADAC · MOOLDE · tu organización']
    ],
    servicios: (a, c) => { c.ir('servicios'); return [
      ['tit', 'Seis formas de trabajar con CUEVA'],
      ['', '01 Consultoría   procesos y sistemas operativos'],
      ['', '02 Analítica     ver lo que pasa y anticipar'],
      ['', '03 Implantación  el sistema funcionando'],
      ['', '04 Licencia      el núcleo con tu marca'],
      ['', '05 Franquicia    tu territorio, nuestro núcleo'],
      ['', '06 Laboratorio   co-desarrollo e I+D']
    ]; },
    explorar: (a, c) => { c.cerrar && c.cerrar(); setTimeout(() => global.CuevaMundo && global.CuevaMundo.explorar(true), 200); return [['ok', '◎ modo explorar · Esc para volver']]; },
    tema: a => { const t = (a[0] || '').toLowerCase(); if (!['noche', 'grafito', 'niebla'].includes(t)) return [['aviso', 'Temas: noche, grafito, niebla']]; global.CuevaMundo && global.CuevaMundo.tema(t, true); return [['ok', 'Fondo: ' + t]]; },
    franquicia: (a, c) => { c.ir('red'); return [
      ['tit', 'Red CUEVA · franquicia progresiva'],
      ['', 'Nivel I    Partner certificado'],
      ['', 'Nivel II   Implantador'],
      ['', 'Nivel III  Franquicia territorial'],
      ['dim', 'Cada incorporación se evalúa caso a caso.']
    ]; },
    formas: () => [['tit', 'Formas'], ['', (global.Motor && global.Motor.formas || []).join(' · ')]],
    forma: (a) => {
      const n = (a[0] || '').toLowerCase();
      if (!global.Motor || !global.Motor.listo) return [['aviso', 'El motor 3D no está disponible en este navegador.']];
      if (!global.Motor.formas.includes(n)) return [['aviso', 'Forma desconocida. Escribe «formas».']];
      global.Motor.forma(n, { forzar: true });
      return [['ok', '✓ reordenando ' + global.Motor.estado().particulas.toLocaleString('es-ES') + ' partículas → ' + n]];
    },
    onda: () => { if (global.Motor) { global.Motor.onda(1.4); } if (global.CuevaSonido) global.CuevaSonido.onda(); return [['ok', '✓ onda enviada']]; },
    sonido: () => { const v = global.CuevaSonido && global.CuevaSonido.alternar(); const b = document.getElementById('btn-sonido'); if (b) b.setAttribute('aria-pressed', String(!!v)); return [['ok', v ? '♪ sonido activado' : 'sonido en silencio']]; },
    estado: () => {
      const e = global.Motor && global.Motor.listo ? global.Motor.estado() : null;
      if (!e) return [['aviso', 'Motor en modo estático.']];
      return [['tit', 'Telemetría'], ['', 'forma       ' + e.forma], ['', 'partículas  ' + e.particulas.toLocaleString('es-ES') + ' / ' + e.total.toLocaleString('es-ES')], ['', 'fps         ' + e.fps], ['dim', 'Simulación GPGPU WebGL2 · muelles + ruido rotacional + campo del cursor']];
    },
    ir: (a, c) => { const s = SECCIONES[(a[0] || '').toLowerCase()]; if (!s) return [['aviso', 'Secciones: ' + Object.keys(SECCIONES).join(', ')]]; c.ir(s); return [['ok', '→ ' + s]]; },
    contacto: (a, c) => { c.ir('contacto'); return [['ok', '→ contacto']]; },
    hora: () => [['', new Date().toLocaleString('es-ES')]],
    version: () => [['', 'CUEVA OS · web 4.1 · núcleo de materia v2']],
    edro: () => [['tit', 'EDRO'], ['', 'Placas paramétricas industrializadas. Montar, desmontar, volver a usar.'], ['', 'La materia de la que nace CUEVA.']],
    triat: () => [['tit', 'TRIAT'], ['', 'Agente de diagnóstico: de un incidente a un piloto medible.'], ['dim', 'Aquí tienes una versión mínima: escribe «diagnostico».']],
    neuronas: () => [['tit', 'Neuronas'], ['', 'Vector → Órbita → Titán → Atlas'], ['', 'Del operario al territorio. Siempre circulares, siempre con el núcleo dentro.']],
    sudo: () => [['aviso', 'Aquí la IA propone y una persona aprueba. Ni siquiera sudo se salta eso.']],
    hola: () => [['', '¡Hola! Escribe «ayuda» o «diagnostico».']],
    limpiar: (a, c) => { c.limpiar(); return []; },
    clear: (a, c) => { c.limpiar(); return []; },
    salir: (a, c) => { c.cerrar && c.cerrar(); return []; },
    cine: (a, c) => { c.cerrar && c.cerrar(); if (global.CuevaSitio) global.CuevaSitio.cine(); return [['ok', '▶ modo cine · cualquier tecla para salir']]; },
    territorio: (a, c) => { c.ir('red'); return [['tit', 'Territorios'], ['', 'Toca una ciudad del mapa para preparar tu solicitud de franquicia.'], ['dim', 'Mapa ilustrativo: los territorios se evalúan caso a caso.']]; },
    diagnostico: (a, c) => { c.diagnostico(); return null; }
  };
  ORDENES['diagnóstico'] = ORDENES.diagnostico; ORDENES.modelos = ORDENES.servicios;

  const PREGUNTAS = [
    { p: '¿Dónde operas?', o: ['Obra o fábrica de construcción', 'Edificios o viviendas', 'Ciudad o servicio público', 'Industria o logística', 'Quiero operar un territorio'] },
    { p: '¿Qué te preocupa hoy?', o: ['No sé lo que pasa en campo hasta que es tarde', 'Pierdo el rastro de piezas, materiales o activos', 'Decido sin datos fiables', 'Quiero crecer y replicar un modelo'] },
    { p: '¿Qué quieres tener dentro de un año?', o: ['Un plan claro y priorizado', 'Un sistema funcionando en una operación', 'Mi propia operación con tecnología CUEVA', 'Un negocio CUEVA en mi territorio'] }
  ];
  const MUNDO = [['obra', 'Construcción industrializada', 'constructora'], ['neuronas', 'Edificios vivos', 'promotora'], ['ciudad', 'Ciudad', 'publica'], ['industria', 'Industria y logística', 'industria'], ['red', 'Red territorial', 'operador']];
  const CAPAS = [['Neuronas', 'Inteligencia'], ['Materia', 'Gemelo'], ['Gemelo', 'Inteligencia'], ['Red', 'Materia']];
  const RUTA = [['Consultoría'], ['Consultoría', 'Implantación'], ['Implantación', 'Licencia'], ['Consultoría', 'Franquicia']];

  function Consola(raiz, opciones) {
    opciones = opciones || {};
    this.cerrar = opciones.cerrar;
    this.modo = null;
    raiz.innerHTML = '';
    const cab = document.createElement('div'); cab.className = 'terminal-cab';
    cab.innerHTML = '<i></i><i></i><i></i><span>cueva@nucleo — ' + (opciones.titulo || 'consola') + '</span>';
    this.cuerpo = document.createElement('div'); this.cuerpo.className = 'terminal-cuerpo'; this.cuerpo.setAttribute('role', 'log'); this.cuerpo.setAttribute('aria-live', 'polite');
    const sug = document.createElement('div'); sug.className = 'terminal-sugerencias';
    ['diagnostico', 'cine', 'forma territorio', 'forma ciudad', 'onda', 'ayuda'].forEach(s => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = s;
      b.addEventListener('click', () => { this.ejecutar(s); this.input.focus(); });
      sug.appendChild(b);
    });
    const linea = document.createElement('div'); linea.className = 'terminal-linea';
    const id = 'consola-' + Math.random().toString(36).slice(2, 8);
    linea.innerHTML = '<label for="' + id + '">cueva ❯</label>';
    this.input = document.createElement('input'); this.input.id = id; this.input.autocomplete = 'off'; this.input.spellcheck = false; this.input.setAttribute('aria-label', 'Orden para la consola CUEVA');
    this.input.placeholder = 'escribe ayuda';
    if (opciones.cerrar) this.input.autofocus = true;
    linea.appendChild(this.input);
    raiz.append(cab, this.cuerpo, sug, linea);
    raiz.addEventListener('click', e => { if (e.target === raiz || e.target === this.cuerpo) this.input.focus(); });
    this.h = historial.length;
    this.input.addEventListener('keydown', e => this.tecla(e));
    this.saludo();
  }

  Consola.prototype.saludo = function () {
    this.imprimir([['dim', 'CUEVA OS · consola del núcleo · sesión local'], ['', 'Escribe «ayuda» para ver las órdenes o «diagnostico» para encontrar tu camino.']], true);
  };
  Consola.prototype.limpiar = function () { this.cuerpo.innerHTML = ''; };
  Consola.prototype.ir = function (s) { if (global.CuevaSitio) global.CuevaSitio.ir(s, this.cerrar); };
  Consola.prototype.imprimir = function (lineas, inmediato) {
    if (!lineas) return;
    const yo = this;
    let i = 0;
    const paso = () => {
      if (i >= lineas.length) return;
      const l = lineas[i++];
      const p = document.createElement('p');
      if (l[0]) p.className = l[0];
      p.textContent = l[1];
      yo.cuerpo.appendChild(p);
      yo.cuerpo.scrollTop = yo.cuerpo.scrollHeight;
      if (inmediato || lento()) paso(); else setTimeout(paso, 22);
    };
    paso();
  };
  Consola.prototype.opciones = function (lista, cb) {
    const yo = this;
    const caja = document.createElement('div');
    lista.forEach((t, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'opcion'; b.textContent = '  [' + (i + 1) + '] ' + t;
      b.addEventListener('click', () => { caja.querySelectorAll('button').forEach(x => x.disabled = true); yo.imprimir([['cmd', String(i + 1)]], true); cb(i); yo.input.focus(); });
      caja.appendChild(b);
    });
    this.cuerpo.appendChild(caja);
    this.cuerpo.scrollTop = this.cuerpo.scrollHeight;
    this.modo = { n: lista.length, cb: i => { caja.querySelectorAll('button').forEach(x => x.disabled = true); cb(i); } };
  };
  Consola.prototype.diagnostico = function () {
    const yo = this, r = [];
    yo.imprimir([['tit', 'Diagnóstico rápido · 3 preguntas'], ['dim', 'Responde con el número o pulsando la opción. «salir» cancela.']], true);
    const preguntar = k => {
      if (k >= PREGUNTAS.length) return fin();
      yo.imprimir([['', ''], ['', PREGUNTAS[k].p]], true);
      yo.opciones(PREGUNTAS[k].o, i => { r[k] = i; if (k === 0 && global.Motor && global.Motor.listo) global.Motor.forma(MUNDO[i][0], { forzar: true }); preguntar(k + 1); });
    };
    const fin = () => {
      yo.modo = null;
      const m = MUNDO[r[0]], capas = CAPAS[r[1]], ruta = RUTA[r[2]];
      const nivel = r[2] === 3 ? ' (empezando por el Nivel I)' : '';
      yo.imprimir([
        ['', ''],
        ['tit', 'Tu camino CUEVA'],
        ['', 'Mundo         ' + m[1]],
        ['', 'Capas clave   ' + capas.join(' + ')],
        ['ok', 'Ruta          ' + ruta.join(' → ') + nivel],
        ['', ''],
        ['', 'Hemos preparado el formulario de contacto con estas respuestas.'],
        ['dim', 'Escribe «contacto» para ir. No se ha enviado nada.']
      ]);
      if (global.CuevaSitio) global.CuevaSitio.preparar(m[2], ruta[ruta.length - 1], 'Diagnóstico de consola: ' + m[1] + ' · ' + PREGUNTAS[1].o[r[1]] + ' · objetivo: ' + PREGUNTAS[2].o[r[2]] + '.');
    };
    preguntar(0);
  };
  Consola.prototype.ejecutar = function (texto) {
    texto = texto.trim();
    if (!texto) return;
    if (historial[historial.length - 1] !== texto) historial.push(texto);
    this.h = historial.length;
    if (this.modo) {
      const n = parseInt(texto, 10);
      if (n >= 1 && n <= this.modo.n) { this.imprimir([['cmd', texto]], true); const cb = this.modo.cb; this.modo = null; cb(n - 1); return; }
      if (/^(salir|cancelar|q)$/i.test(texto)) { this.modo = null; this.imprimir([['cmd', texto], ['dim', 'diagnóstico cancelado']], true); return; }
      this.imprimir([['cmd', texto], ['aviso', 'Elige un número entre 1 y ' + this.modo.n + '.']], true);
      return;
    }
    this.imprimir([['cmd', texto]], true);
    const partes = texto.split(/\s+/);
    const orden = partes[0].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const f = ORDENES[orden] || ORDENES[partes[0].toLowerCase()];
    if (global.CuevaSonido) global.CuevaSonido.tic(1320);
    if (!f) { this.imprimir([['aviso', 'No conozco «' + partes[0] + '». Escribe «ayuda».']]); return; }
    const out = f(partes.slice(1), this);
    if (out) this.imprimir(out);
  };
  Consola.prototype.tecla = function (e) {
    if (e.key === 'Enter') { e.preventDefault(); const v = this.input.value; this.input.value = ''; this.ejecutar(v); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (this.h > 0) { this.h--; this.input.value = historial[this.h] || ''; } }
    else if (e.key === 'ArrowDown') { e.preventDefault(); if (this.h < historial.length) { this.h++; this.input.value = historial[this.h] || ''; } }
    else if (e.key === 'Tab') {
      const v = this.input.value.toLowerCase();
      if (!v) return;
      e.preventDefault();
      const [o, arg] = v.split(/\s+/);
      if (arg !== undefined && o === 'forma') { const m = (global.Motor && global.Motor.formas || []).filter(x => x.startsWith(arg)); if (m.length === 1) this.input.value = 'forma ' + m[0]; }
      else if (arg !== undefined && o === 'ir') { const m = Object.keys(SECCIONES).filter(x => x.startsWith(arg)); if (m.length === 1) this.input.value = 'ir ' + m[0]; }
      else { const m = Object.keys(ORDENES).filter(x => x.startsWith(o)); if (m.length === 1) this.input.value = m[0] + ' '; else if (m.length) this.imprimir([['dim', m.join('  ')]], true); }
    }
  };

  global.Consola = Consola;
})(window);

/* CUEVA · Genoma de la página
   La base (los servicios) es fija; la forma de presentarla evoluciona.
   · Cada visitante recibe un «tono» (narrativa, forma de la materia, escena destacada, agente anfitrión).
   · Un bandido multibrazo (muestreo de Thompson, Beta) aprende qué tono y qué orden de servicios funcionan mejor
     a partir de las interacciones; la página cambia con el tiempo según lo aprendido.
   · Con el servidor de CUEVA (servidor/servidor.py) el tono se asigna por IP anonimizada y el aprendizaje es común
     a todas las visitas; abriendo el archivo directamente, aprende solo con las visitas de este equipo.
   Privacidad: sin cookies de terceros ni seguimiento. Los datos locales se pueden borrar desde el panel. */
(function (global) {
  'use strict';
  const CLAVE = 'cueva.genoma.v3';
  const TONOS = {
    sistema: { nombre: 'Sistema', lineas: ['El sistema', 'operativo del', 'mundo físico'], vivo: 'físico', eyebrow: 'CUEVA OS · Sistema operativo ciberfísico',
      entradilla: 'Un solo núcleo que une piezas, máquinas, edificios y ciudades. Lo diseñamos, lo implantamos, lo licenciamos y te acompañamos con analítica y consultoría.', forma: 'nucleo', escena: 'sala', agente: 'consultoria' },
    operativo: { nombre: 'Operativo', lineas: ['Tu operación,', 'con memoria', 'y criterio'], vivo: 'criterio', eyebrow: 'Consultoría · Implantación · Analítica',
      entradilla: 'Vemos lo que pasa en campo, lo convertimos en decisiones y lo dejamos funcionando. Con un sistema operativo propio y un equipo que lo hace realidad.', forma: 'capas', escena: 'fabrica', agente: 'implantacion' },
    territorio: { nombre: 'Territorio', lineas: ['Del punto', 'al', 'territorio'], vivo: 'territorio', eyebrow: 'Red CUEVA · Licencia y franquicia',
      entradilla: 'La misma tecnología, de una pieza a una región entera. Operadores locales sobre un núcleo común, con nuestra marca, método y respaldo.', forma: 'red', escena: 'territorio', agente: 'franquicia' },
    publico: { nombre: 'Público', lineas: ['Ciudades', 'que', 'responden'], vivo: 'responden', eyebrow: 'Administración · Activos urbanos · Emergencias',
      entradilla: 'Cada aviso con su cierre verificado, cada activo con su historial y una red que sigue en pie aunque caiga la conexión.', forma: 'ciudad', escena: 'ciudad', agente: 'analitica' },
    inversion: { nombre: 'Escala', lineas: ['Un núcleo.', 'Infinitas', 'operaciones'], vivo: 'operaciones', eyebrow: 'Plataforma · Licencias · Red',
      entradilla: 'Un sistema operativo que se replica sin rehacerse: licencia para operadores, franquicia para territorios y laboratorio para lo que aún no existe.', forma: 'orbitas', escena: 'centro', agente: 'licencia' }
  };
  const SERVICIOS = ['consultoria', 'analitica', 'implantacion', 'licencia', 'franquicia', 'laboratorio'];

  const vacio = () => ({ semilla: Math.random().toString(36).slice(2, 10), visitas: 0, primera: Date.now(), tonos: {}, servicios: {}, ultima: 0, historial: [] });
  let G = null, modoServidor = false, sesion = { tono: null, premiado: false, vistos: new Set(), premiadosSrv: new Set(), motivos: [] };

  function leer() { try { return Object.assign(vacio(), JSON.parse(localStorage.getItem(CLAVE)) || {}); } catch (e) { return vacio(); } }
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(G)); } catch (e) { } }
  const beta = (a, b) => { const g = k => { let x = 0; for (let i = 0; i < k; i++) x -= Math.log(Math.random()); return x; }; const ga = gammaS(a), gb = gammaS(b); return ga / (ga + gb); };
  function gammaS(k) { // Marsaglia-Tsang
    if (k < 1) return gammaS(k + 1) * Math.pow(Math.random(), 1 / k);
    const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
    for (;;) { let x, v; do { let u = 0; while (!u) u = Math.random(); x = Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185 * Math.random()); v = 1 + c * x; } while (v <= 0); v = v * v * v; const u = Math.random(); if (u < 1 - .0331 * x * x * x * x || Math.log(u) < .5 * x * x + d * (1 - v + Math.log(v))) return d * v; }
  }
  const brazo = (o, k) => (o[k] = o[k] || { e: 0, n: 0 });

  function contexto() {
    const h = new Date().getHours();
    return { franja: h < 7 ? 'madrugada' : h < 14 ? 'mañana' : h < 20 ? 'tarde' : 'noche', vuelve: G.visitas > 1, dias: Math.floor((Date.now() - G.primera) / 864e5) };
  }

  function elegirTono() {
    const ctx = contexto(), forzado = new URLSearchParams(location.search).get('tono');
    if (forzado && TONOS[forzado]) { sesion.motivos.push('tono fijado en la dirección'); return forzado; }
    // primera visita: exploración determinista por semilla; después, Thompson con un leve sesgo de contexto
    if (G.visitas <= 1) {
      const ks = Object.keys(TONOS); let h = 0; for (const ch of G.semilla) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      sesion.motivos.push('primera visita: tono asignado por tu semilla anónima ' + G.semilla.toUpperCase());
      return ks[h % ks.length];
    }
    const sesgo = { noche: { territorio: .06, publico: .04 }, mañana: { operativo: .05 }, tarde: { sistema: .04 } }[ctx.franja] || {};
    let mejor = null, mv = -1;
    for (const k of Object.keys(TONOS)) { const b = brazo(G.tonos, k), v = beta(1 + b.e, 1 + b.n - b.e) + (sesgo[k] || 0); if (v > mv) { mv = v; mejor = k; } }
    sesion.motivos.push('visita nº ' + G.visitas + ': el aprendizaje favorece el tono «' + TONOS[mejor].nombre + '»' + (sesgo[mejor] ? ' (y es ' + ctx.franja + ')' : ''));
    return mejor;
  }

  // Orden de servicios: la base es fija (orden canónico, con el especialista del tono primero);
  // solo cuando hay evidencia suficiente (≥ 6 exposiciones) el muestreo de Thompson empieza a reordenar.
  function ordenServicios(perfil, primero) {
    const total = SERVICIOS.reduce((a, s) => a + brazo(G.servicios, s).n, 0), pri = {};
    SERVICIOS.forEach((s, i) => {
      const b = brazo(G.servicios, s);
      const base = total < 6 ? 1 - i * .06 : beta(1 + b.e, 1 + Math.max(0, b.n - b.e));
      pri[s] = base + (perfil && perfil[s] ? perfil[s] * .6 : 0) + (s === primero ? .35 : 0);
    });
    return SERVICIOS.slice().sort((a, b) => pri[b] - pri[a]);
  }

  async function iniciar() {
    G = leer(); G.visitas++; G.ultima = Date.now();
    if (/^https?:/.test(location.protocol) && /(?:^|;\s*)cueva_api=1/.test(document.cookie)) {
      try {
        const r = await fetch('/api/genoma', { cache: 'no-store' });
        if (r.ok) { const d = await r.json(); modoServidor = true; if (d.tonos) G.tonos = d.tonos; if (d.servicios) G.servicios = d.servicios; if (d.tono && TONOS[d.tono]) { sesion.tono = d.tono; sesion.motivos.push('servidor: tono asignado a tu IP anonimizada (' + d.huella + ')'); } }
      } catch (e) { }
    }
    if (!sesion.tono) sesion.tono = elegirTono();
    brazo(G.tonos, sesion.tono).n++;
    G.historial.push({ t: Date.now(), tono: sesion.tono }); if (G.historial.length > 30) G.historial.shift();
    guardar();
    return sesion.tono;
  }

  function enviar(ev) { if (!modoServidor) return; try { navigator.sendBeacon('/api/evento', JSON.stringify(ev)); } catch (e) { } }
  // Recompensas: una por sesión para el tono; una por servicio
  function recompensa(tipo, servicio) {
    if (!G) return;
    let premioTono = false, premioSrv = false;
    if (!sesion.premiado && ['escena', 'agente', 'triat', 'contacto', 'servicio'].includes(tipo)) { brazo(G.tonos, sesion.tono).e++; sesion.premiado = premioTono = true; }
    if (servicio && SERVICIOS.includes(servicio) && !sesion.premiadosSrv.has(servicio)) { const b = brazo(G.servicios, servicio); b.e++; b.n = Math.max(b.n, b.e); sesion.premiadosSrv.add(servicio); premioSrv = true; }
    guardar(); if (premioTono || premioSrv) enviar({ tipo, servicio: premioSrv ? servicio : null, tono: premioTono ? sesion.tono : null });
  }
  function visto(servicio) {
    if (!G || sesion.vistos.has(servicio)) return;
    sesion.vistos.add(servicio); brazo(G.servicios, servicio).n++; guardar(); enviar({ tipo: 'visto', servicio, tono: sesion.tono });
  }
  function posteriores() {
    const m = o => Object.fromEntries(Object.entries(o).map(([k, b]) => [k, { media: (1 + b.e) / (2 + b.n), n: b.n, e: b.e }]));
    return { tonos: m(G.tonos), servicios: m(G.servicios) };
  }
  function borrar() { try { localStorage.removeItem(CLAVE); } catch (e) { } G = vacio(); }

  global.Genoma = {
    TONOS, SERVICIOS, iniciar, recompensa, visto, ordenServicios, posteriores, borrar, contexto: () => G && contexto(),
    get tono() { return sesion.tono; }, get datos() { return G; }, get motivos() { return sesion.motivos.slice(); }, get servidor() { return modoServidor; }
  };
})(window);

/* CUEVA · TRIAT Pro — diagnóstico aumentado
   1) Entiende el caso (transformer propio): sector, dolores, servicio buscado y urgencia.
   2) Estima la madurez en seis dimensiones (preguntas de un clic, precargadas por el modelo).
   3) Dibuja el mapa de proceso del sector y marca dónde duele.
   4) Propone una hoja de ruta por fases con los servicios de CUEVA.
   5) Simula el impacto con Monte Carlo sobre supuestos visibles y editables (orientativo, no promesa). */
(function (global) {
  'use strict';

  const DIM = [
    { id: 'identidad', nombre: 'Identidad', pregunta: '¿Cada pieza, activo o equipo tiene una identidad única y legible?', dolor: 'trazabilidad' },
    { id: 'evidencia', nombre: 'Evidencia', pregunta: '¿Cada evento importante queda registrado con quién, dónde y cuándo?', dolor: 'trazabilidad' },
    { id: 'campo', nombre: 'Campo', pregunta: '¿La operación sigue registrando aunque falle la red?', dolor: 'seguridad' },
    { id: 'datos', nombre: 'Datos', pregunta: '¿Decidís con indicadores fiables y al día?', dolor: 'datos' },
    { id: 'coordinacion', nombre: 'Coordinación', pregunta: '¿Oficina, campo y proveedores comparten el mismo hilo de información?', dolor: 'coordinacion' },
    { id: 'escala', nombre: 'Escala', pregunta: '¿Lo que funciona en un sitio se puede replicar en otro sin rehacerlo?', dolor: 'crecimiento' }
  ];
  const NIVELES = ['Nada', 'Poco', 'A medias', 'Casi', 'Del todo'];

  const PROCESOS = {
    construccion: ['Diseño', 'Fabricación', 'Expedición', 'Recepción', 'Montaje', 'Acreditación', 'Uso'],
    vivienda: ['Promoción', 'Obra', 'Entrega', 'Uso', 'Mantenimiento', 'Reforma', 'Segunda vida'],
    publica: ['Aviso', 'Clasificación', 'Orden de trabajo', 'Intervención', 'Cierre verificado', 'Auditoría', 'Datos abiertos'],
    industria: ['Pedido', 'Producción', 'Calidad', 'Almacén', 'Expedición', 'Transporte', 'Entrega'],
    territorio: ['Captación', 'Diagnóstico', 'Implantación', 'Operación', 'Soporte', 'Expansión', 'Red'],
    inversion: ['Tesis', 'Validación', 'Piloto', 'Escala', 'Red', 'Retorno', 'Salida'],
    desconocido: ['Planificación', 'Ejecución', 'Control', 'Entrega', 'Operación', 'Mantenimiento', 'Mejora']
  };
  // qué etapas sufren con cada dolor (índices en la cadena de 7 etapas)
  const DOLOR_ETAPAS = { trazabilidad: [2, 3, 5], coordinacion: [1, 2, 4], mantenimiento: [4, 5, 6], datos: [5, 6, 0], seguridad: [3, 4], crecimiento: [6, 0] };

  const FASES = {
    consultoria: { n: 'Consultoría', e: ['Mapa de procesos y sistemas', 'Prioridades por impacto', 'Hoja de ruta y caso de negocio'] },
    analitica: { n: 'Analítica', e: ['Indicadores en tiempo real', 'Alertas de anomalías', 'Previsiones y cierre verificado'] },
    implantacion: { n: 'Implantación', e: ['Piloto en una operación real', 'Neuronas en campo', 'Equipo formado y decisión de escala'] },
    licencia: { n: 'Licencia CUEVA OS', e: ['Núcleo y módulos', 'Integración con tus sistemas', 'Soporte y actualizaciones'] },
    franquicia: { n: 'Franquicia', e: ['Certificación Nivel I', 'Cartera y equipo (Nivel II)', 'Territorio completo (Nivel III)'] },
    laboratorio: { n: 'Laboratorio', e: ['Reto y consorcio', 'Prototipo conjunto', 'Validación y escala'] }
  };

  function estado() {
    return { texto: '', analisis: null, sector: 'desconocido', dolores: {}, servicio: 'consultoria', urgencia: 'media', respuestas: DIM.map(() => 2), supuestos: null };
  }
  const E = estado();

  function interpretar(texto) {
    E.texto = texto;
    const A = global.Cerebro && global.Cerebro.analizar(texto);
    E.analisis = A;
    if (!A) return E;
    E.sector = A.sector.p > .4 ? A.sector.clase : 'desconocido';
    E.dolores = Object.fromEntries(A.dolores.map(d => [d.clase, d.p]));
    E.servicio = A.servicio.clase !== 'general' && A.servicio.p > .4 ? A.servicio.clase : 'consultoria';
    E.urgencia = A.urgencia.clase;
    // precarga: cada dimensión empieza en «A medias» y baja si el modelo detecta su dolor
    E.respuestas = DIM.map(d => { const p = E.dolores[d.dolor] || 0; return p > .7 ? 0 : p > .45 ? 1 : 2; });
    return E;
  }

  function madurez() {
    const v = E.respuestas.map(r => r / 4);
    const indice = Math.round(v.reduce((a, b) => a + b, 0) / v.length * 100);
    const debiles = DIM.map((d, i) => ({ d, v: v[i] })).sort((a, b) => a.v - b.v).slice(0, 2);
    const nivel = indice < 25 ? 'Inicial' : indice < 50 ? 'En desarrollo' : indice < 75 ? 'Avanzado' : 'Referente';
    return { valores: v, indice, nivel, debiles };
  }

  function proceso() {
    const etapas = PROCESOS[E.sector] || PROCESOS.desconocido;
    const calor = etapas.map(() => 0);
    for (const [d, p] of Object.entries(E.dolores)) (DOLOR_ETAPAS[d] || []).forEach(i => { calor[i] = Math.max(calor[i], p); });
    DIM.forEach((d, i) => { const falta = 1 - E.respuestas[i] / 4; (DOLOR_ETAPAS[d.dolor] || []).forEach(j => { calor[j] = Math.max(calor[j], falta * .8); }); });
    return etapas.map((n, i) => ({ n, calor: calor[i] }));
  }

  function hojaDeRuta() {
    const m = madurez();
    const ruta = [];
    if (m.indice < 60 || E.servicio === 'consultoria') ruta.push('consultoria');
    if (['analitica', 'implantacion', 'licencia'].includes(E.servicio)) ruta.push(E.servicio);
    else if (m.debiles.some(x => ['identidad', 'evidencia', 'campo'].includes(x.d.id))) ruta.push('implantacion');
    else ruta.push('analitica');
    if (E.servicio === 'franquicia' || E.sector === 'territorio') ruta.push('franquicia');
    else if (E.servicio === 'laboratorio') ruta.push('laboratorio');
    else ruta.push(m.indice > 55 ? 'licencia' : 'analitica');
    const unicos = [...new Set(ruta)].slice(0, 3);
    while (unicos.length < 3) unicos.push(['analitica', 'licencia', 'implantacion'].find(x => !unicos.includes(x)));
    return unicos.map((k, i) => ({ fase: i + 1, servicio: k, nombre: FASES[k].n, entregables: FASES[k].e }));
  }

  // ───────── simulador Monte Carlo ─────────
  function supuestosBase() {
    const nums = (global.Agentes && global.Agentes.resumen().numeros) || [];
    const vol = (nums.find(n => /piezas|placas|entregas|activos|avisos|incidencias/.test(n.u)) || {}).n;
    const m = madurez();
    return {
      volumen: vol || 400,                      // unidades o eventos al mes
      sinEvidencia: Math.round((1 - m.valores[1]) * 30 + 5),   // % sin evidencia hoy
      probIncidencia: 12,                       // % de los casos sin evidencia que acaban en incidencia
      costeIncidencia: 900,                     // € por incidencia (media)
      horasIncidencia: 6,                       // horas de búsqueda y gestión por incidencia
      reduccion: [50, 80],                      // % de casos sin evidencia que CUEVA elimina (rango)
      deteccion: [30, 60]                       // % de incidencias que se detectan antes (rango)
    };
  }
  function rngSemilla(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function binomial(n, p, r) {
    if (n <= 0 || p <= 0) return 0;
    if (n * p > 30) { const m = n * p, sd = Math.sqrt(n * p * (1 - p)); let u = 0, v = 0; while (!u) u = r(); v = r(); return Math.max(0, Math.round(m + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185 * v))); }
    let k = 0; for (let i = 0; i < n; i++) if (r() < p) k++; return k;
  }
  function lognormal(media, sigma, r) { let u = 0; while (!u) u = r(); const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185 * r()); const mu = Math.log(media) - sigma * sigma / 2; return Math.exp(mu + sigma * z); }
  function simular(S, n) {
    n = n || 3000; const r = rngSemilla(20261219);
    const ev = [], ah = [], hr = [];
    const sinEv = Math.round(S.volumen * S.sinEvidencia / 100);
    for (let k = 0; k < n; k++) {
      const red = (S.reduccion[0] + (S.reduccion[1] - S.reduccion[0]) * r()) / 100;
      const det = (S.deteccion[0] + (S.deteccion[1] - S.deteccion[0]) * r()) / 100;
      const antes = binomial(sinEv, S.probIncidencia / 100, r);
      const despues = binomial(Math.round(sinEv * (1 - red)), S.probIncidencia / 100 * (1 - det), r);
      const evit = Math.max(0, antes - despues);
      let coste = 0; for (let i = 0; i < Math.min(evit, 400); i++) coste += lognormal(S.costeIncidencia, .6, r);
      if (evit > 400) coste *= evit / 400;
      ev.push(evit); ah.push(coste); hr.push(evit * S.horasIncidencia * (.7 + .6 * r()));
    }
    const pct = (a, q) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(q * (s.length - 1))]; };
    const resumen = a => ({ p10: pct(a, .1), p50: pct(a, .5), p90: pct(a, .9), muestras: a });
    return { evitadas: resumen(ev), ahorro: resumen(ah), horas: resumen(hr), n };
  }

  // ───────── dibujo ─────────
  // tinta del tema activo (las gráficas se leen igual en fondo oscuro o claro)
  const tinta = a => { const claro = document.documentElement.dataset.tema === 'niebla'; return claro ? 'rgba(12,20,30,' + a + ')' : 'rgba(238,242,247,' + a + ')'; };
  function radar(cv, valores, etiquetas, color) {
    const dpr = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2, R = Math.max(40, Math.min(H / 2 - 26, W / 2 - 96)), n = valores.length;
    const pt = (i, r) => [cx + Math.sin(i / n * Math.PI * 2) * r, cy - Math.cos(i / n * Math.PI * 2) * r];
    c.strokeStyle = tinta(.14); c.lineWidth = 1;
    for (let k = 1; k <= 4; k++) { c.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = pt(i % n, R * k / 4); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
    for (let i = 0; i < n; i++) { const [x, y] = pt(i, R); c.beginPath(); c.moveTo(cx, cy); c.lineTo(x, y); c.stroke(); }
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, color + '22'); g.addColorStop(1, color + '66');
    c.beginPath(); valores.forEach((v, i) => { const [x, y] = pt(i, R * Math.max(.04, v)); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath();
    c.fillStyle = g; c.fill(); c.strokeStyle = color; c.lineWidth = 2; c.shadowColor = color; c.shadowBlur = 12; c.stroke(); c.shadowBlur = 0;
    valores.forEach((v, i) => { const [x, y] = pt(i, R * Math.max(.04, v)); c.fillStyle = color; c.beginPath(); c.arc(x, y, 3.5, 0, 7); c.fill(); });
    c.font = '600 11px "JetBrains Mono", Consolas, monospace'; c.fillStyle = tinta(.85); c.textBaseline = 'middle';
    etiquetas.forEach((t, i) => { const [x, y] = pt(i, R + 22); c.textAlign = x < cx - 5 ? 'right' : x > cx + 5 ? 'left' : 'center'; c.fillText(t.toUpperCase(), x, y); });
  }
  function histograma(cv, muestras, color, marcas) {
    const dpr = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const mn = Math.min(...muestras), mx = Math.max(...muestras) || 1, nb = 36, bins = new Array(nb).fill(0);
    muestras.forEach(v => bins[Math.min(nb - 1, Math.floor((v - mn) / (mx - mn + 1e-9) * nb))]++);
    const bm = Math.max(...bins), bw = W / nb;
    bins.forEach((b, i) => { const h = b / bm * (H - 18); c.fillStyle = color; c.globalAlpha = .25 + .6 * (b / bm); c.fillRect(i * bw + 1, H - 14 - h, bw - 2, h); });
    c.globalAlpha = 1;
    (marcas || []).forEach(([v, t]) => { const x = (v - mn) / (mx - mn + 1e-9) * W; c.strokeStyle = tinta(.9); c.setLineDash([3, 3]); c.beginPath(); c.moveTo(x, 4); c.lineTo(x, H - 14); c.stroke(); c.setLineDash([]); c.font = '10px "JetBrains Mono", Consolas, monospace'; c.fillStyle = '#A9B3C2'; c.textAlign = 'center'; c.fillText(t, Math.min(W - 16, Math.max(16, x)), H - 3); });
  }

  global.Triat = { DIM, NIVELES, E, interpretar, madurez, proceso, hojaDeRuta, supuestosBase, simular, radar, histograma, FASES, reiniciar() { Object.assign(E, estado()); } };
})(window);

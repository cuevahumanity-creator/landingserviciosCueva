/* CUEVA · Equipo de agentes
   Seis especialistas que atienden en los distintos puntos de la web. El cerebro (transformer propio)
   interpreta cada mensaje; el enrutador elige quién responde, compone la respuesta con la base de
   conocimiento y propone acciones (ver en el mundo, servicio, diagnóstico TRIAT, propuesta, navegar).
   Todo se ejecuta en la página. Nada se envía a ningún servidor. */
(function (global) {
  'use strict';

  const AGENTES = {
    consultoria: { nombre: 'Consultoría de procesos', corto: 'Consultoría', color: '#FF6B4A', escena: 'flujo', seccion: 'servicios',
      saludo: 'Soy el agente de Consultoría. Ordeno procesos y decido contigo qué digitalizar, en qué orden y con qué retorno.' },
    analitica: { nombre: 'Analítica y diagnóstico', corto: 'Analítica', color: '#56DCE6', escena: 'orbitas', seccion: 'servicios',
      saludo: 'Soy el agente de Analítica. Convierto lo que pasa en campo en indicadores, alertas y previsiones. También llevo el diagnóstico TRIAT.' },
    implantacion: { nombre: 'Implantación', corto: 'Implantación', color: '#00D4AA', escena: 'obra', seccion: 'servicios',
      saludo: 'Soy el agente de Implantación. Pongo CUEVA OS a funcionar en una obra, una planta o un edificio, con neuronas en campo.' },
    licencia: { nombre: 'Sistemas · CUEVA OS', corto: 'Sistemas', color: '#0EA5E9', escena: 'capas', seccion: 'nucleo',
      saludo: 'Soy el agente de Sistemas. Te explico el núcleo, sus capas, cómo se integra con lo que ya usas y qué incluye la licencia.' },
    franquicia: { nombre: 'Red territorial', corto: 'Red', color: '#F59E0B', escena: 'territorio', seccion: 'red',
      saludo: 'Soy el agente de la Red. Acompaño a operadores que quieren llevar CUEVA a su territorio, del Nivel I a la franquicia.' },
    laboratorio: { nombre: 'Laboratorio I+D', corto: 'Laboratorio', color: '#C9D4E2', escena: 'neuronas', seccion: 'servicios',
      saludo: 'Soy el agente del Laboratorio. Co-desarrollamos hardware, agentes y gemelos a medida, también para programas públicos.' }
  };

  const SERV_AGENTE = { consultoria: 'consultoria', analitica: 'analitica', implantacion: 'implantacion', licencia: 'licencia', franquicia: 'franquicia', laboratorio: 'laboratorio' };
  const TEMA_AGENTE = { capas: 'licencia', neuronas: 'laboratorio', sin_conexion: 'licencia', datos_propiedad: 'licencia', integracion: 'licencia', ia_decide: 'analitica',
    franquicia_requisitos: 'franquicia', licencia_incluye: 'licencia', implantacion_como: 'implantacion', consultoria_que: 'consultoria', analitica_que: 'analitica', triat: 'analitica', edro: 'implantacion' };

  const KB = {
    saludo: 'Hola. Cuéntame qué hacéis y qué os preocupa, o pregúntame lo que quieras de CUEVA.',
    que_es: 'CUEVA es el sistema operativo del mundo físico: un núcleo que une piezas, máquinas, edificios y ciudades. Lo llevamos a tu organización como consultoría, implantación, licencia o franquicia, y te acompañamos con analítica de lo que ocurre en campo.',
    capas: 'CUEVA OS tiene cinco capas: materia (identidad de cada pieza), neuronas (hardware de campo), gemelo (el modelo vivo), inteligencia (agentes que proponen, personas que aprueban) y red (operadores y territorios sobre el mismo núcleo).',
    neuronas: 'Las neuronas son nuestro hardware de campo: circulares y con el núcleo dentro. Leen identidades, miden y avisan. La familia va de la persona que trabaja (Vector) al territorio (Atlas).',
    sin_conexion: 'Sí. Las neuronas guardan lo que ocurre y lo sincronizan al volver la red, y entre ellas se relevan si una cae. Un sótano o una obra sin cobertura no detienen la operación.',
    datos_propiedad: 'Los datos son de tu organización. Acordamos dónde se alojan, quién accede y cómo se devuelven al terminar cualquier contrato.',
    integracion: 'No hace falta cambiar lo que ya usas. CUEVA OS se instala por debajo y se conecta con tus sistemas de gestión y de proyecto: lo nuevo es que los datos de campo llegan solos y con contexto.',
    ia_decide: 'No. Los agentes proponen y una persona aprueba; cada propuesta y cada aprobación quedan registradas. La IA ahorra búsqueda y redacción, la decisión es tuya.',
    precio: 'Depende del alcance: no es lo mismo una decisión concreta que un territorio entero. Lo fijamos tras estudiar tu caso. Lo sensato suele ser empezar por un diagnóstico y un piloto acotado.',
    plazo: 'Se fija con el alcance. Proponemos un ámbito acotado con una forma clara de medir si funciona y decidir la escala con datos, no con promesas.',
    empezar: 'El primer paso es un diagnóstico: una decisión concreta, un ámbito acotado y una medida de éxito. Puedes empezar ahora mismo con TRIAT, nuestro diagnóstico guiado.',
    franquicia_requisitos: 'La franquicia es progresiva: Nivel I partner certificado, Nivel II implantador y Nivel III franquicia territorial. Pedimos capacidad técnica, equipo comercial y vocación de operar un territorio. Cada incorporación se estudia caso a caso.',
    licencia_incluye: 'La licencia incluye el núcleo CUEVA OS y sus módulos, actualizaciones, soporte técnico y la posibilidad de operar con tu marca. Se adapta a una planta, a varias o a toda tu red.',
    implantacion_como: 'Una implantación va en tres tiempos: diagnóstico y alcance, piloto en una operación real con neuronas en campo, y decisión de escala con datos. Formamos a tu equipo durante el piloto.',
    consultoria_que: 'En consultoría revisamos tus procesos y sistemas, priorizamos qué digitalizar y en qué orden, y entregamos una hoja de ruta con su caso de negocio. También asesoramos en la arquitectura de tu sistema operativo.',
    analitica_que: 'Ofrecemos analítica viva: indicadores en tiempo real, detección de anomalías, previsiones y cierre verificado de incidencias. Te enseño el servicio completo: qué entregamos y cómo lo medimos.',
    triat: 'TRIAT es nuestro diagnóstico guiado: me cuentas tu caso, estimo tu madurez en seis dimensiones, dibujo tu mapa de proceso y te propongo una hoja de ruta con un simulador de impacto.',
    edro: 'EDRO es el sistema constructivo del que nace CUEVA: placas paramétricas industrializadas que se montan, se desmontan y vuelven a utilizarse, cada una con su identidad.',
    contacto: 'Encantados. Te preparo el contacto con lo que hemos hablado para que no tengas que repetirlo.',
    otro: 'Eso se me escapa: soy un agente especializado en CUEVA. Pregúntame por servicios, implantación, licencia, franquicia, analítica o empieza un diagnóstico.'
  };

  const DOLOR_TXT = {
    trazabilidad: ['perder el rastro de piezas y materiales', 'identidad única por pieza y cadena de custodia con evidencia'],
    coordinacion: ['la descoordinación entre oficina y campo', 'un único hilo de eventos para todos los equipos y órdenes que no se pierden'],
    mantenimiento: ['incidencias que tardan en cerrarse', 'avisos trazables, cierre verificado y mantenimiento que se anticipa'],
    datos: ['decidir sin datos fiables', 'indicadores en tiempo real, anomalías y previsiones sobre datos de campo'],
    seguridad: ['los riesgos y las emergencias', 'neuronas que operan sin red, presencia por zonas y avisos inmediatos'],
    crecimiento: ['crecer sin multiplicar la estructura', 'un modelo replicable: licencia o franquicia sobre el mismo núcleo']
  };
  const SECTOR_TXT = { construccion: 'construcción', vivienda: 'vivienda', publica: 'la administración pública', industria: 'industria y logística', territorio: 'operación territorial', inversion: 'inversión' };
  const SECTOR_ESCENA = { construccion: 'obra', vivienda: 'neuronas', publica: 'ciudad', industria: 'industria', territorio: 'territorio', inversion: 'red' };

  // Perfil del visitante: lo que el cerebro va entendiendo (memoria de la conversación)
  const perfil = { servicio: {}, sector: {}, dolores: {}, urgencia: {}, mensajes: 0, numeros: [] };
  function acumular(A) {
    const ema = (obj, dist, k) => { for (const c in dist) obj[c] = (obj[c] || 0) * (1 - k) + dist[c] * k; };
    ema(perfil.servicio, A.servicio.dist, .5); ema(perfil.sector, A.sector.dist, .5); ema(perfil.urgencia, A.urgencia.dist, .4);
    A.dolores.forEach(d => { perfil.dolores[d.clase] = Math.max((perfil.dolores[d.clase] || 0) * .85, d.p); });
    perfil.mensajes++;
  }
  const top = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0] || [null, 0];

  function numeros(t) {
    const out = [], re = /(\d[\d.,]*)\s*(piezas|placas|obras|edificios|viviendas|avisos|incidencias|plantas|naves|operarios|trabajadores|activos|horas|camiones|entregas|habitantes|municipios)/gi;
    let m; while ((m = re.exec(t))) out.push({ n: parseFloat(m[1].replace(/\./g, '').replace(',', '.')), u: m[2].toLowerCase() });
    return out;
  }

  let actual = 'consultoria';
  function responder(texto, contexto) {
    contexto = contexto || {};
    const A = global.Cerebro && global.Cerebro.analizar(texto);
    if (!A) return { agente: actual, textos: [KB.otro], acciones: [], analisis: null };
    acumular(A);
    numeros(texto).forEach(n => perfil.numeros.push(n));
    const tema = A.tema.clase, srv = A.servicio.clase;
    let ag = contexto.agente || actual;
    if (TEMA_AGENTE[tema] && A.tema.p > .45) ag = TEMA_AGENTE[tema];
    else if (SERV_AGENTE[srv] && A.servicio.p > .5) ag = SERV_AGENTE[srv];
    const textos = [], acciones = [];
    if (ag !== actual && perfil.mensajes > 1) textos.push('Te paso con ' + AGENTES[ag].nombre + ', es su especialidad.');
    actual = ag;
    const confianza = Math.max(A.tema.p, tema === 'caso_propio' ? A.servicio.p : 0);
    if (tema === 'caso_propio') {
      const sec = A.sector.p > .45 && A.sector.clase !== 'desconocido' ? A.sector.clase : null;
      const ds = A.dolores.filter(d => d.p > .5);
      let t = sec ? 'Trabajamos con ' + SECTOR_TXT[sec] + '. ' : '';
      if (ds.length) t += 'Entiendo que os preocupa ' + ds.map(d => DOLOR_TXT[d.clase][0]).join(' y ') + '. Ahí CUEVA aporta ' + ds.map(d => DOLOR_TXT[d.clase][1]).join('; ') + '.';
      else t += 'Cuéntame un poco más: ¿qué es lo que hoy no podéis ver, medir o acreditar?';
      textos.push(t.trim());
      if (SERV_AGENTE[srv] && A.servicio.p > .5) textos.push(ofertaServicio(srv, A.urgencia.clase));
      else if (ds.length) textos.push('Te propongo empezar por un diagnóstico TRIAT: en tres minutos estimo vuestra madurez y te dibujo la hoja de ruta.');
      if (ds.length || srv !== 'general') acciones.push({ tipo: 'triat', etiqueta: 'Diagnóstico TRIAT con esto', texto });
      const esc = sec ? SECTOR_ESCENA[sec] : AGENTES[ag].escena;
      acciones.push({ tipo: 'escena', id: esc, etiqueta: 'Verlo en el mundo' });
      acciones.push({ tipo: 'contacto', etiqueta: 'Preparar propuesta' });
    } else if (tema === 'otro' || confianza < .3) {
      textos.push(KB.otro);
    } else {
      textos.push(KB[tema] || KB.otro);
      if (tema === 'triat' || tema === 'empezar') acciones.push({ tipo: 'triat', etiqueta: 'Empezar TRIAT', texto: '' });
      if (tema === 'analitica_que') acciones.push({ tipo: 'servicio', id: 'analitica', etiqueta: 'Ver el servicio de analítica' });
      if (tema === 'franquicia_requisitos') acciones.push({ tipo: 'ir', seccion: 'red', etiqueta: 'Ver el mapa de territorios' }, { tipo: 'servicio', id: 'franquicia', etiqueta: 'Ver la franquicia' });
      if (tema === 'capas' || tema === 'licencia_incluye') acciones.push({ tipo: 'escena', id: 'capas', etiqueta: 'Ver las capas en el mundo' });
      if (tema === 'neuronas' || tema === 'sin_conexion') acciones.push({ tipo: 'escena', id: 'neuronas', etiqueta: 'Ver las neuronas en el mundo' });
      if (tema === 'implantacion_como' || tema === 'edro') acciones.push({ tipo: 'escena', id: 'obra', etiqueta: 'Ver la obra en el mundo' });
      if (tema === 'contacto' || tema === 'precio' || tema === 'plazo') acciones.push({ tipo: 'contacto', etiqueta: 'Preparar contacto' });
      if (tema === 'que_es' || tema === 'saludo') acciones.push({ tipo: 'ir', seccion: 'servicios', etiqueta: 'Ver los servicios' }, { tipo: 'escena', id: 'nucleo', etiqueta: 'Explorar el mundo' });
      if (tema === 'ia_decide' || tema === 'datos_propiedad') acciones.push({ tipo: 'escena', id: 'capas', etiqueta: 'Ver la capa de inteligencia' });
    }
    return { agente: ag, textos, acciones, analisis: A };
  }

  function ofertaServicio(srv, urg) {
    const S = {
      consultoria: 'Con Consultoría priorizamos qué transformar y en qué orden, y salís con una hoja de ruta y su caso de negocio.',
      analitica: 'Con Analítica veréis en tiempo real lo que pasa, con alertas de anomalías y previsiones sobre vuestros datos de campo.',
      implantacion: 'Con Implantación ponemos CUEVA OS a funcionar en una operación real, con neuronas en campo y vuestro equipo formado.',
      licencia: 'Con la Licencia operáis el núcleo en vuestra actividad, con vuestra marca, módulos, actualizaciones y soporte.',
      franquicia: 'Con la Franquicia empezáis como partner certificado y crecéis hasta operar un territorio completo con nuestra tecnología.',
      laboratorio: 'Con el Laboratorio co-desarrollamos hardware, agentes o un gemelo a medida, también para programas de innovación.'
    };
    return S[srv] + (urg === 'alta' ? ' Como corre prisa, lo planteamos en un ámbito acotado para tener resultados pronto.' : '');
  }

  global.Agentes = {
    AGENTES, responder, perfil,
    get actual() { return actual; }, set actual(v) { if (AGENTES[v]) actual = v; },
    resumen() {
      const s = top(perfil.servicio), se = top(perfil.sector), d = Object.entries(perfil.dolores).filter(x => x[1] > .5).map(x => x[0]);
      return { servicio: s[0], pServicio: s[1], sector: se[0], pSector: se[1], dolores: d, urgencia: top(perfil.urgencia)[0], numeros: perfil.numeros.slice(-5), mensajes: perfil.mensajes };
    },
    DOLOR_TXT, SECTOR_TXT
  };
})(window);

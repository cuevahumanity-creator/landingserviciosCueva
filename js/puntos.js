/* CUEVA · Puntos vivos del mundo y servicios
   Cada punto está anclado a una coordenada de la materia (las mismas que dibuja formas.js) y abre una ficha
   con el lenguaje de las fichas de OS Smart City: cabecera con icono, chip de estado, filas con barra de estado,
   proceso con su paso actual y un «¿sabías que?». Todos los datos son ilustrativos. */
(function (global) {
  'use strict';
  const C = { naranja: '#FF6B4A', turq: '#00D4AA', azul: '#0EA5E9', cian: '#56DCE6', ambar: '#F59E0B', blanco: '#C9D4E2' };

  // ───── fichas de la materia: forma → puntos ─────
  const PUNTOS = {
    nucleo: [
      { id: 'n-os', p: [0, 0, 0], nombre: 'CUEVA OS', sub: 'núcleo operativo · 4.0', icono: 'nucleo', color: C.ambar, chip: ['en línea', C.turq],
        seccion: 'qué hace el núcleo', filas: [['Identidad', 'piezas, activos y personas', 'ok'], ['Eventos', 'quién · dónde · cuándo', 'ok'], ['Permisos', 'por rol y por proyecto', 'info'], ['Memoria', 'compartida y auditable', 'ok']],
        proceso: ['Captura', 'Identidad', 'Evento', 'Gemelo', 'Decisión', 'Registro'], paso: 4,
        dato: 'Se instala debajo de lo que ya usas: no sustituye tu ERP ni tu BIM, los alimenta con datos de campo con contexto.', agente: 'licencia', pregunta: '¿Qué hace exactamente el núcleo CUEVA OS?' },
      { id: 'n-neu', p: [-1.56, 1.44, 0], nombre: 'Neuronas', sub: 'hardware de campo', icono: 'neurona', color: C.cian, chip: ['26 / 26', C.turq],
        seccion: 'familia de neuronas', filas: [['Vector', 'lectura de piezas', 'ok'], ['Órbita', 'zona y presencia', 'ok'], ['Titán', 'neurona de edificio', 'ok'], ['Atlas', 'pasarela territorial', 'info']],
        proceso: ['Lee', 'Mide', 'Guarda', 'Releva', 'Sincroniza'], paso: 2,
        dato: 'Si la red cae, cada neurona guarda lo que ocurre y lo sincroniza al volver. Entre ellas se relevan si una falla.', agente: 'implantacion', pregunta: '¿Funciona sin internet?' },
      { id: 'n-gem', p: [1.08, 1.48, 0], nombre: 'Gemelo vivo', sub: 'modelo que cambia con la realidad', icono: 'gemelo', color: C.blanco, chip: ['sincronizado', C.turq],
        seccion: 'estado del gemelo', filas: [['Origen', 'BIM, planos o levantamiento', 'info'], ['Actualización', 'con cada evento de campo', 'ok'], ['Vistas', 'obra · edificio · ciudad', 'ok']],
        proceso: ['Modelo', 'Vínculo', 'Evento', 'Cambio', 'Consulta'], paso: 3,
        dato: 'El gemelo no se dibuja una vez: cambia cuando cambia la obra, el edificio o la calle.', agente: 'analitica', pregunta: '¿Qué es el gemelo vivo?' },
      { id: 'n-mat', p: [-1.39, -1.24, 0], nombre: 'Materia', sub: 'identidad por pieza', icono: 'pieza', color: C.naranja, chip: ['trazada', C.turq],
        seccion: 'pasaporte de la pieza', filas: [['Código', 'EL-0473 · ilustrativo', 'info'], ['Origen', 'planta · lote 12', 'ok'], ['Estado', 'montada y acreditada', 'ok']],
        proceso: ['Diseñada', 'Fabricada', 'Transportada', 'Montada', 'En uso', 'Segunda vida'], paso: 4,
        dato: 'Cada pieza lleva su propio pasaporte: de dónde viene, quién la montó y qué le ha pasado.', agente: 'implantacion', pregunta: 'Quiero trazabilidad pieza a pieza' },
      { id: 'n-red', p: [0.70, -2.17, 0], nombre: 'Red', sub: 'operadores y territorios', icono: 'red', color: C.azul, chip: ['abierta', C.cian],
        seccion: 'la red sobre el núcleo', filas: [['Partners', 'Nivel I · certificados', 'info'], ['Implantadores', 'Nivel II', 'info'], ['Franquicias', 'Nivel III · territoriales', 'aviso']],
        proceso: ['Partner', 'Implantador', 'Franquicia'], paso: 0,
        dato: 'Lo que funciona en un sitio se replica en otro sin rehacerlo: el núcleo es el mismo.', agente: 'franquicia', pregunta: '¿Cómo funciona la franquicia?' }
    ],
    capas: [
      { id: 'c1', p: [2.95, -2.16, 0], nombre: 'Capa 01 · Materia', sub: 'identidad de cada pieza', icono: 'pieza', color: C.naranja, chip: ['base', C.naranja], grupo: 1,
        seccion: 'qué incluye', filas: [['Etiquetas', 'placas, NFC y RFID', 'ok'], ['Pasaporte', 'origen, lote y montaje', 'ok'], ['Segunda vida', 'desmontaje y reutilización', 'info']],
        proceso: ['Diseño', 'Fábrica', 'Obra', 'Uso', 'Reutilización'], paso: 2, dato: 'Sin identidad no hay trazabilidad: por eso la materia es la primera capa.', agente: 'implantacion', pregunta: '¿Cómo se identifica cada pieza?' },
      { id: 'c2', p: [2.95, -1.08, 0], nombre: 'Capa 02 · Neuronas', sub: 'lectura en campo', icono: 'neurona', color: C.turq, chip: ['con o sin red', C.turq], grupo: 2,
        seccion: 'qué incluye', filas: [['Lectura', 'paso, presencia y estado', 'ok'], ['Autonomía', 'guarda y sincroniza', 'ok'], ['Relevo', 'entre neuronas vecinas', 'ok']],
        proceso: ['Lee', 'Mide', 'Avisa', 'Sincroniza'], paso: 1, dato: 'Las neuronas convierten la realidad en eventos con quién, dónde y cuándo.', agente: 'implantacion', pregunta: '¿Qué son las neuronas?' },
      { id: 'c3', p: [2.95, 0, 0], nombre: 'Capa 03 · Gemelo', sub: 'el modelo vivo', icono: 'gemelo', color: C.azul, chip: ['sincronizado', C.turq], grupo: 3,
        seccion: 'qué incluye', filas: [['Modelo', 'BIM o levantamiento', 'info'], ['Estado', 'actualizado por eventos', 'ok'], ['Historia', 'cada cambio queda', 'ok']],
        proceso: ['Modelo', 'Vínculo', 'Evento', 'Consulta'], paso: 2, dato: 'El gemelo es la memoria visual: lo que pasó, dónde y cuándo.', agente: 'analitica', pregunta: '¿Qué es el gemelo vivo?' },
      { id: 'c4', p: [2.95, 1.08, 0], nombre: 'Capa 04 · Inteligencia', sub: 'agentes que proponen', icono: 'ia', color: C.cian, chip: ['tú apruebas', C.ambar], grupo: 4,
        seccion: 'qué incluye', filas: [['Agentes', 'proponen y redactan', 'ok'], ['Aprobación', 'siempre una persona', 'aviso'], ['Registro', 'cada propuesta trazada', 'ok']],
        proceso: ['Detecta', 'Propone', 'Aprueba', 'Ejecuta', 'Aprende'], paso: 2, dato: 'La IA ahorra búsqueda y redacción. La decisión es tuya y queda registrada.', agente: 'analitica', pregunta: '¿La IA decide sola?' },
      { id: 'c5', p: [2.95, 2.16, 0], nombre: 'Capa 05 · Red', sub: 'operadores sobre el mismo núcleo', icono: 'red', color: C.ambar, chip: ['abierta', C.cian], grupo: 5,
        seccion: 'qué incluye', filas: [['Licencia', 'núcleo con tu marca', 'info'], ['Franquicia', 'por niveles', 'info'], ['Comunidad', 'mercado compartido', 'ok']],
        proceso: ['Licencia', 'Partner', 'Implantador', 'Franquicia'], paso: 1, dato: 'La red multiplica sin rehacer: cada operador usa el mismo núcleo.', agente: 'franquicia', pregunta: '¿Qué incluye la licencia?' }
    ],
    obra: [
      { id: 'o-placa', p: [.5, 2.3, 0], nombre: 'Placa J4', sub: 'panel prefabricado', icono: 'pieza', color: C.naranja, chip: ['montada', C.turq],
        seccion: 'pasaporte digital', filas: [['Identidad', 'verificada en obra', 'ok'], ['Lote', 'planta · L-12', 'info'], ['Montaje', 'operario y hora registrados', 'ok'], ['Calidad', 'sin incidencias', 'ok']],
        proceso: ['Diseñada', 'Fabricada', 'Expedida', 'Recibida', 'Montada', 'Acreditada'], paso: 4,
        dato: 'Lo que se coloca queda acreditado: nadie tiene que reconstruirlo al final de la obra.', agente: 'implantacion', pregunta: 'Quiero acreditar lo que se monta en obra' },
      { id: 'o-neu', p: [-2, -.7, -1.5], nombre: 'Neurona de obra', sub: 'lectura en campo', icono: 'neurona', color: C.cian, chip: ['sin red · guardando', C.ambar],
        seccion: 'estado', filas: [['Lecturas hoy', '312 eventos', 'ok'], ['Cobertura', 'sin red desde 10:42', 'aviso'], ['Sincronización', 'pendiente · automática', 'info']],
        proceso: ['Lee', 'Guarda', 'Releva', 'Sincroniza'], paso: 1, dato: 'Un sótano sin cobertura no detiene la obra: la neurona guarda y sincroniza después.', agente: 'implantacion', pregunta: '¿Funciona sin internet?' },
      { id: 'o-gem', p: [0, 4.5, 0], nombre: 'Gemelo de obra', sub: 'avance real', icono: 'gemelo', color: C.blanco, chip: ['al día', C.turq],
        seccion: 'avance', filas: [['Planificado', 'planta 3 completa', 'info'], ['Real', 'planta 3 · 92 %', 'aviso'], ['Desvío', 'detectado y avisado', 'aviso']],
        proceso: ['Plan', 'Ejecución', 'Desvío', 'Aviso', 'Ajuste'], paso: 3, dato: 'El avance no se estima: se lee de lo que de verdad se ha montado.', agente: 'analitica', pregunta: 'Queremos ver el avance real de la obra' },
      { id: 'o-izado', p: [3.4, 3.75, -2.4], nombre: 'Izado guiado', sub: 'grúa y secuencia', icono: 'grua', color: C.ambar, chip: ['en secuencia', C.cian],
        seccion: 'secuencia', filas: [['Siguiente', 'placa J5', 'info'], ['Zona', 'despejada', 'ok'], ['Riesgo', 'controlado', 'ok']],
        proceso: ['Recepción', 'Acopio', 'Izado', 'Colocación', 'Acreditación'], paso: 2, dato: 'Las etiquetas guían el orden de montaje y evitan confusiones de piezas.', agente: 'implantacion', pregunta: 'Perdemos el rastro de las piezas en obra' }
    ],
    neuronas: [
      { id: 'e-titan', p: [0, -.1, 0], nombre: 'Titán', sub: 'neurona de edificio', icono: 'neurona', color: C.turq, chip: ['operativa', C.turq],
        seccion: 'lo que vigila', filas: [['Instalaciones', 'clima, agua y energía', 'ok'], ['Ascensores', 'aviso preventivo', 'aviso'], ['Accesos', 'presencia por zona', 'ok']],
        proceso: ['Entrega', 'Uso', 'Aviso', 'Intervención', 'Cierre'], paso: 2, dato: 'El edificio avisa antes de que falle: el mantenimiento deja de ser reactivo.', agente: 'analitica', pregunta: 'Queremos mantenimiento predictivo en nuestros edificios' },
      { id: 'e-hogar', p: [0, 1.75, 0], nombre: 'CUEVA Hogar', sub: 'la casa en 3D', icono: 'casa', color: C.cian, chip: ['app residente', C.cian],
        seccion: 'para quien lo habita', filas: [['Manual vivo', 'cada elemento explicado', 'ok'], ['Avisos', 'con foto y seguimiento', 'ok'], ['Garantías', 'por elemento', 'info']],
        proceso: ['Entrega', 'Uso', 'Aviso', 'Cierre'], paso: 1, dato: 'Quien vive el edificio sabe qué tiene, cómo se usa y a quién avisar.', agente: 'consultoria', pregunta: 'Somos una promotora, ¿qué ganan nuestros compradores?' },
      { id: 'e-sinred', p: [-2.6, -1.7, 1.8], nombre: 'Sin red', sub: 'guarda y sincroniza', icono: 'escudo', color: C.ambar, chip: ['autónomo', C.ambar],
        seccion: 'continuidad', filas: [['Buffer local', 'días de eventos', 'ok'], ['Relevo', 'entre neuronas', 'ok'], ['Integridad', 'firmada y ordenada', 'ok']],
        proceso: ['Corte', 'Guarda', 'Vuelve la red', 'Sincroniza'], paso: 1, dato: 'La continuidad es una propiedad del diseño, no un extra.', agente: 'licencia', pregunta: '¿Funciona sin internet?' }
    ],
    ciudad: [
      { id: 'u-plaza', p: [0, -1.45, 0], nombre: 'Plaza mayor', sub: 'aviso ciudadano', icono: 'aviso', color: C.cian, chip: ['cerrado · verificado', C.turq],
        seccion: 'aviso A-2291 · ilustrativo', filas: [['Entrada', 'app ciudadana · foto', 'info'], ['Asignado', 'brigada de vía pública', 'ok'], ['Cierre', 'verificado en campo', 'ok']],
        proceso: ['Aviso', 'Clasificación', 'Asignación', 'Intervención', 'Cierre verificado'], paso: 4, dato: 'Cada aviso termina con evidencia del cierre, no con un «hecho» sin más.', agente: 'analitica', pregunta: 'Los avisos de los vecinos tardan en cerrarse' },
      { id: 'u-sensor', p: [1.67, -1.25, 1.67], nombre: 'Sensor de calle', sub: 'estado del espacio público', icono: 'sensor', color: C.turq, chip: ['midiendo', C.turq],
        seccion: 'lecturas', filas: [['Ruido', 'dentro de rango', 'ok'], ['Ocupación', 'alta · mercado', 'aviso'], ['Alumbrado', '2 puntos con aviso', 'aviso']],
        proceso: ['Lee', 'Detecta', 'Avisa', 'Decide'], paso: 2, dato: 'Los datos de calle llegan con contexto a quien decide, no a una hoja de cálculo.', agente: 'analitica', pregunta: 'Queremos un cuadro de mando de la ciudad' },
      { id: 'u-cruce', p: [-1.67, -1.25, -1.67], nombre: 'Cruce norte', sub: 'tráfico y alumbrado', icono: 'ciudad', color: C.azul, chip: ['coordinado', C.cian],
        seccion: 'operación', filas: [['Semáforos', 'sincronizados', 'ok'], ['Incidencias', '0 abiertas', 'ok'], ['Emergencias', 'prioridad activa', 'info']],
        proceso: ['Detecta', 'Coordina', 'Actúa', 'Registra'], paso: 1, dato: 'El mando territorial ve la ciudad entera con el mismo núcleo que la obra.', agente: 'laboratorio', pregunta: 'Queremos un gemelo digital de la ciudad' }
    ],
    industria: [
      { id: 'i-cont', p: [-2.65, -.02, -1.5], nombre: 'Contenedor C-118', sub: 'custodia', icono: 'contenedor', color: C.ambar, chip: ['custodia transferida', C.turq],
        seccion: 'cadena de custodia', filas: [['Origen', 'planta norte', 'info'], ['Transportista', 'firmado en salida', 'ok'], ['Destino', 'recepción confirmada', 'ok']],
        proceso: ['Fabricación', 'Expedición', 'Transporte', 'Recepción', 'Uso'], paso: 3, dato: 'Cada traspaso de responsable queda firmado: la custodia no se pierde.', agente: 'implantacion', pregunta: 'Perdemos la trazabilidad de los envíos' },
      { id: 'i-rfid', p: [.4, -.85, 3.45], nombre: 'Arco RFID', sub: 'lectura de paso', icono: 'rfid', color: C.cian, chip: ['leyendo', C.turq],
        seccion: 'lecturas', filas: [['Hoy', '1.842 pasos', 'ok'], ['Errores', '0,1 % · reintento', 'ok'], ['Latencia', 'tiempo real', 'ok']],
        proceso: ['Paso', 'Lectura', 'Evento', 'Inventario'], paso: 2, dato: 'El inventario deja de contarse a mano: se actualiza con cada paso.', agente: 'analitica', pregunta: 'Queremos inventario en tiempo real' },
      { id: 'i-alm', p: [4.55, .55, -1.75], nombre: 'Almacén', sub: 'inventario vivo', icono: 'almacen', color: C.azul, chip: ['al día', C.turq],
        seccion: 'situación', filas: [['Ocupación', '78 %', 'info'], ['Rotación', 'previsión semanal', 'ok'], ['AGV', '3 en ruta', 'ok']],
        proceso: ['Entrada', 'Ubicación', 'Preparación', 'Salida'], paso: 1, dato: 'Robótica y vehículos autónomos leen el mismo entorno que las personas.', agente: 'licencia', pregunta: 'Queremos licenciar el sistema para varias plantas' }
    ]
  };

  // ───── servicios: la base fija ─────
  const SERVICIOS = [
    { id: 'consultoria', n: '01', nombre: 'Consultoría', titulo: 'Consultoría de procesos y sistemas operativos', lema: 'Decidir qué transformar, en qué orden y con qué retorno.', forma: 'flujo', color: C.naranja, icono: 'ruta', chip: ['proyecto', C.naranja],
      resuelve: 'Procesos que dependen de personas clave, sistemas que no se hablan e inversiones sin prioridad.',
      entregables: ['Mapa de procesos y sistemas', 'Prioridades por impacto y esfuerzo', 'Arquitectura objetivo de tu sistema operativo', 'Hoja de ruta con caso de negocio'],
      mide: 'Decisiones con dato, horas de búsqueda evitadas y plazo de cierre de cada proceso.', para: 'Direcciones de operaciones, producción, servicios técnicos y transformación.',
      proceso: ['Escucha', 'Mapa', 'Prioridades', 'Arquitectura', 'Hoja de ruta'],
      dato: 'Empezamos por una decisión concreta. Lo que no se mide en el diagnóstico no entra en la hoja de ruta.',
      puntos: [
        { p: [0, 0, 0], nombre: 'Diagnóstico', sub: 'tu punto de partida', icono: 'grafica', filas: [['Madurez', 'seis dimensiones', 'info'], ['Dolores', 'priorizados', 'aviso'], ['Herramienta', 'TRIAT', 'ok']], proceso: ['Caso', 'Madurez', 'Proceso', 'Ruta'], paso: 1, dato: 'El diagnóstico TRIAT de esta página es la versión corta del que hacemos contigo.' },
        { p: [3.6, 0, 1.4], nombre: 'Mapa de procesos', sub: 'de la oficina al campo', icono: 'ruta', filas: [['Etapas', 'siete por sector', 'info'], ['Puntos críticos', 'marcados', 'aviso'], ['Sistemas', 'qué habla con qué', 'info']], proceso: ['Etapa', 'Dato', 'Fricción', 'Mejora'], paso: 2, dato: 'Casi siempre el problema está en los traspasos entre equipos, no dentro de ellos.' },
        { p: [-3.8, 0, -2.2], nombre: 'Hoja de ruta', sub: 'tres fases con retorno', icono: 'documento', filas: [['Fase 1', 'decisión concreta', 'ok'], ['Fase 2', 'piloto medible', 'info'], ['Fase 3', 'escala', 'off']], proceso: ['Fase 1', 'Fase 2', 'Fase 3'], paso: 0, dato: 'Cada fase se justifica con lo medido en la anterior.' }
      ] },
    { id: 'analitica', n: '02', nombre: 'Analítica', titulo: 'Analítica y diagnóstico', lema: 'Ver lo que pasa y anticipar lo que viene.', forma: 'neuronas', color: C.cian, icono: 'grafica', chip: ['continuo', C.cian],
      resuelve: 'Indicadores tardíos o manuales, incidencias que se descubren tarde e informes en los que nadie confía.',
      entregables: ['Cuadro de mando en tiempo real', 'Alertas de anomalías y de cambio de tendencia', 'Previsiones con su banda de confianza', 'Informes automáticos'],
      mide: 'Tiempo hasta detectar, falsas alarmas y acierto de las previsiones.', para: 'Jefaturas de operación, mantenimiento, calidad y centros de control.',
      proceso: ['Datos', 'Modelo', 'Alertas', 'Previsión', 'Decisión'],
      dato: 'Usamos detección de anomalías, de cambios de nivel y previsión estacional: algoritmos explicables, no cajas negras.',
      puntos: [
        { p: [0, -.1, 0], nombre: 'Cuadro de mando', sub: 'en tiempo real', icono: 'grafica', filas: [['Indicadores', 'al minuto', 'ok'], ['Fuentes', 'neuronas y sistemas', 'info'], ['Accesos', 'por rol', 'ok']], proceso: ['Dato', 'Indicador', 'Decisión'], paso: 1, dato: 'Un indicador sin contexto no sirve: cada cifra enlaza con el evento que la produjo.' },
        { p: [-2.6, -1.7, 1.8], nombre: 'Alertas', sub: 'anomalías y tendencia', icono: 'aviso', filas: [['Anomalías', 'EWMA · z > 3', 'aviso'], ['Cambios de nivel', 'CUSUM', 'aviso'], ['Falsas alarmas', 'vigiladas', 'ok']], proceso: ['Señal', 'Detección', 'Aviso', 'Revisión'], paso: 2, dato: 'Distinguimos un pico aislado de un cambio sostenido: son problemas distintos.' },
        { p: [0, 1.75, 0], nombre: 'Previsión', sub: 'con banda de confianza', icono: 'ruta', filas: [['Modelo', 'estacional', 'info'], ['Horizonte', 'semanas', 'info'], ['Acierto', 'medido cada ciclo', 'ok']], proceso: ['Histórico', 'Modelo', 'Previsión', 'Ajuste'], paso: 2, dato: 'Una previsión sin su margen de error es una opinión.' }
      ] },
    { id: 'implantacion', n: '03', nombre: 'Implantación', titulo: 'Implantación de CUEVA OS', lema: 'El sistema funcionando en una operación real.', forma: 'obra', color: C.turq, icono: 'grua', chip: ['llave en mano', C.turq],
      resuelve: 'Pilotos que no salen de la presentación, campo sin red y equipos que no adoptan la herramienta.',
      entregables: ['Piloto acotado con neuronas en campo', 'Identidad por pieza y evidencia de cada evento', 'Integración con tus sistemas', 'Formación y decisión de escala con datos'],
      mide: 'Eventos con evidencia, incidencias evitadas y adopción real del equipo.', para: 'Constructoras, industrializadores, plantas, promotoras y servicios urbanos.',
      proceso: ['Alcance', 'Despliegue', 'Piloto', 'Medición', 'Escala'],
      dato: 'Un piloto se decide con datos del propio piloto: si no mejora lo medido, no se escala.',
      puntos: [
        { p: [.5, 2.3, 0], nombre: 'Piloto', sub: 'una operación acotada', icono: 'pieza', filas: [['Ámbito', 'una obra, planta o edificio', 'info'], ['Medición', 'desde el día uno', 'ok'], ['Decisión', 'con datos', 'ok']], proceso: ['Alcance', 'Piloto', 'Medición'], paso: 1, dato: 'Pequeño, medible y real: así empiezan las implantaciones que funcionan.' },
        { p: [-2, -.7, -1.5], nombre: 'Neuronas en campo', sub: 'instaladas y funcionando', icono: 'neurona', filas: [['Instalación', 'sin obra civil', 'ok'], ['Red', 'opcional', 'ok'], ['Mantenimiento', 'incluido', 'info']], proceso: ['Instalar', 'Leer', 'Sincronizar'], paso: 1, dato: 'Las neuronas funcionan con o sin cobertura.' },
        { p: [3.4, 3.75, -2.4], nombre: 'Equipo formado', sub: 'adopción real', icono: 'persona', filas: [['Formación', 'en el puesto', 'ok'], ['Soporte', 'durante el piloto', 'ok'], ['Uso', 'medido', 'info']], proceso: ['Formar', 'Usar', 'Mejorar'], paso: 1, dato: 'Si el equipo no lo usa, no funciona: la adopción también se mide.' }
      ] },
    { id: 'licencia', n: '04', nombre: 'Licencia', titulo: 'Licencia de CUEVA OS', lema: 'El núcleo dentro de tu actividad, con tu marca.', forma: 'capas', color: C.azul, icono: 'nucleo', chip: ['suscripción', C.azul],
      resuelve: 'Depender de desarrollos a medida, plataformas cerradas y datos que viven fuera de casa.',
      entregables: ['Núcleo y módulos: materia, neuronas, gemelo, inteligencia y red', 'Integraciones con tus sistemas', 'Actualizaciones y soporte', 'Datos bajo tu control'],
      mide: 'Disponibilidad, tiempo de integración y coste por operación.', para: 'Organizaciones con varias plantas, obras o edificios, ingenierías y operadores.',
      proceso: ['Alcance', 'Integración', 'Puesta en marcha', 'Operación', 'Evolución'],
      dato: 'Tus datos son tuyos: se acuerda dónde se alojan, quién accede y cómo se devuelven.',
      puntos: [
        { p: [2.95, 0, 0], nombre: 'Núcleo', sub: 'las cinco capas', icono: 'nucleo', grupo: 3, filas: [['Capas', 'materia → red', 'ok'], ['Despliegue', 'nube o local', 'info'], ['Marca', 'la tuya', 'ok']], proceso: ['Núcleo', 'Módulos', 'Marca'], paso: 0, dato: 'El mismo núcleo para una planta o para toda una red.' },
        { p: [2.95, -2.16, 0], nombre: 'Módulos', sub: 'activa lo que necesitas', icono: 'pieza', grupo: 1, filas: [['Materia', 'identidad', 'ok'], ['Neuronas', 'campo', 'ok'], ['Inteligencia', 'agentes', 'info']], proceso: ['Elegir', 'Activar', 'Ampliar'], paso: 1, dato: 'Se empieza con pocos módulos y se amplía sin migrar.' },
        { p: [2.95, 2.16, 0], nombre: 'Integraciones', sub: 'con lo que ya usas', icono: 'red', grupo: 5, filas: [['ERP', 'conector', 'ok'], ['BIM', 'IFC', 'ok'], ['API', 'abierta y documentada', 'info']], proceso: ['Mapear', 'Conectar', 'Validar'], paso: 1, dato: 'No sustituimos tus sistemas: los conectamos.' }
      ] },
    { id: 'franquicia', n: '05', nombre: 'Franquicia', titulo: 'Franquicia territorial', lema: 'Tu territorio, nuestro núcleo.', forma: 'territorio', color: C.ambar, icono: 'mapa', chip: ['por niveles', C.ambar],
      resuelve: 'Crecer sin producto propio, vender sin respaldo técnico y no tener un método repetible.',
      entregables: ['Certificación progresiva: Nivel I, II y III', 'Núcleo y hardware de campo', 'Academia, marca y comunicación', 'Soporte de ingeniería y red de operadores'],
      mide: 'Clientes activos, implantaciones en marcha y satisfacción de la red.', para: 'Ingenierías regionales, instaladores y operadores de servicios.',
      proceso: ['Nivel I', 'Nivel II', 'Nivel III'],
      dato: 'Cada incorporación se estudia caso a caso: capacidad técnica, equipo comercial y vocación de territorio.',
      puntos: [] },
    { id: 'laboratorio', n: '06', nombre: 'Laboratorio', titulo: 'Laboratorio I+D y ciudad', lema: 'Lo que aún no existe, desarrollado contigo.', forma: 'orbitas', color: C.blanco, icono: 'laboratorio', chip: ['a medida', C.blanco],
      resuelve: 'Retos sin solución en el mercado, programas públicos de innovación y gemelos de ciudad.',
      entregables: ['Definición del reto y del consorcio', 'Prototipos de hardware, agentes y gemelos', 'Validación en campo', 'Programa de escala'],
      mide: 'Hitos técnicos, validación en campo y financiación conseguida.', para: 'Administraciones, grandes operadores y centros tecnológicos.',
      proceso: ['Reto', 'Consorcio', 'Prototipo', 'Validación', 'Escala'],
      dato: 'Co-desarrollamos con equipos mixtos: tu conocimiento del problema y nuestro núcleo.',
      puntos: [
        { p: [0, 0, 0], nombre: 'Co-desarrollo', sub: 'equipo mixto', icono: 'laboratorio', filas: [['Equipo', 'tuyo + CUEVA', 'ok'], ['Propiedad', 'acordada', 'info'], ['Ritmo', 'por hitos', 'info']], proceso: ['Reto', 'Prototipo', 'Campo'], paso: 1, dato: 'Lo que se valida en campo puede entrar después en el núcleo.' },
        { p: [3.1, .4, 0], nombre: 'Prototipo', sub: 'hardware, agentes o gemelo', icono: 'neurona', filas: [['Hardware', 'neuronas a medida', 'info'], ['Agentes', 'IA específica', 'info'], ['Gemelo', 'de ciudad o activo', 'info']], proceso: ['Idea', 'Prototipo', 'Prueba'], paso: 1, dato: 'Prototipar rápido y medir antes de industrializar.' },
        { p: [-4.0, -.5, 1.5], nombre: 'Programa público', sub: 'innovación y fondos', icono: 'documento', filas: [['Convocatoria', 'identificada', 'info'], ['Consorcio', 'en formación', 'aviso'], ['Memoria', 'técnica', 'info']], proceso: ['Convocatoria', 'Consorcio', 'Propuesta', 'Proyecto'], paso: 1, dato: 'Te acompañamos desde la idea hasta la ejecución del proyecto.' }
      ] }
  ];

  // rutas por perfil (orden de servicios recomendado)
  const RUTAS = {
    constructora: [['consultoria', 'implantacion', 'licencia'], 'Diagnosticamos tu obra, <b>implantamos</b> CUEVA OS en un proyecto y, cuando funciona, lo <b>licencias</b> para toda tu producción.'],
    promotora: [['consultoria', 'implantacion', 'analitica'], 'Definimos qué debe recordar cada edificio, lo <b>entregamos funcionando</b> y lo <b>medimos</b> durante su vida.'],
    publica: [['consultoria', 'analitica', 'laboratorio'], 'Empezamos por un servicio concreto, lo <b>medimos</b> con cierre verificado y abrimos un <b>laboratorio</b> para programas públicos.'],
    industria: [['consultoria', 'implantacion', 'licencia'], 'Trazamos tu cadena, <b>implantamos</b> la custodia de punta a punta y <b>licencias</b> el núcleo para tus plantas.'],
    operador: [['licencia', 'franquicia'], 'Operas con <b>licencia</b> mientras te certificas y creces hasta la <b>franquicia territorial</b>.'],
    socio: [['laboratorio', 'franquicia'], 'Co-desarrollamos en el <b>laboratorio</b> y escalamos juntos a través de la <b>red de franquicias</b>.']
  };

  // iconos de línea (24×24)
  const ICONOS = {
    nucleo: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.2"/><path d="M12 4v3M12 17v3M4 12h3M17 12h3"/>',
    neurona: '<path d="M12 3 19 7v10l-7 4-7-4V7Z"/><circle cx="12" cy="12" r="2.5"/>',
    gemelo: '<path d="M4 8 12 4l8 4-8 4Z"/><path d="M4 12l8 4 8-4M4 16l8 4 8-4"/>',
    pieza: '<rect x="4" y="6" width="16" height="12"/><path d="M4 10h16M9 6v12"/>',
    red: '<circle cx="5" cy="12" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><path d="M7 11 17 7M7 13l10 4"/>',
    ia: '<rect x="6" y="6" width="12" height="12"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/><circle cx="12" cy="12" r="2"/>',
    grua: '<path d="M5 21V4h2v17M7 5h12l-3 3M15 5v6"/><rect x="13" y="11" width="4" height="3"/>',
    casa: '<path d="M4 11 12 4l8 7v9H4Z"/><path d="M10 20v-5h4v5"/>',
    escudo: '<path d="M12 3 19 6v6c0 4-3 7-7 9-4-2-7-5-7-9V6Z"/><path d="m9 12 2 2 4-4"/>',
    aviso: '<path d="M12 4 21 20H3Z"/><path d="M12 10v4M12 17v.5"/>',
    sensor: '<circle cx="12" cy="12" r="2"/><path d="M8 8a6 6 0 0 0 0 8M16 8a6 6 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/>',
    ciudad: '<path d="M3 21h18M5 21V10h5v11M10 21V5h6v16M16 21v-8h4v8"/>',
    contenedor: '<rect x="3" y="7" width="18" height="11"/><path d="M7 7v11M11 7v11M15 7v11M19 7v11"/>',
    rfid: '<path d="M4 20V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14"/><path d="M8 20v-8h8v8"/>',
    almacen: '<path d="M3 10 12 4l9 6v10H3Z"/><path d="M7 20v-6h10v6M7 17h10"/>',
    mapa: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2Z"/><path d="M9 4v14M15 6v14"/>',
    documento: '<path d="M6 3h9l4 4v14H6Z"/><path d="M15 3v4h4M9 12h7M9 16h7"/>',
    grafica: '<path d="M4 20h16M4 20V4"/><path d="m7 15 4-5 3 3 5-7"/>',
    ruta: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6"/>',
    laboratorio: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M8 15h8"/>',
    persona: '<circle cx="12" cy="8" r="3.5"/><path d="M5 21c0-4 3-6 7-6s7 2 7 6"/>'
  };

  global.CuevaPuntos = { PUNTOS, SERVICIOS, RUTAS, ICONOS, COLORES: C };
})(window);

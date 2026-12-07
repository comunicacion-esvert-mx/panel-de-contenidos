// Adaptador de DEMOSTRACIÓN: guarda todo en el navegador (localStorage) y
// reproduce las mismas reglas de permisos, aprobación e historial que la base real.
const LLAVE = 'esvert_demo_v3';
const LLAVE_SESION = 'esvert_demo_sesion';
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Math.random().toString(36).slice(2) + Date.now());
const ahora = () => new Date().toISOString();
const clon = (x) => JSON.parse(JSON.stringify(x));
const HISTORIADAS = ['solicitudes', 'proyectos', 'actividades', 'contenidos', 'eventos', 'resultados', 'contenido_finanzas', 'proyecto_finanzas', 'perfiles'];
const LLAVE_PK = { resultados: 'contenido_id', contenido_finanzas: 'contenido_id', proyecto_finanzas: 'proyecto_id', ajustes: 'clave' };
const TRABAJO = ['solicitudes', 'proyectos', 'actividades', 'contenidos', 'eventos', 'resultados'];
const CATALOGOS = ['cargos', 'niveles', 'ejes', 'plataformas', 'tipos_contenido', 'tipos_actividad'];

let db = null;
let perfilId = null;
let memoria = null;

const guardarLS = () => { const s = JSON.stringify(db); try { localStorage.setItem(LLAVE, s); } catch { memoria = s; } };
const leerLS = () => { try { return localStorage.getItem(LLAVE); } catch { return memoria; } };

// ---------------------------------------------------------------------------
function sembrar() {
  const cat = (nombres) => nombres.map((n, i) => ({ id: uid(), nombre: n, activo: true, orden: i + 1 }));
  const d = {
    cargos: cat(['Dirección General', 'Dirección Académica', 'Coordinación del Departamento']),
    niveles: cat(['Preescolar', 'Primaria', 'Secundaria', 'Institucional', 'Comunicación', 'Promoción']),
    ejes: cat(['Vida académica', 'Comunidad y convivencia', 'Innovación educativa', 'Identidad institucional', 'Logros y experiencias', 'Promoción educativa']),
    plataformas: cat(['Facebook', 'Instagram', 'YouTube', 'TikTok', 'WhatsApp', 'Sitio web']),
    tipos_contenido: cat(['Publicación', 'Historia', 'Video', 'Cartel', 'Folleto', 'Comunicado', 'Infografía', 'Invitación', 'Presentación', 'Otro']),
    tipos_actividad: cat(['Redacción', 'Diseño', 'Foto o video', 'Impresión', 'Evento', 'Publicación', 'Otro']),
    perfiles: [], solicitudes: [], proyectos: [], actividades: [], eventos: [], contenidos: [], resultados: [],
    contenido_finanzas: [], proyecto_finanzas: [], revisiones: [], historial: [], informes: [], folio: {},
    ajustes: [{ clave: 'estrellas', valor: { 2: 1, 3: 3, 4: 6, 5: 10 } }, { clave: 'institucion', valor: 'Colegio Esvert' }],
  };
  const c = (n) => d.cargos.find((x) => x.nombre === n).id;
  const N = (n) => d.niveles.find((x) => x.nombre === n).id;
  const E = (n) => d.ejes.find((x) => x.nombre === n).id;
  const P = (n) => d.plataformas.find((x) => x.nombre === n).id;
  const T = (n) => d.tipos_contenido.find((x) => x.nombre === n).id;
  const TA = (n) => d.tipos_actividad.find((x) => x.nombre === n).id;
  const dia = (delta, h = 10) => { const x = new Date(); x.setDate(x.getDate() + delta); x.setHours(h, 0, 0, 0); return x.toISOString(); };
  const soloDia = (delta) => dia(delta).slice(0, 10).replace(/T.*/, '') && (() => { const x = new Date(); x.setDate(x.getDate() + delta); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; })();

  const mk = (id, nombre, rol, cargo, aprueba) => ({ id, nombre, correo: `${id}@ejemplo.demo`, cargo_id: c(cargo), rol, puede_aprobar: aprueba, activo: true, debe_cambiar_password: false, creado_en: ahora() });
  d.perfiles.push(
    mk('u-admin', 'Persona Administradora (ejemplo)', 'administrador', 'Coordinación del Departamento', true),
    mk('u-dg', 'Dirección General (ejemplo)', 'consulta', 'Dirección General', true),
    mk('u-da', 'Dirección Académica (ejemplo)', 'consulta', 'Dirección Académica', true),
    mk('u-ed', 'Persona Editora (ejemplo)', 'edicion', 'Coordinación del Departamento', false),
    mk('u-co', 'Persona de Consulta (ejemplo)', 'consulta', 'Dirección Académica', false),
  );

  const s1 = uid(), s2 = uid();
  d.solicitudes.push(
    { id: s1, titulo: 'Cobertura de la feria de ciencias (ejemplo)', solicitante: 'Dirección Académica', cargo_solicitante: 'Dirección Académica', nivel_id: N('Secundaria'), descripcion: 'Registro fotográfico y publicaciones del evento.', fecha_solicitud: soloDia(-20), fecha_requerida: soloDia(10), prioridad: 'alta', estado: 'aceptada', notas: null, creado_por: 'u-admin', creado_en: ahora() },
    { id: s2, titulo: 'Material para periodo de inscripciones (ejemplo)', solicitante: 'Dirección General', cargo_solicitante: 'Dirección General', nivel_id: N('Promoción'), descripcion: 'Piezas informativas para familias interesadas.', fecha_solicitud: soloDia(-12), fecha_requerida: soloDia(25), prioridad: 'media', estado: 'en_analisis', notas: null, creado_por: 'u-admin', creado_en: ahora() },
  );

  const p1 = uid(), p2 = uid(), p3 = uid();
  d.proyectos.push(
    { id: p1, nombre: 'Feria de ciencias (ejemplo)', solicitud_id: s1, eje_id: E('Innovación educativa'), eje_secundario_id: E('Logros y experiencias'), nivel_id: N('Secundaria'), responsable: 'Persona Editora (ejemplo)', objetivo: 'Dar a conocer los trabajos del alumnado.', inicio: soloDia(-15), fin: soloDia(12), estado: 'en_ejecucion', embudo_alcance: null, embudo_solicitudes: null, embudo_visitas: null, embudo_inscripciones: null, creado_por: 'u-admin', creado_en: ahora() },
    { id: p2, nombre: 'Campaña de inscripciones (ejemplo)', solicitud_id: s2, eje_id: E('Promoción educativa'), eje_secundario_id: E('Identidad institucional'), nivel_id: N('Promoción'), responsable: 'Persona Administradora (ejemplo)', objetivo: 'Informar a las familias sobre el proceso de inscripción.', inicio: soloDia(-10), fin: soloDia(40), estado: 'en_ejecucion', embudo_alcance: 4200, embudo_solicitudes: 38, embudo_visitas: 21, embudo_inscripciones: 9, creado_por: 'u-admin', creado_en: ahora() },
    { id: p3, nombre: 'Semana de convivencia (ejemplo)', solicitud_id: null, eje_id: E('Comunidad y convivencia'), eje_secundario_id: null, nivel_id: N('Primaria'), responsable: 'Persona Editora (ejemplo)', objetivo: 'Mostrar actividades de convivencia entre grupos.', inicio: soloDia(5), fin: soloDia(20), estado: 'planeacion', embudo_alcance: null, embudo_solicitudes: null, embudo_visitas: null, embudo_inscripciones: null, creado_por: 'u-admin', creado_en: ahora() },
  );
  d.proyecto_finanzas.push({ proyecto_id: p1, presupuesto: 3000, actualizado_en: ahora() }, { proyecto_id: p2, presupuesto: 8000, actualizado_en: ahora() });

  const a1 = uid(), a2 = uid(), a3 = uid(), a4 = uid(), a5 = uid();
  const act = (id, proyecto_id, nombre, tipo, resp, lim, estado) => ({ id, proyecto_id, nombre, descripcion: null, tipo_id: TA(tipo), responsable: resp === 'u-admin' ? 'Persona Administradora (ejemplo)' : 'Persona Editora (ejemplo)', fecha_limite: lim, estado, creado_por: 'u-admin', creado_en: ahora() });
  d.actividades.push(
    act(a1, p1, 'Redactar texto de invitación', 'Redacción', 'u-ed', soloDia(-8), 'listo'),
    act(a2, p1, 'Fotografías del evento', 'Foto o video', 'u-ed', soloDia(3), 'en_proceso'),
    act(a3, p2, 'Diseño de cartel de inscripciones', 'Diseño', 'u-admin', soloDia(2), 'en_proceso'),
    act(a4, p2, 'Impresión de carteles', 'Impresión', 'u-ed', soloDia(7), 'por_hacer'),
    act(a5, p3, 'Calendario de actividades', 'Redacción', 'u-ed', soloDia(6), 'por_hacer'),
  );
  d.eventos.push({ id: uid(), titulo: 'Feria de ciencias (ejemplo)', inicio: dia(6, 9), fin: dia(6, 13), lugar: 'Patio principal', proyecto_id: p1, nivel_id: N('Secundaria'), notas: null, creado_por: 'u-admin', creado_en: ahora() });

  const base = { copy: null, objetivo: null, nivel_id: null, proyecto_id: null, actividad_id: null, tipo_id: null, plataformas: [], prioridad: 'media', responsable: 'Persona Editora (ejemplo)', elaboro: 'Persona Editora (ejemplo)', link: null, formato: 'digital', impresion_lugar: null, impresion_material: null, impresion_cantidad: null, impresion_proveedor: null, impresion_quien_imprime: null, impresion_fecha_envio: null, impresion_fecha_entrega: null, impresion_pago: null, impresion_fecha_pago: null, tiene_publicidad: false, publicidad_plataforma: null, publicidad_inicio: null, publicidad_fin: null, publicidad_autorizo: null, publicidad_comprobante: null, estado: 'nuevo', estado_previo: null, programado_para: null, publicado_en: null, aprobado_por: null, aprobado_cargo: null, aprobado_en: null, creado_por: 'u-ed', creado_en: dia(-14), actualizado_en: dia(-1) };
  const cont = (o) => ({ ...base, id: uid(), ...o });
  const aprob = { aprobado_por: 'u-dg', aprobado_cargo: 'Dirección General', aprobado_en: dia(-9, 12) };
  const c1 = cont({ nombre: 'Invitación a la feria de ciencias (ejemplo)', copy: 'Te invitamos a conocer los proyectos de nuestro alumnado. ¡Te esperamos!', objetivo: 'Invitar a las familias al evento', nivel_id: N('Secundaria'), proyecto_id: p1, actividad_id: a1, tipo_id: T('Invitación'), plataformas: [P('Facebook'), P('Instagram')], prioridad: 'alta', link: 'https://ejemplo.com/invitacion', estado: 'publicado', publicado_en: dia(-2, 9), ...aprob });
  const c2 = cont({ nombre: 'Resumen de la semana (ejemplo)', copy: 'Así vivimos la semana en el colegio.', objetivo: 'Mostrar la vida diaria del colegio', nivel_id: N('Primaria'), tipo_id: T('Publicación'), plataformas: [P('Instagram')], estado: 'publicado', publicado_en: dia(-1, 18), ...aprob, aprobado_por: 'u-da', aprobado_cargo: 'Dirección Académica' });
  const c3 = cont({ nombre: 'Cartel de inscripciones (ejemplo)', copy: 'Inscripciones abiertas. Solicita informes.', objetivo: 'Generar solicitudes de informes', nivel_id: N('Promoción'), proyecto_id: p2, actividad_id: a3, tipo_id: T('Cartel'), plataformas: [P('Facebook'), P('WhatsApp')], prioridad: 'alta', formato: 'ambos', impresion_lugar: 'proveedor', impresion_proveedor: 'Imprenta de ejemplo', impresion_cantidad: 50, impresion_fecha_envio: soloDia(1), impresion_fecha_entrega: soloDia(4), impresion_pago: 'pendiente', tiene_publicidad: true, publicidad_plataforma: 'Facebook', publicidad_inicio: soloDia(1), publicidad_fin: soloDia(15), publicidad_autorizo: 'Dirección General', estado: 'programado', programado_para: dia(2, 9), ...aprob });
  const c4 = cont({ nombre: 'Video de la feria (ejemplo)', copy: 'Resumen en video del evento.', objetivo: 'Mostrar logros del alumnado', nivel_id: N('Secundaria'), proyecto_id: p1, tipo_id: T('Video'), plataformas: [P('YouTube'), P('Facebook')], estado: 'listo_revision' });
  const c5 = cont({ nombre: 'Comunicado de inscripciones (ejemplo)', copy: 'Informamos a las familias sobre las fechas del proceso.', objetivo: 'Informar fechas', nivel_id: N('Promoción'), proyecto_id: p2, tipo_id: T('Comunicado'), plataformas: [P('WhatsApp'), P('Sitio web')], prioridad: 'alta', estado: 'listo_revision' });
  const c6 = cont({ nombre: 'Infografía de convivencia (ejemplo)', copy: 'Acuerdos de convivencia del colegio.', nivel_id: N('Primaria'), proyecto_id: p3, tipo_id: T('Infografía'), plataformas: [P('Instagram')], estado: 'requiere_cambios', prioridad: 'baja' });
  const c7 = cont({ nombre: 'Historia: detrás de cámaras (ejemplo)', nivel_id: N('Comunicación'), tipo_id: T('Historia'), plataformas: [P('Instagram'), P('TikTok')], estado: 'nuevo' });
  const c8 = cont({ nombre: 'Folleto informativo (ejemplo)', copy: 'Conoce nuestras instalaciones.', nivel_id: N('Promoción'), proyecto_id: p2, tipo_id: T('Folleto'), plataformas: [], formato: 'impreso', impresion_lugar: 'escuela', impresion_quien_imprime: 'Administración', impresion_cantidad: 200, impresion_pago: 'sin_costo', estado: 'aprobado', ...aprob });
  d.contenidos.push(c1, c2, c3, c4, c5, c6, c7, c8);
  d.resultados.push(
    { contenido_id: c1.id, reacciones: 142, comentarios: 18, compartidos: 25, alcance: 2400, notas: null, capturado_por: 'u-ed', actualizado_en: ahora() },
    { contenido_id: c2.id, reacciones: 60, comentarios: 4, compartidos: 3, alcance: 1500, notas: null, capturado_por: 'u-ed', actualizado_en: ahora() },
  );
  d.contenido_finanzas.push({ contenido_id: c3.id, publicidad_monto: 600, impresion_monto: 350, actualizado_en: ahora() });
  d.revisiones.push(
    { id: uid(), contenido_id: c1.id, decision: 'aprobado', comentario: null, usuario_id: 'u-dg', usuario_nombre: 'Dirección General (ejemplo)', cargo: 'Dirección General', creado_en: dia(-9, 12) },
    { id: uid(), contenido_id: c6.id, decision: 'cambios', comentario: 'Reducir el texto y usar frases más cortas.', usuario_id: 'u-da', usuario_nombre: 'Dirección Académica (ejemplo)', cargo: 'Dirección Académica', creado_en: dia(-2, 11) },
  );
  return d;
}

// ---------------------------------------------------------------------------
const yo = () => db.perfiles.find((p) => p.id === perfilId && p.activo) || null;
const rol = () => yo()?.rol || null;
const esAdmin = () => rol() === 'administrador';
const puedeEditar = () => ['administrador', 'edicion'].includes(rol());
const veCostos = () => ['administrador', 'edicion', 'consulta'].includes(rol());
const veInformes = () => ['administrador', 'consulta'].includes(rol());
const cargoDe = (p) => db.cargos.find((c) => c.id === p?.cargo_id)?.nombre || null;
const NO = () => { throw new Error('No tienes permiso para realizar esta acción.'); };

function permiso(op, tabla) {
  if (!yo()) throw new Error('Tu sesión no es válida.');
  if (op === 'select') return;
  if (TRABAJO.includes(tabla) || ['contenido_finanzas', 'proyecto_finanzas'].includes(tabla)) { if (!puedeEditar()) NO(); return; }   // edición = administrador en el trabajo diario
  if (!esAdmin()) NO();      // catálogos, perfiles y ajustes: solo administrador
}

function historia(tabla, registro, accion, cambios) {
  if (!HISTORIADAS.includes(tabla)) return;
  const p = yo();
  db.historial.push({ id: db.historial.length + 1, tabla, registro_id: String(registro), accion, cambios, usuario_id: p?.id, usuario_nombre: p?.nombre, cargo: cargoDe(p), creado_en: ahora() });
}
function diff(a, b) {
  const o = {};
  for (const k of Object.keys(b)) if (k !== 'actualizado_en' && JSON.stringify(a[k]) !== JSON.stringify(b[k])) o[k] = { antes: a[k], despues: b[k] };
  return o;
}
const iguales = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

// Reglas de contenidos (equivalen al disparador de la base real)
function reglasContenido(viejo, nuevo, via) {
  if (!viejo) {
    if (!via) {
      nuevo.aprobado_por = nuevo.aprobado_cargo = nuevo.aprobado_en = null;
      if (!['nuevo', 'listo_revision'].includes(nuevo.estado)) throw new Error('Un contenido nuevo solo puede crearse como Nuevo o Listo para revisión.');
    }
    nuevo.actualizado_en = ahora(); return nuevo;
  }
  if (!via && viejo.aprobado_por && viejo.estado !== 'publicado' &&
      (!iguales(nuevo.copy, viejo.copy) || !iguales(nuevo.link, viejo.link) || !iguales(nuevo.plataformas, viejo.plataformas))) {
    nuevo.aprobado_por = nuevo.aprobado_cargo = nuevo.aprobado_en = null;
    if (['aprobado', 'programado'].includes(nuevo.estado)) nuevo.estado = 'listo_revision';
    if (nuevo.estado === 'pausado' && ['aprobado', 'programado'].includes(nuevo.estado_previo)) nuevo.estado_previo = 'listo_revision';
  } else if (!via && (nuevo.aprobado_por !== viejo.aprobado_por || nuevo.aprobado_en !== viejo.aprobado_en || nuevo.aprobado_cargo !== viejo.aprobado_cargo)) {
    throw new Error('La aprobación solo puede registrarla una persona autorizada con el botón Aprobar.');
  }
  if (nuevo.estado !== viejo.estado && nuevo.estado === 'pausado') nuevo.estado_previo = viejo.estado;
  if (['aprobado', 'programado', 'publicado'].includes(nuevo.estado) && !nuevo.aprobado_por) throw new Error(`Un contenido no puede estar en estado ${nuevo.estado} sin aprobación.`);
  if (nuevo.estado === 'programado' && !nuevo.programado_para) throw new Error('Un contenido programado necesita fecha y hora.');
  if (nuevo.estado === 'publicado' && !nuevo.publicado_en) nuevo.publicado_en = ahora();
  nuevo.actualizado_en = ahora(); return nuevo;
}

const COLS_FIJAS = ['id', 'creado_en', 'creado_por'];

// ---------------------------------------------------------------------------
export const api = {
  modo: 'demo',
  async iniciar() {
    const g = leerLS();
    try { db = g ? JSON.parse(g) : null; } catch { db = null; }
    if (!db || !db.perfiles) { db = sembrar(); guardarLS(); }
    try { perfilId = sessionStorage.getItem(LLAVE_SESION); } catch { /* sin sesión */ }
    return this.perfilActual();
  },
  async perfilActual() { const p = yo(); return p ? clon(p) : null; },
  usuariosDemo() { return db.perfiles.filter((p) => p.activo).map((p) => ({ id: p.id, nombre: p.nombre, rol: p.rol, cargo: cargoDe(p), puede_aprobar: p.puede_aprobar })); },
  async login({ demoId }) {
    const p = db.perfiles.find((x) => x.id === demoId && x.activo);
    if (!p) throw new Error('Usuario de demostración no disponible.');
    perfilId = p.id; try { sessionStorage.setItem(LLAVE_SESION, p.id); } catch { /* ok */ }
    return clon(p);
  },
  async logout() { perfilId = null; try { sessionStorage.removeItem(LLAVE_SESION); } catch { /* ok */ } },
  async recuperar() { throw new Error('En modo demostración no hay correos. Elige un usuario de ejemplo.'); },
  async cambiarPassword() { const p = yo(); if (p) { p.debe_cambiar_password = false; guardarLS(); } },
  alCambiarSesion() { /* sin eventos en demo */ },

  async cargarTodo() {
    if (!yo()) throw new Error('Tu sesión no es válida.');
    const salida = {};
    const tablas = [...CATALOGOS, 'perfiles', ...TRABAJO, 'revisiones', 'ajustes'];
    if (veCostos()) tablas.push('contenido_finanzas', 'proyecto_finanzas');
    if (veInformes()) tablas.push('informes');
    for (const t of tablas) salida[t] = clon(db[t]);
    if (!veCostos()) { salida.contenido_finanzas = []; salida.proyecto_finanzas = []; }
    if (!veInformes()) salida.informes = [];
    return salida;
  },

  // Crear o modificar. Para tablas con llave propia (resultados, finanzas, ajustes) hace "upsert".
  async guardar(tabla, datos, id) {
    const pk = LLAVE_PK[tabla] || 'id';
    const llave = id ?? datos[pk];
    const lista = db[tabla];
    const viejo = llave != null ? lista.find((x) => x[pk] === llave) : null;
    permiso(viejo ? 'update' : 'insert', tabla);
    if (tabla === 'perfiles' && !viejo) NO();
    const limpio = { ...datos };
    for (const k of COLS_FIJAS) if (viejo) delete limpio[k];
    let nuevo;
    if (viejo) {
      nuevo = { ...viejo, ...limpio };
      if (tabla === 'contenidos') nuevo = reglasContenido(viejo, nuevo, false);
      if (tabla === 'perfiles' && viejo.rol === 'administrador' && viejo.activo && (nuevo.rol !== 'administrador' || !nuevo.activo)
          && !db.perfiles.some((p) => p.rol === 'administrador' && p.activo && p.id !== viejo.id)) throw new Error('Debe existir al menos un administrador activo.');
      if (['resultados', 'contenido_finanzas', 'proyecto_finanzas'].includes(tabla) || tabla === 'contenidos' || tabla === 'proyectos') nuevo.actualizado_en = ahora();
      if (tabla === 'proyectos' && nuevo.eje_secundario_id && nuevo.eje_secundario_id === nuevo.eje_id) throw new Error('El eje secundario debe ser distinto del principal.');
      const cambios = diff(viejo, nuevo);
      if (!Object.keys(cambios).length) return clon(viejo);
      Object.assign(viejo, nuevo);
      historia(tabla, viejo[pk], 'update', cambios);
      guardarLS(); return clon(viejo);
    }
    nuevo = { ...limpio };
    if (pk === 'id') nuevo.id = uid();
    else nuevo[pk] = llave;
    if (tabla === 'contenidos') { nuevo = { plataformas: [], creado_por: perfilId, creado_en: ahora(), ...nuevo }; nuevo = reglasContenido(null, nuevo, false); }
    else if (['solicitudes', 'proyectos', 'actividades', 'eventos'].includes(tabla)) { nuevo.creado_por = perfilId; nuevo.creado_en = ahora(); }
    if (tabla === 'proyectos' && nuevo.eje_secundario_id && nuevo.eje_secundario_id === nuevo.eje_id) throw new Error('El eje secundario debe ser distinto del principal.');
    if (CATALOGOS.includes(tabla) && db[tabla].some((x) => x.nombre.toLowerCase() === String(nuevo.nombre).toLowerCase())) throw new Error('Ya existe un registro con ese nombre.');
    if (CATALOGOS.includes(tabla)) { nuevo.activo ??= true; nuevo.orden ??= db[tabla].length + 1; }
    lista.push(nuevo);
    historia(tabla, nuevo[pk], 'insert', clon(nuevo));
    guardarLS(); return clon(nuevo);
  },

  async borrar(tabla, id) {
    permiso('delete', tabla);
    const pk = LLAVE_PK[tabla] || 'id';
    const i = db[tabla].findIndex((x) => x[pk] === id);
    if (i < 0) return;
    const [viejo] = db[tabla].splice(i, 1);
    historia(tabla, id, 'delete', clon(viejo));
    // cascadas como en la base real
    if (tabla === 'contenidos') for (const t of ['resultados', 'contenido_finanzas', 'revisiones']) db[t] = db[t].filter((x) => x.contenido_id !== id);
    if (tabla === 'proyectos') {
      for (const a of db.actividades.filter((x) => x.proyecto_id === id)) db.contenidos.forEach((c) => { if (c.actividad_id === a.id) c.actividad_id = null; });
      db.actividades = db.actividades.filter((x) => x.proyecto_id !== id);
      db.contenidos.forEach((c) => { if (c.proyecto_id === id) c.proyecto_id = null; });
      db.eventos.forEach((e) => { if (e.proyecto_id === id) e.proyecto_id = null; });
      db.proyecto_finanzas = db.proyecto_finanzas.filter((x) => x.proyecto_id !== id);
    }
    if (tabla === 'actividades') db.contenidos.forEach((c) => { if (c.actividad_id === id) c.actividad_id = null; });
    if (tabla === 'solicitudes') db.proyectos.forEach((p) => { if (p.solicitud_id === id) p.solicitud_id = null; });
    guardarLS();
  },

  async decidir(id, decision, comentario) {
    const p = yo();
    if (!p?.puede_aprobar) throw new Error('No tienes permiso para aprobar contenidos.');
    if (!['aprobado', 'cambios'].includes(decision)) throw new Error('Decisión no válida.');
    if (decision === 'cambios' && !(comentario || '').trim()) throw new Error('Escribe el motivo de los cambios solicitados.');
    const c = db.contenidos.find((x) => x.id === id);
    if (!c) throw new Error('Contenido no encontrado.');
    if (c.estado !== 'listo_revision') throw new Error(`Este contenido ya no está pendiente de revisión (estado actual: ${c.estado}).`);
    const viejo = clon(c);
    const cargo = cargoDe(p) || 'Sin cargo';
    if (decision === 'aprobado') Object.assign(c, { estado: 'aprobado', aprobado_por: p.id, aprobado_cargo: cargo, aprobado_en: ahora() });
    else c.estado = 'requiere_cambios';
    c.actualizado_en = ahora();
    historia('contenidos', id, 'update', diff(viejo, c));
    db.revisiones.push({ id: uid(), contenido_id: id, decision, comentario: (comentario || '').trim() || null, usuario_id: p.id, usuario_nombre: p.nombre, cargo, creado_en: ahora() });
    guardarLS(); return clon(c);
  },
  async reabrir(id, motivo) {
    const p = yo();
    if (!p || !['administrador', 'edicion'].includes(p.rol)) throw new Error('No tienes permiso para reabrir un contenido.');
    const c = db.contenidos.find((x) => x.id === id);
    if (!c) throw new Error('Contenido no encontrado.');
    const viejo = clon(c);
    Object.assign(c, { estado: 'listo_revision', estado_previo: null, programado_para: null, aprobado_por: null, aprobado_cargo: null, aprobado_en: null, actualizado_en: ahora() });
    historia('contenidos', id, 'update', diff(viejo, c));
    db.revisiones.push({ id: uid(), contenido_id: id, decision: 'reabierto', comentario: (motivo || '').trim() || null, usuario_id: p.id, usuario_nombre: p.nombre, cargo: cargoDe(p) || 'Sin cargo', creado_en: ahora() });
    guardarLS(); return clon(c);
  },
  async guardarInforme({ titulo, filtros, snapshot, observaciones }) {
    const p = yo();
    if (!p || p.rol !== 'administrador') throw new Error('Solo el administrador puede guardar informes.');
    const anio = new Date().getFullYear();
    db.folio[anio] = (db.folio[anio] || 0) + 1;
    const inf = { id: uid(), folio: `INF-${anio}-${String(db.folio[anio]).padStart(3, '0')}`, titulo, filtros: clon(filtros), snapshot: clon(snapshot), observaciones: observaciones || null, generado_por: p.id, generado_nombre: p.nombre, generado_cargo: cargoDe(p), creado_en: ahora() };
    db.informes.push(inf); guardarLS(); return clon(inf);
  },
  async historial(tabla, id) {
    const tablas = tabla === 'contenidos' ? ['contenidos', 'resultados', ...(veCostos() ? ['contenido_finanzas'] : [])] : [tabla];
    return clon(db.historial.filter((x) => tablas.includes(x.tabla) && x.registro_id === String(id)).sort((a, b) => (a.creado_en < b.creado_en ? 1 : -1)));
  },

  // --- Usuarios (equivale a la función de servidor admin-usuarios) -------------
  async usuarioCrear({ nombre, correo, cargo_id, rol: r, puede_aprobar }) {
    if (!esAdmin()) NO();
    if (db.perfiles.some((p) => p.correo.toLowerCase() === correo.toLowerCase())) throw new Error('Ya existe un usuario con ese correo.');
    const id = uid();
    const pass = Array.from(crypto.getRandomValues(new Uint8Array(14)), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'[b % 57]).join('');
    const p = { id, nombre, correo: correo.toLowerCase(), cargo_id: cargo_id || null, rol: r, puede_aprobar: !!puede_aprobar, activo: true, debe_cambiar_password: true, creado_en: ahora() };
    db.perfiles.push(p); historia('perfiles', id, 'insert', clon(p)); guardarLS();
    return { id, password_temporal: pass };
  },
  async usuarioRestablecer() {
    if (!esAdmin()) NO();
    return { password_temporal: Array.from(crypto.getRandomValues(new Uint8Array(14)), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'[b % 57]).join('') };
  },
  async usuarioEstado(id, activo) {
    if (!esAdmin()) NO();
    if (!activo && id === perfilId) throw new Error('No puedes desactivarte a ti mismo.');
    return this.guardar('perfiles', { activo }, id);
  },

  async exportar() {
    const x = clon(db); delete x.folio;
    if (!veInformes()) x.informes = [];
    if (!veCostos()) { x.contenido_finanzas = []; x.proyecto_finanzas = []; x.historial = x.historial.filter((h) => !['contenido_finanzas', 'proyecto_finanzas'].includes(h.tabla)); }
    return x;
  },
  async restablecerDemo() { db = sembrar(); guardarLS(); },
};

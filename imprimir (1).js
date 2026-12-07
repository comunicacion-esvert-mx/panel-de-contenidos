// Hojas imprimibles (A4) de un contenido o de un proyecto.
// Se arma una hoja limpia aparte, sin menús ni botones, y se manda a imprimir o guardar como PDF.
import { h, fFecha, fFechaHora, fDinero, fNum, fPct } from './dom.js';
import { S, perm, tabla, porId, nombre } from './state.js';
import { CONFIG } from './config.js';
import { ESTADOS_CONTENIDO, ESTADOS_PROYECTO, ESTADOS_ACTIVIDAD, ESTADOS_SOLICITUD, PRIORIDADES, FORMATOS, PAGOS, IMPRESION_LUGAR, EJE_PROMOCION } from './constants.js';
import { indice, estrellas, textoEstrellas } from './stats.js';

const VACIO = '—';
const val = (v) => (v == null || v === '' ? VACIO : v);

// ---------------------------------------------------------------------------
// Mecanismo de impresión
// ---------------------------------------------------------------------------
async function imprimirHoja(hoja, tituloDoc) {
  document.querySelectorAll('.hoja-imprimir').forEach((x) => x.remove());   // evita hojas duplicadas
  const cont = h('div', { class: 'hoja-imprimir', 'aria-hidden': 'true' }, hoja);
  document.body.append(cont);
  document.body.classList.add('imprimiendo-hoja');
  const tituloOriginal = document.title;
  document.title = tituloDoc;                                               // nombre sugerido del PDF
  const limpiar = () => {
    cont.remove();
    document.body.classList.remove('imprimiendo-hoja');
    document.title = tituloOriginal;
    window.removeEventListener('afterprint', limpiar);
  };
  window.addEventListener('afterprint', limpiar);
  try { await Promise.all([...cont.querySelectorAll('img')].map((i) => i.decode?.())); } catch { /* sin logo no se detiene */ }
  window.print();
}

const nombreArchivo = (txt) => `${CONFIG.INSTITUCION || 'Colegio'} - ${txt}`.replace(/[\\/:*?"<>|]+/g, ' ').slice(0, 90);

// ---------------------------------------------------------------------------
// Piezas comunes
// ---------------------------------------------------------------------------
function marco(tipo, titulo, meta, ...secciones) {
  return h('article', { class: 'hoja' },
    h('header', { class: 'hoja-cab' },
      h('img', { src: 'escudo.png', alt: '' }),
      h('div', { class: 'inst' }, h('b', null, CONFIG.INSTITUCION || ''), h('span', null, `${CONFIG.NOMBRE || 'Panel de Contenidos'} · ${tipo}`)),
      h('div', { class: 'fecha' }, 'Impreso el', h('br'), fFechaHora(new Date().toISOString()))),
    h('h1', null, titulo),
    h('div', { class: 'hoja-meta' }, ...meta.filter(Boolean).map((t) => h('span', null, t))),
    ...secciones,
    h('footer', { class: 'hoja-pie' }, h('span', null, `Impreso por ${S.perfil?.nombre || 'usuario'}`), h('span', null, 'Documento interno')));
}

const seccion = (titulo, ...hijos) => h('section', null, h('h2', null, titulo), ...hijos);
const datos = (pares) => h('dl', null, ...pares.flatMap(([et, v]) => [h('dt', null, et), h('dd', null, val(v))]));
const tablaSimple = (cabeceras, filas) => h('table', null,
  h('thead', null, h('tr', null, ...cabeceras.map((t) => h('th', null, t)))),
  h('tbody', null, ...filas.map((f) => h('tr', null, ...f.map((c) => h('td', null, val(c)))))));

// ---------------------------------------------------------------------------
// Contenido
// ---------------------------------------------------------------------------
export function imprimirContenido(c) {
  const proy = porId('proyectos', c.proyecto_id);
  const fin = tabla('contenido_finanzas').find((x) => x.contenido_id === c.id);
  const r = tabla('resultados').find((x) => x.contenido_id === c.id);
  const revs = tabla('revisiones').filter((x) => x.contenido_id === c.id).sort((a, b) => (a.creado_en < b.creado_en ? -1 : 1));
  const plataformas = (c.plataformas || []).map((p) => nombre('plataformas', p)).filter(Boolean).join(', ');
  const aprobacion = c.aprobado_por
    ? `${nombre('perfiles', c.aprobado_por) || 'Usuario'} · ${c.aprobado_cargo || 'Sin cargo'} · ${fFechaHora(c.aprobado_en)}`
    : 'Sin aprobación registrada';

  const secciones = [];
  if (c.copy) secciones.push(seccion('Copy o descripción', h('div', { class: 'copy' }, c.copy)));
  secciones.push(seccion('Información general', datos([
    ['Objetivo', c.objetivo], ['Nivel o área', nombre('niveles', c.nivel_id)], ['Tipo de contenido', nombre('tipos_contenido', c.tipo_id)],
    ['Proyecto', proy?.nombre], ['Actividad', nombre('actividades', c.actividad_id)], ['Plataformas', plataformas],
    ['Responsable', c.responsable], ['Quién elaboró', c.elaboro], ['Enlace al contenido', c.link],
    ['Aprobación', aprobacion],
    ['Creado', fFechaHora(c.creado_en)], ['Fecha programada', c.programado_para ? fFechaHora(c.programado_para) : null],
    ['Publicación real', c.publicado_en ? fFechaHora(c.publicado_en) : null],
  ])));

  if (c.formato !== 'digital') {
    const pares = [['Dónde se imprime', IMPRESION_LUGAR[c.impresion_lugar]], ['Material o medida', c.impresion_material],
      ['Cantidad', c.impresion_cantidad != null ? fNum(c.impresion_cantidad) : null]];
    if (c.impresion_lugar === 'proveedor') {
      pares.push(['Proveedor', c.impresion_proveedor], ['Envío a imprenta', c.impresion_fecha_envio ? fFecha(c.impresion_fecha_envio) : null],
        ['Entrega', c.impresion_fecha_entrega ? fFecha(c.impresion_fecha_entrega) : null],
        ['Pago', PAGOS[c.impresion_pago] ? PAGOS[c.impresion_pago] + (c.impresion_pago === 'pagado' && c.impresion_fecha_pago ? ` (${fFecha(c.impresion_fecha_pago)})` : '') : null]);
    } else if (c.impresion_lugar === 'escuela') pares.push(['Quién imprime', c.impresion_quien_imprime]);
    if (perm.costos) pares.push(['Costo de impresión', fin?.impresion_monto != null ? fDinero(fin.impresion_monto) : null]);
    secciones.push(seccion('Impresión', datos(pares)));
  }

  if (c.tiene_publicidad) {
    const pares = [['Plataforma', c.publicidad_plataforma], ['Autorizó', c.publicidad_autorizo],
      ['Periodo', c.publicidad_inicio || c.publicidad_fin ? `${fFecha(c.publicidad_inicio) || VACIO} a ${fFecha(c.publicidad_fin) || VACIO}` : null],
      ['Comprobante', c.publicidad_comprobante]];
    if (perm.costos) pares.push(['Monto invertido', fin?.publicidad_monto != null ? fDinero(fin.publicidad_monto) : null]);
    secciones.push(seccion('Publicidad pagada', datos(pares)));
  }

  if (r) {
    const ix = indice(r); const e = ix != null ? estrellas(ix) : null;
    secciones.push(seccion('Resultados', datos([
      ['Reacciones', r.reacciones != null ? fNum(r.reacciones) : null], ['Comentarios', r.comentarios != null ? fNum(r.comentarios) : null],
      ['Compartidos', r.compartidos != null ? fNum(r.compartidos) : null], ['Alcance', r.alcance != null ? fNum(r.alcance) : null],
      ['Índice de interacción', ix != null ? `${fPct(ix)}  ${textoEstrellas(e)}` : 'Sin datos'], ['Notas', r.notas],
    ])));
  }

  if (revs.length) {
    secciones.push(seccion('Decisiones de revisión', tablaSimple(['Fecha', 'Decisión', 'Persona', 'Comentario'],
      revs.map((x) => [fFechaHora(x.creado_en), { aprobado: 'Aprobó', cambios: 'Pidió cambios', reabierto: 'Reabrió' }[x.decision] || x.decision,
        `${x.usuario_nombre || VACIO} (${x.cargo || 'Sin cargo'})`, x.comentario]))));
  }

  const meta = [ESTADOS_CONTENIDO[c.estado]?.t, `Prioridad ${PRIORIDADES[c.prioridad]?.t || ''}`.trim(), FORMATOS[c.formato]];
  return imprimirHoja(marco('Contenido', c.nombre, meta, ...secciones), nombreArchivo(c.nombre));
}

// ---------------------------------------------------------------------------
// Proyecto
// ---------------------------------------------------------------------------
export function imprimirProyecto(p) {
  const acts = tabla('actividades').filter((a) => a.proyecto_id === p.id).sort((a, b) => ((a.fecha_limite || '9') < (b.fecha_limite || '9') ? -1 : 1));
  const conts = tabla('contenidos').filter((c) => c.proyecto_id === p.id);
  const solicitud = porId('solicitudes', p.solicitud_id);
  const activas = acts.filter((a) => a.estado !== 'cancelada');
  const listas = activas.filter((a) => a.estado === 'listo').length;
  const esPromo = [p.eje_id, p.eje_secundario_id].some((e) => nombre('ejes', e) === EJE_PROMOCION);

  const secciones = [];
  if (p.objetivo) secciones.push(seccion('Objetivo', h('div', { class: 'copy' }, p.objetivo)));
  secciones.push(seccion('Información general', datos([
    ['Eje principal', nombre('ejes', p.eje_id)], ['Eje secundario', nombre('ejes', p.eje_secundario_id)], ['Nivel o área', nombre('niveles', p.nivel_id)],
    ['Responsable', p.responsable], ['Periodo', p.inicio || p.fin ? `${fFecha(p.inicio) || VACIO} a ${fFecha(p.fin) || VACIO}` : null],
    ['Solicitud de origen', solicitud?.titulo], ['Avance del plan', activas.length ? `${listas} de ${activas.length} actividades listas` : null],
    ['Contenidos', `${conts.length} (${conts.filter((c) => c.estado === 'publicado').length} publicados)`],
  ])));

  secciones.push(seccion('Plan de acción', acts.length
    ? tablaSimple(['Actividad', 'Tipo', 'Responsable', 'Fecha límite', 'Estado'],
      acts.map((a) => [a.nombre, nombre('tipos_actividad', a.tipo_id), a.responsable, a.fecha_limite ? fFecha(a.fecha_limite) : null, ESTADOS_ACTIVIDAD[a.estado]?.t]))
    : h('p', { class: 'vacio-hoja' }, 'Este proyecto aún no tiene actividades.')));

  secciones.push(seccion('Contenidos del proyecto', conts.length
    ? tablaSimple(['Contenido', 'Tipo', 'Prioridad', 'Estado', 'Fecha'],
      conts.map((c) => [c.nombre, nombre('tipos_contenido', c.tipo_id), PRIORIDADES[c.prioridad]?.t, ESTADOS_CONTENIDO[c.estado]?.t,
        c.publicado_en ? fFecha(c.publicado_en) : c.programado_para ? fFecha(c.programado_para) : null]))
    : h('p', { class: 'vacio-hoja' }, 'Todavía no hay contenidos en este proyecto.')));

  if (esPromo) {
    secciones.push(seccion('Resultados de promoción', datos([
      ['Alcance (personas)', p.embudo_alcance != null ? fNum(p.embudo_alcance) : null], ['Solicitudes de informes', p.embudo_solicitudes != null ? fNum(p.embudo_solicitudes) : null],
      ['Visitas al colegio', p.embudo_visitas != null ? fNum(p.embudo_visitas) : null], ['Inscripciones', p.embudo_inscripciones != null ? fNum(p.embudo_inscripciones) : null],
    ])));
  }

  if (perm.costos) {
    const fin = tabla('proyecto_finanzas').find((x) => x.proyecto_id === p.id);
    const gasto = conts.reduce((a, c) => {
      const f = tabla('contenido_finanzas').find((x) => x.contenido_id === c.id);
      return { pub: a.pub + (Number(f?.publicidad_monto) || 0), imp: a.imp + (Number(f?.impresion_monto) || 0) };
    }, { pub: 0, imp: 0 });
    const total = gasto.pub + gasto.imp; const pres = fin?.presupuesto;
    secciones.push(seccion('Presupuesto y gasto registrado', datos([
      ['Presupuesto', pres != null ? fDinero(pres) : null], ['Publicidad', fDinero(gasto.pub)], ['Impresión', fDinero(gasto.imp)],
      ['Gastado en total', fDinero(total)], ['Disponible', pres != null ? fDinero(pres - total) : null],
    ])));
  }

  const meta = [ESTADOS_PROYECTO[p.estado]?.t, nombre('ejes', p.eje_id), nombre('niveles', p.nivel_id)];
  return imprimirHoja(marco('Proyecto', p.nombre, meta, ...secciones), nombreArchivo(p.nombre));
}

// ---------------------------------------------------------------------------
// Solicitud
// ---------------------------------------------------------------------------
export function imprimirSolicitud(sol) {
  const proyectos = tabla('proyectos').filter((p) => p.solicitud_id === sol.id);
  const secciones = [];
  secciones.push(seccion('Datos de la solicitud', datos([
    ['Quién solicita', sol.solicitante], ['Cargo o área de quien solicita', sol.cargo_solicitante], ['Nivel o área', nombre('niveles', sol.nivel_id)],
    ['Fecha en que la pidieron', sol.fecha_solicitud ? fFecha(sol.fecha_solicitud) : null], ['Fecha en que la necesitan', sol.fecha_requerida ? fFecha(sol.fecha_requerida) : null],
    ['Estado', ESTADOS_SOLICITUD[sol.estado]?.t], ['Prioridad', PRIORIDADES[sol.prioridad]?.t],
  ])));
  secciones.push(seccion('Descripción', sol.descripcion ? h('div', { class: 'copy' }, sol.descripcion) : h('p', { class: 'vacio-hoja' }, 'Sin descripción.')));
  if (sol.notas) secciones.push(seccion('Notas internas', h('div', { class: 'copy' }, sol.notas)));
  secciones.push(seccion('Proyectos creados a partir de esta solicitud', proyectos.length
    ? tablaSimple(['Proyecto', 'Responsable', 'Periodo', 'Estado'],
      proyectos.map((p) => [p.nombre, p.responsable, p.inicio || p.fin ? `${fFecha(p.inicio) || VACIO} a ${fFecha(p.fin) || VACIO}` : null, ESTADOS_PROYECTO[p.estado]?.t]))
    : h('p', { class: 'vacio-hoja' }, 'Todavía no se ha creado un proyecto para esta solicitud.')));
  const meta = [ESTADOS_SOLICITUD[sol.estado]?.t, `Prioridad ${PRIORIDADES[sol.prioridad]?.t || ''}`.trim(), nombre('niveles', sol.nivel_id)];
  return imprimirHoja(marco('Solicitud', sol.titulo, meta, ...secciones), nombreArchivo(sol.titulo));
}

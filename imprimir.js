// Hojas imprimibles: una por proyecto y una por contenido.
import { h, fFecha, fFechaHora, fNum, fPct, fDinero } from './dom.js';
import { S, perm, tabla, porId, nombre, ajuste } from './state.js';
import { ESTADOS_PROYECTO, ESTADOS_ACTIVIDAD, ESTADOS_CONTENIDO, PRIORIDADES, FORMATOS, PAGOS, IMPRESION_LUGAR, EJE_PROMOCION } from './constants.js';
import { indice, estrellas } from './stats.js';
import { resumenCambio } from './contenidos.js';

const vacioTxt = '—';
const v = (x) => (x == null || x === '' ? vacioTxt : x);
const estrellasTxt = (e) => (e == null ? vacioTxt : '★'.repeat(e) + '☆'.repeat(5 - e));

function cabecera(titulo, sub) {
  return h('header', { class: 'inf-cab' }, h('img', { class: 'e', src: 'escudo.png', alt: '' }),
    h('div', { class: 't' }, h('small', null, `${ajuste('institucion', 'Colegio Esvert')} · Departamento de Comunicación y Promoción`), h('h1', null, titulo), sub ? h('div', { class: 'small muted' }, sub) : null),
    h('div', { class: 'folio' }, h('span', null, 'Impreso', h('b', null, fFecha(new Date().toISOString().slice(0, 10))))));
}
function pie() {
  return h('footer', { class: 'inf-pie' }, h('span', null, `Impreso por ${S.perfil?.nombre || '—'}`), h('span', null, 'Panel de Contenidos'));
}
function datos(pares) {
  return h('div', { class: 'datos-hoja' }, ...pares.filter(Boolean).map(([et, val, full]) => h('div', { class: full ? 'full' : null }, h('small', null, et), h('div', null, v(val)))));
}
function tablita(cols, filas, vacio) {
  if (!filas.length) return h('p', { class: 'muted' }, vacio);
  return h('div', { class: 'tabla-wrap' }, h('table', { class: 'tabla' }, h('thead', null, h('tr', null, ...cols.map((c) => h('th', { class: c.num ? 'num' : null }, c.t)))),
    h('tbody', null, ...filas.map((f) => h('tr', null, ...cols.map((c) => h('td', { class: c.num ? 'num' : null }, c.v(f))))))));
}
function kpis(lista) {
  return h('div', { class: 'inf-kpis' }, ...lista.map(([val, et]) => h('div', { class: 'kpi' }, h('div', { class: 'kpi-v' + (String(val).length > 9 ? ' txt' : '') }, String(val)), h('div', { class: 'kpi-l' }, et))));
}
const montoContenido = (c) => tabla('contenido_finanzas').find((x) => x.contenido_id === c.id);
const resultado = (c) => tabla('resultados').find((x) => x.contenido_id === c.id);

export function imprimirHoja(nodo) {
  document.getElementById('hoja-imp')?.remove();
  const zona = h('div', { id: 'hoja-imp', class: 'solo-imprimir' }, nodo);
  document.body.append(zona);
  document.body.classList.add('imp-hoja');
  const limpiar = () => { zona.remove(); document.body.classList.remove('imp-hoja'); window.removeEventListener('afterprint', limpiar); };
  window.addEventListener('afterprint', limpiar);
  window.print();
}

/* ---------------- Proyecto ---------------- */
export function hojaProyecto(p) {
  const acts = tabla('actividades').filter((a) => a.proyecto_id === p.id).sort((a, b) => ((a.fecha_limite || '9') < (b.fecha_limite || '9') ? -1 : 1));
  const conts = tabla('contenidos').filter((c) => c.proyecto_id === p.id);
  const listas = acts.filter((a) => a.estado === 'listo').length; const activas = acts.filter((a) => a.estado !== 'cancelada').length;
  const publicados = conts.filter((c) => c.estado === 'publicado');
  const esPromo = [p.eje_id, p.eje_secundario_id].some((e) => nombre('ejes', e) === EJE_PROMOCION);
  const secciones = [];
  let n = 0; const sec = (t) => h('h2', null, `${++n}. ${t}`);

  secciones.push(cabecera(p.nombre, `Hoja del proyecto · ${ESTADOS_PROYECTO[p.estado]?.t || ''}`));
  secciones.push(sec('Datos generales'), datos([
    ['Objetivo', p.objetivo, true], ['Eje', nombre('ejes', p.eje_id)], ['Eje secundario', nombre('ejes', p.eje_secundario_id)],
    ['Nivel o área', nombre('niveles', p.nivel_id)], ['Estado', ESTADOS_PROYECTO[p.estado]?.t], ['Responsable', p.responsable],
    ['Inicio', p.inicio ? fFecha(p.inicio) : null], ['Fin', p.fin ? fFecha(p.fin) : null], p.descripcion ? ['Descripción', p.descripcion, true] : null, p.notas ? ['Notas', p.notas, true] : null]));
  secciones.push(kpis([[activas ? `${listas}/${activas}` : '—', 'Actividades listas'], [conts.length, 'Contenidos'], [publicados.length, 'Publicados'], [conts.filter((c) => c.estado === 'aprobado' || c.estado === 'programado').length, 'Aprobados o programados']]));

  secciones.push(sec('Plan de acción'), tablita([
    { t: 'Actividad', v: (a) => a.nombre }, { t: 'Tipo', v: (a) => v(nombre('tipos_actividad', a.tipo_id)) }, { t: 'Responsable', v: (a) => v(a.responsable) },
    { t: 'Fecha límite', v: (a) => (a.fecha_limite ? fFecha(a.fecha_limite) : vacioTxt) }, { t: 'Estado', v: (a) => ESTADOS_ACTIVIDAD[a.estado]?.t || '' },
  ], acts, 'Este proyecto aún no tiene actividades.'));

  secciones.push(sec('Contenidos del proyecto'), tablita([
    { t: 'Contenido', v: (c) => c.nombre }, { t: 'Tipo', v: (c) => v(nombre('tipos_contenido', c.tipo_id)) }, { t: 'Responsable', v: (c) => v(c.responsable) },
    { t: 'Elaboró', v: (c) => v(c.elaboro) }, { t: 'Prioridad', v: (c) => PRIORIDADES[c.prioridad]?.t || vacioTxt }, { t: 'Estado', v: (c) => ESTADOS_CONTENIDO[c.estado]?.t || '' },
    { t: 'Fecha', v: (c) => (c.publicado_en || c.programado_para ? fFechaHora(c.publicado_en || c.programado_para) : vacioTxt) },
  ], conts, 'Todavía no hay contenidos en este proyecto.'));

  secciones.push(sec('Resultados de lo publicado'), tablita([
    { t: 'Contenido', v: (c) => c.nombre }, { t: 'Alcance', num: 1, v: (c) => v(resultado(c)?.alcance != null ? fNum(resultado(c).alcance) : null) },
    { t: 'Reac.', num: 1, v: (c) => v(resultado(c)?.reacciones != null ? fNum(resultado(c).reacciones) : null) }, { t: 'Com.', num: 1, v: (c) => v(resultado(c)?.comentarios != null ? fNum(resultado(c).comentarios) : null) },
    { t: 'Comp.', num: 1, v: (c) => v(resultado(c)?.compartidos != null ? fNum(resultado(c).compartidos) : null) },
    { t: 'Índice', num: 1, v: (c) => { const i = indice(resultado(c)); return i == null ? vacioTxt : fPct(i); } }, { t: 'Valoración', v: (c) => estrellasTxt(estrellas(indice(resultado(c)))) },
  ], publicados, 'Aún no hay contenidos publicados.'));

  if (esPromo) {
    const pasos = [['Alcance (personas)', p.embudo_alcance], ['Solicitudes de informes', p.embudo_solicitudes], ['Visitas al colegio', p.embudo_visitas], ['Inscripciones', p.embudo_inscripciones]];
    secciones.push(sec('Resultados de promoción'), tablita([{ t: 'Etapa', v: (x) => x[0] }, { t: 'Cantidad', num: 1, v: (x) => (x[1] != null ? fNum(x[1]) : vacioTxt) }], pasos, ''));
  }
  if (perm.costos) {
    const fin = tabla('proyecto_finanzas').find((x) => x.proyecto_id === p.id);
    const g = conts.reduce((a, c) => { const f = montoContenido(c); return { pub: a.pub + (Number(f?.publicidad_monto) || 0), imp: a.imp + (Number(f?.impresion_monto) || 0) }; }, { pub: 0, imp: 0 });
    const pres = fin?.presupuesto; const tot = g.pub + g.imp;
    secciones.push(sec('Presupuesto y gasto'), kpis([[pres != null ? fDinero(pres) : '—', 'Presupuesto'], [fDinero(g.pub), 'Publicidad'], [fDinero(g.imp), 'Impresión'], [fDinero(tot), 'Gastado'], [pres != null ? fDinero(pres - tot) : '—', 'Disponible']]));
  }
  secciones.push(pie());
  return h('article', { class: 'informe hoja' }, ...secciones);
}

/* ---------------- Contenido ---------------- */
export async function hojaContenido(c) {
  const proy = porId('proyectos', c.proyecto_id);
  const fin = montoContenido(c); const r = resultado(c);
  const revs = tabla('revisiones').filter((x) => x.contenido_id === c.id).sort((a, b) => (a.creado_en < b.creado_en ? -1 : 1));
  let hist = []; try { hist = await S.api.historial('contenidos', c.id); } catch { /* sin historial */ }
  let n = 0; const sec = (t) => h('h2', null, `${++n}. ${t}`);
  const out = [cabecera(c.nombre, `Hoja de contenido · ${ESTADOS_CONTENIDO[c.estado]?.t || ''}`)];
  out.push(sec('Información'), datos([
    ['Objetivo', c.objetivo, true], ['Estado', ESTADOS_CONTENIDO[c.estado]?.t], ['Prioridad', PRIORIDADES[c.prioridad]?.t], ['Formato', FORMATOS[c.formato]],
    ['Proyecto', proy?.nombre], ['Actividad', nombre('actividades', c.actividad_id)], ['Nivel o área', nombre('niveles', c.nivel_id)], ['Tipo de contenido', nombre('tipos_contenido', c.tipo_id)],
    ['Plataformas', (c.plataformas || []).map((x) => nombre('plataformas', x)).join(', ')], ['Responsable', c.responsable], ['Quién elaboró', c.elaboro],
    ['Enlace', c.link, true], ['Creado', c.creado_en ? fFechaHora(c.creado_en) : null], ['Fecha programada', c.programado_para ? fFechaHora(c.programado_para) : null], ['Publicación real', c.publicado_en ? fFechaHora(c.publicado_en) : null]]));
  if (c.copy) out.push(h('h3', { style: 'margin:10px 0 4px' }, 'Copy o descripción'), h('div', { class: 'copy-box' }, c.copy));
  if (c.formato !== 'digital') {
    out.push(sec('Impresión'), datos([['Dónde se imprime', IMPRESION_LUGAR[c.impresion_lugar]], ['Material o medida', c.impresion_material], ['Cantidad', c.impresion_cantidad != null ? fNum(c.impresion_cantidad) : null],
      c.impresion_lugar === 'proveedor' ? ['Proveedor', c.impresion_proveedor] : ['Quién imprime', c.impresion_quien_imprime], ['Pago', PAGOS[c.impresion_pago]],
      ['Envío', c.impresion_fecha_envio ? fFecha(c.impresion_fecha_envio) : null], ['Entrega', c.impresion_fecha_entrega ? fFecha(c.impresion_fecha_entrega) : null],
      perm.costos ? ['Costo de impresión', fin?.impresion_monto != null ? fDinero(fin.impresion_monto) : null] : null]));
  }
  if (c.tiene_publicidad) {
    out.push(sec('Publicidad pagada'), datos([['Plataforma', c.publicidad_plataforma], ['Autorizó', c.publicidad_autorizo],
      ['Periodo', c.publicidad_inicio || c.publicidad_fin ? `${c.publicidad_inicio ? fFecha(c.publicidad_inicio) : '—'} a ${c.publicidad_fin ? fFecha(c.publicidad_fin) : '—'}` : null],
      perm.costos ? ['Monto invertido', fin?.publicidad_monto != null ? fDinero(fin.publicidad_monto) : null] : null]));
  }
  if (c.estado === 'publicado' || r) {
    const ix = indice(r);
    out.push(sec('Resultados'), datos([['Alcance', r?.alcance != null ? fNum(r.alcance) : null], ['Reacciones', r?.reacciones != null ? fNum(r.reacciones) : null], ['Comentarios', r?.comentarios != null ? fNum(r.comentarios) : null],
      ['Compartidos', r?.compartidos != null ? fNum(r.compartidos) : null], ['Índice de interacción', ix != null ? `${fPct(ix)}  ${estrellasTxt(estrellas(ix))}` : null], ['Notas', r?.notas, true]]));
  }
  const dec = { aprobado: 'Aprobó', cambios: 'Pidió cambios', reabierto: 'Reabrió' };
  out.push(sec('Revisión y aprobación'), tablita([{ t: 'Decisión', v: (x) => dec[x.decision] || x.decision }, { t: 'Quién', v: (x) => `${x.usuario_nombre || '—'}${x.cargo ? ' (' + x.cargo + ')' : ''}` },
    { t: 'Fecha', v: (x) => fFechaHora(x.creado_en) }, { t: 'Comentario', v: (x) => v(x.comentario) }], revs, 'Sin decisiones de revisión registradas.'));
  if (hist.length) out.push(sec('Historial de cambios'), tablita([{ t: 'Quién', v: (x) => `${x.usuario_nombre || 'Sistema'}${x.cargo ? ' (' + x.cargo + ')' : ''}` }, { t: 'Fecha', v: (x) => fFechaHora(x.creado_en) },
    { t: 'Cambio', v: (x) => resumenCambio(x) }], hist.slice(0, 25), ''));
  out.push(pie());
  return h('article', { class: 'informe hoja' }, ...out);
}

import { h, clear, fFecha, fNum, fDinero, hoyISO } from './dom.js';
import { icono } from './icons.js';
import { S, perm, tabla, porId, nombre, opcionesCat, responsables, recargar, rerender, mensajeError } from './state.js';
import { ESTADOS_PROYECTO, ESTADOS_ACTIVIDAD, ESTADOS_CONTENIDO, EJE_PROMOCION } from './constants.js';
import { chipEstado, chipEje, formulario, modal, confirmar, toast, vacio, boton, kpi, sinDato, chipPrioridad } from './ui.js';
import { abrirContenido, abrirFormulario as nuevoContenido } from './contenidos.js';
import { imprimirProyecto, imprimirContenido } from './imprimir.js';

const filtros = { eje: '', estado: '', nivel: '' };
let vistaPlan = 'lista';
let pestana = 'plan';

const esPromo = (p) => [p.eje_id, p.eje_secundario_id].some((e) => nombre('ejes', e) === EJE_PROMOCION);
const progreso = (p) => { const a = tabla('actividades').filter((x) => x.proyecto_id === p.id && x.estado !== 'cancelada'); return { total: a.length, listas: a.filter((x) => x.estado === 'listo').length }; };

export function render(cont, params) {
  const p = params?.[0] && porId('proyectos', params[0]);
  if (p) return detalle(cont, p);
  const filas = tabla('proyectos').filter((x) => (!filtros.eje || x.eje_id === filtros.eje || x.eje_secundario_id === filtros.eje) && (!filtros.estado || x.estado === filtros.estado) && (!filtros.nivel || x.nivel_id === filtros.nivel))
    .sort((a, b) => (a.creado_en < b.creado_en ? 1 : -1));
  const sel = (id, et, ops, k) => { const s = h('select', { id }, h('option', { value: '' }, 'Todos'), ...ops.map((o) => h('option', { value: o.v }, o.t))); s.value = filtros[k]; s.addEventListener('change', () => { filtros[k] = s.value; rerender(); }); return h('div', { class: 'campo' }, h('label', { for: id }, et), s); };
  cont.append(
    h('div', { class: 'cab' }, h('div', null, h('h1', null, 'Proyectos'), h('p', null, 'Cada proyecto tiene su eje, su plan de acción y los contenidos que se trabajan dentro de él.')),
      perm.editar ? h('div', { class: 'acciones' }, boton('Nuevo proyecto', { icono: 'plus', clase: 'btn primary', onclick: () => abrirFormulario() })) : null),
    h('div', { class: 'filtros' }, sel('fp-eje', 'Eje', opcionesCat('ejes'), 'eje'), sel('fp-est', 'Estado', Object.entries(ESTADOS_PROYECTO).map(([v, e]) => ({ v, t: e.t })), 'estado'), sel('fp-niv', 'Nivel o área', opcionesCat('niveles'), 'nivel')),
    filas.length ? h('div', { class: 'tabla-wrap' }, h('table', { class: 'tabla tabla-cards' },
      h('thead', null, h('tr', null, ...['Proyecto', 'Eje', 'Nivel o área', 'Responsable', 'Periodo', 'Avance', 'Estado', ''].map((t) => h('th', null, t)))),
      h('tbody', null, ...filas.map((x) => { const pr = progreso(x); return h('tr', null,
        h('td', { 'data-et': 'Proyecto' }, h('a', { class: 'titulo', href: `#/proyectos/${x.id}`, style: 'text-decoration:underline;text-decoration-color:var(--verde);font-weight:700' }, x.nombre)),
        h('td', { 'data-et': 'Eje' }, h('div', { class: 'chips' }, chipEje(nombre('ejes', x.eje_id)), chipEje(nombre('ejes', x.eje_secundario_id), true))),
        h('td', { 'data-et': 'Nivel' }, nombre('niveles', x.nivel_id) || '—'), h('td', { 'data-et': 'Responsable' }, x.responsable || '—'),
        h('td', { 'data-et': 'Periodo', class: 'small' }, x.inicio || x.fin ? `${fFecha(x.inicio) || '—'} → ${fFecha(x.fin) || '—'}` : '—'),
        h('td', { 'data-et': 'Avance' }, pr.total ? `${pr.listas} de ${pr.total} actividades` : h('span', { class: 'muted' }, 'Sin actividades')),
        h('td', { 'data-et': 'Estado' }, chipEstado(ESTADOS_PROYECTO, x.estado)),
        h('td', { class: 'nowrap no-imprimir' }, h('button', { type: 'button', class: 'icon', title: 'Imprimir', 'aria-label': `Imprimir ${x.nombre}`, onclick: () => imprimirProyecto(x) }, icono('print', 18)))); })))) : vacio('No hay proyectos con estos filtros.'));
}

// ---------------------------------------------------------------------------
export function abrirFormulario(p = null, valores = {}) {
  const fin = p ? tabla('proyecto_finanzas').find((x) => x.proyecto_id === p.id) : null;
  const ini = { estado: 'planeacion', ...valores, ...(p || {}), ...(fin || {}) };
  const ejes = opcionesCat('ejes');
  const f = formulario([
    { k: 'nombre', label: 'Nombre del proyecto o campaña', tipo: 'text', req: true, ancho: 'full' },
    { k: 'eje_id', label: 'Eje principal', tipo: 'select', req: true, opciones: opcionesCat('ejes', ini.eje_id), ayuda: 'Los informes cuentan el proyecto solo en su eje principal.' },
    { k: 'eje_secundario_id', label: 'Eje secundario (opcional)', tipo: 'select', opciones: opcionesCat('ejes', ini.eje_secundario_id), valida: (x, v) => (x && x === v.eje_id ? 'Debe ser distinto del eje principal.' : '') },
    { k: 'solicitud_id', label: 'Solicitud de origen', tipo: 'select', opciones: tabla('solicitudes').map((s) => ({ v: s.id, t: s.titulo })) },
    { k: 'nivel_id', label: 'Nivel o área', tipo: 'select', opciones: opcionesCat('niveles', ini.nivel_id) },
    { k: 'responsable', label: 'Responsable', tipo: 'text', placeholder: 'Escribe el nombre', sugerencias: responsables(), ayuda: 'Puede ser alguien sin cuenta en el panel.' },
    { k: 'estado', label: 'Estado', tipo: 'select', sinVacio: true, opciones: Object.entries(ESTADOS_PROYECTO).map(([v, e]) => ({ v, t: e.t })) },
    { k: 'objetivo', label: 'Objetivo', tipo: 'textarea', filas: 3, ancho: 'full' },
    { k: 'inicio', label: 'Inicio', tipo: 'date' },
    { k: 'fin', label: 'Fin', tipo: 'date', valida: (x, v) => (x && v.inicio && x < v.inicio ? 'El fin no puede ser antes del inicio.' : '') },
    perm.total ? { k: 'presupuesto', label: 'Presupuesto (MXN, opcional)', tipo: 'number', paso: 0.01, ayuda: 'Solo lo ven administrador, edición y consulta.' } : null,
    { tipo: 'titulo', label: 'Resultados de promoción (se capturan a mano)', mostrar: (v) => [v.eje_id, v.eje_secundario_id].some((e) => nombre('ejes', e) === EJE_PROMOCION) },
    ...[['embudo_alcance', 'Alcance total (personas)'], ['embudo_solicitudes', 'Solicitudes de informes'], ['embudo_visitas', 'Visitas al colegio'], ['embudo_inscripciones', 'Inscripciones']]
      .map(([k, label]) => ({ k, label, tipo: 'number', mostrar: (v) => [v.eje_id, v.eje_secundario_id].some((e) => nombre('ejes', e) === EJE_PROMOCION) })),
  ].filter(Boolean), ini);
  const m = modal({ titulo: p ? 'Editar proyecto' : 'Nuevo proyecto', ancho: 'lg', cuerpo: f.el, pie: [
    h('button', { type: 'button', class: 'btn ghost', onclick: () => m.cerrar() }, 'Cancelar'),
    h('button', { type: 'button', class: 'btn primary', onclick: async () => {
      if (!f.validar()) return;
      const v = f.valores(); const presupuesto = v.presupuesto ?? null; delete v.presupuesto;
      if (!esPromo(v)) ['embudo_alcance', 'embudo_solicitudes', 'embudo_visitas', 'embudo_inscripciones'].forEach((k) => { v[k] = p ? v[k] : null; });
      try {
        const g = await S.api.guardar('proyectos', v, p?.id);
        if (perm.total && (presupuesto != null || fin)) await S.api.guardar('proyecto_finanzas', { presupuesto }, g.id);
        await recargar(); rerender(); m.cerrar(); toast(p ? 'Proyecto actualizado.' : 'Proyecto creado.');
        if (!p) location.hash = `#/proyectos/${g.id}`;
      } catch (e) { toast(mensajeError(e), 'error'); }
    } }, p ? 'Guardar cambios' : 'Crear proyecto')] });
}

function abrirActividad(proyecto, a = null) {
  const f = formulario([
    { k: 'nombre', label: 'Actividad', tipo: 'text', req: true, ancho: 'full' },
    { k: 'tipo_id', label: 'Tipo', tipo: 'select', opciones: opcionesCat('tipos_actividad', a?.tipo_id) },
    { k: 'responsable', label: 'Responsable', tipo: 'text', placeholder: 'Escribe el nombre', sugerencias: responsables(), ayuda: 'Puede ser alguien sin cuenta en el panel.' },
    { k: 'fecha_limite', label: 'Fecha límite', tipo: 'date' },
    { k: 'estado', label: 'Estado', tipo: 'select', sinVacio: true, opciones: Object.entries(ESTADOS_ACTIVIDAD).map(([v, e]) => ({ v, t: e.t })) },
    { k: 'descripcion', label: 'Descripción', tipo: 'textarea', filas: 3, ancho: 'full' },
  ], { estado: 'por_hacer', ...(a || {}) });
  const m = modal({ titulo: a ? 'Editar actividad' : 'Nueva actividad', cuerpo: f.el, pie: [
    a && perm.total ? h('button', { type: 'button', class: 'btn danger', style: 'margin-right:auto', onclick: async () => {
      if (await confirmar(`Se eliminará la actividad “${a.nombre}”. Los contenidos ligados no se borran.`, { si: 'Eliminar', peligro: true })) { try { await S.api.borrar('actividades', a.id); await recargar(); rerender(); m.cerrar(); toast('Actividad eliminada.'); } catch (e) { toast(mensajeError(e), 'error'); } } } }, 'Eliminar') : null,
    h('button', { type: 'button', class: 'btn ghost', onclick: () => m.cerrar() }, 'Cancelar'),
    h('button', { type: 'button', class: 'btn primary', onclick: async () => {
      if (!f.validar()) return;
      try { await S.api.guardar('actividades', { ...f.valores(), proyecto_id: proyecto.id }, a?.id); await recargar(); rerender(); m.cerrar(); toast('Actividad guardada.'); } catch (e) { toast(mensajeError(e), 'error'); } } }, 'Guardar')] });
}

// ---------------------------------------------------------------------------
function detalle(cont, p) {
  const acts = tabla('actividades').filter((a) => a.proyecto_id === p.id).sort((a, b) => (a.fecha_limite || '9') < (b.fecha_limite || '9') ? -1 : 1);
  const conts = tabla('contenidos').filter((c) => c.proyecto_id === p.id);
  const pr = progreso(p);
  const fin = tabla('proyecto_finanzas').find((x) => x.proyecto_id === p.id);
  const gasto = conts.reduce((a, c) => { const f = tabla('contenido_finanzas').find((x) => x.contenido_id === c.id); return { pub: a.pub + (Number(f?.publicidad_monto) || 0), imp: a.imp + (Number(f?.impresion_monto) || 0) }; }, { pub: 0, imp: 0 });
  const tabs = [['plan', 'Plan de acción'], ['cont', `Contenidos (${conts.length})`], ...(esPromo(p) ? [['promo', 'Promoción']] : []), ...(perm.costos ? [['dinero', 'Presupuesto']] : [])];
  if (!tabs.some(([k]) => k === pestana)) pestana = 'plan';
  cont.append(
    h('a', { href: '#/proyectos', class: 'btn ghost sm no-imprimir', style: 'margin-bottom:10px' }, icono('back', 14), h('span', null, 'Todos los proyectos')),
    h('div', { class: 'cab' }, h('div', null, h('h1', null, p.nombre),
      h('div', { class: 'chips', style: 'margin-top:8px' }, chipEje(nombre('ejes', p.eje_id)), chipEje(nombre('ejes', p.eje_secundario_id), true), chipEstado(ESTADOS_PROYECTO, p.estado), nombre('niveles', p.nivel_id) ? h('span', { class: 'tag' }, nombre('niveles', p.nivel_id)) : null),
      p.objetivo ? h('p', null, p.objetivo) : null),
      h('div', { class: 'acciones no-imprimir' }, perm.editar ? boton('Editar', { icono: 'edit', onclick: () => abrirFormulario(p) }) : null,
        boton('Imprimir', { icono: 'print', onclick: () => imprimirProyecto(p) }),
        perm.total ? boton('Eliminar', { icono: 'trash', clase: 'btn danger', onclick: async () => {
          if (await confirmar(`Se eliminará el proyecto “${p.name || p.nombre}” y sus actividades. Los contenidos no se borran, solo quedan sin proyecto.`, { si: 'Eliminar', peligro: true, titulo: 'Eliminar proyecto' })) { try { await S.api.borrar('proyectos', p.id); await recargar(); location.hash = '#/proyectos'; toast('Proyecto eliminado.'); } catch (e) { toast(mensajeError(e), 'error'); } } } }) : null)),
    h('div', { class: 'kpis' }, kpi(pr.total ? `${pr.listas}/${pr.total}` : '—', 'Actividades listas'), kpi(conts.length, 'Contenidos'), kpi(conts.filter((c) => c.estado === 'publicado').length, 'Publicados'),
      kpi(p.inicio || p.fin ? `${fFecha(p.inicio) || '—'} → ${fFecha(p.fin) || '—'}` : '—', 'Periodo'), kpi(p.responsable || '—', 'Responsable')),
    h('div', { class: 'pestanas', role: 'tablist' }, ...tabs.map(([k, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(pestana === k), onclick: () => { pestana = k; rerender(); } }, t))),
    pestana === 'plan' ? plan(p, acts) : pestana === 'cont' ? contenidosProyecto(p, conts) : pestana === 'promo' ? promo(p) : dinero(p, fin, gasto));
}

function plan(p, acts) {
  const hoy = hoyISO();
  const nContenidos = (a) => tabla('contenidos').filter((c) => c.actividad_id === a.id).length;
  const sig = { por_hacer: 'en_proceso', en_proceso: 'listo' };
  const avanzar = async (a) => { try { await S.api.guardar('actividades', { estado: sig[a.estado] }, a.id); await recargar(); rerender(); } catch (e) { toast(mensajeError(e), 'error'); } };
  const meta = (a) => h('div', { class: 'small muted' }, [nombre('tipos_actividad', a.tipo_id), a.responsable].filter(Boolean).join(' · '),
    a.fecha_limite ? h('span', { style: a.fecha_limite < hoy && !['listo', 'cancelada'].includes(a.estado) ? 'color:var(--rojo);font-weight:700' : '' }, ` · Límite ${fFecha(a.fecha_limite)}${a.fecha_limite < hoy && !['listo', 'cancelada'].includes(a.estado) ? ' (vencida)' : ''}`) : null,
    nContenidos(a) ? ` · ${nContenidos(a)} contenido(s)` : null);
  const botones = (a) => [perm.editar && sig[a.estado] ? h('button', { type: 'button', class: 'btn sm', onclick: () => avanzar(a) }, `Pasar a ${ESTADOS_ACTIVIDAD[sig[a.estado]].t.toLowerCase()}`) : null,
    perm.editar ? h('button', { type: 'button', class: 'icon', title: 'Editar', 'aria-label': `Editar ${a.nombre}`, onclick: () => abrirActividad(p, a) }, icono('edit', 16)) : null];
  const cab = h('div', { class: 'th', style: 'margin-bottom:12px' }, h('h2', null, 'Plan de acción'), h('div', { class: 'acciones' },
    h('div', { class: 'segmento' }, ...[['lista', 'list', 'Lista'], ['tablero', 'board', 'Tablero']].map(([k, ic, t]) => h('button', { type: 'button', 'aria-pressed': String(vistaPlan === k), onclick: () => { vistaPlan = k; rerender(); } }, icono(ic, 14), t))),
    perm.editar ? boton('Nueva actividad', { icono: 'plus', clase: 'btn primary', onclick: () => abrirActividad(p) }) : null));
  if (!acts.length) return h('div', null, cab, vacio('Este proyecto aún no tiene actividades. Divide el trabajo en pasos: redacción, diseño, foto o video, impresión, publicación…'));
  if (vistaPlan === 'tablero') {
    return h('div', null, cab, h('div', { class: 'tablero' }, ...Object.entries(ESTADOS_ACTIVIDAD).map(([k, e]) => {
      const col = acts.filter((a) => a.estado === k);
      return h('section', { class: 'columna', 'aria-label': e.t }, h('h3', null, chipEstado(ESTADOS_ACTIVIDAD, k), h('span', { class: 'muted' }, col.length)),
        ...col.map((a) => h('article', { class: 'tarj-mini' }, h('b', null, a.nombre), meta(a), h('div', { class: 'paso' }, botones(a)))));
    })));
  }
  return h('div', null, cab, h('ul', { class: 'lista-simple' }, ...acts.map((a) => h('li', null, h('div', { class: 'crece' }, h('b', null, a.nombre), meta(a)), chipEstado(ESTADOS_ACTIVIDAD, a.estado), botones(a)))));
}

function contenidosProyecto(p, conts) {
  return h('div', null, h('div', { class: 'th', style: 'margin-bottom:12px' }, h('h2', null, 'Contenidos del proyecto'),
    perm.editar ? boton('Nuevo contenido', { icono: 'plus', clase: 'btn primary', onclick: () => nuevoContenido(null, { proyecto_id: p.id, nivel_id: p.nivel_id }) }) : null),
    conts.length ? h('ul', { class: 'lista-simple' }, ...conts.map((c) => h('li', null, h('div', { class: 'crece' }, h('button', { type: 'button', class: 'titulo', style: 'font-weight:700;background:none;border:0;cursor:pointer;color:var(--azul);text-align:left;text-decoration:underline;text-decoration-color:var(--verde)', onclick: () => abrirContenido(c.id) }, c.nombre),
      h('div', { class: 'small muted' }, [nombre('tipos_contenido', c.tipo_id), nombre('actividades', c.actividad_id)].filter(Boolean).join(' · '))), chipPrioridad(c.prioridad), chipEstado(ESTADOS_CONTENIDO, c.estado),
      h('button', { type: 'button', class: 'icon no-imprimir', title: 'Imprimir contenido', 'aria-label': `Imprimir ${c.nombre}`, onclick: () => imprimirContenido(c) }, icono('print', 18)))))
      : vacio('Todavía no hay contenidos en este proyecto.'));
}

function promo(p) {
  const pasos = [['Alcance (personas)', p.embudo_alcance], ['Solicitudes de informes', p.embudo_solicitudes], ['Visitas al colegio', p.embudo_visitas], ['Inscripciones', p.embudo_inscripciones]];
  const max = Math.max(...pasos.map(([, v]) => v || 0), 1);
  const hay = pasos.some(([, v]) => v != null);
  return h('div', { class: 'tarjeta' }, h('div', { class: 'th' }, h('h2', null, 'Resultados de promoción'), perm.editar ? boton('Capturar o editar', { icono: 'edit', onclick: () => abrirFormulario(p) }) : null),
    h('p', { class: 'muted', style: 'margin-bottom:14px' }, 'Cifras capturadas a mano de este proyecto: de cuántas personas llegó el mensaje hasta cuántas se inscribieron.'),
    hay ? h('div', { class: 'embudo' }, ...pasos.map(([t, v]) => h('div', { class: 'fila' }, h('span', null, t), h('div', { class: 'barra-e' }, v != null ? h('i', { style: `width:${Math.max(2, (v / max) * 100)}%` }) : null), v != null ? h('b', null, fNum(v)) : sinDato())))
      : vacio('Aún no se han capturado resultados de promoción para este proyecto.'));
}

function dinero(p, fin, g) {
  const total = g.pub + g.imp; const pres = fin?.presupuesto;
  return h('div', { class: 'tarjeta' }, h('h2', null, 'Presupuesto y gasto registrado'),
    h('div', { class: 'kpis', style: 'margin-top:12px' }, kpi(pres != null ? fDinero(pres) : sinDato(), 'Presupuesto'), kpi(fDinero(g.pub), 'Publicidad'), kpi(fDinero(g.imp), 'Impresión'),
      kpi(fDinero(total), 'Gastado en total'), kpi(pres != null ? fDinero(pres - total) : sinDato(), 'Disponible')),
    h('p', { class: 'small muted' }, 'El gasto suma los montos capturados en los contenidos de este proyecto. Estas cifras no se dividen entre resultados.'));
}

import { h, clear, fFecha, fFechaHora, fDinero, fNum, fPct, aInputDT, ahoraInputDT, norm } from './dom.js';
import { icono } from './icons.js';
import { S, perm, tabla, porId, nombre, opcionesCat, responsables, recargar, rerender, mensajeError, cargoDe } from './state.js';
import { ESTADOS_CONTENIDO, PRIORIDADES, FORMATOS, PAGOS, IMPRESION_LUGAR } from './constants.js';
import { chipEstado, chipPrioridad, chipEje, etiqueta, enlace, formulario, modal, confirmar, pedirTexto, toast, vacio, sinDato, boton } from './ui.js';
import { indice, interacciones, estrellas, textoEstrellas } from './stats.js';
import { imprimirContenido } from './imprimir.js';

const filtros = { q: '', estado: '', nivel: '', prioridad: '', proyecto: '', plataforma: '', responsable: '' };

const LIMITE_RES = ['reacciones', 'comentarios', 'compartidos', 'alcance'];
const ETQ = {
  nombre: 'Nombre', copy: 'Copy', objetivo: 'Objetivo', nivel_id: 'Nivel o área', proyecto_id: 'Proyecto', actividad_id: 'Actividad', tipo_id: 'Tipo de contenido',
  plataformas: 'Plataformas', prioridad: 'Prioridad', responsable: 'Responsable', elaboro: 'Quién elaboró', link: 'Enlace', formato: 'Formato',
  impresion_lugar: 'Dónde se imprime', impresion_material: 'Material', impresion_cantidad: 'Cantidad', impresion_proveedor: 'Proveedor', impresion_quien_imprime: 'Quién imprime',
  impresion_fecha_envio: 'Envío a imprenta', impresion_fecha_entrega: 'Entrega', impresion_pago: 'Pago de impresión', impresion_fecha_pago: 'Fecha de pago',
  tiene_publicidad: 'Publicidad pagada', publicidad_plataforma: 'Plataforma de publicidad', publicidad_inicio: 'Inicio de publicidad', publicidad_fin: 'Fin de publicidad',
  publicidad_autorizo: 'Quién autorizó la publicidad', publicidad_comprobante: 'Comprobante', estado: 'Estado', programado_para: 'Fecha programada', publicado_en: 'Publicación real',
  reacciones: 'Reacciones', comentarios: 'Comentarios', compartidos: 'Compartidos', alcance: 'Alcance', notas: 'Notas', publicidad_monto: 'Monto de publicidad', impresion_monto: 'Monto de impresión',
};
const OCULTOS = new Set(['id', 'creado_en', 'creado_por', 'actualizado_en', 'aprobado_por', 'aprobado_cargo', 'aprobado_en', 'estado_previo', 'capturado_por', 'contenido_id']);

// ============================================================================
export function render(cont, params) {
  const filas = filtrar();
  cont.append(
    h('div', { class: 'cab' }, h('div', null, h('h1', null, 'Contenidos'), h('p', null, 'Todo el contenido de redes y material impreso, con su estado, aprobación y resultados.')),
      perm.editar ? h('div', { class: 'acciones' }, boton('Nuevo contenido', { icono: 'plus', clase: 'btn primary', onclick: () => abrirFormulario() })) : null),
    barraFiltros(),
    filas.length ? tablaContenidos(filas) : vacio(tabla('contenidos').length ? 'Ningún contenido coincide con los filtros.' : 'Aún no hay contenidos registrados.',
      perm.editar && !tabla('contenidos').length ? boton('Crear el primero', { clase: 'btn primary', icono: 'plus', onclick: () => abrirFormulario() }) : null));
  if (params?.[0] && porId('contenidos', params[0])) { const id = params[0]; history.replaceState(null, '', '#/contenidos'); setTimeout(() => abrirContenido(id), 0); }
}

function filtrar() {
  const q = norm(filtros.q);
  return tabla('contenidos').filter((c) =>
    (!filtros.estado || c.estado === filtros.estado) && (!filtros.nivel || c.nivel_id === filtros.nivel) &&
    (!filtros.prioridad || c.prioridad === filtros.prioridad) && (!filtros.proyecto || c.proyecto_id === filtros.proyecto) &&
    (!filtros.plataforma || (c.plataformas || []).includes(filtros.plataforma)) &&
    (!filtros.responsable || norm(c.responsable || '') === norm(filtros.responsable)) &&
    (!q || norm([c.nombre, c.copy, c.objetivo, c.elaboro, c.responsable].join(' ')).includes(q)))
    .sort((a, b) => (a.actualizado_en < b.actualizado_en ? 1 : -1));
}

function select(id, etiquetaTxt, opciones, valor, alCambiar) {
  const s = h('select', { id }, h('option', { value: '' }, 'Todos'), ...opciones.map((o) => h('option', { value: o.v }, o.t)));
  s.value = valor; s.addEventListener('change', () => alCambiar(s.value));
  return h('div', { class: 'campo' }, h('label', { for: id }, etiquetaTxt), s);
}
function barraFiltros() {
  const q = h('input', { type: 'text', id: 'f-q', placeholder: 'Buscar por nombre, copy, responsable…', value: filtros.q, 'aria-label': 'Buscar' });
  q.addEventListener('input', () => { filtros.q = q.value; clearTimeout(q._t); q._t = setTimeout(() => { rerender(); setTimeout(() => { const n = document.getElementById('f-q'); n?.focus(); n?.setSelectionRange(n.value.length, n.value.length); }, 0); }, 250); });
  const cambia = (k) => (v) => { filtros[k] = v; rerender(); };
  return h('div', { class: 'filtros no-imprimir' },
    h('div', { class: 'campo busca' }, h('label', { for: 'f-q' }, 'Buscar'), q),
    select('f-estado', 'Estado', Object.entries(ESTADOS_CONTENIDO).map(([v, e]) => ({ v, t: e.t })), filtros.estado, cambia('estado')),
    select('f-nivel', 'Nivel o área', opcionesCat('niveles'), filtros.nivel, cambia('nivel')),
    select('f-plat', 'Plataforma', opcionesCat('plataformas'), filtros.plataforma, cambia('plataforma')),
    select('f-prio', 'Prioridad', Object.entries(PRIORIDADES).map(([v, e]) => ({ v, t: e.t })), filtros.prioridad, cambia('prioridad')),
    select('f-resp', 'Responsable', responsables().map((n) => ({ v: n, t: n })), filtros.responsable, cambia('responsable')),
    select('f-proy', 'Proyecto', tabla('proyectos').map((p) => ({ v: p.id, t: p.nombre })), filtros.proyecto, cambia('proyecto')),
    h('div', { class: 'campo', style: 'flex:0 0 auto' }, h('label', null, ' '), h('button', { type: 'button', class: 'btn ghost sm', onclick: () => { Object.keys(filtros).forEach((k) => (filtros[k] = '')); rerender(); } }, 'Limpiar')));
}

const fechaClave = (c) => (c.estado === 'publicado' && c.publicado_en ? h('span', null, h('span', { class: 'small muted' }, 'Publicado '), fFechaHora(c.publicado_en))
  : c.estado === 'programado' && c.programado_para ? h('span', null, h('span', { class: 'small muted' }, 'Programado '), fFechaHora(c.programado_para))
  : h('span', { class: 'muted' }, 'Creado ' + fFecha(c.creado_en)));

function tablaContenidos(filas) {
  return h('div', { class: 'tabla-wrap' }, h('table', { class: 'tabla tabla-cards' },
    h('thead', null, h('tr', null, ...['Contenido', 'Nivel o área', 'Plataformas', 'Prioridad', 'Responsable', 'Estado', 'Fecha', ''].map((t) => h('th', null, t)))),
    h('tbody', null, ...filas.map((c) => h('tr', null,
      h('td', { 'data-et': 'Contenido' }, h('button', { type: 'button', class: 'titulo', onclick: () => abrirContenido(c.id) }, c.nombre),
        h('div', { class: 'sub' }, [nombre('tipos_contenido', c.tipo_id), nombre('proyectos', c.proyecto_id)].filter(Boolean).join(' · ')),
        c.formato !== 'digital' ? h('div', { class: 'sub' }, icono('print', 12), ' ', FORMATOS[c.formato]) : null),
      h('td', { 'data-et': 'Nivel o área' }, nombre('niveles', c.nivel_id) || h('span', { class: 'muted' }, '—')),
      h('td', { 'data-et': 'Plataformas' }, (c.plataformas || []).length ? h('div', { class: 'chips' }, ...c.plataformas.map((p) => etiqueta(nombre('plataformas', p)))) : h('span', { class: 'muted' }, '—')),
      h('td', { 'data-et': 'Prioridad' }, chipPrioridad(c.prioridad)),
      h('td', { 'data-et': 'Responsable' }, c.responsable || h('span', { class: 'muted' }, '—')),
      h('td', { 'data-et': 'Estado' }, chipEstado(ESTADOS_CONTENIDO, c.estado)),
      h('td', { 'data-et': 'Fecha', class: 'small' }, fechaClave(c)),
      h('td', { class: 'nowrap no-imprimir' },
        h('button', { type: 'button', class: 'icon', title: 'Imprimir', 'aria-label': `Imprimir ${c.nombre}`, onclick: () => imprimirContenido(c) }, icono('print', 18)),
        perm.editar ? h('button', { type: 'button', class: 'icon', title: 'Editar', 'aria-label': `Editar ${c.nombre}`, onclick: () => abrirFormulario(c) }, icono('edit', 18)) : null,
        perm.total ? h('button', { type: 'button', class: 'icon', title: 'Eliminar', 'aria-label': `Eliminar ${c.nombre}`, onclick: () => eliminar(c) }, icono('trash', 18)) : null))))));
}

async function eliminar(c) {
  if (!(await confirmar(`Se eliminará “${c.nombre}” junto con sus resultados y montos. Esta acción no se puede deshacer. Si solo quieres dejar de usarlo, mejor cancélalo.`, { si: 'Eliminar', peligro: true, titulo: 'Eliminar contenido' }))) return;
  try { await S.api.borrar('contenidos', c.id); await recargar(); rerender(); toast('Contenido eliminado.'); document.querySelector('dialog[open]')?.close(); } catch (e) { toast(mensajeError(e), 'error'); }
}

// ============================================================================
// FORMULARIO (crear / editar)
// ============================================================================
export function abrirFormulario(c = null, valoresIniciales = {}) {
  const fin = c ? tabla('contenido_finanzas').find((x) => x.contenido_id === c.id) : null;
  const ini = { prioridad: 'media', formato: 'digital', plataformas: [], ...valoresIniciales, ...(c || {}), ...(fin || {}) };
  if (c) { ini.programado_para = aInputDT(c.programado_para); ini.publicado_en = aInputDT(c.publicado_en); }
  const esAprobadoEditable = c && c.aprobado_por && c.estado !== 'publicado';
  const actividadesDe = (pid) => tabla('actividades').filter((a) => a.proyecto_id === pid).map((a) => ({ v: a.id, t: a.nombre }));
  const admin = perm.total;

  const campos = [
    { tipo: 'titulo', label: 'Contenido' },
    { k: 'nombre', label: 'Nombre del contenido', tipo: 'text', req: true, ancho: 'full' },
    { k: 'copy', label: 'Copy o descripción para redes', tipo: 'textarea', filas: 4, ancho: 'full', ayuda: 'El texto tal como se publicará.' },
    { k: 'objetivo', label: 'Objetivo de la publicación', tipo: 'textarea', filas: 2, ancho: 'full' },
    { k: 'nivel_id', label: 'Nivel o área', tipo: 'select', opciones: opcionesCat('niveles', ini.nivel_id) },
    { k: 'tipo_id', label: 'Tipo de contenido', tipo: 'select', opciones: opcionesCat('tipos_contenido', ini.tipo_id) },
    { k: 'proyecto_id', label: 'Proyecto', tipo: 'select', opciones: tabla('proyectos').map((p) => ({ v: p.id, t: p.nombre })), ayuda: 'Si pertenece a un proyecto, aparecerá en su plan de acción.' },
    { k: 'actividad_id', label: 'Actividad del proyecto', tipo: 'select', opciones: actividadesDe(ini.proyecto_id) },
    { k: 'plataformas', label: 'Plataformas recomendadas', tipo: 'multi', opciones: opcionesCat('plataformas').concat((ini.plataformas || []).filter((id) => !opcionesCat('plataformas').some((o) => o.v === id)).map((id) => ({ v: id, t: nombre('plataformas', id) + ' (inactiva)' }))), ancho: 'full' },
    { k: 'prioridad', label: 'Prioridad', tipo: 'select', sinVacio: true, opciones: Object.entries(PRIORIDADES).map(([v, e]) => ({ v, t: e.t })) },
    { k: 'responsable', label: 'Responsable', tipo: 'text', placeholder: 'Escribe el nombre', sugerencias: responsables(), ayuda: 'Escribe el nombre de quien lo pidió o se encarga. Puede ser alguien sin cuenta en el panel.' },
    { k: 'elaboro', label: 'Quién elaboró el contenido', tipo: 'text', placeholder: 'Nombre de la persona', ancho: 'full' },
    { k: 'link', label: 'Enlace donde se encuentra el contenido', tipo: 'url', placeholder: 'https://…', ancho: 'full', ayuda: 'Carpeta o archivo en Drive, OneDrive, etc. No se suben archivos aquí.' },
    { tipo: 'titulo', label: 'Fechas', mostrar: (v) => c && ['programado', 'publicado'].includes(c.estado) },
    { k: 'programado_para', label: 'Fecha y hora programada', tipo: 'datetime', req: true, mostrar: () => c?.estado === 'programado' },
    { k: 'publicado_en', label: 'Fecha y hora real de publicación', tipo: 'datetime', mostrar: () => c?.estado === 'publicado' },
    { tipo: 'titulo', label: 'Formato e impresión' },
    { k: 'formato', label: '¿Es digital, impreso o ambos?', tipo: 'select', sinVacio: true, opciones: Object.entries(FORMATOS).map(([v, t]) => ({ v, t })), ancho: 'full' },
    { k: 'impresion_lugar', label: '¿Dónde se imprime?', tipo: 'select', opciones: Object.entries(IMPRESION_LUGAR).map(([v, t]) => ({ v, t })), mostrar: (v) => v.formato !== 'digital', req: false },
    { k: 'impresion_material', label: 'Material o medida', tipo: 'text', placeholder: 'Ej. lona 2×1 m, tríptico carta', mostrar: (v) => v.formato !== 'digital' },
    { k: 'impresion_cantidad', label: 'Cantidad', tipo: 'number', mostrar: (v) => v.formato !== 'digital' },
    { k: 'impresion_quien_imprime', label: 'Quién imprime en la escuela', tipo: 'text', mostrar: (v) => v.formato !== 'digital' && v.impresion_lugar === 'escuela' },
    { k: 'impresion_proveedor', label: 'Proveedor externo', tipo: 'text', mostrar: (v) => v.formato !== 'digital' && v.impresion_lugar === 'proveedor' },
    { k: 'impresion_fecha_envio', label: 'Fecha de envío al proveedor', tipo: 'date', mostrar: (v) => v.formato !== 'digital' && v.impresion_lugar === 'proveedor' },
    { k: 'impresion_fecha_entrega', label: 'Fecha de entrega', tipo: 'date', mostrar: (v) => v.formato !== 'digital' && v.impresion_lugar === 'proveedor' },
    { k: 'impresion_pago', label: 'Pago al proveedor', tipo: 'select', opciones: Object.entries(PAGOS).map(([v, t]) => ({ v, t })), mostrar: (v) => v.formato !== 'digital' && v.impresion_lugar === 'proveedor' },
    { k: 'impresion_fecha_pago', label: 'Fecha de pago', tipo: 'date', mostrar: (v) => v.formato !== 'digital' && v.impresion_lugar === 'proveedor' && v.impresion_pago === 'pagado' },
    admin ? { k: 'impresion_monto', label: 'Costo de impresión (MXN, opcional)', tipo: 'number', paso: 0.01, mostrar: (v) => v.formato !== 'digital', ayuda: 'Solo el administrador captura y ve este monto junto con consulta.' } : null,
    { tipo: 'titulo', label: 'Publicidad pagada' },
    { k: 'tiene_publicidad', label: 'Publicidad', tipo: 'check', texto: 'Este contenido lleva publicidad pagada', ancho: 'full' },
    { k: 'publicidad_plataforma', label: 'Plataforma de la publicidad', tipo: 'text', mostrar: (v) => v.tiene_publicidad },
    { k: 'publicidad_autorizo', label: 'Quién autorizó la inversión', tipo: 'text', mostrar: (v) => v.tiene_publicidad },
    { k: 'publicidad_inicio', label: 'Inicio', tipo: 'date', mostrar: (v) => v.tiene_publicidad },
    { k: 'publicidad_fin', label: 'Fin', tipo: 'date', mostrar: (v) => v.tiene_publicidad, valida: (x, v) => (x && v.publicidad_inicio && x < v.publicidad_inicio ? 'El fin no puede ser antes del inicio.' : '') },
    { k: 'publicidad_comprobante', label: 'Enlace al comprobante', tipo: 'url', ancho: 'full', mostrar: (v) => v.tiene_publicidad },
    admin ? { k: 'publicidad_monto', label: 'Monto invertido en publicidad (MXN)', tipo: 'number', paso: 0.01, mostrar: (v) => v.tiene_publicidad } : null,
  ].filter(Boolean);

  const f = formulario(campos, ini);
  // actividades dependen del proyecto elegido
  const selProy = f.refs.proyecto_id.ctl, selAct = f.refs.actividad_id.ctl;
  selProy.addEventListener('change', () => {
    const actual = selAct.value; clear(selAct);
    selAct.append(h('option', { value: '' }, '— Seleccionar —'), ...actividadesDe(selProy.value).map((o) => h('option', { value: o.v }, o.t)));
    selAct.value = actividadesDe(selProy.value).some((o) => o.v === actual) ? actual : '';
  });
  selAct.value = ini.actividad_id || '';

  const aviso = esAprobadoEditable ? h('div', { class: 'alerta' }, icono('alert', 18), h('span', null, 'Este contenido ya está aprobado. Si cambias el copy, el enlace o las plataformas, la aprobación se reinicia y volverá a revisión.')) : null;

  const guardar = async (enviarARevision) => {
    if (!f.validar()) return;
    const v = f.valores();
    const monto = { publicidad_monto: v.publicidad_monto ?? null, impresion_monto: v.impresion_monto ?? null };
    delete v.publicidad_monto; delete v.impresion_monto;
    if (v.formato === 'digital') Object.keys(v).filter((k) => k.startsWith('impresion_')).forEach((k) => (v[k] = null));
    else if (v.impresion_lugar === 'escuela') ['impresion_proveedor', 'impresion_fecha_envio', 'impresion_fecha_entrega', 'impresion_pago', 'impresion_fecha_pago'].forEach((k) => (v[k] = null));
    else if (v.impresion_lugar === 'proveedor') v.impresion_quien_imprime = null;
    if (v.impresion_pago !== 'pagado') v.impresion_fecha_pago = null;
    if (v.formato === 'digital') monto.impresion_monto = null;
    if (!v.tiene_publicidad) { ['publicidad_plataforma', 'publicidad_inicio', 'publicidad_fin', 'publicidad_autorizo', 'publicidad_comprobante'].forEach((k) => (v[k] = null)); monto.publicidad_monto = null; }
    if (!c || c.estado !== 'programado') delete v.programado_para;
    if (!c || c.estado !== 'publicado') delete v.publicado_en;
    else if (!v.publicado_en) delete v.publicado_en;
    if (!c) v.estado = enviarARevision ? 'listo_revision' : 'nuevo';
    try {
      const guardado = await S.api.guardar('contenidos', v, c?.id);
      if (perm.total && (c ? (fin || monto.publicidad_monto != null || monto.impresion_monto != null) : (monto.publicidad_monto != null || monto.impresion_monto != null))) {
        await S.api.guardar('contenido_finanzas', monto, guardado.id);
      }
      await recargar(); rerender(); m.cerrar();
      if (c?.aprobado_por && !guardado.aprobado_por && c.estado !== 'publicado') toast('Guardado. La aprobación se reinició porque cambió el copy, el enlace o las plataformas.', 'ok');
      else toast(c ? 'Cambios guardados.' : 'Contenido creado.');
      if (!c) setTimeout(() => abrirContenido(guardado.id), 100);
    } catch (e) { toast(mensajeError(e), 'error'); }
  };
  const m = modal({
    titulo: c ? 'Editar contenido' : 'Nuevo contenido', ancho: 'lg',
    cuerpo: h('div', { style: 'display:grid;gap:14px' }, aviso, f.el),
    pie: [h('button', { type: 'button', class: 'btn ghost', onclick: () => m.cerrar() }, 'Cancelar'),
      !c ? h('button', { type: 'button', class: 'btn', onclick: () => guardar(true) }, 'Guardar y enviar a revisión') : null,
      h('button', { type: 'button', class: 'btn primary', onclick: () => guardar(false) }, c ? 'Guardar cambios' : 'Guardar como nuevo')],
  });
}

// ============================================================================
// DETALLE + FLUJO DE ESTADOS
// ============================================================================
export function abrirContenido(id) {
  let pestana = 'info';
  const m = modal({ titulo: '', ancho: 'lg', cuerpo: h('div'), alCerrar: () => {} });
  const pintar = () => {
    const c = porId('contenidos', id);
    if (!c) { m.cerrar(); return; }
    m.el.querySelector('.modal-h h2').textContent = c.nombre;
    clear(m.cuerpo);
    m.cuerpo.append(h('div', { class: 'detalle' },
      h('div', { class: 'det-cab' }, chipEstado(ESTADOS_CONTENIDO, c.estado), chipPrioridad(c.prioridad), c.formato !== 'digital' ? h('span', { class: 'tag' }, icono('print', 12), ' ', FORMATOS[c.formato]) : null,
        c.tiene_publicidad ? h('span', { class: 'tag' }, icono('money', 12), ' Con publicidad') : null),
      panelRevision(c, pintar),
      h('div', { class: 'paso no-imprimir' }, ...acciones(c, pintar)),
      h('div', { class: 'pestanas', role: 'tablist' }, ...[['info', 'Información'], ['res', 'Resultados'], ['hist', 'Revisión e historial']].map(([k, t]) =>
        h('button', { type: 'button', role: 'tab', 'aria-selected': String(pestana === k), onclick: () => { pestana = k; pintar(); } }, t))),
      pestana === 'info' ? info(c) : pestana === 'res' ? resultados(c, pintar) : historial(c)));
    // pie con eliminar / editar
    clear(m.pie); m.pie.hidden = false;
    m.pie.append(...[
      perm.total ? h('button', { type: 'button', class: 'btn danger', style: 'margin-right:auto', onclick: () => eliminar(c) }, icono('trash', 16), h('span', null, 'Eliminar')) : null,
      perm.editar ? h('button', { type: 'button', class: 'btn', onclick: () => { m.cerrar(); abrirFormulario(c); } }, icono('edit', 16), h('span', null, 'Editar')) : null,
      h('button', { type: 'button', class: 'btn', onclick: () => imprimirContenido(c) }, icono('print', 16), h('span', null, 'Imprimir')),
      h('button', { type: 'button', class: 'btn primary', onclick: () => m.cerrar() }, 'Cerrar')].filter(Boolean));
  };
  pintar();
  const refrescar = () => { if (m.el.isConnected) pintar(); };
  window.addEventListener('esvert:rerender', refrescar);
  m.el.addEventListener('close', () => window.removeEventListener('esvert:rerender', refrescar));
}

async function cambiar(id, datos, ok, pintar) {
  try { await S.api.guardar('contenidos', datos, id); await recargar(); rerender(); toast(ok); } catch (e) { toast(mensajeError(e), 'error'); await recargar().catch(() => {}); rerender(); }
}
function pedirFecha({ titulo, etiquetaTxt, valor, si, ayuda }) {
  return new Promise((res) => {
    const inp = h('input', { type: 'datetime-local', id: 'pf-in', value: valor || '' });
    const err = h('p', { class: 'error-text', hidden: true }, 'Elige fecha y hora.');
    let listo = false;
    const m = modal({ titulo, ancho: 'sm', alCerrar: () => { if (!listo) res(null); },
      cuerpo: h('div', { class: 'campo' }, h('label', { for: 'pf-in' }, etiquetaTxt), ayuda ? h('p', { class: 'ayuda' }, ayuda) : null, inp, err),
      pie: [h('button', { type: 'button', class: 'btn ghost', onclick: () => m.cerrar() }, 'Cancelar'),
        h('button', { type: 'button', class: 'btn primary', onclick: () => { if (!inp.value) { err.hidden = false; return; } listo = true; res(new Date(inp.value).toISOString()); m.cerrar(); } }, si)] });
  });
}

function acciones(c, pintar) {
  const b = [];
  const act = (txt, ic, fn, clase = 'btn') => b.push(boton(txt, { icono: ic, clase, onclick: fn }));
  if (perm.editar) {
    if (['nuevo', 'requiere_cambios'].includes(c.estado)) act('Enviar a revisión', 'eye', () => cambiar(c.id, { estado: 'listo_revision' }, 'Enviado a revisión.'), 'btn verde');
    if (c.estado === 'aprobado') act('Programar publicación', 'clock', async () => {
      const f = await pedirFecha({ titulo: 'Programar publicación', etiquetaTxt: '¿Para qué día y hora?', si: 'Programar' });
      if (f) cambiar(c.id, { estado: 'programado', programado_para: f }, 'Contenido programado.');
    }, 'btn verde');
    if (c.estado === 'programado') act('Reprogramar', 'clock', async () => {
      const f = await pedirFecha({ titulo: 'Reprogramar', etiquetaTxt: 'Nueva fecha y hora', valor: aInputDT(c.programado_para), si: 'Guardar' });
      if (f) cambiar(c.id, { programado_para: f }, 'Fecha actualizada.');
    });
    if (c.estado === 'programado') act('Quitar programación', 'x', () => cambiar(c.id, { estado: 'aprobado', programado_para: null }, 'Programación quitada.'));
    if (['aprobado', 'programado'].includes(c.estado)) act('Marcar como publicado', 'send', async () => {
      const f = await pedirFecha({ titulo: 'Registrar publicación', etiquetaTxt: 'Fecha y hora real en que se publicó', valor: ahoraInputDT(), si: 'Marcar publicado', ayuda: 'Por defecto es este momento. Cámbiala si se publicó antes.' });
      if (f) cambiar(c.id, { estado: 'publicado', publicado_en: f }, 'Contenido marcado como publicado.');
    }, 'btn primary');
    if (['nuevo', 'listo_revision', 'requiere_cambios', 'aprobado', 'programado'].includes(c.estado)) act('Pausar', 'pause', () => cambiar(c.id, { estado: 'pausado' }, 'Contenido en pausa.'));
    if (c.estado === 'pausado') act('Reanudar', 'send', () => {
      let destino = c.estado_previo || 'nuevo';
      if (['aprobado', 'programado'].includes(destino) && !c.aprobado_por) destino = 'listo_revision';
      cambiar(c.id, { estado: destino }, 'Contenido reanudado.');
    }, 'btn verde');
    if (!['publicado', 'cancelado'].includes(c.estado)) act('Cancelar contenido', 'x', async () => {
      if (await confirmar('El contenido quedará como cancelado. El administrador podrá reabrirlo después.', { si: 'Cancelar contenido', peligro: true, titulo: 'Cancelar contenido' })) cambiar(c.id, { estado: 'cancelado' }, 'Contenido cancelado.');
    }, 'btn danger');
  }
  if (perm.total && ['aprobado', 'programado', 'publicado', 'cancelado', 'requiere_cambios', 'pausado'].includes(c.estado)) act('Reabrir para revisión', 'refresh', async () => {
    const motivo = await pedirTexto({ titulo: 'Reabrir para revisión', etiqueta: 'Motivo (opcional)', si: 'Reabrir', ayuda: 'Se quitará la aprobación y volverá a “Listo para revisión”.' });
    if (motivo === null) return;
    try { await S.api.reabrir(c.id, motivo); await recargar(); rerender(); toast('Contenido reabierto.'); } catch (e) { toast(mensajeError(e), 'error'); }
  }, 'btn ghost');
  return b;
}

function panelRevision(c, pintar) {
  const elab = c.elaboro ? h('div', { class: 'small', style: 'margin-top:4px' }, h('b', null, 'Elaboró: '), c.elaboro) : null;
  const revs = tabla('revisiones').filter((r) => r.contenido_id === c.id).sort((a, b) => (a.creado_en < b.creado_en ? 1 : -1));
  if (c.estado === 'listo_revision') {
    if (perm.aprobar) {
      return h('div', { class: 'panel-aprob' },
        h('div', null, h('b', null, 'Pendiente de tu revisión. '), 'Con una sola aprobación el contenido queda aprobado.', elab),
        h('div', { class: 'paso' },
          boton('Aprobar', { icono: 'check', clase: 'btn verde', onclick: async () => {
            try { await S.api.decidir(c.id, 'aprobado', null); await recargar(); rerender(); toast('Contenido aprobado.'); } catch (e) { toast(mensajeError(e), 'error'); await recargar().catch(() => {}); rerender(); } } }),
          boton('Pedir cambios', { icono: 'pencil', clase: 'btn', onclick: async () => {
            const t = await pedirTexto({ titulo: 'Pedir cambios', etiqueta: '¿Qué hay que cambiar?', requerido: true, si: 'Enviar' });
            if (t == null) return;
            try { await S.api.decidir(c.id, 'cambios', t); await recargar(); rerender(); toast('Cambios solicitados.'); } catch (e) { toast(mensajeError(e), 'error'); await recargar().catch(() => {}); rerender(); } } })));
    }
    return h('div', { class: 'panel-aprob' }, icono('eye', 18), h('span', null, 'Esperando la revisión de una persona con permiso para aprobar.', elab));
  }
  if (c.estado === 'requiere_cambios') {
    const r = revs.find((x) => x.decision === 'cambios');
    return h('div', { class: 'panel-aprob cambios' }, h('b', null, 'Cambios solicitados' + (r ? ` por ${r.usuario_nombre} (${r.cargo})` : '')), r?.comentario ? h('p', null, r.comentario) : null, elab);
  }
  if (c.aprobado_por) {
    return h('div', { class: 'panel-aprob ok' }, h('span', null, icono('check', 16), ' ', h('b', null, 'Aprobado por '), `${nombre('perfiles', c.aprobado_por) || 'usuario'} · ${c.aprobado_cargo || 'Sin cargo'} · ${fFechaHora(c.aprobado_en)}`), elab);
  }
  return h('span');
}

function dato(et, valor, full) { return [h('dt', { class: full ? 'full' : null }, et), h('dd', { class: full ? 'full' : null }, valor || h('span', { class: 'muted' }, '—'))]; }
function info(c) {
  const proy = porId('proyectos', c.proyecto_id);
  const fin = tabla('contenido_finanzas').find((x) => x.contenido_id === c.id);
  const copiar = async () => { try { await navigator.clipboard.writeText(c.copy || ''); toast('Texto copiado.'); } catch { toast('No se pudo copiar automáticamente.', 'error'); } };
  return h('div', { class: 'detalle' },
    c.copy ? h('div', null, h('div', { class: 'th', style: 'margin-bottom:6px' }, h('h3', null, 'Copy o descripción'), h('button', { type: 'button', class: 'btn sm ghost', onclick: copiar }, icono('copy', 14), h('span', null, 'Copiar texto'))), h('div', { class: 'copy-box' }, c.copy)) : null,
    h('dl', { class: 'datos' },
      ...dato('Objetivo', c.objetivo, true),
      ...dato('Nivel o área', nombre('niveles', c.nivel_id)), ...dato('Tipo de contenido', nombre('tipos_contenido', c.tipo_id)),
      ...dato('Proyecto', proy ? h('span', null, proy.nombre, ' ', chipEje(nombre('ejes', proy.eje_id))) : null),
      ...dato('Actividad', nombre('actividades', c.actividad_id)),
      ...dato('Plataformas recomendadas', (c.plataformas || []).length ? h('div', { class: 'chips' }, ...c.plataformas.map((p) => etiqueta(nombre('plataformas', p)))) : null),
      ...dato('Responsable', c.responsable), ...dato('Quién elaboró', c.elaboro),
      ...dato('Enlace al contenido', enlace(c.link, 'Abrir contenido')),
      ...dato('Creado', fFechaHora(c.creado_en)),
      ...dato('Fecha programada', c.programado_para ? fFechaHora(c.programado_para) : null),
      ...dato('Publicación real', c.publicado_en ? fFechaHora(c.publicado_en) : null)),
    c.formato !== 'digital' ? h('div', null, h('h3', { style: 'margin-bottom:8px' }, 'Impresión'), h('dl', { class: 'datos' },
      ...dato('Dónde se imprime', IMPRESION_LUGAR[c.impresion_lugar]), ...dato('Material o medida', c.impresion_material), ...dato('Cantidad', c.impresion_cantidad != null ? fNum(c.impresion_cantidad) : null),
      ...(c.impresion_lugar === 'proveedor' ? [...dato('Proveedor', c.impresion_proveedor), ...dato('Pago', PAGOS[c.impresion_pago] ? chipPago(c.impresion_pago, c.impresion_fecha_pago) : null),
        ...dato('Enviado', c.impresion_fecha_envio ? fFecha(c.impresion_fecha_envio) : null), ...dato('Entrega', c.impresion_fecha_entrega ? fFecha(c.impresion_fecha_entrega) : null)]
        : c.impresion_lugar === 'escuela' ? dato('Quién imprime', c.impresion_quien_imprime) : []),
      ...(perm.costos ? dato('Costo de impresión', fin?.impresion_monto != null ? fDinero(fin.impresion_monto) : null) : []))) : null,
    c.tiene_publicidad ? h('div', null, h('h3', { style: 'margin-bottom:8px' }, 'Publicidad pagada'), h('dl', { class: 'datos' },
      ...dato('Plataforma', c.publicidad_plataforma), ...dato('Autorizó', c.publicidad_autorizo),
      ...dato('Periodo', c.publicidad_inicio || c.publicidad_fin ? `${fFecha(c.publicidad_inicio) || '—'} a ${fFecha(c.publicidad_fin) || '—'}` : null),
      ...dato('Comprobante', enlace(c.publicidad_comprobante, 'Ver comprobante')),
      ...(perm.costos ? dato('Monto invertido', fin?.publicidad_monto != null ? fDinero(fin.publicidad_monto) : null) : []))) : null,
    !perm.costos && (c.tiene_publicidad || c.formato !== 'digital') ? h('p', { class: 'small muted' }, 'Los montos de dinero solo los ven el administrador, edición y consulta.') : null);
}
const chipPago = (p, fecha) => h('span', { class: `chip ${p === 'pagado' ? 'e-publicado' : p === 'pendiente' ? 'e-cambios' : 'e-nuevo'}` }, icono(p === 'pagado' ? 'check' : p === 'pendiente' ? 'clock' : 'mid', 14), h('span', null, PAGOS[p] + (p === 'pagado' && fecha ? ' · ' + fFecha(fecha) : '')));

function resultados(c, pintar) {
  const r = tabla('resultados').find((x) => x.contenido_id === c.id);
  if (c.estado !== 'publicado' && !r) return h('div', { class: 'alerta info' }, icono('alert', 18), h('span', null, 'Los resultados (reacciones, comentarios, compartidos y alcance) se capturan cuando el contenido ya está publicado.'));
  const vista = () => {
    const ix = indice(r); const e = estrellas(ix);
    return h('div', { class: 'datos' }, ...dato('Reacciones', r?.reacciones != null ? fNum(r.reacciones) : null), ...dato('Comentarios', r?.comentarios != null ? fNum(r.comentarios) : null),
      ...dato('Compartidos', r?.compartidos != null ? fNum(r.compartidos) : null), ...dato('Alcance', r?.alcance != null ? fNum(r.alcance) : null),
      ...dato('Índice de interacción', ix != null ? h('span', null, fPct(ix), ' ', estrellasEl(e)) : sinDato()), ...dato('Notas', r?.notas, true));
  };
  const caja = h('div', { class: 'detalle' });
  if (!(perm.editar && c.estado === 'publicado')) { caja.append(vista()); return caja; }
  const f = formulario([
    { k: 'reacciones', label: 'Reacciones (me gusta y similares)', tipo: 'number' }, { k: 'comentarios', label: 'Comentarios', tipo: 'number' },
    { k: 'compartidos', label: 'Compartidos', tipo: 'number' }, { k: 'alcance', label: 'Alcance (personas alcanzadas)', tipo: 'number', ayuda: 'Necesario para calcular el índice.' },
    { k: 'notas', label: 'Notas', tipo: 'textarea', filas: 2, ancho: 'full' },
  ], r || {});
  const vivo = h('div', { class: 'alerta info' });
  const actualizar = () => { const v = f.valores(); const ix = indice(v); clear(vivo); vivo.append(icono('chart', 18), h('span', null, ix == null ? 'Escribe el alcance y al menos un dato de interacción para ver el índice.' : ['Índice de interacción: ', h('b', null, fPct(ix)), ' ', estrellasEl(estrellas(ix))])); };
  f.el.addEventListener('input', actualizar); actualizar();
  caja.append(h('p', { class: 'small muted' }, 'Captura los números tal como aparecen en la plataforma. Si publicaste en varias, suma los totales. Déjalo vacío si no tienes el dato.'), f.el, vivo,
    h('div', { class: 'paso' }, boton('Guardar resultados', { clase: 'btn primary', icono: 'check', onclick: async () => {
      if (!f.validar()) return;
      try { await S.api.guardar('resultados', f.valores(), c.id); await recargar(); rerender(); toast('Resultados guardados.'); } catch (e) { toast(mensajeError(e), 'error'); } } })));
  return caja;
}
export function estrellasEl(e) {
  if (e == null) return sinDato();
  return h('span', { class: 'estrellas', role: 'img', 'aria-label': `${e} de 5 estrellas` }, ...[1, 2, 3, 4, 5].map((i) => h('span', { class: i <= e ? '' : 'off', 'aria-hidden': 'true' }, '★')));
}

function historial(c) {
  const revs = tabla('revisiones').filter((r) => r.contenido_id === c.id).sort((a, b) => (a.creado_en < b.creado_en ? 1 : -1));
  const caja = h('div', { class: 'detalle' }, h('p', { class: 'muted' }, 'Cargando historial…'));
  S.api.historial('contenidos', c.id).then((hist) => {
    clear(caja);
    caja.append(
      h('div', null, h('h3', { style: 'margin-bottom:8px' }, 'Decisiones de revisión'),
        revs.length ? h('ul', { class: 'linea-tiempo' }, ...revs.map((r) => h('li', null, h('span', { class: 'quien' }, `${{ aprobado: 'Aprobó', cambios: 'Pidió cambios', reabierto: 'Reabrió' }[r.decision]}: ${r.usuario_nombre} (${r.cargo})`), ' · ', fFechaHora(r.creado_en), r.comentario ? h('div', { class: 'muted' }, r.comentario) : null))) : h('p', { class: 'muted' }, 'Aún no hay decisiones.')),
      h('div', null, h('h3', { style: 'margin-bottom:8px' }, 'Historial de cambios'),
        hist.length ? h('ul', { class: 'linea-tiempo' }, ...hist.map((x) => h('li', null, h('span', { class: 'quien' }, `${x.usuario_nombre || 'Sistema'}${x.cargo ? ' (' + x.cargo + ')' : ''}`), ' · ', fFechaHora(x.creado_en), h('div', { class: 'muted' }, resumenCambio(x))))) : h('p', { class: 'muted' }, 'Sin movimientos.')));
  }).catch((e) => { clear(caja); caja.append(h('div', { class: 'alerta error' }, mensajeError(e))); });
  return caja;
}
function valorLegible(k, v) {
  if (v == null || v === '') return 'vacío';
  if (k === 'estado') return ESTADOS_CONTENIDO[v]?.t || v;
  if (k === 'plataformas') return (v || []).map((p) => nombre('plataformas', p)).join(', ') || 'ninguna';
  if (/_id$/.test(k)) return nombre({ nivel_id: 'niveles', proyecto_id: 'proyectos', actividad_id: 'actividades', tipo_id: 'tipos_contenido', }[k], v) || '—';
  if (typeof v === 'boolean') return v ? 'sí' : 'no';
  if (/_en$|_para$/.test(k)) return fFechaHora(v);
  const s = String(v); return s.length > 60 ? s.slice(0, 57) + '…' : s;
}
function resumenCambio(x) {
  if (x.accion === 'insert') return x.tabla === 'contenidos' ? 'Creó el contenido.' : x.tabla === 'resultados' ? 'Capturó resultados.' : 'Registró montos.';
  if (x.accion === 'delete') return 'Eliminó el registro.';
  const partes = Object.entries(x.cambios || {}).filter(([k]) => !OCULTOS.has(k)).map(([k, v]) => {
    const dinero = k.endsWith('_monto');
    if (k === 'estado') return `Estado: ${valorLegible(k, v.antes)} → ${valorLegible(k, v.despues)}`;
    if (['copy', 'objetivo', 'notas'].includes(k)) return `Cambió ${ETQ[k] || k}`;
    return `${ETQ[k] || k}: ${dinero ? '(monto actualizado)' : `${valorLegible(k, v.antes)} → ${valorLegible(k, v.despues)}`}`;
  });
  const aprob = x.cambios?.aprobado_por ? [x.cambios.aprobado_por.despues ? 'Se registró la aprobación' : 'Se reinició la aprobación'] : [];
  return [...partes, ...aprob].join(' · ') || 'Actualización.';
}

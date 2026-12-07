import { h, fFecha, norm } from './dom.js';
import { icono } from './icons.js';
import { S, perm, tabla, nombre, opcionesCat, recargar, rerender, mensajeError } from './state.js';
import { ESTADOS_SOLICITUD, PRIORIDADES } from './constants.js';
import { chipEstado, chipPrioridad, formulario, modal, confirmar, toast, vacio, boton } from './ui.js';
import { abrirFormulario as nuevoProyecto } from './proyectos.js';
import { imprimirSolicitud } from './imprimir.js';

const filtros = { estado: '', q: '' };

export function render(cont) {
  const q = norm(filtros.q);
  const filas = tabla('solicitudes').filter((s) => (!filtros.estado || s.estado === filtros.estado) && (!q || norm(`${s.titulo} ${s.solicitante} ${s.descripcion}`).includes(q)))
    .sort((a, b) => (a.fecha_solicitud < b.fecha_solicitud ? 1 : -1));
  const est = h('select', { id: 'fs-e' }, h('option', { value: '' }, 'Todos'), ...Object.entries(ESTADOS_SOLICITUD).map(([v, e]) => h('option', { value: v }, e.t)));
  est.value = filtros.estado; est.addEventListener('change', () => { filtros.estado = est.value; rerender(); });
  const bus = h('input', { type: 'text', id: 'fs-q', value: filtros.q, placeholder: 'Buscar solicitud…' });
  bus.addEventListener('change', () => { filtros.q = bus.value; rerender(); });
  cont.append(
    h('div', { class: 'cab' }, h('div', null, h('h1', null, 'Solicitudes'), h('p', null, 'Lo que piden las áreas del colegio. Una solicitud aceptada se convierte en proyecto.')),
      perm.editar ? h('div', { class: 'acciones' }, boton('Nueva solicitud', { icono: 'plus', clase: 'btn primary', onclick: () => abrirFormulario() })) : null),
    h('div', { class: 'filtros' }, h('div', { class: 'campo busca' }, h('label', { for: 'fs-q' }, 'Buscar'), bus), h('div', { class: 'campo' }, h('label', { for: 'fs-e' }, 'Estado'), est)),
    filas.length ? h('div', { class: 'tabla-wrap' }, h('table', { class: 'tabla tabla-cards' },
      h('thead', null, h('tr', null, ...['Solicitud', 'Solicita', 'Nivel o área', 'Fechas', 'Prioridad', 'Estado', 'Proyectos', ''].map((t) => h('th', null, t)))),
      h('tbody', null, ...filas.map((s) => { const ps = tabla('proyectos').filter((p) => p.solicitud_id === s.id); return h('tr', null,
        h('td', { 'data-et': 'Solicitud' }, h('b', null, s.titulo), s.descripcion ? h('div', { class: 'sub' }, s.descripcion) : null),
        h('td', { 'data-et': 'Solicita' }, s.solicitante, s.cargo_solicitante ? h('div', { class: 'sub' }, s.cargo_solicitante) : null),
        h('td', { 'data-et': 'Nivel' }, nombre('niveles', s.nivel_id) || '—'),
        h('td', { 'data-et': 'Fechas', class: 'small' }, `Pedida ${fFecha(s.fecha_solicitud)}`, s.fecha_requerida ? h('div', null, `Requerida ${fFecha(s.fecha_requerida)}`) : null),
        h('td', { 'data-et': 'Prioridad' }, chipPrioridad(s.prioridad)), h('td', { 'data-et': 'Estado' }, chipEstado(ESTADOS_SOLICITUD, s.estado)),
        h('td', { 'data-et': 'Proyectos' }, ps.length ? h('div', null, ...ps.map((p) => h('div', null, h('a', { href: `#/proyectos/${p.id}` }, p.nombre)))) : (perm.editar && ['aceptada', 'en_analisis', 'recibida'].includes(s.estado) ? h('button', { type: 'button', class: 'btn sm verde', onclick: () => nuevoProyecto(null, { solicitud_id: s.id, nombre: s.titulo, nivel_id: s.nivel_id, objetivo: s.descripcion }) }, 'Crear proyecto') : h('span', { class: 'muted' }, '—'))),
        h('td', { class: 'nowrap no-imprimir' },
          h('button', { type: 'button', class: 'icon', title: 'Imprimir', 'aria-label': `Imprimir ${s.titulo}`, onclick: () => imprimirSolicitud(s) }, icono('print', 18)),
          perm.editar ? h('button', { type: 'button', class: 'icon', title: 'Editar', 'aria-label': `Editar ${s.titulo}`, onclick: () => abrirFormulario(s) }, icono('edit', 18)) : null,
          perm.total ? h('button', { type: 'button', class: 'icon', title: 'Eliminar', 'aria-label': `Eliminar ${s.titulo}`, onclick: async () => {
            if (await confirmar(`Se eliminará la solicitud “${s.titulo}”. Los proyectos creados a partir de ella se conservan.`, { si: 'Eliminar', peligro: true })) { try { await S.api.borrar('solicitudes', s.id); await recargar(); rerender(); toast('Solicitud eliminada.'); } catch (e) { toast(mensajeError(e), 'error'); } } } }, icono('trash', 18)) : null)); })))) : vacio('No hay solicitudes con estos filtros.'));
}

function abrirFormulario(s = null) {
  const f = formulario([
    { k: 'titulo', label: '¿Qué solicitan?', tipo: 'text', req: true, ancho: 'full' },
    { k: 'solicitante', label: 'Quién solicita', tipo: 'text', req: true }, { k: 'cargo_solicitante', label: 'Cargo o área de quien solicita', tipo: 'text' },
    { k: 'nivel_id', label: 'Nivel o área', tipo: 'select', opciones: opcionesCat('niveles', s?.nivel_id) },
    { k: 'prioridad', label: 'Prioridad', tipo: 'select', sinVacio: true, opciones: Object.entries(PRIORIDADES).map(([v, e]) => ({ v, t: e.t })) },
    { k: 'fecha_solicitud', label: 'Fecha en que la pidieron', tipo: 'date', req: true }, { k: 'fecha_requerida', label: 'Fecha en que la necesitan', tipo: 'date' },
    { k: 'estado', label: 'Estado', tipo: 'select', sinVacio: true, opciones: Object.entries(ESTADOS_SOLICITUD).map(([v, e]) => ({ v, t: e.t })) },
    { k: 'descripcion', label: 'Descripción', tipo: 'textarea', filas: 3, ancho: 'full' }, { k: 'notas', label: 'Notas internas', tipo: 'textarea', filas: 2, ancho: 'full' },
  ], { prioridad: 'media', estado: 'recibida', fecha_solicitud: new Date().toISOString().slice(0, 10), ...(s || {}) });
  const m = modal({ titulo: s ? 'Editar solicitud' : 'Nueva solicitud', ancho: 'lg', cuerpo: f.el, pie: [
    h('button', { type: 'button', class: 'btn ghost', onclick: () => m.cerrar() }, 'Cancelar'),
    h('button', { type: 'button', class: 'btn primary', onclick: async () => {
      if (!f.validar()) return;
      try { await S.api.guardar('solicitudes', f.valores(), s?.id); await recargar(); rerender(); m.cerrar(); toast('Solicitud guardada.'); } catch (e) { toast(mensajeError(e), 'error'); } } }, 'Guardar')] });
}

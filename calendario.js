import { h, clear, nombreMes, claveDia, fFechaHora, fFecha, aInputDT } from './dom.js';
import { icono } from './icons.js';
import { S, perm, tabla, nombre, opcionesCat, recargar, rerender, mensajeError } from './state.js';
import { formulario, modal, confirmar, toast, boton } from './ui.js';
import { abrirContenido } from './contenidos.js';

let ref = new Date(); ref.setDate(1);
const DOW = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

function eventosDelDia() {
  const mapa = new Map();
  const poner = (iso, ev) => { if (!iso) return; const k = String(iso).length <= 10 ? iso : claveDia(new Date(iso)); (mapa.get(k) || mapa.set(k, []).get(k)).push(ev); };
  for (const c of tabla('contenidos')) {
    if (c.estado === 'programado') poner(c.programado_para, { clase: 'c-prog', icono: 'clock', texto: c.nombre, titulo: `Programado: ${c.nombre}`, abrir: () => abrirContenido(c.id), hora: c.programado_para });
    if (c.estado === 'publicado') poner(c.publicado_en, { clase: 'c-pub', icono: 'send', texto: c.nombre, titulo: `Publicado: ${c.nombre}`, abrir: () => abrirContenido(c.id), hora: c.publicado_en });
    if (c.formato !== 'digital' && c.impresion_fecha_entrega && !['cancelado', 'publicado'].includes(c.estado)) poner(c.impresion_fecha_entrega, { clase: 'c-imp', icono: 'print', texto: `Entrega: ${c.nombre}`, titulo: `Entrega de impresión: ${c.nombre}`, abrir: () => abrirContenido(c.id) });
  }
  for (const e of tabla('eventos')) poner(e.inicio, { clase: 'c-evento', icono: 'calendar', texto: e.titulo, titulo: `Evento: ${e.titulo}`, abrir: () => abrirEvento(e), hora: e.inicio });
  for (const a of tabla('actividades')) if (a.fecha_limite && !['listo', 'cancelada'].includes(a.estado)) poner(a.fecha_limite, { clase: 'c-act', icono: 'check', texto: a.nombre, titulo: `Actividad por entregar: ${a.nombre}`, abrir: () => { location.hash = `#/proyectos/${a.proyecto_id}`; } });
  return mapa;
}

export function render(cont) {
  const mapa = eventosDelDia();
  const y = ref.getFullYear(), mes = ref.getMonth();
  const primero = new Date(y, mes, 1); const offset = (primero.getDay() + 6) % 7;
  const inicio = new Date(y, mes, 1 - offset);
  const celdas = [];
  const hoyK = claveDia(new Date());
  for (let i = 0; i < 42; i++) {
    const d = new Date(inicio); d.setDate(inicio.getDate() + i);
    if (i >= 35 && d.getMonth() !== mes) break;
    const k = claveDia(d); const evs = (mapa.get(k) || []).sort((a, b) => String(a.hora || '') < String(b.hora || '') ? -1 : 1);
    const boton_ev = (e) => h('button', { type: 'button', class: `ev ${e.clase}`, title: e.titulo, onclick: e.abrir }, icono(e.icono, 11), h('span', { style: 'overflow:hidden;text-overflow:ellipsis' }, e.texto));
    celdas.push(h('div', { class: `dia${d.getMonth() !== mes ? ' fuera' : ''}${k === hoyK ? ' hoy' : ''}`, role: 'group', 'aria-label': fFecha(k) },
      h('span', { class: 'n' }, d.getDate()), ...evs.slice(0, 3).map(boton_ev),
      evs.length > 3 ? h('button', { type: 'button', class: 'ev', style: 'background:var(--azul-t)', onclick: () => abrirDia(k, evs) }, `+${evs.length - 3} más`) : null));
  }
  const mover = (n) => { ref = new Date(y, mes + n, 1); rerender(); };
  cont.append(
    h('div', { class: 'cab' }, h('div', null, h('h1', null, 'Calendario'), h('p', null, 'Publicaciones programadas y realizadas, entregas de impresión, eventos y actividades por entregar.')),
      perm.editar ? h('div', { class: 'acciones' }, boton('Nuevo evento', { icono: 'plus', clase: 'btn primary', onclick: () => abrirEvento() })) : null),
    h('div', { class: 'cal-cab' }, h('button', { type: 'button', class: 'btn sm', 'aria-label': 'Mes anterior', onclick: () => mover(-1) }, icono('back', 14)),
      h('h2', null, `${nombreMes(mes)} ${y}`), h('button', { type: 'button', class: 'btn sm', 'aria-label': 'Mes siguiente', onclick: () => mover(1), style: 'transform:none' }, icono('back', 14).cloneNode(true)),
      h('button', { type: 'button', class: 'btn sm ghost', onclick: () => { ref = new Date(); ref.setDate(1); rerender(); } }, 'Hoy')),
    h('div', { class: 'cal' }, ...DOW.map((d) => h('div', { class: 'dow' }, d)), ...celdas),
    h('div', { class: 'leyenda' }, ...[['var(--tec)', 'Programado'], ['var(--verde)', 'Publicado'], ['var(--azul)', 'Evento'], ['var(--oro)', 'Actividad por entregar'], ['var(--oro-t)', 'Entrega de impresión']].map(([c, t]) => h('span', null, h('i', { style: `background:${c}${c === 'var(--oro-t)' ? ';box-shadow:inset 0 0 0 1.5px var(--oro)' : ''}` }), t))));
  // el botón "siguiente" usa el mismo icono girado
  const sig = cont.querySelector('.cal-cab button[aria-label="Mes siguiente"] svg'); if (sig) sig.style.transform = 'rotate(180deg)';
}

function abrirDia(k, evs) {
  const m = modal({ titulo: fFecha(k), ancho: 'sm', cuerpo: h('ul', { class: 'lista-simple' }, ...evs.map((e) => h('li', null, h('button', { type: 'button', class: `ev ${e.clase}`, onclick: () => { m.cerrar(); e.abrir(); } }, icono(e.icono, 12), h('span', null, e.titulo))))) });
}

function abrirEvento(e = null) {
  if (e && !perm.editar) {
    const m = modal({ titulo: e.titulo, ancho: 'sm', cuerpo: h('dl', { class: 'datos' }, h('dt', null, 'Inicio'), h('dd', null, fFechaHora(e.inicio)), h('dt', null, 'Fin'), h('dd', null, e.fin ? fFechaHora(e.fin) : '—'), h('dt', null, 'Lugar'), h('dd', null, e.lugar || '—'), h('dt', null, 'Proyecto'), h('dd', null, nombre('proyectos', e.proyecto_id) || '—'), h('dt', { class: 'full' }, 'Notas'), h('dd', { class: 'full' }, e.notas || '—')) });
    return;
  }
  const f = formulario([
    { k: 'titulo', label: 'Evento', tipo: 'text', req: true, ancho: 'full' },
    { k: 'inicio', label: 'Inicio', tipo: 'datetime', req: true }, { k: 'fin', label: 'Fin', tipo: 'datetime', valida: (x, v) => (x && v.inicio && x < v.inicio ? 'El fin no puede ser antes del inicio.' : '') },
    { k: 'lugar', label: 'Lugar', tipo: 'text' },
    { k: 'proyecto_id', label: 'Proyecto', tipo: 'select', opciones: tabla('proyectos').map((p) => ({ v: p.id, t: p.nombre })) },
    { k: 'nivel_id', label: 'Nivel o área', tipo: 'select', opciones: opcionesCat('niveles', e?.nivel_id) },
    { k: 'notas', label: 'Notas', tipo: 'textarea', filas: 2, ancho: 'full' },
  ], { ...(e || {}), inicio: e ? aInputDT(e.inicio) : '', fin: e?.fin ? aInputDT(e.fin) : '' });
  const m = modal({ titulo: e ? 'Editar evento' : 'Nuevo evento', cuerpo: f.el, pie: [
    e && perm.total ? h('button', { type: 'button', class: 'btn danger', style: 'margin-right:auto', onclick: async () => {
      if (await confirmar(`Se eliminará el evento “${e.titulo}”.`, { si: 'Eliminar', peligro: true })) { try { await S.api.borrar('eventos', e.id); await recargar(); rerender(); m.cerrar(); toast('Evento eliminado.'); } catch (x) { toast(mensajeError(x), 'error'); } } } }, 'Eliminar') : null,
    h('button', { type: 'button', class: 'btn ghost', onclick: () => m.cerrar() }, 'Cancelar'),
    h('button', { type: 'button', class: 'btn primary', onclick: async () => {
      if (!f.validar()) return;
      try { await S.api.guardar('eventos', f.valores(), e?.id); await recargar(); rerender(); m.cerrar(); toast('Evento guardado.'); } catch (x) { toast(mensajeError(x), 'error'); } } }, 'Guardar')] });
}

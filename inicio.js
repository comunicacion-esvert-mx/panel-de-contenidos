import { h, fFecha, fFechaHora, hoyISO } from './dom.js';
import { icono } from './icons.js';
import { S, perm, tabla, nombre, porId } from './state.js';
import { ESTADOS_CONTENIDO, ESTADOS_SOLICITUD } from './constants.js';
import { chipEstado, chipPrioridad, kpi, vacio } from './ui.js';
import { abrirContenido } from './contenidos.js';
import { imprimirSolicitud } from './imprimir.js';

const fila = (c, extra) => h('li', null, h('div', { class: 'crece' }, h('button', { type: 'button', style: 'font-weight:700;background:none;border:0;cursor:pointer;color:var(--azul);text-align:left;text-decoration:underline;text-decoration-color:var(--verde)', onclick: () => abrirContenido(c.id) }, c.nombre),
  h('div', { class: 'small muted' }, [nombre('niveles', c.nivel_id), c.responsable && 'Responsable: ' + c.responsable, c.elaboro && 'Elaboró: ' + c.elaboro].filter(Boolean).join(' · '), extra ? ` · ${extra}` : '')), chipPrioridad(c.prioridad), chipEstado(ESTADOS_CONTENIDO, c.estado));
const filaSolicitud = (sol, hoy) => {
  const vencida = sol.fecha_requerida && sol.fecha_requerida < hoy;
  return h('li', null, h('div', { class: 'crece' }, h('a', { href: '#/solicitudes', style: 'font-weight:700' }, sol.titulo),
    h('div', { class: 'small muted' }, [sol.solicitante, nombre('niveles', sol.nivel_id)].filter(Boolean).join(' · '),
      sol.fecha_requerida ? h('span', { style: vencida ? 'color:var(--rojo);font-weight:700' : '' }, ` · ${vencida ? 'Vencida · ' : ''}Requerida ${fFecha(sol.fecha_requerida)}`) : null)),
    chipPrioridad(sol.prioridad), chipEstado(ESTADOS_SOLICITUD, sol.estado),
    h('button', { type: 'button', class: 'icon no-imprimir', title: 'Imprimir solicitud', 'aria-label': `Imprimir ${sol.titulo}`, onclick: () => imprimirSolicitud(sol) }, icono('print', 18)));
};
const bloque = (titulo, items, vacioTxt) => h('section', { class: 'tarjeta' }, h('h2', null, titulo), items.length ? h('ul', { class: 'lista-simple' }, ...items) : h('p', { class: 'muted' }, vacioTxt));

export function render(cont) {
  const cs = tabla('contenidos'); const hoy = hoyISO(); const ahora = Date.now();
  const orden = { alta: 0, media: 1, baja: 2 };
  const revisar = cs.filter((c) => c.estado === 'listo_revision').sort((a, b) => orden[a.prioridad] - orden[b.prioridad]);
  const cambios = cs.filter((c) => c.estado === 'requiere_cambios');
  const prog = cs.filter((c) => c.estado === 'programado' && c.programado_para).sort((a, b) => (a.programado_para < b.programado_para ? -1 : 1));
  const mes = new Date(); const delMes = cs.filter((c) => c.estado === 'publicado' && c.publicado_en && new Date(c.publicado_en).getMonth() === mes.getMonth() && new Date(c.publicado_en).getFullYear() === mes.getFullYear());
  const acts = tabla('actividades').filter((a) => !['listo', 'cancelada'].includes(a.estado) && a.fecha_limite && a.fecha_limite <= new Date(ahora + 7 * 864e5).toISOString().slice(0, 10)).sort((a, b) => (a.fecha_limite < b.fecha_limite ? -1 : 1));
  const pagos = cs.filter((c) => c.formato !== 'digital' && c.impresion_lugar === 'proveedor' && c.impresion_pago === 'pendiente' && c.estado !== 'cancelado');
  const ordenSol = { alta: 0, media: 1, baja: 2 };
  const solPend = tabla('solicitudes')
    .filter((x) => ['recibida', 'en_analisis'].includes(x.estado) || (x.estado === 'aceptada' && !tabla('proyectos').some((p) => p.solicitud_id === x.id)))
    .sort((a, b) => ordenSol[a.prioridad] - ordenSol[b.prioridad] || (a.fecha_requerida || '9999') .localeCompare(b.fecha_requerida || '9999'));
  const porEstado = Object.entries(ESTADOS_CONTENIDO).map(([k, e]) => [k, cs.filter((c) => c.estado === k).length]);

  cont.append(
    h('div', { class: 'cab' }, h('div', null, h('h1', null, `Hola, ${S.perfil.nombre.split(' ')[0]}`), h('p', null, perm.aprobar ? 'Esto es lo que necesita tu atención hoy.' : 'Un resumen de cómo va el trabajo del departamento.'))),
    h('div', { class: 'kpis' }, kpi(revisar.length, 'Por revisar'), kpi(prog.length, 'Programados'), kpi(delMes.length, 'Publicados este mes'), kpi(tabla('proyectos').filter((p) => p.estado === 'en_ejecucion').length, 'Proyectos en ejecución'), kpi(solPend.length, 'Solicitudes por atender')),
    h('div', { class: 'chips', style: 'margin-bottom:18px' }, ...porEstado.filter(([, n]) => n).map(([k, n]) => h('span', { class: 'chip ' + ESTADOS_CONTENIDO[k].c }, icono(ESTADOS_CONTENIDO[k].i, 14), h('span', null, `${ESTADOS_CONTENIDO[k].t}: ${n}`)))),
    h('div', { class: 'rejilla g2' },
      bloque(perm.aprobar ? 'Esperan tu aprobación' : 'Listos para revisión', revisar.map((c) => fila(c)), 'Nada pendiente de revisión.'),
      h('section', { class: 'tarjeta' }, h('div', { class: 'th', style: 'margin-bottom:8px' }, h('h2', null, 'Solicitudes por atender'), h('a', { href: '#/solicitudes', class: 'small' }, 'Ver todas')),
        solPend.length ? h('ul', { class: 'lista-simple' }, ...solPend.slice(0, 6).map((x) => filaSolicitud(x, hoy))) : h('p', { class: 'muted' }, 'No hay solicitudes pendientes.'),
        solPend.length > 6 ? h('p', { class: 'small muted', style: 'margin-top:8px' }, `y ${solPend.length - 6} más en Solicitudes.`) : null),
      bloque('Requieren cambios', cambios.map((c) => fila(c)), 'Ningún contenido tiene cambios pendientes.'),
      bloque('Próximas publicaciones', prog.slice(0, 6).map((c) => fila(c, fFechaHora(c.programado_para))), 'No hay publicaciones programadas.'),
      bloque('Actividades por vencer (7 días)', acts.map((a) => h('li', null, h('div', { class: 'crece' }, h('a', { href: `#/proyectos/${a.proyecto_id}`, style: 'font-weight:700' }, a.nombre), h('div', { class: 'small muted' }, nombre('proyectos', a.proyecto_id))),
        h('span', { style: a.fecha_limite < hoy ? 'color:var(--rojo);font-weight:700' : 'font-weight:600' }, (a.fecha_limite < hoy ? 'Vencida · ' : '') + fFecha(a.fecha_limite)))), 'Sin actividades por vencer.'),
      pagos.length ? bloque('Impresiones con pago pendiente', pagos.map((c) => fila(c, c.impresion_proveedor)), '') : null));
}

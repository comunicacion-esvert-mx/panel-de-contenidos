import { h, clear, fFechaHora, descargar, hoyISO, csv } from './dom.js';
import { icono } from './icons.js';
import { S, perm, tabla, nombre, opcionesCat, recargar, rerender, mensajeError, cargoDe, ajuste } from './state.js';
import { ROLES, ESTRELLAS_DEFAULT, EJE_PROMOCION, ESTADOS_CONTENIDO, FORMATOS } from './constants.js';
import { formulario, modal, confirmar, toast, boton, vacio } from './ui.js';

let pestana = 'usuarios';
let catSel = 'cargos';
const CATS = { cargos: 'Cargos', niveles: 'Niveles y áreas', ejes: 'Ejes', plataformas: 'Plataformas', tipos_contenido: 'Tipos de contenido', tipos_actividad: 'Tipos de actividad' };

export function render(cont) {
  const tabs = [['usuarios', 'Usuarios'], ['catalogos', 'Catálogos'], ['ajustes', 'Ajustes'], ['respaldo', 'Respaldo']];
  cont.append(h('div', { class: 'cab' }, h('div', null, h('h1', null, 'Administración'), h('p', null, 'Usuarios, listas de opciones, ajustes de informes y respaldo de la información.'))),
    h('div', { class: 'pestanas', role: 'tablist' }, ...tabs.map(([k, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(pestana === k), onclick: () => { pestana = k; rerender(); } }, t))),
    pestana === 'usuarios' ? usuarios() : pestana === 'catalogos' ? catalogos() : pestana === 'ajustes' ? ajustes() : respaldo());
}

// ---------------------------------------------------------------------------
function credenciales(correo, password, titulo) {
  const m = modal({ titulo, ancho: 'sm', cuerpo: h('div', { class: 'detalle' },
    h('div', { class: 'alerta' }, icono('alert', 18), h('span', null, 'Anota o copia esta contraseña ahora: no se volverá a mostrar. La persona deberá cambiarla al entrar por primera vez.')),
    h('dl', { class: 'datos' }, h('dt', { class: 'full' }, 'Correo'), h('dd', { class: 'full' }, correo), h('dt', { class: 'full' }, 'Contraseña temporal'), h('dd', { class: 'full' }, h('code', { style: 'font-size:16px;font-weight:700;letter-spacing:.04em' }, password)))),
    pie: [boton('Copiar datos', { icono: 'copy', onclick: async () => { try { await navigator.clipboard.writeText(`Correo: ${correo}\nContraseña temporal: ${password}`); toast('Datos copiados.'); } catch { toast('No se pudo copiar automáticamente.', 'error'); } } }),
      h('button', { type: 'button', class: 'btn primary', onclick: () => m.cerrar() }, 'Listo')] });
}

function usuarios() {
  const lista = [...tabla('perfiles')].sort((a, b) => Number(b.activo) - Number(a.activo) || a.nombre.localeCompare(b.nombre, 'es'));
  const admins = lista.filter((u) => u.activo && u.rol === 'administrador').length;
  const guardado = async (fn, ok) => { try { await fn(); await recargar(); rerender(); if (ok) toast(ok); } catch (e) { toast(mensajeError(e), 'error'); } };
  return h('div', { style: 'display:grid;gap:14px' },
    h('div', { class: 'th' }, h('h2', null, 'Personas con acceso'), boton('Nuevo usuario', { icono: 'plus', clase: 'btn primary', onclick: () => formUsuario() })),
    admins < 2 ? h('div', { class: 'alerta info' }, icono('alert', 18), h('span', null, 'Solo hay una cuenta de administrador. Se recomienda crear una segunda como respaldo, por si pierdes el acceso a la primera.')) : null,
    h('div', { class: 'tabla-wrap' }, h('table', { class: 'tabla tabla-cards' },
      h('thead', null, h('tr', null, ...['Persona', 'Cargo', 'Rol', 'Aprueba', 'Estado', ''].map((t) => h('th', null, t)))),
      h('tbody', null, ...lista.map((u) => h('tr', { style: u.activo ? '' : 'opacity:.6' },
        h('td', { 'data-et': 'Persona' }, h('b', null, u.nombre), h('div', { class: 'sub' }, u.correo)),
        h('td', { 'data-et': 'Cargo' }, cargoDe(u) || '—'), h('td', { 'data-et': 'Rol' }, ROLES[u.rol].t),
        h('td', { 'data-et': 'Aprueba' }, u.puede_aprobar ? h('span', { class: 'chip e-aprobado' }, icono('check', 14), h('span', null, 'Sí')) : h('span', { class: 'muted' }, 'No')),
        h('td', { 'data-et': 'Estado' }, u.activo ? 'Activo' : 'Desactivado'),
        h('td', { class: 'nowrap' },
          h('button', { type: 'button', class: 'icon', title: 'Editar', 'aria-label': `Editar a ${u.nombre}`, onclick: () => formUsuario(u) }, icono('edit', 18)),
          S.modo !== 'demo' || true ? h('button', { type: 'button', class: 'icon', title: 'Restablecer contraseña', 'aria-label': `Restablecer contraseña de ${u.nombre}`, onclick: async () => {
            if (await confirmar(`Se generará una contraseña temporal nueva para ${u.nombre}. La actual dejará de funcionar.`, { si: 'Restablecer', titulo: 'Restablecer contraseña' })) guardado(async () => { const r = await S.api.usuarioRestablecer(u.id); credenciales(u.correo, r.password_temporal, 'Contraseña temporal'); }); } }, icono('key', 18)) : null,
          h('button', { type: 'button', class: 'icon', title: u.activo ? 'Desactivar' : 'Reactivar', 'aria-label': `${u.activo ? 'Desactivar' : 'Reactivar'} a ${u.nombre}`, onclick: async () => {
            if (u.activo && !(await confirmar(`${u.nombre} ya no podrá entrar. Sus registros y su historial se conservan.`, { si: 'Desactivar', peligro: true, titulo: 'Desactivar usuario' }))) return;
            guardado(() => S.api.usuarioEstado(u.id, !u.activo), u.activo ? 'Usuario desactivado.' : 'Usuario reactivado.'); } }, icono(u.activo ? 'lock' : 'check', 18)))))))),
    h('div', { class: 'tarjeta' }, h('h3', { style: 'margin-bottom:8px' }, 'Qué puede hacer cada rol'), h('ul', { class: 'lista-simple' }, ...Object.entries(ROLES).map(([k, r]) => h('li', null, h('b', { style: 'min-width:120px' }, r.t), h('span', { class: 'crece' }, r.d)))),
      h('p', { class: 'small muted', style: 'margin-top:10px' }, '“Puede aprobar” es independiente del rol: cualquier persona con esa casilla puede aprobar contenidos (con una sola aprobación basta).')));
}

function formUsuario(u = null) {
  const f = formulario([
    { k: 'nombre', label: 'Nombre completo', tipo: 'text', req: true, ancho: 'full' },
    { k: 'correo', label: 'Correo electrónico', tipo: 'text', req: true, ancho: 'full', solo: !!u, ayuda: u ? 'El correo no se puede cambiar.' : 'Con este correo entrará a la página.', valida: (x) => (!u && x && !/^\S+@\S+\.\S+$/.test(x) ? 'Escribe un correo válido.' : '') },
    { k: 'cargo_id', label: 'Cargo', tipo: 'select', opciones: opcionesCat('cargos', u?.cargo_id) },
    { k: 'rol', label: 'Rol', tipo: 'select', req: true, sinVacio: true, opciones: Object.entries(ROLES).map(([v, r]) => ({ v, t: r.t })) },
    { k: 'puede_aprobar', label: 'Aprobación', tipo: 'check', texto: 'Puede aprobar contenidos', ancho: 'full' },
  ], { rol: 'consulta', ...(u || {}) });
  const m = modal({ titulo: u ? 'Editar usuario' : 'Nuevo usuario', cuerpo: f.el, pie: [
    h('button', { type: 'button', class: 'btn ghost', onclick: () => m.cerrar() }, 'Cancelar'),
    h('button', { type: 'button', class: 'btn primary', onclick: async () => {
      if (!f.validar()) return;
      const v = f.valores();
      try {
        if (u) { const { correo, ...resto } = v; await S.api.guardar('perfiles', resto, u.id); await recargar(); rerender(); m.cerrar(); toast('Usuario actualizado.'); }
        else { const r = await S.api.usuarioCrear(v); await recargar(); rerender(); m.cerrar(); credenciales(v.correo, r.password_temporal, 'Usuario creado'); }
      } catch (e) { toast(mensajeError(e), 'error'); }
    } }, u ? 'Guardar' : 'Crear usuario')] });
}

// ---------------------------------------------------------------------------
function catalogos() {
  const lista = [...tabla(catSel)].sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre, 'es'));
  const guardado = async (fn, ok) => { try { await fn(); await recargar(); rerender(); if (ok) toast(ok); } catch (e) { toast(mensajeError(e), 'error'); } };
  const protegido = (x) => catSel === 'ejes' && x.nombre === EJE_PROMOCION;
  const mover = (x, d) => { const i = lista.findIndex((y) => y.id === x.id); const o = lista[i + d]; if (!o) return; guardado(async () => { await S.api.guardar(catSel, { orden: o.orden === x.orden ? x.orden + d : o.orden }, x.id); await S.api.guardar(catSel, { orden: x.orden === o.orden ? o.orden - d : x.orden }, o.id); }); };
  const nuevo = h('input', { type: 'text', id: 'cat-nuevo', placeholder: 'Nueva opción…', 'aria-label': 'Nueva opción' });
  const agregar = () => { const t = nuevo.value.trim(); if (!t) return; guardado(() => S.api.guardar(catSel, { nombre: t, activo: true, orden: (lista.at(-1)?.orden || 0) + 1 }), 'Opción agregada.'); };
  nuevo.addEventListener('keydown', (e) => { if (e.key === 'Enter') agregar(); });
  return h('div', { style: 'display:grid;gap:14px' },
    h('div', { class: 'segmento', style: 'flex-wrap:wrap;max-width:100%' }, ...Object.entries(CATS).map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(catSel === k), onclick: () => { catSel = k; rerender(); } }, t))),
    h('p', { class: 'muted small' }, 'Estas listas alimentan los formularios. Desactivar una opción la oculta de los formularios nuevos pero no borra los registros que ya la usan.'),
    catSel === 'ejes' ? h('div', { class: 'alerta info' }, icono('alert', 18), h('span', null, `El eje “${EJE_PROMOCION}” activa el apartado de resultados de promoción, por eso no se puede renombrar ni desactivar.`)) : null,
    h('ul', { class: 'lista-simple' }, ...lista.map((x, i) => h('li', { style: x.activo ? '' : 'opacity:.6' },
      h('span', { class: 'crece' }, h('b', null, x.nombre), x.activo ? '' : ' (inactivo)'),
      h('button', { type: 'button', class: 'icon', title: 'Subir', 'aria-label': `Subir ${x.nombre}`, disabled: i === 0, onclick: () => mover(x, -1) }, icono('up', 16)),
      h('button', { type: 'button', class: 'icon', title: 'Bajar', 'aria-label': `Bajar ${x.nombre}`, disabled: i === lista.length - 1, onclick: () => mover(x, 1) }, icono('down', 16)),
      h('button', { type: 'button', class: 'icon', title: 'Renombrar', 'aria-label': `Renombrar ${x.nombre}`, disabled: protegido(x), onclick: () => renombrar(x) }, icono('edit', 16)),
      h('button', { type: 'button', class: 'btn sm', disabled: protegido(x), onclick: () => guardado(() => S.api.guardar(catSel, { activo: !x.activo }, x.id), x.activo ? 'Opción desactivada.' : 'Opción activada.') }, x.activo ? 'Desactivar' : 'Activar')))),
    h('div', { class: 'filtros' }, h('div', { class: 'campo busca' }, h('label', { for: 'cat-nuevo' }, 'Agregar opción'), nuevo), h('div', { class: 'campo', style: 'flex:0 0 auto' }, h('label', null, ' '), boton('Agregar', { icono: 'plus', clase: 'btn primary', onclick: agregar }))));
}
function renombrar(x) {
  const f = formulario([{ k: 'nombre', label: 'Nombre', tipo: 'text', req: true, ancho: 'full' }], x);
  const m = modal({ titulo: 'Renombrar opción', ancho: 'sm', cuerpo: f.el, pie: [h('button', { type: 'button', class: 'btn ghost', onclick: () => m.cerrar() }, 'Cancelar'),
    h('button', { type: 'button', class: 'btn primary', onclick: async () => { if (!f.validar()) return; try { await S.api.guardar(catSel, { nombre: f.valores().nombre }, x.id); await recargar(); rerender(); m.cerrar(); toast('Nombre actualizado.'); } catch (e) { toast(mensajeError(e), 'error'); } } }, 'Guardar')] });
}

// ---------------------------------------------------------------------------
function ajustes() {
  const u = { ...ESTRELLAS_DEFAULT, ...ajuste('estrellas', ESTRELLAS_DEFAULT) };
  const f = formulario([
    { k: 'e2', label: '2 estrellas desde (%)', tipo: 'number', paso: 0.1, req: true }, { k: 'e3', label: '3 estrellas desde (%)', tipo: 'number', paso: 0.1, req: true },
    { k: 'e4', label: '4 estrellas desde (%)', tipo: 'number', paso: 0.1, req: true, valida: (x, v) => (!(v.e2 < v.e3 && v.e3 < x) ? 'Cada rango debe ser mayor que el anterior.' : '') },
    { k: 'e5', label: '5 estrellas desde (%)', tipo: 'number', paso: 0.1, req: true, valida: (x, v) => (!(x > v.e4) ? 'Debe ser mayor que el rango de 4 estrellas.' : '') },
  ], { e2: u[2], e3: u[3], e4: u[4], e5: u[5] });
  return h('div', { class: 'tarjeta', style: 'max-width:720px' }, h('h2', null, 'Valoración por estrellas'),
    h('p', { class: 'muted', style: 'margin:6px 0 14px' }, 'El índice de interacción es (reacciones + comentarios + compartidos) ÷ alcance. Por debajo del primer rango la publicación recibe 1 estrella. Los rangos de arranque son una sugerencia: ajústalos a la realidad de las redes del colegio.'),
    f.el, h('div', { class: 'paso', style: 'margin-top:14px' }, boton('Guardar rangos', { clase: 'btn primary', icono: 'check', onclick: async () => {
      if (!f.validar()) return; const v = f.valores();
      try { await S.api.guardar('ajustes', { clave: 'estrellas', valor: { 2: v.e2, 3: v.e3, 4: v.e4, 5: v.e5 } }); await recargar(); rerender(); toast('Rangos guardados. Los informes nuevos usarán estos valores.'); } catch (e) { toast(mensajeError(e), 'error'); } } }),
      boton('Volver a los sugeridos', { onclick: async () => { try { await S.api.guardar('ajustes', { clave: 'estrellas', valor: ESTRELLAS_DEFAULT }); await recargar(); rerender(); toast('Rangos restablecidos.'); } catch (e) { toast(mensajeError(e), 'error'); } } })));
}

function respaldo() {
  return h('div', { class: 'tarjeta', style: 'max-width:720px;display:grid;gap:12px' }, h('h2', null, 'Respaldo de la información'),
    h('p', null, 'Descarga una copia completa de los datos (contenidos, proyectos, solicitudes, resultados, montos, usuarios, revisiones, historial e informes guardados). Guárdala en un lugar seguro: contiene información interna.'),
    h('div', { class: 'paso' }, boton('Descargar respaldo completo (JSON)', { icono: 'download', clase: 'btn primary', onclick: async () => {
      try { const d = await S.api.exportar(); descargar(`respaldo-esvert-${hoyISO()}.json`, JSON.stringify(d, null, 2), 'application/json'); toast('Respaldo descargado.'); } catch (e) { toast(mensajeError(e), 'error'); } } }),
      boton('Descargar contenidos (CSV)', { icono: 'download', onclick: () => {
        const filas = [['Nombre', 'Estado', 'Nivel o área', 'Tipo', 'Proyecto', 'Plataformas', 'Prioridad', 'Responsable', 'Elaboró', 'Formato', 'Creado', 'Programado', 'Publicado', 'Aprobó', 'Enlace', 'Copy']];
        for (const c of tabla('contenidos')) filas.push([c.nombre, ESTADOS_CONTENIDO[c.estado]?.t, nombre('niveles', c.nivel_id), nombre('tipos_contenido', c.tipo_id), nombre('proyectos', c.proyecto_id), (c.plataformas || []).map((p) => nombre('plataformas', p)).join(' / '), c.prioridad, c.responsable, c.elaboro, FORMATOS[c.formato], c.creado_en, c.programado_para, c.publicado_en, c.aprobado_por ? `${nombre('perfiles', c.aprobado_por)} (${c.aprobado_cargo})` : '', c.link, c.copy]);
        descargar(`contenidos-${hoyISO()}.csv`, csv(filas), 'text/csv;charset=utf-8'); } })),
    S.modo === 'supabase' ? h('p', { class: 'small muted' }, 'Además, Supabase conserva copias automáticas de la base de datos según tu plan; consulta el README para más detalles.') : h('p', { class: 'small muted' }, 'En modo demostración el respaldo solo incluye los datos de ejemplo.'));
}

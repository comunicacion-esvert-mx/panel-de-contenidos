import { h, clear, fFecha, fFechaHora, fNum, fPct, fDinero, descargar, hoyISO } from './dom.js';
import { icono } from './icons.js';
import { S, perm, tabla, opcionesCat, recargar, rerender, mensajeError } from './state.js';
import { formulario, toast, boton, vacio, sinDato, kpi, confirmar } from './ui.js';
import { construirInforme, csvPublicaciones } from './informe.js';
import { estrellasEl } from './contenidos.js';
import { umbrales } from './stats.js';

let pestana = 'generar';
let ultimo = null;          // {snap, titulo}
let verGuardado = null;     // id
let valoresFiltro = {};

export function render(cont) {
  const tabs = [['generar', 'Generar informe'], ...(perm.informes ? [['guardados', `Informes guardados (${tabla('informes').length})`]] : [])];
  if (!tabs.some(([k]) => k === pestana)) pestana = 'generar';
  cont.append(
    h('div', { class: 'cab no-imprimir' }, h('div', null, h('h1', null, 'Informes'), h('p', null, 'Informes formales con folio, listos para imprimir o guardar como PDF. Solo se cuentan datos capturados; si falta un dato aparece “Sin datos”.'))),
    h('div', { class: 'pestanas no-imprimir', role: 'tablist' }, ...tabs.map(([k, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(pestana === k), onclick: () => { pestana = k; verGuardado = null; rerender(); } }, t))),
    pestana === 'generar' ? generar() : guardados());
}

// ---------------------------------------------------------------------------
function generar() {
  const f = formulario([
    { k: 'titulo', label: 'Título del informe', tipo: 'text', ancho: 'full', placeholder: 'Ej. Informe mensual de contenidos' },
    { k: 'desde', label: 'Desde', tipo: 'date' }, { k: 'hasta', label: 'Hasta', tipo: 'date', valida: (x, v) => (x && v.desde && x < v.desde ? 'La fecha final no puede ser antes de la inicial.' : '') },
    { k: 'nivel_id', label: 'Nivel o área', tipo: 'select', opciones: opcionesCat('niveles') }, { k: 'eje_id', label: 'Eje (del proyecto)', tipo: 'select', opciones: opcionesCat('ejes') },
    { k: 'proyecto_id', label: 'Proyecto', tipo: 'select', opciones: tabla('proyectos').map((p) => ({ v: p.id, t: p.nombre })) }, { k: 'plataforma_id', label: 'Plataforma', tipo: 'select', opciones: opcionesCat('plataformas') },
  ], valoresFiltro);
  const salida = h('div', { id: 'inf-salida' });
  const gen = () => {
    if (!f.validar()) return;
    const v = f.valores(); valoresFiltro = v;
    const { titulo, ...filtros } = v;
    ultimo = { snap: construirInforme(filtros), titulo: titulo || 'Informe de contenidos' };
    pintar();
  };
  const pintar = () => {
    clear(salida);
    if (!ultimo) return;
    const { snap } = ultimo;
    const obs = h('textarea', { rows: 3, placeholder: 'Observaciones o conclusiones (opcional)', 'aria-label': 'Observaciones', value: ultimo.obs || '' });
    const firmas = h('textarea', { rows: 3, 'aria-label': 'Firmas', value: (ultimo.firmas ?? snap.firmas).join('\n') });
    const espejoObs = h('div', { class: 'inf-obs solo-imprimir' });
    const doc = renderInforme({ ...snap, firmas: ultimo.firmas ?? snap.firmas }, { titulo: ultimo.titulo, obsExtra: espejoObs });
    obs.addEventListener('input', () => { ultimo.obs = obs.value; espejoObs.textContent = obs.value; });
    firmas.addEventListener('change', () => { ultimo.firmas = firmas.value.split('\n').map((x) => x.trim()).filter(Boolean); pintar(); });
    espejoObs.textContent = ultimo.obs || '';
    salida.append(
      h('div', { class: 'tarjeta no-imprimir', style: 'margin:18px 0;display:grid;gap:12px' },
        h('div', { class: 'campo' }, h('label', null, 'Observaciones del informe'), obs),
        h('div', { class: 'campo' }, h('label', null, 'Firmas (un cargo por línea)'), h('p', { class: 'ayuda' }, 'Por defecto: cargos de las personas que aprueban contenidos.'), firmas),
        h('div', { class: 'paso' },
          boton('Imprimir o guardar PDF', { icono: 'print', clase: 'btn primary', onclick: () => window.print() }),
          boton('Descargar tabla (CSV)', { icono: 'download', onclick: () => descargar(`publicaciones-${hoyISO()}.csv`, csvPublicaciones(snap), 'text/csv;charset=utf-8') }),
          perm.admin ? boton('Guardar informe con folio', { icono: 'check', clase: 'btn verde', onclick: guardar }) : null),
        !perm.admin ? h('p', { class: 'small muted' }, 'Solo el administrador puede guardar informes con folio.') : null,
        !perm.costos ? h('p', { class: 'small muted' }, 'Esta vista no incluye montos de dinero.') : null),
      doc);
  };
  const guardar = async () => {
    try {
      const snap = { ...ultimo.snap, firmas: ultimo.firmas ?? ultimo.snap.firmas };
      const inf = await S.api.guardarInforme({ titulo: ultimo.titulo, filtros: ultimo.snap.filtros, snapshot: snap, observaciones: ultimo.obs || null });
      await recargar(); ultimo = null; pestana = 'guardados'; verGuardado = inf.id; rerender(); toast(`Informe guardado con folio ${inf.folio}.`);
    } catch (e) { toast(mensajeError(e), 'error'); }
  };
  if (ultimo) pintar();
  return h('div', null, h('div', { class: 'tarjeta no-imprimir' }, h('h2', null, 'Elige qué incluir'), f.el, h('div', { class: 'paso', style: 'margin-top:14px' }, boton('Generar vista previa', { icono: 'chart', clase: 'btn primary', onclick: gen }))), salida);
}

function guardados() {
  if (verGuardado) {
    const inf = tabla('informes').find((x) => x.id === verGuardado);
    if (!inf) { verGuardado = null; return guardados(); }
    return h('div', null, h('div', { class: 'acciones no-imprimir', style: 'margin-bottom:14px' },
      boton('Volver a la lista', { icono: 'back', clase: 'btn ghost', onclick: () => { verGuardado = null; rerender(); } }),
      boton('Imprimir o guardar PDF', { icono: 'print', clase: 'btn primary', onclick: () => window.print() }),
      boton('Descargar tabla (CSV)', { icono: 'download', onclick: () => descargar(`${inf.folio}.csv`, csvPublicaciones(inf.snapshot), 'text/csv;charset=utf-8') })),
      renderInforme(inf.snapshot, { titulo: inf.titulo, folio: inf.folio, fechaEmision: inf.creado_en, generadoPor: `${inf.generado_nombre || ''}${inf.generado_cargo ? ' · ' + inf.generado_cargo : ''}`, observaciones: inf.observaciones }));
  }
  const lista = [...tabla('informes')].sort((a, b) => (a.creado_en < b.creado_en ? 1 : -1));
  if (!lista.length) return vacio('Todavía no hay informes guardados. Genera uno y, si eres administrador, guárdalo para congelarlo con folio.');
  return h('div', { class: 'tabla-wrap' }, h('table', { class: 'tabla tabla-cards' },
    h('thead', null, h('tr', null, ...['Folio', 'Título', 'Emitido', 'Generó', ''].map((t) => h('th', null, t)))),
    h('tbody', null, ...lista.map((i) => h('tr', null, h('td', { 'data-et': 'Folio' }, h('b', null, i.folio)), h('td', { 'data-et': 'Título' }, i.titulo, h('div', { class: 'sub' }, (i.snapshot?.filtros_texto || []).join(' · '))),
      h('td', { 'data-et': 'Emitido' }, fFechaHora(i.creado_en)), h('td', { 'data-et': 'Generó' }, i.generado_nombre || '—'),
      h('td', null, h('button', { type: 'button', class: 'btn sm', onclick: () => { verGuardado = i.id; rerender(); } }, 'Abrir')))))));
}

// ---------------------------------------------------------------------------
const num = (v) => (v == null ? sinDato() : fNum(v));
function tablaSimple(cols, filas, vacioTxt = 'Sin datos') {
  if (!filas.length) return h('p', { class: 'sin-dato' }, vacioTxt);
  return h('div', { class: 'tabla-wrap' }, h('table', { class: 'tabla' }, h('thead', null, h('tr', null, ...cols.map((c) => h('th', { class: c.num ? 'num' : null }, c.t)))),
    h('tbody', null, ...filas.map((f) => h('tr', null, ...cols.map((c) => h('td', { class: c.num ? 'num' : null }, c.v(f))))))));
}
function barras(pares) {
  if (!pares?.length) return h('p', { class: 'sin-dato' }, 'Sin datos');
  const max = Math.max(...pares.map(([, n]) => n), 1);
  return h('div', { class: 'dist' }, ...pares.map(([k, n]) => h('div', { class: 'fila' }, h('span', null, k), h('div', { class: 'bar' }, h('i', { style: `width:${(n / max) * 100}%` })), h('b', null, n))));
}

export function renderInforme(s, { titulo, folio, fechaEmision, generadoPor, observaciones, obsExtra } = {}) {
  const r = s.resumen;
  const dias = s.flujo.dias_aprobacion;
  const resumenTxt = r.publicados
    ? `En el periodo se publicaron ${r.publicados} contenido(s). ${r.con_resultados ? `${r.con_resultados} cuenta(n) con resultados capturados: ${fNum(r.alcance)} personas alcanzadas y ${fNum(r.interacciones)} interacciones (reacciones, comentarios y compartidos), con un índice de interacción de ${fPct(r.indice)}.` : 'Aún no se han capturado resultados de interacción para estas publicaciones.'}`
    : 'No hay contenidos publicados con los criterios seleccionados.';
  const fi = s.formato; const inv = s.inversion;
  return h('article', { class: 'informe', 'aria-label': 'Informe' },
    h('header', { class: 'inf-cab' }, h('img', { class: 'e', src: 'escudo.png', alt: 'Escudo del Colegio Esvert' }),
      h('div', { class: 't' }, h('small', null, `${s.institucion} · Departamento de Comunicación y Promoción`), h('h1', null, titulo || 'Informe'), h('div', { class: 'small muted' }, s.filtros_texto.join(' · '))),
      h('div', { class: 'folio' }, folio ? h('span', null, 'Folio', h('b', null, folio)) : h('span', null, 'Vista previa', h('b', null, 'Sin folio')), h('span', null, `Emitido ${fFecha(fechaEmision || s.generado)}`))),
    h('h2', null, '1. Resumen ejecutivo'), h('p', null, resumenTxt),
    h('div', { class: 'inf-kpis' }, kpi(r.publicados, 'Publicaciones'), kpi(r.alcance == null ? sinDato() : fNum(r.alcance), 'Alcance total'), kpi(r.interacciones == null ? sinDato() : fNum(r.interacciones), 'Interacciones'),
      kpi(r.indice == null ? sinDato() : h('span', null, fPct(r.indice)), 'Índice de interacción', r.estrellas ? h('div', null, estrellasEl(r.estrellas)) : null)),
    r.mejor ? h('p', { class: 'small' }, 'Publicación con mejor interacción: ', h('b', null, r.mejor.nombre), ` (${fPct(r.mejor.indice)}) `, estrellasEl(r.mejor.estrellas)) : null,
    h('p', { class: 'small muted' }, `El índice es (reacciones + comentarios + compartidos) ÷ alcance. Estrellas: 1 ★ menos de ${s.umbrales[2]} %, 2 ★ desde ${s.umbrales[2]} %, 3 ★ desde ${s.umbrales[3]} %, 4 ★ desde ${s.umbrales[4]} %, 5 ★ desde ${s.umbrales[5]} %.`),
    h('h2', null, '2. Distribución de lo publicado'),
    h('div', { class: 'rejilla g2' }, ...[['Por nivel o área', s.distribucion.nivel], ['Por eje', s.distribucion.eje], ['Por plataforma', s.distribucion.plataforma], ['Por tipo de contenido', s.distribucion.tipo]].map(([t, d]) => h('div', null, h('h3', { style: 'margin-bottom:6px' }, t), barras(d)))),
    h('h2', null, '3. Publicaciones'),
    tablaSimple([
      { t: 'Contenido', v: (p) => h('span', null, h('b', null, p.nombre), h('div', { class: 'sub' }, [p.tipo, p.proyecto].filter(Boolean).join(' · '))) },
      { t: 'Nivel', v: (p) => p.nivel || '—' }, { t: 'Plataformas', v: (p) => p.plataformas.join(', ') || '—' }, { t: 'Fecha', v: (p) => fFechaHora(p.fecha) },
      { t: 'Alcance', num: 1, v: (p) => num(p.alcance) }, { t: 'Reac.', num: 1, v: (p) => num(p.reacciones) }, { t: 'Com.', num: 1, v: (p) => num(p.comentarios) }, { t: 'Comp.', num: 1, v: (p) => num(p.compartidos) },
      { t: 'Índice', num: 1, v: (p) => (p.indice == null ? sinDato() : fPct(p.indice)) }, { t: 'Valoración', v: (p) => estrellasEl(p.estrellas) },
    ], s.publicaciones, 'No hay publicaciones en el periodo.'),
    h('h2', null, '4. Flujo de trabajo y aprobación'),
    h('div', { class: 'rejilla g2' },
      h('div', null, h('h3', { style: 'margin-bottom:6px' }, `Contenidos creados en el periodo: ${s.flujo.creados}`), barras(s.flujo.por_estado)),
      h('div', null, h('h3', { style: 'margin-bottom:6px' }, 'Aprobaciones'),
        h('p', null, 'Tiempo promedio desde la creación hasta la aprobación: ', dias == null ? sinDato() : h('b', null, `${(Math.round(dias * 10) / 10).toString().replace('.', ',')} día(s)`)),
        h('p', { class: 'small muted', style: 'margin:6px 0' }, 'Aprobaciones registradas por cargo:'), barras(s.flujo.aprobaciones))),
    h('h2', null, `5. Formato${inv ? ' e inversión' : ''}`),
    fi.total ? h('div', { class: 'inf-kpis' }, kpi(fi.digital, 'Solo digital'), kpi(fi.impreso, 'Solo impreso'), kpi(fi.ambos, 'Digital e impreso'), kpi(fi.con_publicidad, 'Con publicidad pagada')) : h('p', { class: 'sin-dato' }, 'Sin datos'),
    fi.impreso + fi.ambos ? h('p', { class: 'small' }, `Impresos con proveedor externo: ${fi.proveedor} · impresos en la escuela: ${fi.escuela} · pagos pendientes a proveedor: ${fi.pagos_pendientes}.`) : null,
    inv ? h('div', null, h('div', { class: 'inf-kpis' }, kpi(fDinero(inv.publicidad), 'Inversión en publicidad'), kpi(fDinero(inv.impresion), 'Inversión en impresión'), kpi(fDinero(inv.total), 'Inversión total')),
      h('p', { class: 'small muted' }, 'Montos capturados en los contenidos creados o publicados en el periodo. No se calculan costos por resultado.')) : null,
    h('h2', null, '6. Resultados de promoción educativa'),
    s.embudo ? h('div', null, h('div', { class: 'inf-kpis' }, kpi(num(s.embudo.totales.alcance), 'Alcance'), kpi(num(s.embudo.totales.solicitudes), 'Solicitudes de informes'), kpi(num(s.embudo.totales.visitas), 'Visitas'), kpi(num(s.embudo.totales.inscripciones), 'Inscripciones')),
      tablaSimple([{ t: 'Proyecto', v: (p) => p.nombre }, { t: 'Alcance', num: 1, v: (p) => num(p.alcance) }, { t: 'Solicitudes', num: 1, v: (p) => num(p.solicitudes) }, { t: 'Visitas', num: 1, v: (p) => num(p.visitas) }, { t: 'Inscripciones', num: 1, v: (p) => num(p.inscripciones) }], s.embudo.proyectos))
      : h('p', { class: 'sin-dato' }, 'No hay proyectos de Promoción educativa en este periodo.'),
    h('h2', null, '7. Observaciones'), observaciones ? h('p', { class: 'inf-obs' }, observaciones) : (obsExtra || h('p', { class: 'sin-dato' }, 'Sin observaciones.')),
    obsExtra && !observaciones ? null : null,
    h('div', { class: 'firmas' }, ...(s.firmas?.length ? s.firmas : ['Elaboró', 'Revisó']).map((c) => h('div', { class: 'firma' }, 'Nombre y firma', h('span', null, c)))),
    h('footer', { class: 'inf-pie' }, h('img', { src: 'dept.png', alt: 'Departamento de Comunicación y Promoción' }), h('span', null, [generadoPor ? `Generó: ${generadoPor}` : null, `Datos al ${fFechaHora(s.generado)}`].filter(Boolean).join(' · '))));
}

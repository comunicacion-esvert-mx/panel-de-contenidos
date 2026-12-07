import { h, clear, urlSegura, fFecha } from './dom.js';
import { icono } from './icons.js';
import { PRIORIDADES } from './constants.js';
import { ICONO_EJE } from './constants.js';

// ---- Avisos ------------------------------------------------------------------
let zonaToast;
export function toast(texto, tipo = 'ok') {
  if (!zonaToast) { zonaToast = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite', popover: 'manual' }); document.body.append(zonaToast); }
  const t = h('div', { class: `toast ${tipo}` }, icono(tipo === 'error' ? 'alert' : 'check', 16), h('span', null, texto));
  zonaToast.append(t);
  // En la "capa superior" para que se vea también sobre las ventanas abiertas
  try { zonaToast.hidePopover?.(); zonaToast.showPopover?.(); } catch { /* navegador sin popover */ }
  setTimeout(() => { t.remove(); if (!zonaToast.children.length) { try { zonaToast.hidePopover?.(); } catch { /* ok */ } } }, tipo === 'error' ? 7000 : 3500);
}

// ---- Ventanas ----------------------------------------------------------------
export function modal({ titulo, cuerpo, pie, ancho = 'md', alCerrar }) {
  const d = h('dialog', { class: `modal ${ancho}` });
  const cerrar = () => { if (d.open) d.close(); };
  const pieEl = h('footer', { class: 'modal-f' }, pie);
  pieEl.hidden = !pie;
  const cuerpoEl = h('div', { class: 'modal-b' }, cuerpo);
  d.append(
    h('header', { class: 'modal-h' }, h('h2', null, titulo),
      h('button', { type: 'button', class: 'ghost icon', 'aria-label': 'Cerrar', onclick: cerrar }, icono('x', 18))),
    cuerpoEl, pieEl);
  d.addEventListener('close', () => { d.remove(); alCerrar?.(); });
  d.addEventListener('click', (e) => { if (e.target === d) cerrar(); });
  document.body.append(d);
  d.showModal();
  return { el: d, cerrar, cuerpo: cuerpoEl, pie: pieEl };
}

export function confirmar(mensaje, { si = 'Confirmar', peligro = false, titulo = 'Confirmar acción' } = {}) {
  return new Promise((res) => {
    let resuelto = false;
    const fin = (v) => { if (!resuelto) { resuelto = true; res(v); } };
    const m = modal({
      titulo, ancho: 'sm', cuerpo: h('p', null, mensaje), alCerrar: () => fin(false),
      pie: [
        h('button', { type: 'button', class: 'btn ghost', onclick: () => m.cerrar() }, 'Cancelar'),
        h('button', { type: 'button', class: `btn ${peligro ? 'danger' : 'primary'}`, onclick: () => { fin(true); m.cerrar(); } }, si),
      ],
    });
  });
}

// Pide un texto (p. ej., motivo de cambios). Devuelve null si cancela.
export function pedirTexto({ titulo, etiqueta, requerido = false, si = 'Guardar', ayuda }) {
  return new Promise((res) => {
    let listo = false;
    const ta = h('textarea', { rows: 4, id: 'pt-' + Math.random().toString(36).slice(2) });
    const err = h('p', { class: 'error-text', hidden: true }, 'Este campo es obligatorio.');
    const m = modal({
      titulo, ancho: 'sm', alCerrar: () => { if (!listo) res(null); },
      cuerpo: h('div', { class: 'campo' }, h('label', { for: ta.id }, etiqueta), ayuda ? h('p', { class: 'ayuda' }, ayuda) : null, ta, err),
      pie: [
        h('button', { type: 'button', class: 'btn ghost', onclick: () => m.cerrar() }, 'Cancelar'),
        h('button', { type: 'button', class: 'btn primary', onclick: () => {
          if (requerido && !ta.value.trim()) { err.hidden = false; ta.focus(); return; }
          listo = true; res(ta.value.trim()); m.cerrar();
        } }, si),
      ],
    });
    ta.focus();
  });
}

// ---- Etiquetas visuales ------------------------------------------------------
export const chipEstado = (mapa, clave) => {
  const e = mapa[clave] || { t: clave, i: 'mid', c: '' };
  return h('span', { class: `chip ${e.c}` }, icono(e.i, 14), h('span', null, e.t));
};
export const chipPrioridad = (clave) => {
  const e = PRIORIDADES[clave]; if (!e) return null;
  return h('span', { class: `prio ${e.c}`, title: `Prioridad ${e.t.toLowerCase()}` }, icono(e.i, 14), h('span', null, e.t));
};
export const chipEje = (nombre, secundario = false) => nombre
  ? h('span', { class: `eje${secundario ? ' sec' : ''}` }, icono(ICONO_EJE[nombre] || 'folder', 14), h('span', null, nombre), secundario ? h('em', null, 'secundario') : null)
  : null;
export const etiqueta = (texto) => h('span', { class: 'tag' }, texto);
export const vacio = (texto, accion) => h('div', { class: 'vacio' }, h('p', null, texto), accion || null);
export const sinDato = () => h('span', { class: 'sin-dato' }, 'Sin datos');
export function enlace(url, texto = 'Abrir enlace') {
  const u = urlSegura(url);
  return u ? h('a', { href: u, target: '_blank', rel: 'noopener noreferrer', class: 'enlace' }, icono('link', 14), h('span', null, texto)) : null;
}
export const kpi = (valor, etiqueta_, extra) => h('div', { class: 'kpi' }, h('div', { class: 'kpi-v' + (typeof valor === 'string' && valor.length > 9 ? ' txt' : '') }, valor), h('div', { class: 'kpi-t' }, etiqueta_), extra || null);
export function boton(texto, { icono: ic, clase = 'btn', onclick, tipo = 'button', attrs = {} } = {}) {
  return h('button', { type: tipo, class: clase, onclick, ...attrs }, ic ? icono(ic, 16) : null, h('span', null, texto));
}

// ---- Formularios -------------------------------------------------------------
let _id = 0;
// campos: {k, label, tipo, opciones, req, ayuda, ancho, mostrar(v), placeholder, min, max, solo}
export function formulario(todos, inicial = {}) {
  const campos = todos.filter((c) => c.tipo !== 'titulo');
  const cont = h('div', { class: 'form-grid' });
  const tituloDe = new Map();
  const refs = {};
  const leer = () => {
    const v = {};
    for (const c of campos) v[c.k] = leerCampo(c, refs[c.k]);
    return v;
  };
  const visibilidad = () => {
    const v = leer();
    for (const c of campos) if (c.mostrar) refs[c.k].wrap.hidden = !c.mostrar(v);
    for (const [c, t] of tituloDe) if (c.mostrar) t.hidden = !c.mostrar(v);
  };
  for (const c of todos) {
    if (c.tipo === 'titulo') { const t = h('div', { class: 'fieldset-titulo' }, c.label); tituloDe.set(c, t); cont.append(t); continue; }
    const id = `f${++_id}`;
    const val = inicial[c.k];
    let ctl;
    switch (c.tipo) {
      case 'textarea': ctl = h('textarea', { id, rows: c.filas || 3, placeholder: c.placeholder, value: val ?? '' }); break;
      case 'select':
        ctl = h('select', { id }, h('option', { value: '' }, c.sinVacio ? '' : '— Seleccionar —'), ...(c.opciones || []).map((o) => h('option', { value: o.v }, o.t)));
        ctl.value = val ?? (c.sinVacio ? c.opciones?.[0]?.v ?? '' : '');
        break;
      case 'multi':
        ctl = h('div', { class: 'multi', id, role: 'group', 'aria-label': c.label },
          ...(c.opciones || []).map((o) => h('label', { class: 'check' }, h('input', { type: 'checkbox', value: o.v, checked: (val || []).includes(o.v) }), h('span', null, o.t))));
        break;
      case 'check':
        ctl = h('label', { class: 'check', for: id }, h('input', { type: 'checkbox', id, checked: !!val }), h('span', null, c.texto || c.label));
        break;
      case 'date': ctl = h('input', { id, type: 'date', value: val ? String(val).slice(0, 10) : '' }); break;
      case 'datetime': ctl = h('input', { id, type: 'datetime-local', value: val ?? '' }); break;
      case 'number': ctl = h('input', { id, type: 'number', min: c.min ?? 0, step: c.paso ?? 1, inputmode: 'decimal', value: val ?? '' }); break;
      default: ctl = h('input', { id, type: c.tipo === 'url' ? 'url' : (c.tipo === 'password' ? 'password' : 'text'), placeholder: c.placeholder, value: val ?? '', autocomplete: c.autocomplete || 'off', list: c.sugerencias ? 'dl-' + id : null });
    }
    if (c.solo) ctl.disabled = true;
    const err = h('p', { class: 'error-text', hidden: true });
    const wrap = h('div', { class: `campo ${c.ancho === 'full' ? 'full' : ''}` },
      c.tipo === 'check' ? null : h('label', { for: id }, c.label, c.req ? h('span', { class: 'req', 'aria-hidden': 'true' }, ' *') : null),
      c.ayuda ? h('p', { class: 'ayuda' }, c.ayuda) : null, ctl,
      c.sugerencias ? h('datalist', { id: 'dl-' + id }, ...c.sugerencias.map((x) => h('option', { value: x }))) : null, err);
    refs[c.k] = { ctl, wrap, err };
    cont.append(wrap);
  }
  cont.addEventListener('input', visibilidad);
  cont.addEventListener('change', visibilidad);
  visibilidad();

  const validar = () => {
    let ok = true, primero = null;
    const v = leer();
    for (const c of campos) {
      const r = refs[c.k]; r.err.hidden = true;
      if (r.wrap.hidden) continue;
      let msg = '';
      const x = v[c.k];
      if (c.req && (x == null || x === '' || (Array.isArray(x) && !x.length))) msg = 'Este campo es obligatorio.';
      else if (c.tipo === 'url' && x && !urlSegura(x)) msg = 'Escribe un enlace válido que empiece con http:// o https://';
      else if (c.valida) msg = c.valida(x, v) || '';
      if (msg) { ok = false; r.err.textContent = msg; r.err.hidden = false; primero ||= r.ctl; }
    }
    primero?.focus?.();
    return ok;
  };
  return { el: cont, valores: leer, validar, refs, mostrar: visibilidad };
}
function leerCampo(c, r) {
  const el = r.ctl;
  switch (c.tipo) {
    case 'check': return el.querySelector('input').checked;
    case 'multi': return [...el.querySelectorAll('input:checked')].map((i) => i.value);
    case 'number': return el.value === '' ? null : (c.paso && c.paso < 1 ? parseFloat(el.value) : parseInt(el.value, 10));
    case 'datetime': return el.value ? new Date(el.value).toISOString() : null;
    case 'date': return el.value || null;
    case 'select': return el.value || null;
    case 'url': return el.value.trim() ? (urlSegura(el.value) || el.value.trim()) : null;
    case 'password': return el.value;
    default: return el.value.trim() === '' ? null : el.value.trim();
  }
}
export { clear, fFecha };

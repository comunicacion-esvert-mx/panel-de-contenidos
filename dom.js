// Utilidades para construir la página sin innerHTML con datos de usuarios.
const BOOL = new Set(['checked', 'disabled', 'selected', 'required', 'hidden', 'multiple', 'open', 'readonly']);

export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'value') el.value = v;
      else if (BOOL.has(k)) el[k === 'readonly' ? 'readOnly' : k] = !!v;
      else el.setAttribute(k, v === true ? '' : String(v));
    }
  }
  add(el, kids);
  return el;
}
export function add(el, kids) {
  for (const k of kids.flat(Infinity)) {
    if (k == null || k === false) continue;
    el.append(k instanceof Node ? k : document.createTextNode(String(k)));
  }
  return el;
}
export const clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); return el; };

// ---- Fechas y números ------------------------------------------------------
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const nombreMes = (i) => MESES[i];
const pad = (n) => String(n).padStart(2, '0');

export function parseFecha(s) {            // 'YYYY-MM-DD' → Date local
  if (!s) return null;
  const [y, m, d] = String(s).slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function fFecha(s) {
  if (!s) return '';
  const d = String(s).length <= 10 ? parseFecha(s) : new Date(s);
  if (isNaN(d)) return '';
  return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
}
export function fFechaHora(s) {
  if (!s) return '';
  const d = new Date(s);
  if (isNaN(d)) return '';
  return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)} ${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export const hoyISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const claveDia = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function aInputDT(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export const deInputDT = (v) => (v ? new Date(v).toISOString() : null);
export const ahoraInputDT = () => aInputDT(new Date().toISOString());

const mxn = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
export const fDinero = (n) => (n == null || n === '' ? '' : mxn.format(Number(n)));
export const fNum = (n) => (n == null || n === '' ? '' : new Intl.NumberFormat('es-MX').format(Number(n)));
export const fPct = (n) => (n == null ? '' : `${(Math.round(n * 10) / 10).toString().replace('.', ',')} %`);

// ---- Texto seguro ----------------------------------------------------------
export function urlSegura(s) {             // solo http(s)
  try {
    const u = new URL(String(s).trim());
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
  } catch { return null; }
}
export const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function descargar(nombre, contenido, tipo) {
  const blob = new Blob([contenido], { type: tipo });
  const a = h('a', { href: URL.createObjectURL(blob), download: nombre });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export function csv(filas) {               // con BOM para Excel y protección contra fórmulas
  const celda = (v) => {
    let s = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\n\r;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  return '﻿' + filas.map((f) => f.map(celda).join(',')).join('\r\n');
}

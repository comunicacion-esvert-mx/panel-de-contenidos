import { S, ajuste } from './state.js';
import { ESTRELLAS_DEFAULT } from './constants.js';

const n = (v) => (v == null || v === '' ? null : Number(v));

// Índice de interacción = (reacciones + comentarios + compartidos) ÷ alcance
export function indice(r) {
  if (!r) return null;
  const alc = n(r.alcance);
  const partes = [n(r.reacciones), n(r.comentarios), n(r.compartidos)];
  if (!alc || alc <= 0 || partes.every((x) => x == null)) return null;
  const total = partes.reduce((a, x) => a + (x || 0), 0);
  return (total / alc) * 100;
}
export const interacciones = (r) => (r ? ['reacciones', 'comentarios', 'compartidos'].reduce((a, k) => a + (Number(r[k]) || 0), 0) : null);

export function umbrales(custom) {
  const u = custom || ajuste('estrellas', ESTRELLAS_DEFAULT);
  return { 2: +u[2] || 1, 3: +u[3] || 3, 4: +u[4] || 6, 5: +u[5] || 10 };
}
export function estrellas(pct, u = umbrales()) {
  if (pct == null) return null;
  if (pct >= u[5]) return 5; if (pct >= u[4]) return 4; if (pct >= u[3]) return 3; if (pct >= u[2]) return 2;
  return 1;
}
export const textoEstrellas = (e) => (e == null ? 'Sin datos' : '★'.repeat(e) + '☆'.repeat(5 - e));

export const suma = (arr, f) => arr.reduce((a, x) => a + (Number(f(x)) || 0), 0);
export function contar(arr, f) {
  const m = new Map();
  for (const x of arr) for (const k of [].concat(f(x) ?? [])) m.set(k, (m.get(k) || 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}
export const promedio = (xs) => { const v = xs.filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };

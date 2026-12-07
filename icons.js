import { h } from './dom.js';
// Iconos de línea (24×24). Contenido propio y fijo, no proviene de usuarios.
const P = {
  plus: 'M12 5v14M5 12h14', edit: 'M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5', calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  user: 'M12 4a4 4 0 100 8 4 4 0 000-8zM4 21c0-4 4-6 8-6s8 2 8 6', users: 'M9 5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM2 20c0-3.5 3.2-5.5 7-5.5s7 2 7 5.5M17 6a3 3 0 010 6M19 15c2 .8 3 2.4 3 5',
  logout: 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9', download: 'M12 4v11M7 11l5 5 5-5M5 20h14', print: 'M7 9V4h10v5M6 17H4v-7h16v7h-2M7 14h10v6H7z',
  link: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3A4 4 0 0011 18.7l1-1',
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', folder: 'M3 6h6l2 2h10v11H3z', file: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  chart: 'M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-8', settings: 'M12 9a3 3 0 100 6 3 3 0 000-6zM19 12l2-1-1-3-2 .5-1.5-1.5.5-2-3-1-1 2h-2l-1-2-3 1 .5 2L6 8.500 4 8l-1 3 2 1v2l-2 1 1 3 2-.5L7.500 19l-.5 2 3 1 1-2h2l1 2 3-1-.5-2 1.500-1.500 2 .5 1-3-2-1z',
  check: 'M5 12.500l4.500 4.500L19 7', x: 'M6 6l12 12M18 6L6 18', alert: 'M12 4l9 16H3zM12 10v4M12 17v.5',
  lock: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z',
  menu: 'M4 7h16M4 12h16M4 17h16', clock: 'M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v4l3 2', send: 'M4 12l16-8-6 16-3-7z',
  pause: 'M8 5v14M16 5v14', circleplus: 'M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v8M8 12h8', pencil: 'M4 20l1-4L16 5l3 3L8 19z',
  up: 'M6 15l6-6 6 6', mid: 'M6 9h12M6 15h12', down: 'M6 9l6 6 6-6', star: 'M12 3l2.700 5.600 6.100.9-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100L3.200 9.500l6.100-.9z',
  book: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1z M12 6v14', people: 'M8 8a3 3 0 100-6 3 3 0 000 6zM16 9a2.500 2.500 0 100-5M2 20c0-3 2.500-5 6-5s6 2 6 5M16 15c3 0 6 1.500 6 5',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 00-3.500 10.900c.7.600 1 1.300 1 2.100h5c0-.8.300-1.500 1-2.100A6 6 0 0012 3z', shield: 'M12 3l8 3v6c0 4.500-3.300 7.800-8 9-4.700-1.200-8-4.500-8-9V6z',
  award: 'M12 3a6 6 0 100 12 6 6 0 000-12zM8.500 14.500L7 21l5-3 5 3-1.500-6.500', mega: 'M3 10v4h4l8 5V5l-8 5zM18 9a4 4 0 010 6',
  copy: 'M8 8h11v12H8zM5 16V4h11', back: 'M15 5l-7 7 7 7', list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  board: 'M4 4h5v16H4zM10 4h4v10h-4zM15 4h5v13h-5z', key: 'M14 10a4 4 0 11-1 2.500L4 21v-3l2-2M16 8h.01', history: 'M4 12a8 8 0 108-8M4 4v5h5M12 8v4l3 2',
  print2: 'M6 4h12v16H6zM9 9h6M9 13h6', money: 'M3 7h18v10H3zM12 9.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5z', funnel: 'M3 5h18l-7 8v6l-4-2v-4z', refresh: 'M20 12a8 8 0 11-3-6.200M20 4v5h-5',
};
export function icono(nombre, tam = 18) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', tam); s.setAttribute('height', tam);
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.8');
  s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
  s.setAttribute('aria-hidden', 'true'); s.classList.add('ico');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', P[nombre] || P.mid); s.append(p);
  return s;
}
export const iconoBtn = (nombre, texto, attrs = {}) => h('button', { type: 'button', ...attrs }, icono(nombre, 16), texto ? h('span', null, texto) : null);

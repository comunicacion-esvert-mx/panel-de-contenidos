import { CONFIG } from './config.js';
import { cargarAdaptador } from './index.js';
import { S, perm, recargar, tabla, mensajeError } from './state.js';
import { h, clear } from './dom.js';
import { icono } from './icons.js';
import { NAV } from './constants.js';
import { toast, confirmar } from './ui.js';
import { pantallaAcceso, pantallaNuevaPassword } from './login.js';
import * as vInicio from './inicio.js';
import * as vContenidos from './contenidos.js';
import * as vProyectos from './proyectos.js';
import * as vSolicitudes from './solicitudes.js';
import * as vCalendario from './calendario.js';
import * as vInformes from './informes.js';
import * as vAdmin from './admin.js';

const VISTAS = { inicio: vInicio, contenidos: vContenidos, proyectos: vProyectos, solicitudes: vSolicitudes, calendario: vCalendario, informes: vInformes, admin: vAdmin };
const raiz = document.getElementById('raiz');
let zona = null;      // contenedor de la vista
let lado = null;

const rutaActual = () => {
  const [, r = 'inicio', ...resto] = location.hash.replace(/^#\/?/, '#/').split('/');
  return { ruta: VISTAS[r] && !(r === 'admin' && !perm.admin) && !(r === 'informes' && !perm.informes) ? r : 'inicio', params: resto.filter(Boolean) };
};

function pintarVista() {
  if (!zona) return;
  const { ruta, params } = rutaActual();
  document.querySelectorAll('.nav a').forEach((a) => (a.getAttribute('data-r') === ruta ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  const y = window.scrollY;
  clear(zona);
  try { VISTAS[ruta].render(zona, params); } catch (e) { console.error(e); zona.append(h('div', { class: 'alerta error' }, icono('alert', 18), h('span', null, 'No se pudo mostrar esta sección: ' + mensajeError(e)))); }
  actualizarInsignia();
  window.scrollTo(0, y);
}
function actualizarInsignia() {
  const n = tabla('contenidos').filter((c) => c.estado === 'listo_revision').length;
  const b = document.querySelector('.nav [data-r="contenidos"] .badge');
  if (b) { b.textContent = n; b.hidden = !(perm.aprobar && n > 0); b.title = `${n} por revisar`; }
}

function armarLayout() {
  clear(raiz);
  const cerrarLado = () => { lado.classList.remove('abierto'); velo.hidden = true; };
  const velo = h('div', { class: 'velo', hidden: true, onclick: cerrarLado });
  const nav = h('nav', { class: 'nav', 'aria-label': 'Secciones' }, ...NAV.filter((n) => (!n.soloAdmin || perm.admin) && (!n.soloInformes || perm.informes)).map((n) =>
    h('a', { href: `#/${n.r}`, 'data-r': n.r, onclick: cerrarLado }, icono(n.i, 18), h('span', null, n.t), n.r === 'contenidos' ? h('span', { class: 'badge', hidden: true }) : null)));
  lado = h('aside', { class: 'lado', id: 'lado' },
    h('div', { class: 'marca' }, h('img', { src: 'escudo.png', alt: 'Escudo del Colegio Esvert' }), h('div', null, h('b', null, CONFIG.NOMBRE), h('span', null, CONFIG.INSTITUCION))),
    nav,
    h('div', { class: 'pie' },
      h('div', { class: 'usuario' }, h('b', null, S.perfil.nombre),
        h('span', { class: 'muted' }, `${{ administrador: 'Administrador', edicion: 'Edición', consulta: 'Consulta' }[S.perfil.rol]}${S.perfil.puede_aprobar ? ' · Aprueba' : ''}`)),
      h('button', { type: 'button', class: 'btn sm', onclick: salir }, icono('logout', 16), h('span', null, 'Cerrar sesión')),
      h('img', { src: 'dept.png', alt: 'Departamento de Comunicación y Promoción' })));
  zona = h('div', { class: 'contenido', id: 'contenido', tabindex: '-1' });
  const banner = S.modo === 'demo' ? h('div', { class: 'banner-demo no-imprimir' }, icono('alert', 16),
    h('span', null, 'Modo demostración · datos de ejemplo guardados solo en este navegador'),
    h('button', { type: 'button', class: 'btn sm', onclick: async () => {
      if (await confirmar('Se borrarán los cambios que hiciste y volverán los datos de ejemplo.', { si: 'Restablecer', peligro: true, titulo: 'Restablecer demostración' })) { await S.api.restablecerDemo(); await recargar(); pintarVista(); toast('Datos de ejemplo restablecidos.'); }
    } }, 'Restablecer datos')) : null;
  raiz.append(h('div', { class: 'app' }, lado, velo,
    h('div', { class: 'principal' },
      h('div', { class: 'barra' }, h('button', { type: 'button', class: 'icon', 'aria-label': 'Abrir menú', 'aria-controls': 'lado', onclick: () => { lado.classList.add('abierto'); velo.hidden = false; } }, icono('menu', 22)),
        h('img', { src: 'escudo.png', alt: '' }), h('b', null, CONFIG.NOMBRE)),
      banner, h('main', null, zona))));
  pintarVista();
}

async function salir() { try { await S.api.logout(); } finally { S.perfil = null; S.d = {}; zona = null; pantallaAcceso(raiz, S.api, entrar); } }

async function entrar(perfil) {
  S.perfil = perfil;
  try { await recargar(); } catch (e) { mostrarError(mensajeError(e)); return; }
  if (perfil.debe_cambiar_password && S.modo !== 'demo') {
    pantallaNuevaPassword(raiz, S.api, { forzada: true, alTerminar: async () => { S.perfil = await S.api.perfilActual(); armarLayout(); } });
    return;
  }
  if (!location.hash || location.hash === '#') location.hash = '#/inicio';
  armarLayout();
}

function mostrarError(texto) {
  clear(raiz);
  raiz.append(h('main', { class: 'acceso' }, h('div', { class: 'acceso-caja' }, h('h1', null, 'No se pudo abrir el panel'), h('div', { class: 'alerta error' }, icono('alert', 18), h('span', null, texto)),
    h('button', { class: 'btn primary', onclick: () => location.reload() }, 'Reintentar'))));
}

window.addEventListener('hashchange', () => { document.querySelector('dialog[open]')?.close(); pintarVista(); });
window.addEventListener('esvert:rerender', pintarVista);

(async function arrancar() {
  try {
    S.modo = CONFIG.MODO;
    S.api = await cargarAdaptador();
    S.api.alCambiarSesion?.((ev) => {
      if (ev === 'salida' && S.perfil) { S.perfil = null; zona = null; pantallaAcceso(raiz, S.api, entrar); }
      if (ev === 'recuperacion') pantallaNuevaPassword(raiz, S.api, { forzada: false, alTerminar: async () => entrar(await S.api.perfilActual()) });
    });
    const perfil = await S.api.iniciar();
    if (S.api.enRecuperacion) { pantallaNuevaPassword(raiz, S.api, { forzada: false, alTerminar: async () => entrar(await S.api.perfilActual()) }); return; }
    if (perfil) await entrar(perfil); else pantallaAcceso(raiz, S.api, entrar);
  } catch (e) {
    console.error(e);
    if (S.api) pantallaAcceso(raiz, S.api, entrar); else mostrarError(mensajeError(e));
    toast(mensajeError(e), 'error');
  }
})();

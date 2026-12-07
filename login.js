import { h, clear } from './dom.js';
import { icono } from './icons.js';
import { formulario, toast, boton } from './ui.js';
import { CONFIG } from './config.js';
import { mensajeError } from './state.js';

const caja = (hijos) => h('main', { class: 'acceso' }, h('div', { class: 'acceso-caja' },
  h('div', { class: 'logos' }, h('img', { src: 'escudo.png', alt: 'Escudo del Colegio Esvert' }), h('img', { src: 'dept.png', alt: 'Departamento de Comunicación y Promoción', style: 'height:40px' })),
  ...hijos));

export function pantallaAcceso(raiz, api, alEntrar) {
  clear(raiz);
  const msg = h('p', { class: 'error-text', role: 'alert', hidden: true });
  const error = (e) => { msg.textContent = mensajeError(e); msg.hidden = false; };

  if (api.modo === 'demo') {
    const lista = h('div', { class: 'demo-lista' }, ...api.usuariosDemo().map((u) =>
      h('button', { type: 'button', onclick: async () => { try { alEntrar(await api.login({ demoId: u.id })); } catch (e) { error(e); } } },
        h('b', null, u.nombre), h('span', null, `${{ administrador: 'Administrador', edicion: 'Edición', consulta: 'Consulta' }[u.rol]} · ${u.cargo || 'Sin cargo'}${u.puede_aprobar ? ' · puede aprobar' : ''}`))));
    raiz.append(caja([
      h('div', null, h('h1', null, CONFIG.NOMBRE), h('p', { class: 'muted' }, CONFIG.INSTITUCION)),
      h('div', { class: 'alerta info' }, icono('alert', 18), h('span', null, 'Modo demostración: los datos son de ejemplo y se guardan solo en este navegador. Elige un usuario para probar los distintos permisos.')),
      lista, msg,
    ]));
    return;
  }

  const f = formulario([
    { k: 'correo', label: 'Correo electrónico', tipo: 'text', req: true, autocomplete: 'username', ancho: 'full' },
    { k: 'password', label: 'Contraseña', tipo: 'password', req: true, autocomplete: 'current-password', ancho: 'full' },
  ]);
  f.refs.correo.ctl.type = 'email';
  const entrar = async (ev) => {
    ev?.preventDefault(); msg.hidden = true;
    if (!f.validar()) return;
    const v = f.valores(); btn.disabled = true;
    try { alEntrar(await api.login(v)); } catch (e) { error(e); btn.disabled = false; }
  };
  const btn = h('button', { type: 'submit', class: 'btn primary' }, 'Entrar');
  const olvido = h('button', { type: 'button', class: 'btn ghost sm', onclick: () => pantallaRecuperar(raiz, api, alEntrar) }, '¿Olvidaste tu contraseña?');
  raiz.append(caja([
    h('div', null, h('h1', null, CONFIG.NOMBRE), h('p', { class: 'muted' }, 'Acceso solo para personal autorizado.')),
    h('form', { onsubmit: entrar, novalidate: true, style: 'display:flex;flex-direction:column;gap:14px' }, f.el, msg, btn, olvido),
    h('p', { class: 'small muted' }, 'Si aún no tienes cuenta, solicítala a la persona administradora.'),
  ]));
}

function pantallaRecuperar(raiz, api, alEntrar) {
  clear(raiz);
  const f = formulario([{ k: 'correo', label: 'Tu correo electrónico', tipo: 'text', req: true, ancho: 'full' }]);
  const msg = h('p', { class: 'error-text', hidden: true });
  const ok = h('div', { class: 'alerta info', hidden: true }, icono('check', 18), h('span', null, 'Si el correo está registrado, recibirás un mensaje con el enlace para crear una nueva contraseña. Revisa también la carpeta de spam.'));
  raiz.append(caja([
    h('div', null, h('h1', null, 'Recuperar contraseña'), h('p', { class: 'muted' }, 'Te enviaremos un enlace por correo.')),
    h('form', { novalidate: true, style: 'display:flex;flex-direction:column;gap:14px', onsubmit: async (ev) => {
      ev.preventDefault(); msg.hidden = true; if (!f.validar()) return;
      try { await api.recuperar(f.valores().correo); ok.hidden = false; } catch (e) { msg.textContent = mensajeError(e); msg.hidden = false; }
    } }, f.el, msg, ok, h('button', { type: 'submit', class: 'btn primary' }, 'Enviar enlace'),
    h('button', { type: 'button', class: 'btn ghost sm', onclick: () => pantallaAcceso(raiz, api, alEntrar) }, 'Volver')),
  ]));
}

export function pantallaNuevaPassword(raiz, api, { forzada, alTerminar }) {
  clear(raiz);
  const f = formulario([
    { k: 'p1', label: 'Nueva contraseña', tipo: 'password', req: true, autocomplete: 'new-password', ayuda: 'Mínimo 8 caracteres.', ancho: 'full', valida: (x) => (x && x.length < 8 ? 'Usa al menos 8 caracteres.' : '') },
    { k: 'p2', label: 'Repite la contraseña', tipo: 'password', req: true, autocomplete: 'new-password', ancho: 'full', valida: (x, v) => (x !== v.p1 ? 'Las contraseñas no coinciden.' : '') },
  ]);
  const msg = h('p', { class: 'error-text', hidden: true });
  raiz.append(caja([
    h('div', null, h('h1', null, forzada ? 'Crea tu contraseña' : 'Nueva contraseña'),
      h('p', { class: 'muted' }, forzada ? 'Entraste con una contraseña temporal. Para continuar, crea una contraseña propia.' : 'Escribe la contraseña nueva para tu cuenta.')),
    h('form', { novalidate: true, style: 'display:flex;flex-direction:column;gap:14px', onsubmit: async (ev) => {
      ev.preventDefault(); msg.hidden = true; if (!f.validar()) return;
      try { await api.cambiarPassword(f.valores().p1); toast('Contraseña actualizada.'); alTerminar(); } catch (e) { msg.textContent = mensajeError(e); msg.hidden = false; }
    } }, f.el, msg, h('button', { type: 'submit', class: 'btn primary' }, 'Guardar contraseña')),
  ]));
}

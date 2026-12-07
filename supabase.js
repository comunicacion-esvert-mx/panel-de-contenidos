// Adaptador real: Supabase (Postgres + Auth + reglas de seguridad en la base de datos).
import { CONFIG } from './config.js';

let sb = null;
let perfil = null;
let recuperacion = false;
let oyente = null;

const TRABAJO = ['solicitudes', 'proyectos', 'actividades', 'contenidos', 'eventos', 'resultados'];
const CATALOGOS = ['cargos', 'niveles', 'ejes', 'plataformas', 'tipos_contenido', 'tipos_actividad'];
const LLAVE_PK = { resultados: 'contenido_id', contenido_finanzas: 'contenido_id', proyecto_finanzas: 'proyecto_id', ajustes: 'clave' };

const chk = (r) => { if (r.error) throw r.error; return r.data; };

// PostgREST devuelve máximo 1000 filas por consulta: se pide por páginas.
async function listarTodo(tabla, orden) {
  const salida = []; const PAG = 1000;
  for (let desde = 0; ; desde += PAG) {
    let q = sb.from(tabla).select('*').range(desde, desde + PAG - 1);
    if (orden) q = q.order(orden);
    const filas = chk(await q);
    salida.push(...filas);
    if (filas.length < PAG) break;
  }
  return salida;
}

async function cargarPerfil() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { perfil = null; return null; }
  const { data, error } = await sb.from('perfiles').select('*').eq('id', session.user.id).maybeSingle();
  if (error || !data || !data.activo) {
    await sb.auth.signOut(); perfil = null;
    throw new Error(!data && !error ? 'Tu cuenta aún no tiene perfil. Pide al administrador que la configure.' : 'Tu cuenta está desactivada. Habla con el administrador.');
  }
  perfil = data; return data;
}

export const api = {
  modo: 'supabase',
  async iniciar() {
    if (!CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_ANON_KEY) throw new Error('Falta configurar SUPABASE_URL y SUPABASE_ANON_KEY en js/config.js');
    const { createClient } = await import(/* @vite-ignore */ CONFIG.SUPABASE_JS);
    sb = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    sb.auth.onAuthStateChange((evento) => {
      if (evento === 'PASSWORD_RECOVERY') { recuperacion = true; oyente?.('recuperacion'); }
      if (evento === 'SIGNED_OUT') { perfil = null; oyente?.('salida'); }
    });
    if (/type=recovery/.test(location.hash)) recuperacion = true;
    await sb.auth.getSession();                 // espera a que se procese el enlace del correo
    if (/access_token|type=recovery|error_description/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search + '#/');
    if (recuperacion) return null;
    return cargarPerfil();
  },
  get enRecuperacion() { return recuperacion; },
  alCambiarSesion(fn) { oyente = fn; },
  async perfilActual() { return perfil; },

  async login({ correo, password }) {
    const { error } = await sb.auth.signInWithPassword({ email: correo.trim(), password });
    if (error) throw new Error(/invalid login/i.test(error.message) ? 'Correo o contraseña incorrectos.' : error.message);
    return cargarPerfil();
  },
  async logout() { perfil = null; await sb.auth.signOut(); },
  async recuperar(correo) {
    const url = location.origin + location.pathname;
    const { error } = await sb.auth.resetPasswordForEmail(correo.trim(), { redirectTo: url });
    if (error) throw error;
  },
  async cambiarPassword(nueva) {
    const { error } = await sb.auth.updateUser({ password: nueva });
    if (error) throw error;
    if (!recuperacion) chk(await sb.rpc('password_cambiada'));
    else { try { chk(await sb.rpc('password_cambiada')); } catch { /* aún sin perfil cargado */ } }
    recuperacion = false;
    await cargarPerfil();
  },

  async cargarTodo() {
    const costos = ['administrador', 'consulta'].includes(perfil?.rol);
    const tablas = [...CATALOGOS, 'perfiles', ...TRABAJO, 'revisiones', 'ajustes', ...(costos ? ['contenido_finanzas', 'proyecto_finanzas', 'informes'] : [])];
    const pares = await Promise.all(tablas.map(async (t) => [t, await listarTodo(t, CATALOGOS.includes(t) ? 'orden' : null)]));
    const d = Object.fromEntries(pares);
    if (!costos) { d.contenido_finanzas = []; d.proyecto_finanzas = []; d.informes = []; }
    return d;
  },

  async guardar(tabla, datos, id) {
    const pk = LLAVE_PK[tabla];
    if (pk) {                                     // tablas con llave propia: crear o reemplazar
      const llave = id ?? datos[pk];
      return chk(await sb.from(tabla).upsert({ ...datos, [pk]: llave }, { onConflict: pk }).select().single());
    }
    if (id) {
      const { creado_en, creado_por, ...resto } = datos;
      const r = chk(await sb.from(tabla).update(resto).eq('id', id).select());
      if (!r.length) throw new Error('No tienes permiso para modificar este registro o ya no existe.');
      return r[0];
    }
    return chk(await sb.from(tabla).insert(datos).select().single());
  },
  async borrar(tabla, id) {
    const pk = LLAVE_PK[tabla] || 'id';
    const r = chk(await sb.from(tabla).delete().eq(pk, id).select());
    if (!r.length) throw new Error('No tienes permiso para eliminar este registro o ya no existe.');
  },
  async decidir(id, decision, comentario) {
    return chk(await sb.rpc('decidir_revision', { p_contenido: id, p_decision: decision, p_comentario: comentario || null }));
  },
  async reabrir(id, motivo) { return chk(await sb.rpc('reabrir_contenido', { p_contenido: id, p_motivo: motivo || null })); },
  async guardarInforme({ titulo, filtros, snapshot, observaciones }) {
    return chk(await sb.rpc('guardar_informe', { p_titulo: titulo, p_filtros: filtros, p_snapshot: snapshot, p_observaciones: observaciones || null }));
  },
  async historial(tabla, id) {
    const tablas = tabla === 'contenidos' ? ['contenidos', 'resultados', 'contenido_finanzas'] : [tabla];
    return chk(await sb.from('historial').select('*').in('tabla', tablas).eq('registro_id', String(id)).order('creado_en', { ascending: false }).limit(200));
  },

  async _funcion(cuerpo) {
    const { data, error } = await sb.functions.invoke('admin-usuarios', { body: cuerpo });
    if (error) {
      let msg = error.message;
      try { const j = await error.context?.json?.(); if (j?.error) msg = j.error; } catch { /* sin detalle */ }
      throw new Error(msg);
    }
    if (data?.error) throw new Error(data.error);
    return data;
  },
  usuarioCrear(d) { return this._funcion({ accion: 'crear', ...d }); },
  usuarioRestablecer(id) { return this._funcion({ accion: 'restablecer', id }); },
  usuarioEstado(id, activo) { return this._funcion({ accion: 'estado', id, activo }); },

  async exportar() {
    const d = await this.cargarTodo();
    d.historial = chk(await sb.from('historial').select('*').order('id').limit(5000));
    return d;
  },
};

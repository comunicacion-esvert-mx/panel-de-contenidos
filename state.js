// Estado global de la página y permisos (la base de datos vuelve a verificarlos).
export const S = { perfil: null, d: {}, api: null, modo: 'demo' };

export const perm = {
  get admin() { return S.perfil?.rol === 'administrador'; },
  get editar() { return ['administrador', 'edicion'].includes(S.perfil?.rol); },
  // Edición tiene los mismos permisos de trabajo que el administrador (eliminar, reabrir, montos).
  get total() { return ['administrador', 'edicion'].includes(S.perfil?.rol); },
  get costos() { return ['administrador', 'edicion', 'consulta'].includes(S.perfil?.rol); },
  get informes() { return ['administrador', 'consulta'].includes(S.perfil?.rol); },
  get aprobar() { return !!S.perfil?.puede_aprobar; },
};

export async function recargar() { S.d = await S.api.cargarTodo(); }
export const rerender = () => window.dispatchEvent(new Event('esvert:rerender'));

export const tabla = (n) => S.d[n] || [];
export const porId = (n, id) => (id ? tabla(n).find((x) => x.id === id) : null);
export const nombre = (n, id) => porId(n, id)?.nombre ?? '';
export const catalogo = (n, incluirId) => tabla(n)
  .filter((x) => x.activo || x.id === incluirId)
  .sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre, 'es'));
export const opcionesCat = (n, incluirId) => catalogo(n, incluirId).map((x) => ({ v: x.id, t: x.nombre + (x.activo ? '' : ' (inactivo)') }));
export const responsables = () => [...new Map([...tabla('contenidos'), ...tabla('proyectos'), ...tabla('actividades')].map((x) => (x.responsable || '').trim()).filter(Boolean).map((n) => [n.toLowerCase(), n])).values()].sort((a, b) => a.localeCompare(b, 'es'));
export const usuariosActivos = () => tabla('perfiles').filter((p) => p.activo);
export const cargoDe = (perfil) => nombre('cargos', perfil?.cargo_id);
export const ajuste = (clave, def) => tabla('ajustes').find((a) => a.clave === clave)?.valor ?? def;

// Mensajes entendibles para errores de la base de datos
export function mensajeError(e) {
  const m = String(e?.message || e || 'Error desconocido');
  if (/row-level security|permission denied|42501/i.test(m)) return 'No tienes permiso para realizar esta acción.';
  if (/duplicate key|unique/i.test(m)) return 'Ya existe un registro con ese nombre.';
  if (/Failed to fetch|NetworkError|fetch failed/i.test(m)) return 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';
  if (/JWT expired|invalid.*token/i.test(m)) return 'Tu sesión caducó. Vuelve a iniciar sesión.';
  return m;
}

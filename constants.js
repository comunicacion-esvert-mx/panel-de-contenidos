// Estados y etiquetas. Cada estado lleva color + icono + texto (nunca solo color).
export const ESTADOS_CONTENIDO = {
  nuevo:            { t: 'Nuevo',               i: 'circleplus', c: 'e-nuevo' },
  listo_revision:   { t: 'Listo para revisión', i: 'eye',        c: 'e-revision' },
  requiere_cambios: { t: 'Requiere cambios',    i: 'pencil',     c: 'e-cambios' },
  aprobado:         { t: 'Aprobado',            i: 'check',      c: 'e-aprobado' },
  programado:       { t: 'Programado',          i: 'clock',      c: 'e-programado' },
  publicado:        { t: 'Publicado',           i: 'send',       c: 'e-publicado' },
  pausado:          { t: 'Pausado',             i: 'pause',      c: 'e-pausado' },
  cancelado:        { t: 'Cancelado',           i: 'x',          c: 'e-cancelado' },
};
export const ESTADOS_PROYECTO = {
  planeacion:   { t: 'En planeación', i: 'list',  c: 'e-nuevo' },
  en_ejecucion: { t: 'En ejecución',  i: 'send',  c: 'e-programado' },
  pausado:      { t: 'Pausado',       i: 'pause', c: 'e-pausado' },
  concluido:    { t: 'Concluido',     i: 'check', c: 'e-publicado' },
  cancelado:    { t: 'Cancelado',     i: 'x',     c: 'e-cancelado' },
};
export const ESTADOS_SOLICITUD = {
  recibida:    { t: 'Recibida',    i: 'circleplus', c: 'e-nuevo' },
  en_analisis: { t: 'En análisis', i: 'eye',        c: 'e-revision' },
  aceptada:    { t: 'Aceptada',    i: 'check',      c: 'e-aprobado' },
  pospuesta:   { t: 'Pospuesta',   i: 'pause',      c: 'e-pausado' },
  rechazada:   { t: 'Rechazada',   i: 'x',          c: 'e-cancelado' },
};
export const ESTADOS_ACTIVIDAD = {
  por_hacer:  { t: 'Por hacer',  i: 'circleplus', c: 'e-nuevo' },
  en_proceso: { t: 'En proceso', i: 'clock',      c: 'e-programado' },
  listo:      { t: 'Listo',      i: 'check',      c: 'e-publicado' },
  cancelada:  { t: 'Cancelada',  i: 'x',          c: 'e-cancelado' },
};
export const PRIORIDADES = {
  alta:  { t: 'Alta',  i: 'up',  c: 'p-alta' },
  media: { t: 'Media', i: 'mid', c: 'p-media' },
  baja:  { t: 'Baja',  i: 'down', c: 'p-baja' },
};
export const ROLES = {
  administrador: { t: 'Administrador', d: 'Todo: trabajo diario, usuarios, catálogos, ajustes, respaldo e informes.' },
  edicion:       { t: 'Edición',       d: 'Igual que el administrador en el trabajo diario (crea, edita, elimina, reabre, ve y captura montos). No crea usuarios, ni cambia catálogos, ajustes o respaldo, ni genera informes.' },
  consulta:      { t: 'Consulta',      d: 'Solo lectura. Ve los montos de dinero y genera informes.' },
};
export const FORMATOS = { digital: 'Solo digital', impreso: 'Solo impreso', ambos: 'Digital e impreso' };
export const PAGOS = { pagado: 'Pagado', pendiente: 'Pendiente', sin_costo: 'Sin costo' };
export const IMPRESION_LUGAR = { proveedor: 'Proveedor externo', escuela: 'En la escuela' };

// Ejes: solo icono + nombre (sin color propio, para no competir con los estados)
export const ICONO_EJE = {
  'Vida académica': 'book', 'Comunidad y convivencia': 'people', 'Innovación educativa': 'bulb',
  'Identidad institucional': 'shield', 'Logros y experiencias': 'award', 'Promoción educativa': 'mega',
};
export const EJE_PROMOCION = 'Promoción educativa';

export const NAV = [
  { r: 'inicio', t: 'Inicio', i: 'home' },
  { r: 'contenidos', t: 'Contenidos', i: 'file' },
  { r: 'proyectos', t: 'Proyectos', i: 'folder' },
  { r: 'solicitudes', t: 'Solicitudes', i: 'list' },
  { r: 'calendario', t: 'Calendario', i: 'calendar' },
  { r: 'informes', t: 'Informes', i: 'chart', soloInformes: true },
  { r: 'admin', t: 'Administración', i: 'settings', soloAdmin: true },
];
export const ESTRELLAS_DEFAULT = { 2: 1, 3: 3, 4: 6, 5: 10 };

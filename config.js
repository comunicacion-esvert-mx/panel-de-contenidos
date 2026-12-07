// ============================================================================
// CONFIGURACIÓN DEL PANEL
// Mientras MODO sea 'demo', la página funciona con datos de ejemplo guardados
// solo en tu navegador (sirve para probarla). Para usarla de verdad:
//   1) crea tu proyecto en Supabase (ver README.md),
//   2) pega abajo la URL y la llave "anon public",
//   3) cambia MODO a 'supabase'.
// La llave "anon public" es pública por diseño: la seguridad la dan las reglas
// de la base de datos. NUNCA pegues aquí la llave "service_role".
// ============================================================================
export const CONFIG = {
  MODO: 'demo',                       // 'demo' | 'supabase'
  SUPABASE_URL: '',                   // https://xxxxxxxx.supabase.co
  SUPABASE_ANON_KEY: '',              // llave "anon public"
  SUPABASE_JS: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.6/+esm',
  NOMBRE: 'Panel de Contenidos',
  INSTITUCION: 'Colegio Esvert',
};

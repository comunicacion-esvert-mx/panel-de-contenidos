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
  MODO: 'supabase',                       // 'demo' | 'supabase'
  SUPABASE_URL: 'https://nxrkjjjzpzywsolffnbn.supabase.co',                   // https://xxxxxxxx.supabase.co
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im54cmtqamp6cHp5d3NvbGZmbmJuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY2MjE0MDEsImV4cCI6MjExMjE5NzQwMX0.3pf0N9jPTVTc6DJ78cTHJhhLvOJ6od4-9HPNyArjahM',              // llave "anon public"
  SUPABASE_JS: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.6/+esm',
  NOMBRE: 'Panel de Contenidos',
  INSTITUCION: 'Colegio Esvert',
};

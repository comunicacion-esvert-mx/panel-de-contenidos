import { CONFIG } from './config.js';
export async function cargarAdaptador() {
  const m = await import(CONFIG.MODO === 'supabase' ? './supabase.js' : './demo.js');
  return m.api;
}

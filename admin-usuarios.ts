// Función de Supabase (Edge Function) para que el ADMINISTRADOR dé de alta y
// gestione usuarios desde la página, sin exponer la llave de servicio.
//
// Acciones (campo "accion" del cuerpo JSON):
//   crear        { nombre, correo, cargo_id, rol, puede_aprobar }
//   restablecer  { id }                  → genera una contraseña temporal nueva
//   estado       { id, activo }          → activa o desactiva a un usuario
//
// Solo responde si quien llama es un administrador activo.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.6";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

// Contraseña temporal de 14 caracteres, sin símbolos ambiguos (0/O, 1/l/I)
function contrasenaTemporal(): string {
  const letras = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(14));
  return Array.from(bytes, (b) => letras[b % letras.length]).join("");
}

const ROLES = ["administrador", "edicion", "consulta"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);

  try {
    const url = Deno.env.get("https://nxrkjjjzpzywsolffnbn.supabase.co")!;
    const anon = Deno.env.get("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im54cmtqamp6cHp5d3NvbGZmbmJuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY2MjE0MDEsImV4cCI6MjExMjE5NzQwMX0.3pf0N9jPTVTc6DJ78cTHJhhLvOJ6od4-9HPNyArjahM")!;
    const service = Deno.env.get("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im54cmtqamp6cHp5d3NvbGZmbmJuIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5NjYyMTQwMSwiZXhwIjoyMTEyMTk3NDAxfQ.HAG8vj7rNlfH1GB9nWDU9zS6adTtqkl_aEU7poPEpFg")!;

    // 1) Quién llama: se valida su sesión
    const authHeader = req.headers.get("Authorization") ?? "";
    const comoUsuario = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
    const { data: { user } } = await comoUsuario.auth.getUser();
    if (!user) return json({ error: "No has iniciado sesión." }, 401);

    // 2) Debe ser administrador activo
    const admin = createClient(url, service, { auth: { persistSession: false } });
    const { data: perfil } = await admin.from("perfiles").select("rol, activo").eq("id", user.id).single();
    if (!perfil || perfil.rol !== "administrador" || !perfil.activo) {
      return json({ error: "Solo el administrador puede gestionar usuarios." }, 403);
    }

    const cuerpo = await req.json();

    // ----- Crear usuario -----------------------------------------------------
    if (cuerpo.accion === "crear") {
      const nombre = String(cuerpo.nombre ?? "").trim();
      const correo = String(cuerpo.correo ?? "").trim().toLowerCase();
      const rol = String(cuerpo.rol ?? "");
      if (!nombre || !correo.includes("@")) return json({ error: "Escribe nombre y un correo válido." }, 400);
      if (!ROLES.includes(rol)) return json({ error: "Rol no válido." }, 400);

      const password = contrasenaTemporal();
      const { data: creado, error: errAuth } = await admin.auth.admin.createUser({
        email: correo, password, email_confirm: true, user_metadata: { nombre },
      });
      if (errAuth || !creado.user) {
        const ya = (errAuth?.message ?? "").toLowerCase().includes("already");
        return json({ error: ya ? "Ya existe un usuario con ese correo." : (errAuth?.message ?? "No se pudo crear el usuario.") }, 400);
      }

      const { error: errPerfil } = await admin.from("perfiles").insert({
        id: creado.user.id, nombre, correo, rol,
        cargo_id: cuerpo.cargo_id || null,
        puede_aprobar: !!cuerpo.puede_aprobar,
        activo: true, debe_cambiar_password: true,
      });
      if (errPerfil) {
        await admin.auth.admin.deleteUser(creado.user.id); // no dejar cuentas a medias
        return json({ error: "No se pudo guardar el perfil: " + errPerfil.message }, 400);
      }
      return json({ ok: true, id: creado.user.id, password_temporal: password });
    }

    // ----- Restablecer contraseña --------------------------------------------
    if (cuerpo.accion === "restablecer") {
      const password = contrasenaTemporal();
      const { error } = await admin.auth.admin.updateUserById(String(cuerpo.id), { password });
      if (error) return json({ error: error.message }, 400);
      await admin.from("perfiles").update({ debe_cambiar_password: true }).eq("id", cuerpo.id);
      return json({ ok: true, password_temporal: password });
    }

    // ----- Activar / desactivar ----------------------------------------------
    if (cuerpo.accion === "estado") {
      const activo = !!cuerpo.activo;
      if (!activo && cuerpo.id === user.id) {
        return json({ error: "No puedes desactivarte a ti mismo." }, 400);
      }
      const { error: errPerfil } = await admin.from("perfiles").update({ activo }).eq("id", cuerpo.id);
      if (errPerfil) return json({ error: errPerfil.message }, 400); // p. ej. último administrador
      await admin.auth.admin.updateUserById(String(cuerpo.id), { ban_duration: activo ? "none" : "876000h" });
      return json({ ok: true });
    }

    return json({ error: "Acción no reconocida." }, 400);
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});

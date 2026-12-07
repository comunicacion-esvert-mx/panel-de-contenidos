-- ============================================================================
-- PANEL DE CONTENIDOS · COLEGIO ESVERT
-- Esquema de base de datos, seguridad (RLS), reglas de aprobación e historial.
--
-- CÓMO USARLO: en Supabase abre "SQL Editor", pega TODO este archivo y pulsa
-- "Run". Se puede ejecutar más de una vez sin duplicar datos.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. CATÁLOGOS (los edita el administrador desde la página)
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['cargos','niveles','ejes','plataformas','tipos_contenido','tipos_actividad'] loop
    execute format(
      'create table if not exists public.%I (
         id uuid primary key default gen_random_uuid(),
         nombre text not null unique,
         activo boolean not null default true,
         orden int not null default 0
       )', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 2. USUARIOS (perfil ligado a la cuenta de acceso de Supabase Auth)
-- ---------------------------------------------------------------------------
create table if not exists public.perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null,
  correo text not null,
  cargo_id uuid references public.cargos(id) on delete set null,
  rol text not null default 'consulta' check (rol in ('administrador','edicion','consulta')),
  puede_aprobar boolean not null default false,
  activo boolean not null default true,
  debe_cambiar_password boolean not null default false,
  creado_en timestamptz not null default now()
);

-- Funciones de apoyo para las reglas de seguridad ----------------------------
create or replace function public.mi_rol() returns text
language sql stable security definer set search_path = public as $$
  select case when activo then rol end from public.perfiles where id = auth.uid()
$$;

create or replace function public.es_activo() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select activo from public.perfiles where id = auth.uid()), false)
$$;

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.mi_rol() = 'administrador', false)
$$;

create or replace function public.puede_editar() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.mi_rol() in ('administrador','edicion'), false)
$$;

-- Los montos de dinero los ven administrador, edición y consulta
create or replace function public.ve_costos() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.mi_rol() in ('administrador','edicion','consulta'), false)
$$;

-- Los informes los ven y generan administrador y consulta (edición no)
create or replace function public.ve_informes() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.mi_rol() in ('administrador','consulta'), false)
$$;

create or replace function public.puede_aprobar_ya() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select puede_aprobar and activo from public.perfiles where id = auth.uid()), false)
$$;

-- Nunca debe quedar la plataforma sin un administrador activo
create or replace function public.proteger_ultimo_admin() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.rol = 'administrador' and old.activo and (
       tg_op = 'DELETE' or new.rol <> 'administrador' or not new.activo) then
    if not exists (select 1 from public.perfiles
                    where rol = 'administrador' and activo and id <> old.id) then
      raise exception 'Debe existir al menos un administrador activo.';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;

drop trigger if exists trg_proteger_ultimo_admin on public.perfiles;
create trigger trg_proteger_ultimo_admin before update or delete on public.perfiles
  for each row execute function public.proteger_ultimo_admin();

-- ---------------------------------------------------------------------------
-- 3. SOLICITUDES → PROYECTOS → ACTIVIDADES
-- ---------------------------------------------------------------------------
create table if not exists public.solicitudes (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  solicitante text not null,
  cargo_solicitante text,
  nivel_id uuid references public.niveles(id) on delete set null,
  descripcion text,
  fecha_solicitud date not null default current_date,
  fecha_requerida date,
  prioridad text not null default 'media' check (prioridad in ('alta','media','baja')),
  estado text not null default 'recibida'
    check (estado in ('recibida','en_analisis','aceptada','pospuesta','rechazada')),
  notas text,
  creado_por uuid default auth.uid(),
  creado_en timestamptz not null default now()
);

create table if not exists public.proyectos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  solicitud_id uuid references public.solicitudes(id) on delete set null,
  eje_id uuid not null references public.ejes(id),
  eje_secundario_id uuid references public.ejes(id),
  nivel_id uuid references public.niveles(id) on delete set null,
  responsable text,
  objetivo text,
  inicio date,
  fin date,
  estado text not null default 'planeacion'
    check (estado in ('planeacion','en_ejecucion','pausado','concluido','cancelado')),
  -- Embudo de resultados (se usa en proyectos de Promoción educativa)
  embudo_alcance int check (embudo_alcance >= 0),
  embudo_solicitudes int check (embudo_solicitudes >= 0),
  embudo_visitas int check (embudo_visitas >= 0),
  embudo_inscripciones int check (embudo_inscripciones >= 0),
  creado_por uuid default auth.uid(),
  creado_en timestamptz not null default now(),
  check (eje_secundario_id is null or eje_secundario_id <> eje_id)
);

create table if not exists public.actividades (
  id uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references public.proyectos(id) on delete cascade,
  nombre text not null,
  descripcion text,
  tipo_id uuid references public.tipos_actividad(id) on delete set null,
  responsable text,
  fecha_limite date,
  estado text not null default 'por_hacer'
    check (estado in ('por_hacer','en_proceso','listo','cancelada')),
  creado_por uuid default auth.uid(),
  creado_en timestamptz not null default now()
);

create table if not exists public.eventos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  inicio timestamptz not null,
  fin timestamptz,
  lugar text,
  proyecto_id uuid references public.proyectos(id) on delete set null,
  nivel_id uuid references public.niveles(id) on delete set null,
  notas text,
  creado_por uuid default auth.uid(),
  creado_en timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 4. CONTENIDOS
-- ---------------------------------------------------------------------------
create table if not exists public.contenidos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  copy text,
  objetivo text,
  nivel_id uuid references public.niveles(id) on delete set null,
  proyecto_id uuid references public.proyectos(id) on delete set null,
  actividad_id uuid references public.actividades(id) on delete set null,
  tipo_id uuid references public.tipos_contenido(id) on delete set null,
  plataformas uuid[] not null default '{}',
  prioridad text not null default 'media' check (prioridad in ('alta','media','baja')),
  responsable text,
  elaboro text,
  link text,
  -- Formato: digital, impreso o ambos
  formato text not null default 'digital' check (formato in ('digital','impreso','ambos')),
  impresion_lugar text check (impresion_lugar in ('proveedor','escuela')),
  impresion_material text,
  impresion_cantidad int check (impresion_cantidad >= 0),
  impresion_proveedor text,
  impresion_quien_imprime text,
  impresion_fecha_envio date,
  impresion_fecha_entrega date,
  impresion_pago text check (impresion_pago in ('pagado','pendiente','sin_costo')),
  impresion_fecha_pago date,
  -- Publicidad pagada (el monto vive en contenido_finanzas)
  tiene_publicidad boolean not null default false,
  publicidad_plataforma text,
  publicidad_inicio date,
  publicidad_fin date,
  publicidad_autorizo text,
  publicidad_comprobante text,
  -- Estado y fechas
  estado text not null default 'nuevo' check (estado in
    ('nuevo','listo_revision','requiere_cambios','aprobado','programado','publicado','pausado','cancelado')),
  estado_previo text,
  programado_para timestamptz,
  publicado_en timestamptz,
  -- Aprobación única (solo se escribe con la función decidir_revision)
  aprobado_por uuid references public.perfiles(id) on delete set null,
  aprobado_cargo text,
  aprobado_en timestamptz,
  creado_por uuid default auth.uid(),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  check (estado <> 'programado' or programado_para is not null)
);
create index if not exists contenidos_estado_idx on public.contenidos(estado);
create index if not exists contenidos_proyecto_idx on public.contenidos(proyecto_id);

-- Resultados capturados a mano (uno por contenido)
create table if not exists public.resultados (
  contenido_id uuid primary key references public.contenidos(id) on delete cascade,
  reacciones int check (reacciones >= 0),
  comentarios int check (comentarios >= 0),
  compartidos int check (compartidos >= 0),
  alcance int check (alcance >= 0),
  notas text,
  capturado_por uuid default auth.uid(),
  actualizado_en timestamptz not null default now()
);

-- Dinero: tablas separadas para que solo las vean administrador y consulta
create table if not exists public.contenido_finanzas (
  contenido_id uuid primary key references public.contenidos(id) on delete cascade,
  publicidad_monto numeric(12,2) check (publicidad_monto >= 0),
  impresion_monto numeric(12,2) check (impresion_monto >= 0),
  actualizado_en timestamptz not null default now()
);

create table if not exists public.proyecto_finanzas (
  proyecto_id uuid primary key references public.proyectos(id) on delete cascade,
  presupuesto numeric(12,2) check (presupuesto >= 0),
  actualizado_en timestamptz not null default now()
);

-- Decisiones de revisión (aprobó o pidió cambios)
create table if not exists public.revisiones (
  id uuid primary key default gen_random_uuid(),
  contenido_id uuid not null references public.contenidos(id) on delete cascade,
  decision text not null check (decision in ('aprobado','cambios','reabierto')),
  comentario text,
  usuario_id uuid,
  usuario_nombre text,
  cargo text,
  creado_en timestamptz not null default now()
);
create index if not exists revisiones_contenido_idx on public.revisiones(contenido_id);

-- ---------------------------------------------------------------------------
-- 5. HISTORIAL (nadie puede modificarlo ni borrarlo)
-- ---------------------------------------------------------------------------
create table if not exists public.historial (
  id bigint generated always as identity primary key,
  tabla text not null,
  registro_id text not null,
  accion text not null check (accion in ('insert','update','delete')),
  cambios jsonb,
  usuario_id uuid,
  usuario_nombre text,
  cargo text,
  creado_en timestamptz not null default now()
);
create index if not exists historial_registro_idx on public.historial(tabla, registro_id);

create or replace function public.registrar_historial() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_key text := tg_argv[0];
  v_old jsonb; v_new jsonb; v_cambios jsonb; v_reg text; v_nombre text; v_cargo text;
begin
  select p.nombre, c.nombre into v_nombre, v_cargo
    from public.perfiles p left join public.cargos c on c.id = p.cargo_id
   where p.id = auth.uid();

  if tg_op = 'DELETE' then
    v_old := to_jsonb(old); v_reg := v_old ->> v_key; v_cambios := v_old;
  elsif tg_op = 'INSERT' then
    v_new := to_jsonb(new); v_reg := v_new ->> v_key; v_cambios := v_new;
  else
    v_old := to_jsonb(old); v_new := to_jsonb(new); v_reg := v_new ->> v_key;
    select coalesce(jsonb_object_agg(k, jsonb_build_object('antes', v_old -> k, 'despues', v_new -> k)), '{}'::jsonb)
      into v_cambios
      from jsonb_object_keys(v_new) as k
     where (v_new -> k) is distinct from (v_old -> k) and k <> 'actualizado_en';
    if v_cambios = '{}'::jsonb then return null; end if;
  end if;

  insert into public.historial(tabla, registro_id, accion, cambios, usuario_id, usuario_nombre, cargo)
  values (tg_table_name, v_reg, lower(tg_op), v_cambios, auth.uid(), v_nombre, v_cargo);
  return null;
end $$;

do $$
declare r record;
begin
  for r in select * from (values
      ('solicitudes','id'), ('proyectos','id'), ('actividades','id'), ('contenidos','id'),
      ('eventos','id'), ('resultados','contenido_id'), ('contenido_finanzas','contenido_id'),
      ('proyecto_finanzas','proyecto_id'), ('perfiles','id')) as x(tabla, llave) loop
    execute format('drop trigger if exists trg_historial on public.%I', r.tabla);
    execute format('create trigger trg_historial after insert or update or delete on public.%I
                    for each row execute function public.registrar_historial(%L)', r.tabla, r.llave);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 6. REGLAS DE LOS CONTENIDOS (las hace cumplir la base de datos)
--   · No puede estar Aprobado / Programado / Publicado sin una aprobación.
--   · La aprobación solo se registra con decidir_revision().
--   · Si cambian el copy, el link o las plataformas, la aprobación se reinicia
--     (excepto en contenidos ya publicados).
--   · Al pasar a Publicado se guarda el momento real si no se indicó.
-- ---------------------------------------------------------------------------
create or replace function public.contenidos_reglas() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_rpc boolean := coalesce(current_setting('app.via_rpc', true), '') = 'on';
begin
  if tg_op = 'INSERT' then
    if not v_rpc then
      new.aprobado_por := null; new.aprobado_cargo := null; new.aprobado_en := null;
      if new.estado not in ('nuevo','listo_revision') then
        raise exception 'Un contenido nuevo solo puede crearse como Nuevo o Listo para revisión.';
      end if;
    end if;
    new.actualizado_en := now();
    return new;
  end if;

  -- UPDATE ---------------------------------------------------------------
  if not v_rpc and old.aprobado_por is not null and old.estado <> 'publicado' and (
       new.copy is distinct from old.copy
    or new.link is distinct from old.link
    or new.plataformas is distinct from old.plataformas) then
    new.aprobado_por := null; new.aprobado_cargo := null; new.aprobado_en := null;
    if new.estado in ('aprobado','programado') then new.estado := 'listo_revision'; end if;
    if new.estado = 'pausado' and new.estado_previo in ('aprobado','programado') then
      new.estado_previo := 'listo_revision';
    end if;
  elsif not v_rpc and (
       new.aprobado_por is distinct from old.aprobado_por
    or new.aprobado_en is distinct from old.aprobado_en
    or new.aprobado_cargo is distinct from old.aprobado_cargo) then
    raise exception 'La aprobación solo puede registrarla una persona autorizada con el botón Aprobar.';
  end if;

  if new.estado is distinct from old.estado and new.estado = 'pausado' then
    new.estado_previo := old.estado;
  end if;

  if new.estado in ('aprobado','programado','publicado') and new.aprobado_por is null then
    raise exception 'Un contenido no puede estar en estado % sin aprobación.', new.estado;
  end if;

  if new.estado = 'publicado' and new.publicado_en is null then
    new.publicado_en := now();
  end if;

  new.actualizado_en := now();
  return new;
end $$;

drop trigger if exists trg_contenidos_reglas on public.contenidos;
create trigger trg_contenidos_reglas before insert or update on public.contenidos
  for each row execute function public.contenidos_reglas();

-- Aprobar o pedir cambios (cuenta la primera decisión) ------------------------
create or replace function public.decidir_revision(
  p_contenido uuid, p_decision text, p_comentario text default null)
returns public.contenidos
language plpgsql security definer set search_path = public as $$
declare
  v_perfil public.perfiles; v_cargo text; v_row public.contenidos;
begin
  select * into v_perfil from public.perfiles where id = auth.uid() and activo;
  if not found or not v_perfil.puede_aprobar then
    raise exception 'No tienes permiso para aprobar contenidos.';
  end if;
  if p_decision not in ('aprobado','cambios') then
    raise exception 'Decisión no válida.';
  end if;
  if p_decision = 'cambios' and coalesce(btrim(p_comentario), '') = '' then
    raise exception 'Escribe el motivo de los cambios solicitados.';
  end if;

  select nombre into v_cargo from public.cargos where id = v_perfil.cargo_id;

  select * into v_row from public.contenidos where id = p_contenido for update;
  if not found then raise exception 'Contenido no encontrado.'; end if;
  if v_row.estado <> 'listo_revision' then
    raise exception 'Este contenido ya no está pendiente de revisión (estado actual: %).', v_row.estado;
  end if;

  perform set_config('app.via_rpc', 'on', true);
  if p_decision = 'aprobado' then
    update public.contenidos
       set estado = 'aprobado', aprobado_por = v_perfil.id,
           aprobado_cargo = coalesce(v_cargo, 'Sin cargo'), aprobado_en = now()
     where id = p_contenido returning * into v_row;
  else
    update public.contenidos set estado = 'requiere_cambios'
     where id = p_contenido returning * into v_row;
  end if;
  perform set_config('app.via_rpc', 'off', true);

  insert into public.revisiones(contenido_id, decision, comentario, usuario_id, usuario_nombre, cargo)
  values (p_contenido, p_decision, nullif(btrim(coalesce(p_comentario,'')), ''),
          v_perfil.id, v_perfil.nombre, coalesce(v_cargo, 'Sin cargo'));
  return v_row;
end $$;

-- Reabrir un contenido (administrador y edición) -----------------------------------
create or replace function public.reabrir_contenido(p_contenido uuid, p_motivo text default null)
returns public.contenidos
language plpgsql security definer set search_path = public as $$
declare v_perfil public.perfiles; v_cargo text; v_row public.contenidos;
begin
  select * into v_perfil from public.perfiles where id = auth.uid() and activo and rol in ('administrador','edicion');
  if not found then raise exception 'No tienes permiso para reabrir un contenido.'; end if;
  select nombre into v_cargo from public.cargos where id = v_perfil.cargo_id;

  perform set_config('app.via_rpc', 'on', true);
  update public.contenidos
     set estado = 'listo_revision', estado_previo = null, programado_para = null,
         aprobado_por = null, aprobado_cargo = null, aprobado_en = null
   where id = p_contenido returning * into v_row;
  perform set_config('app.via_rpc', 'off', true);
  if not found then raise exception 'Contenido no encontrado.'; end if;

  insert into public.revisiones(contenido_id, decision, comentario, usuario_id, usuario_nombre, cargo)
  values (p_contenido, 'reabierto', nullif(btrim(coalesce(p_motivo,'')), ''),
          v_perfil.id, v_perfil.nombre, coalesce(v_cargo, 'Sin cargo'));
  return v_row;
end $$;

-- ---------------------------------------------------------------------------
-- 7. INFORMES FORMALES (congelados, con folio consecutivo por año)
-- ---------------------------------------------------------------------------
create table if not exists public.informes (
  id uuid primary key default gen_random_uuid(),
  folio text not null unique,
  titulo text not null,
  filtros jsonb not null default '{}',
  snapshot jsonb not null,
  observaciones text,
  generado_por uuid,
  generado_nombre text,
  generado_cargo text,
  creado_en timestamptz not null default now()
);

create table if not exists public.folio_contadores (
  anio int primary key,
  ultimo int not null default 0
);

create or replace function public.guardar_informe(
  p_titulo text, p_filtros jsonb, p_snapshot jsonb, p_observaciones text default null)
returns public.informes
language plpgsql security definer set search_path = public as $$
declare
  v_perfil public.perfiles; v_cargo text; v_anio int; v_n int; v_row public.informes;
begin
  select * into v_perfil from public.perfiles where id = auth.uid() and activo and rol = 'administrador';
  if not found then raise exception 'Solo el administrador puede guardar informes.'; end if;
  select nombre into v_cargo from public.cargos where id = v_perfil.cargo_id;

  v_anio := extract(year from (now() at time zone 'America/Mexico_City'))::int;
  insert into public.folio_contadores(anio, ultimo) values (v_anio, 1)
  on conflict (anio) do update set ultimo = public.folio_contadores.ultimo + 1
  returning ultimo into v_n;

  insert into public.informes(folio, titulo, filtros, snapshot, observaciones,
                              generado_por, generado_nombre, generado_cargo)
  values ('INF-' || v_anio || '-' || lpad(v_n::text, 3, '0'), p_titulo,
          coalesce(p_filtros, '{}'::jsonb), p_snapshot, p_observaciones,
          v_perfil.id, v_perfil.nombre, v_cargo)
  returning * into v_row;
  return v_row;
end $$;

-- ---------------------------------------------------------------------------
-- 8. AJUSTES Y UTILIDADES
-- ---------------------------------------------------------------------------
create table if not exists public.ajustes (
  clave text primary key,
  valor jsonb not null
);

-- Cada usuario marca que ya cambió su contraseña temporal
create or replace function public.password_cambiada() returns void
language sql security definer set search_path = public as $$
  update public.perfiles set debe_cambiar_password = false where id = auth.uid();
$$;

-- Consulta mínima para mantener el proyecto activo (la usa la tarea de GitHub)
create or replace function public.ping() returns text
language sql stable security definer set search_path = public as $$
  select 'ok:' || (select count(*) from public.cargos)::text
$$;

-- ---------------------------------------------------------------------------
-- 9. SEGURIDAD A NIVEL DE FILA (RLS)
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  -- Datos de trabajo: ven todos los activos; crean y editan administrador y edición;
  -- elimina administrador y edición.
  foreach t in array array['solicitudes','proyectos','actividades','contenidos','eventos','resultados'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t||'_ver', t);
    execute format('drop policy if exists %I on public.%I', t||'_crear', t);
    execute format('drop policy if exists %I on public.%I', t||'_editar', t);
    execute format('drop policy if exists %I on public.%I', t||'_borrar', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.es_activo())', t||'_ver', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.puede_editar())', t||'_crear', t);
    execute format('create policy %I on public.%I for update to authenticated using (public.puede_editar()) with check (public.puede_editar())', t||'_editar', t);
    execute format('create policy %I on public.%I for delete to authenticated using (public.puede_editar())', t||'_borrar', t);
  end loop;

  -- Catálogos, perfiles y ajustes: ven todos los activos; escribe solo el administrador.
  foreach t in array array['cargos','niveles','ejes','plataformas','tipos_contenido','tipos_actividad','perfiles','ajustes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t||'_ver', t);
    execute format('drop policy if exists %I on public.%I', t||'_admin', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.es_activo())', t||'_ver', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.es_admin()) with check (public.es_admin())', t||'_admin', t);
  end loop;

  -- Dinero: lo ven administrador, edición y consulta; lo escriben administrador y edición.
  foreach t in array array['contenido_finanzas','proyecto_finanzas'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t||'_ver', t);
    execute format('drop policy if exists %I on public.%I', t||'_admin', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.ve_costos())', t||'_ver', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.puede_editar()) with check (public.puede_editar())', t||'_admin', t);
  end loop;
end $$;

-- Revisiones: lectura para activos (se escriben solo con las funciones)
alter table public.revisiones enable row level security;
drop policy if exists revisiones_ver on public.revisiones;
create policy revisiones_ver on public.revisiones for select to authenticated using (public.es_activo());

-- Historial: lectura para activos, ocultando el historial de dinero a quien no ve montos
alter table public.historial enable row level security;
drop policy if exists historial_ver on public.historial;
create policy historial_ver on public.historial for select to authenticated using (
  public.es_activo() and (tabla not in ('contenido_finanzas','proyecto_finanzas') or public.ve_costos()));

-- Informes: los leen administrador y consulta (no edición); se crean solo con guardar_informe()
alter table public.informes enable row level security;
drop policy if exists informes_ver on public.informes;
create policy informes_ver on public.informes for select to authenticated using (public.ve_informes());

alter table public.folio_contadores enable row level security;  -- sin políticas: solo las funciones

-- Permisos de tabla: el público (anon) no toca nada; los usuarios entran por RLS
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke insert, update, delete on public.historial, public.revisiones, public.informes, public.folio_contadores from authenticated;
revoke all on public.folio_contadores from authenticated;
grant usage on all sequences in schema public to authenticated;

-- La función admin-usuarios usa el rol service_role. Si el proyecto se creó sin la casilla
-- "Grant API access to new tables automatically", este rol no recibe permisos por sí solo.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Funciones: solo usuarios con sesión (ping también lo usa la tarea de GitHub)
revoke execute on function public.decidir_revision(uuid, text, text) from public, anon;
revoke execute on function public.reabrir_contenido(uuid, text) from public, anon;
revoke execute on function public.guardar_informe(text, jsonb, jsonb, text) from public, anon;
revoke execute on function public.password_cambiada() from public, anon;
grant execute on function public.decidir_revision(uuid, text, text) to authenticated;
grant execute on function public.reabrir_contenido(uuid, text) to authenticated;
grant execute on function public.guardar_informe(text, jsonb, jsonb, text) to authenticated;
grant execute on function public.password_cambiada() to authenticated;
grant execute on function public.ping() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 10. DATOS INICIALES (sugerencias editables desde la página)
-- ---------------------------------------------------------------------------
insert into public.ejes(nombre, orden) values
  ('Vida académica', 1), ('Comunidad y convivencia', 2), ('Innovación educativa', 3),
  ('Identidad institucional', 4), ('Logros y experiencias', 5), ('Promoción educativa', 6)
on conflict (nombre) do nothing;

insert into public.niveles(nombre, orden) values
  ('Preescolar', 1), ('Primaria', 2), ('Secundaria', 3),
  ('Institucional', 4), ('Comunicación', 5), ('Promoción', 6)
on conflict (nombre) do nothing;

insert into public.cargos(nombre, orden) values
  ('Dirección General', 1), ('Dirección Académica', 2),
  ('Coordinación del Departamento', 3)
on conflict (nombre) do nothing;

insert into public.plataformas(nombre, orden) values
  ('Facebook', 1), ('Instagram', 2), ('YouTube', 3), ('TikTok', 4), ('WhatsApp', 5), ('Sitio web', 6)
on conflict (nombre) do nothing;

insert into public.tipos_contenido(nombre, orden) values
  ('Publicación', 1), ('Historia', 2), ('Video', 3), ('Cartel', 4), ('Folleto', 5),
  ('Comunicado', 6), ('Infografía', 7), ('Invitación', 8), ('Presentación', 9), ('Otro', 10)
on conflict (nombre) do nothing;

insert into public.tipos_actividad(nombre, orden) values
  ('Redacción', 1), ('Diseño', 2), ('Foto o video', 3), ('Impresión', 4),
  ('Evento', 5), ('Publicación', 6), ('Otro', 7)
on conflict (nombre) do nothing;

-- Rangos del índice de interacción (% = reacciones+comentarios+compartidos ÷ alcance).
-- Es una sugerencia: el administrador puede cambiarla en Administración → Ajustes.
insert into public.ajustes(clave, valor) values
  ('estrellas', '{"2": 1, "3": 3, "4": 6, "5": 10}'),
  ('institucion', '"Colegio Esvert"')
on conflict (clave) do nothing;

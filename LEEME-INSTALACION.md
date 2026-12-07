# Panel de Contenidos · Colegio Esvert — instalación desde cero

Todos los archivos van **sueltos** (sin carpetas) en la raíz del repositorio.
Funciona desde el celular: en GitHub usa *Add file → Upload files*.

## Qué es cada archivo
- `index.html`, `index.js`, `*.js`, `styles.css`, imágenes y tipografía: la página. **No se editan** (salvo `config.js`).
- `config.js`: el único que se edita (llaves de Supabase).
- `schema.sql`: base de datos, permisos y reglas (se pega en Supabase).
- `admin-usuarios.ts`: función para que el administrador cree usuarios (se pega en Supabase).
- `mantener-activo.yml`: tarea diaria para que Supabase no se pause (opcional, ver paso 8).

## Roles
| Rol | Puede |
|---|---|
| Administrador | Todo: usuarios, catálogos, ajustes, respaldo, informes y el trabajo diario |
| Edición | Igual que el administrador en el trabajo diario (crea, edita, elimina, reabre, ve y captura montos). No crea usuarios ni cambia catálogos, ajustes o respaldo, ni genera informes |
| Consulta | Solo lectura; ve montos y genera informes |

"Puede aprobar" es una casilla aparte (Dirección General, Dirección Académica, etc.). Basta una aprobación.

## Pasos

### 1. Subir los archivos a GitHub
1. Crea un repositorio **público** nuevo.
2. *Add file → Upload files*: sube todos los archivos de esta carpeta **excepto** `LEEME-INSTALACION.md` y `mantener-activo.yml` (esos dos son opcionales). Sube a la rama `main`.
3. *Settings → Pages*: *Deploy from a branch*, rama `main`, carpeta `/ (root)`.
4. En unos minutos queda en `https://TU-USUARIO.github.io/NOMBRE-REPO/`. Ya funciona en **modo demostración** (datos de ejemplo, solo en tu navegador).

### 2. Crear el proyecto en Supabase
1. supabase.com → *New project* (plan Free). Guarda la contraseña de la base de datos.
2. *SQL Editor → New query*: pega **todo** `schema.sql` y pulsa *Run*.
3. *Project Settings → API*: copia la **Project URL** y la llave **anon public**. (Nunca uses la *service_role* en la página.)

### 3. Crear tu cuenta de administrador
1. *Authentication → Users → Add user → Create new user*: tu correo y contraseña; marca *Auto Confirm User*. Copia el **UID**.
2. En *SQL Editor* (consulta nueva) ejecuta, cambiando los datos:
```sql
insert into public.perfiles (id, nombre, correo, rol, puede_aprobar, cargo_id)
values ('PEGA-AQUI-EL-UID', 'Tu nombre', 'tu@correo.com', 'administrador', true,
        (select id from public.cargos where nombre = 'Coordinación del Departamento'));
```
Las demás cuentas se crean desde la página (Administración → Usuarios).

### 4. Publicar la función que crea usuarios
*Edge Functions → Deploy a new function (Via Editor)*: nombre exacto `admin-usuarios`; pega todo el contenido de `admin-usuarios.ts` y publica (*Deploy*). Deja las demás opciones como vienen.

### 5. Conectar la página
En GitHub abre `config.js` → lápiz (editar) y cambia:
```js
MODO: 'supabase',
SUPABASE_URL: 'https://TU-REF.supabase.co',
SUPABASE_ANON_KEY: 'tu llave anon public',
```
Guarda (*Commit changes*). Espera unos minutos y recarga la página.

### 6. Correo de recuperación de contraseña
Supabase → *Authentication → URL Configuration*: pon como *Site URL* la dirección de tu página de GitHub Pages y agrégala en *Redirect URLs*.

### 7. Primer ingreso
Entra con tu correo y contraseña. Cambia los catálogos (niveles, ejes, plataformas, cargos) en Administración → Catálogos y crea las cuentas del equipo.

### 8. Evitar que Supabase se pause (opcional)
1. GitHub → *Settings → Secrets and variables → Actions → New repository secret*: crea `SUPABASE_URL` y `SUPABASE_ANON_KEY` con los mismos valores del paso 5.
2. *Add file → Create new file*; en el nombre escribe `.github/workflows/mantener-activo.yml` (las diagonales crean las carpetas), pega el contenido de `mantener-activo.yml` y *Commit*.
3. Pestaña *Actions → Mantener Supabase activo → Run workflow* para probarla.

## Seguridad y límites
- Repositorio público: se ve el código, no los datos. Los datos solo se leen con sesión y las reglas de la base de datos deciden qué ve cada rol.
- Los montos de dinero están en tablas aparte (Administrador, Edición y Consulta los ven).
- El responsable se escribe a mano y se puede filtrar por él en Contenidos.
- Haz respaldos con regularidad: Administración → Respaldo.
- No se suben archivos; se guardan enlaces (Drive, OneDrive, etc.).

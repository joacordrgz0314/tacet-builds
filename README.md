# Tacet Builds

[Visitar la web pública](https://tacet-builds.vercel.app/) · [Repositorio en GitHub](https://github.com/joacordrgz0314/tacet-builds)

`React` · `Vite` · `JavaScript` · `Supabase` · `PostgreSQL` · `Vercel`

Tacet Builds reúne catálogos de Wuthering Waves y recomendaciones de equipo en español. La web cruza los datos de Encore con builds editoriales para consultar rápidamente qué armas, ecos y compañeros usar. Un editor privado permite revisar el contenido antes de publicarlo sin redesplegar la aplicación. El proyecto personal busca facilitar la consulta de builds en español y practicar el ciclo completo de un producto web, desde integrar datos del juego hasta editar y publicar contenido.

## Funcionalidades implementadas

- Inicio con lanzamientos, banners y muestras de combate. Catálogos con búsqueda y filtros.
- Fichas de personajes y armas con guías, materiales, estadísticas, ecos y variantes de equipos según la ficha.
- Editor de builds y banners con vista previa, validación de referencias y control de revisiones. Las funciones del servidor verifican la sesión y la cuenta propietaria antes de permitir escrituras.
- Respaldo local de builds y recuperación acotada de lecturas públicas. El editor puede conservar el acceso al borrador cuando el catálogo de personajes se degrada.

## Capturas locales

**Inicio** · Búsqueda de builds y banner de lanzamiento con su crédito.

![Inicio de Tacet Builds con el banner de Lily y las builds recientes](docs/portafolio/inicio.png)

**Personajes** · Catálogo con búsqueda y filtros por elemento y arma.

![Catálogo de personajes con búsqueda, filtros y retratos](docs/portafolio/personajes.png)

**Ficha pública de Lily** · Página completa de la pestaña Guía, con estadísticas, mecánicas y habilidades.

![Ficha pública de Lily en la pestaña Guía, desde la cabecera hasta el pie](docs/portafolio/ficha-lily.png)

**Editor** · Vista previa de ecos y estadísticas con sesión simulada.

![Vista previa del editor con la selección de ecos y estadísticas de Lily](docs/portafolio/editor.png)

**CMS en modo edición** · Formulario de Equipos con vista previa fijada y sesión simulada.

![Editor de Equipos de Lily con el formulario y la vista previa fijada](docs/portafolio/editor-equipos.png)

## Arquitectura

React 18 y Vite 5 sirven dos entradas, la SPA pública y el editor. Encore aporta el catálogo del juego. Las funciones de Vercel validan y coordinan las escrituras. Supabase aporta Auth, PostgreSQL y Storage.

```mermaid
flowchart LR
  Web["SPA pública"]
  Editor["Editor privado"]
  Encore["Encore"]
  Functions["Vercel Functions"]
  Auth["Supabase Auth"]
  DB["Supabase PostgreSQL"]
  Storage["Supabase Storage"]
  Web -->|Catálogo del juego| Encore
  Editor -->|Referencias del catálogo| Encore
  Web -->|RPC de lectura pública| DB
  Web -->|Lectura de imágenes| Storage
  Editor -->|Inicio de sesión| Auth
  Editor -->|Sesión, cambios y revisión| Functions
  Functions -->|Verificación de sesión| Auth
  Functions -->|RPC privadas| DB
  Functions -->|Subida de banners| Storage
```

El editor muestra el borrador en vista previa y envía su revisión al publicar. Las RPC privadas controlan conflictos de revisión y actualizan el contenido que la web consulta mediante las RPC públicas. Las migraciones están en [supabase/migrations](supabase/migrations).

## Desarrollo local

Entorno comprobado con Node.js 24.22.1 y pnpm 12.21.0.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm test
```

La SPA usa el respaldo de builds al arrancar sin Supabase. Para completar el catálogo y mostrar el arte del juego necesita acceso a Encore. Para probar el editor con sesión y publicaciones simuladas, ejecuta `pnpm dev:editor` y abre `http://127.0.0.1:5174/editor.html`. Usa `editor@example.invalid` y `tacet-demo`. El simulador mantiene sus cambios en memoria y puede consultar Encore.

`pnpm build` genera ambas entradas en `dist/`. `pnpm preview` sirve la compilación local. La configuración de producción de Vercel añade las funciones de `api/` y resuelve `/editor`. Supabase requiere un proyecto autorizado con las migraciones aplicadas, el bucket configurado y la cuenta propietaria habilitada.

| Ámbito | Variables | Ejemplos |
| --- | --- | --- |
| Cliente Vite | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | `https://proyecto-ejemplo.supabase.co`, `clave-publicable-de-ejemplo` |
| Servidor Vercel | `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | URL y clave publicable del entorno correspondiente |
| Solo servidor | `SUPABASE_SECRET_KEY`, `TACET_EDITOR_OWNER_ID` | Clave privilegiada y UUID de la cuenta autorizada del mismo entorno |

Configura las variables de Vite en un `.env.local` en la raíz o en el entorno de compilación. Configura las variables del servidor por entorno en Vercel. El prefijo `VITE_` expone valores al navegador y se reserva para la configuración publicable. Usa configuraciones y credenciales separadas para desarrollo autorizado, Preview y producción.

## Estado y verificación

| Alcance | Estado |
| --- | --- |
| Candidato local | `0.26.20`. La copia aislada pasó la instalación con lockfile congelado y las 44 pruebas. El flujo de CI está implementado. Su instalación y su comando de pruebas se verificaron localmente. Queda pendiente su primera ejecución en GitHub. |
| Rendimiento local | En Armas, escritorio a 1440 × 900 y caché fría, la mediana pasó de 81 a 45 solicitudes gráficas de Encore y de 2.346 a 1.618 kB frente a `0.26.10`, dentro del mismo corte de 2,5 s. Mediciones de laboratorio. |
| Despliegue | El último registro de producción, del 9 de diciembre de 2026, identifica la revisión `5eaa244`. El candidato local queda pendiente de validación en Preview. |
| Fase 8 | Validar Auth, RPC, publicación real, inventario y consumo de Storage en un entorno autorizado. Revisar la caducidad del catálogo con el editor abierto, el foco de «Volver arriba» durante la carga y el emblema con la base del despliegue. |

## Créditos

Proyecto de aficionados, no oficial y no comercial. Las builds se elaboran recopilando y contrastando distintas fuentes de la comunidad, junto con el criterio editorial del autor del proyecto. Wuthering Waves y sus recursos gráficos pertenecen a Kuro Games. Los datos y las imágenes del juego se consultan a través de Encore. Los vídeos conservan la atribución de sus canales en YouTube y los banners personalizados muestran los créditos registrados en la aplicación.

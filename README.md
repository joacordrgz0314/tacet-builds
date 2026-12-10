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

React 18 y Vite 5 sirven dos entradas, la SPA pública y el editor. Encore aporta el catálogo del juego. Las funciones de Vercel validan las lecturas privadas y autorizan las escrituras en Production. Un único proyecto de Supabase aporta Auth, PostgreSQL y Storage.

```mermaid
flowchart LR
  Web["SPA pública"]
  Preview["Editor en Preview protegido"]
  Editor["Editor en Production"]
  Encore["Encore"]
  Proxy["Funciones de Preview"]
  Functions["Funciones de Production"]
  Auth["Supabase Auth"]
  DB["Supabase PostgreSQL"]
  Storage["Supabase Storage"]
  Web -->|Catálogo del juego| Encore
  Editor -->|Referencias del catálogo| Encore
  Preview -->|Referencias del catálogo| Encore
  Web -->|RPC de lectura pública| DB
  Web -->|Lectura de imágenes| Storage
  Editor -->|Inicio de sesión| Auth
  Preview -->|Inicio de sesión| Auth
  Preview -->|Lecturas privadas| Proxy
  Proxy -->|GET de fichas y banners| Functions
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

`pnpm build` genera ambas entradas en `dist/`. `pnpm preview` sirve la compilación local. En Vercel, `/editor` carga el editor y `api/` contiene sus funciones. El proyecto definitivo de Supabase requiere las migraciones aplicadas, el bucket configurado y la cuenta propietaria habilitada.

## Entornos del editor

| Entorno | Flujo |
| --- | --- |
| Local | `pnpm dev:editor` simula sesión, lecturas y publicación de builds y banners. Los cambios quedan en memoria. |
| Preview | Vercel Authentication protege el despliegue. El editor inicia sesión en el Supabase definitivo y reenvía a Production los dos `GET` autenticados de fichas y banners. Permite editar y previsualizar borradores en memoria. Las funciones rechazan las escrituras. |
| Production | La cuenta propietaria puede leer y publicar. Las funciones habilitan las escrituras cuando `VERCEL_ENV` indica `production`. |

| Ámbito en Vercel | Variables |
| --- | --- |
| Cliente de Preview protegido y Production | `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` del mismo proyecto definitivo. |
| Funciones de Production | `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` y `TACET_EDITOR_OWNER_ID`. Las cuatro se reservan a Production. |
| Runtime de Vercel | `VERCEL_ENV` identifica el entorno en el servidor y controla el acceso a las escrituras. |

El prefijo `VITE_` expone valores al navegador y se reserva para la configuración publicable. Configura Preview solo en la rama autorizada y protegida que contenga el bloqueo de publicación. El reenvío usa el dominio canónico de Production. El flujo operativo se detalla en las [reglas de entornos del editor](docs/REGLAS-PROYECTO.md#entornos-del-editor-alojado).

## Estado y verificación

| Alcance | Estado |
| --- | --- |
| Candidato local | `0.26.22`. Pasaron 51 pruebas, incluidas las del bloqueo de escrituras desde Preview. El PR #8 ejecutó 44 pruebas con el workflow anterior. Queda pendiente ejecutar el CI actualizado en GitHub. |
| Rendimiento local | En Armas, escritorio a 1440 × 900 y caché fría, la mediana pasó de 81 a 45 solicitudes gráficas de Encore y de 2.346 a 1.618 kB frente a `0.26.10`, dentro del mismo corte de 2,5 s. Mediciones de laboratorio. |
| Despliegue | El último registro de producción, del 9 de diciembre de 2026, identifica la revisión `5eaa244`. El candidato local queda pendiente de validación en Preview. |
| Fase 8 | Verificar el Preview protegido con una sesión real y las dos lecturas privadas. Quedan pendientes la publicación real autorizada, el inventario y consumo de Storage y la revisión en Preview del foco de «Volver arriba» y del emblema. |

## Créditos

Proyecto de aficionados, no oficial y no comercial. Las builds se elaboran recopilando y contrastando distintas fuentes de la comunidad, junto con el criterio editorial del autor del proyecto. Wuthering Waves y sus recursos gráficos pertenecen a Kuro Games. Los datos y las imágenes del juego se consultan a través de Encore. Los vídeos conservan la atribución de sus canales en YouTube y los banners personalizados muestran los créditos registrados en la aplicación.

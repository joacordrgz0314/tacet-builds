# Editor privado de builds con Supabase

- Fecha y versión. 2026-11-30. `0.24.3` → `0.25.0`, funcionalidad nueva.
- Pedido. Implementar la fase aprobada de Builds. En la fase de Inicio, el propietario seleccionará un archivo de su PC y podrá previsualizarlo antes de publicarlo. El enlace de procedencia será un dato de referencia.
- Archivos. La migración en `supabase/migrations/` prepara las fichas, los metadatos y los permisos. `supabase/import-builds.mjs` importa las 61 fichas y `_armaPersonal` sin sobrescribir contenido existente. `api/build-editor.js` comprueba la cuenta y la revisión y reaprovecha la validación del editor. `src/editor/`, `vite.config.js` y `vercel.json` habilitan `/editor`. El catálogo público usa `src/build-catalog.js` para revalidar sin bloquear Encore. El editor de Vite sigue guardando al archivo local.
- Verificación. JSX con esbuild, sintaxis de scripts y `git diff --check`. Con respuestas simuladas se comprobó el acceso de propietario, rechazo de otras cuentas, conflictos, guardado sin cambios, importación de 61 fichas y conservación de metadatos. Chrome a 1440 × 900 con Encore en vivo y Supabase simulado mostró el inicio de sesión, abrió el formulario y actualizó la ficha pública con una fecha distinta a la del JSON. Se detuvo el servidor temporal.
- Pendiente. Aplicar y comprobar la migración en Supabase real, verificar sus permisos con las claves correspondientes y publicar en una vista previa de Vercel. También quedan pendientes el cierre de rendimiento en producción y la fase de banners.

## Activación en pruebas

1. Crear un proyecto gratuito de pruebas en Supabase, habilitar acceso por correo y contraseña, desactivar el registro público y crear la cuenta de propietario. Copiar el UUID de esa cuenta.
2. Ejecutar `supabase/migrations/202611300001_builds.sql` en el editor SQL del proyecto de pruebas. En una `.env` ignorada por Git, configurar `SUPABASE_URL` y `SUPABASE_SECRET_KEY` de ese proyecto. Desde la raíz, ejecutar `node --env-file=.env supabase/import-builds.mjs`. Verificar 61 fichas en la primera importación.
3. Configurar estas variables en Vercel Preview, todas del proyecto de pruebas. En producción se usarán los valores del proyecto de producción una vez verificado el flujo.

| Variable | Uso |
| --- | --- |
| `VITE_SUPABASE_URL` | URL del proyecto para lectura y autenticación en el navegador |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Clave publicable para el navegador |
| `SUPABASE_URL` | La misma URL para la función de publicación |
| `SUPABASE_PUBLISHABLE_KEY` | Clave publicable para validar la sesión |
| `SUPABASE_SECRET_KEY` | Clave secreta solo del servidor |
| `TACET_EDITOR_OWNER_ID` | UUID de la cuenta con permiso de publicar |

4. Abrir `/editor` en el despliegue de prueba. Publicar un cambio de una ficha, recargar la ficha pública e Inicio y verificar también rechazo de un visitante, rechazo de una revisión desactualizada y conservación de las secciones no editadas.
5. Para leer el catálogo de producción en `pnpm dev`, usar solo las variables `VITE_` del proyecto de producción. La sesión del editor vivo se mantiene en memoria de la pestaña. Una recarga del editor requiere volver a iniciar sesión.

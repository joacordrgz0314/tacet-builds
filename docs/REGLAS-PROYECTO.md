# Proyecto y datos

## 1. Identidad del proyecto

Nombre: WuWa Builds (wuwa-builds)
Tipo: Web personal sobre Wuthering Waves.
Objetivo: Catálogo de personajes (Resonadores), sus builds y materiales.

Los datos se consumen en vivo desde la API Encore. No se copian ni se almacenan datasets en el repositorio.

El nombre del proyecto es provisional.

Alcance funcional
Inicio: grilla de tarjetas con arte de cuerpo completo, nombre, elemento y tipo de arma. Filtros por elemento y arma. Fondo temático de Wuthering Waves (espacio o paisaje del mundo).
Página de personaje: guía, sets de ecos recomendados, mejores armas, mejores equipos, materiales de ascensión, talentos y materiales de su arma personal.
Arma personal: únicamente los personajes de 5 estrellas tienen esta sección. Los personajes de 4 estrellas y Rover (cualquier elemento) no muestran materiales de arma personal.

## 5. Fases e hitos del proyecto

Las fases son propuestas y pueden ajustarse con el usuario.

Base del proyecto y cliente API: reconocimiento de endpoints y formatos de datos.
Inicio: grilla de tarjetas, filtros y fondo temático.
Página de personaje: guía, ecos, armas y equipos.
Materiales: ascensión, talentos y arma personal.
Pulido: revisión responsive y acabados visuales.
### Avisos de hitos

Al terminar una fase o una parte importante, el asistente avisa explícitamente:

Hito completado: <qué>. Buen momento para generar un resumen y continuar en un chat nuevo.

También recomienda cambiar de chat cuando sea conveniente:

Conversaciones demasiado largas.
Muchas imágenes o páginas pesadas en el contexto.
Cierre de una tanda de trabajo.

No esperes a que el usuario lo solicite.

Ofrece generar un resumen de traspaso, pero solo lo generes cuando el usuario lo pida.

El resumen debe incluir:

Estado actual.
Decisiones tomadas.
Archivos clave.
Formato de los datos de la API.
Pendientes.

## 6. Stack y estructura

Stack propuesto, pendiente de confirmación durante la fase 0.

React 18.
Vite 5.
JavaScript (no TypeScript).
ESM.
Sin backend propio.
### Estructura propuesta

```text
src/
├── main.jsx
├── App.jsx
├── api.js
├── components/
└── styles.css
```

Responsabilidades:

main.jsx: monta <App /> dentro de StrictMode.
App.jsx: rutas de inicio y personaje.
api.js: único cliente de la API Encore y responsable de los mapeos de datos.
components/: tarjetas, filtros, secciones de guía y materiales.
styles.css: todos los estilos.

La estructura definitiva se confirma con el usuario.

### Convenciones de código
Componentes funcionales con hooks.
Sin punto y coma.
Comillas simples.
Indentación de 2 espacios.
Coma final en listas multilínea.
Comentarios y textos de interfaz en español.
Comentarios breves que expliquen el porqué de una decisión.

No agregues dependencias npm sin aprobación.

### Comandos

Utiliza siempre pnpm, nunca npm.

```bash
pnpm install
pnpm dev
pnpm test
pnpm build
pnpm preview
```

`pnpm test` ejecuta las pruebas existentes. El linter sigue pospuesto. Las ampliaciones requieren aprobación.

### Editor completo simulado

Usa el simulador local para desarrollar el editor y probar la publicación de forma aislada.

Ejecuta `pnpm dev:editor` y abre `http://127.0.0.1:5174/editor.html`. Entra con el correo ficticio `editor@example.invalid` y la contraseña `tacet-demo`.

Las publicaciones de Builds e Inicio, incluidos los WebP cargados, se guardan en memoria. Al recargar, vuelve a iniciar sesión para consultar lo publicado. Detener el servidor reinicia los datos. El catálogo de partida se lee de `src/data/builds.json` y Encore sigue proporcionando los recursos del juego. La autenticación, las lecturas y las publicaciones usan el servidor local.

`pnpm dev` conserva el editor habitual de Builds en `/editor.html`.

### Entornos del editor alojado

Supabase Production es el único proyecto alojado. En Preview protegido, la cuenta propietaria inicia sesión en ese proyecto y puede leer fichas y banners, editar borradores y abrir su vista previa. Los borradores quedan en memoria. Production es el único entorno alojado que puede publicar.

- Conserva Vercel Authentication con Standard Protection. Aplica `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` del proyecto definitivo solo al Preview protegido de la rama autorizada que contenga el bloqueo. Usa esas mismas variables de cliente en Production.
- Reserva `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` y `TACET_EDITOR_OWNER_ID` para las funciones de Production. En Preview, las funciones leen `VERCEL_ENV` en runtime y reenvían exclusivamente los `GET` autenticados de fichas y banners a `https://tacet-builds.vercel.app`. El origen y las rutas son fijos. Conserva la denegación por defecto, la ausencia de caché y el rechazo de redirecciones sin registrar el token.
- Antes de habilitar el editor en un nuevo Preview, confirma la protección de acceso y `VERCEL_ENV` en runtime, el SHA desplegado, ambos `GET` con la sesión propietaria y el `405` de cada `PUT` directo antes de cualquier llamada a RPC o Storage. Prueba las publicaciones simuladas en local y reserva las publicaciones reales para Production con autorización expresa.

### Vista previa de banners de Inicio

La vista previa del editor reproduce las dimensiones y proporciones del banner público en las resoluciones compatibles. El encuadre, el zoom, la posición en ambos ejes, el volteo y la representación del texto, las etiquetas y los créditos deben coincidir con la portada.

Los ajustes visuales pueden mejorar la agrupación, el orden y el acabado de los controles. Mantén el espacio que necesita el banner y coloca los controles fuera de su ancho cuando ubicarlos al lado reduzca la imagen.

Antes de cerrar un cambio de banners, compara la vista previa con Inicio usando la misma imagen y configuración en `pnpm dev:editor`. Revisa a 1440 × 900 y 390 × 844 con imágenes horizontales y verticales, y comprueba el tamaño, el recorte y las capas de texto.

## 7. Datos y API Encore

### 7.1. Integración

Toda la integración con Encore debe vivir en api.js.

Si cambia el formato de la API, los ajustes se realizan ahí y únicamente ahí, salvo que exista una decisión aprobada que indique lo contrario.

Los datos se solicitan en vivo. No se guardan datasets en el repositorio.

Se permite caché en memoria durante la sesión para evitar peticiones repetidas.

Cualquier otro almacenamiento requiere aprobación.

### 7.2. Almacenamiento local

Si se utiliza localStorage:

Todas las claves deben llevar el prefijo wuwa-builds:.
Todo acceso debe estar dentro de try/catch.
La aplicación debe seguir funcionando si el almacenamiento está bloqueado.
### 7.3. Estados y errores

Todas las vistas deben gestionar:

Estado de carga.
Estado de error.
Ausencia de datos.

La aplicación no debe romperse si Encore falla.

### 7.4. Imágenes y endpoints

Las imágenes deben enlazarse desde las fuentes indicadas por la API.

Antes de proponer una imagen o un endpoint, comprueba que exista.

No inventes rutas, identificadores ni recursos.

### 7.5. Inspección de respuestas

Al investigar la API:

Utiliza un personaje como muestra.
Inspecciona únicamente los campos necesarios.
Comprueba la estructura real de las respuestas.
Evita imprimir listas completas en el chat.
Documenta en el handoff la forma de los datos descubierta.

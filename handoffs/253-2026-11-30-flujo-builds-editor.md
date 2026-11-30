# Flujo de Builds en el editor

- Fecha y versión. 2026-11-30. Se conserva `0.25.0` como iteración del editor en Preview.
- Pedido y decisión. Usar todo el ancho, simplificar la creación de builds, mostrar la cuenta activa y añadir el icono de Tacet Builds a la pestaña.
- Archivos. `editor.html` incorpora los favicon existentes. `src/editor/main.jsx` reorganiza las secciones, muestra la identidad de Supabase, añade resúmenes de armas y dúos y deja la vista previa bajo demanda. `src/editor/editor.css` adapta el panel, las cuadrículas y la vista previa fijada.
- Verificación. esbuild y `git diff --check`. Chrome a 1440 × 900, 1920 × 1080 y 390 × 844 con Encore en vivo y Supabase simulado. Selección de Lily con teclado, cambio de set, vista previa fijada, publicación simulada, inicio desde cero de Suoming y envío de una build con un set nuevo. Se comprobó el ancho disponible, la identidad de la cuenta y respuesta HTTP 200 del favicon. Se detuvo el servidor temporal.
- Pendiente. Publicar esta iteración en un nuevo Preview de Vercel y revisarla con la cuenta real. La prueba previa de Lily con Supabase real correspondió al diseño anterior.

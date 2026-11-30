# Caché de banners al navegar

- Fecha y versión. 2026-11-30. Se conserva `0.26.0` como iteración de Inicio en Preview.
- Pedido y decisión. Al volver desde Personajes, mostrar la última lista de banners desde memoria y revalidarla en segundo plano. F5 inicia una lectura nueva.
- Archivos. `src/home-banners.js` comparte el resultado y la petición pendiente entre montajes de Inicio. Conserva el último resultado válido si falla una revalidación y acepta una lista vacía como contenido publicado. Se actualizó el índice.
- Verificación. Sintaxis con Node y `git diff --check`. Chrome a 1440 × 900 con Encore en vivo y Supabase simulado confirmó carga inicial, regreso inmediato a Inicio, una sola petición durante navegaciones rápidas, actualización en segundo plano, conservación ante un HTTP 503, lista vacía y lectura tras F5. Se cerró el servidor temporal.
- Pendiente. Probar el ajuste en un nuevo Preview de Vercel.

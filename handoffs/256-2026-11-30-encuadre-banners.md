# Encuadre manual de banners

- Fecha y versión. 2026-11-30. Se conserva `0.26.0` como iteración de Inicio en Preview.
- Pedido y decisión. Mostrar una imagen nueva o reemplazada completa y permitir elegir el recorte con zoom y posición. Los banners anteriores conservan su encuadre hasta pulsar «Usar imagen completa». Restablecer vuelve a 100 % y centrado.
- Archivos. `FramedBanner.jsx`, `HomePage.jsx` y `styles.css` comparten el encuadre entre editor y portada. `HomeBannerEditor.jsx` y `editor.css` incorporan los controles y desactivan los ejes sin recorrido. `api/home-banners.js` acepta y valida el zoom opcional en el JSON existente.
- Verificación. esbuild, sintaxis y `git diff --check`. Prueba de API simulada comprobó compatibilidad con el encuadre anterior, valor inicial y límites. Chrome a 1440 × 900 y 390 × 844 con Encore en vivo y Supabase simulado comprobó imágenes verticales y horizontales completas, zoom, desplazamiento horizontal, restablecimiento y recuperación del ajuste al recargar Inicio. Se detuvo el servidor temporal.
- Pendiente. Revisar esta iteración en un nuevo Preview con Supabase real. La base de datos no requiere otra migración.

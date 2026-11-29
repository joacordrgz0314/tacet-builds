# Enlace externo discreto en las muestras de combate

- Fecha y versión. 2026-11-29, `0.22.2` → `0.22.3`. Parche visual del enlace a YouTube.
- Pedido y decisión. Sustituir el logo rojo por una flecha de enlace externo en gris. «Abrir en YouTube» aparece al pasar el mouse o con foco visible. El enlace conserva su área de 44 × 40 px y el destino en una pestaña nueva.
- Archivos. `src/components/HomePage.jsx` actualiza el enlace. `src/styles.css` define el icono y su etiqueta. Se actualizaron `package.json` y el índice de handoffs.
- Verificación. esbuild para JSX y CSS. Chrome a 1440 × 900 y 390 × 844 comprobó el encaje junto al nombre y la X, el pie de 46 px y la etiqueta con foco visible simulado, con el reproductor abierto y cerrado. La prueba móvil usó movimiento reducido. Se cerraron Chrome y Vite. La huella de `src/data/builds.json` se mantuvo intacta.
- Pendiente. Revisión del usuario y despliegue a su cargo.

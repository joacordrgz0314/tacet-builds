# Build destacada y primeros pasos en Inicio

- Fecha y versión. 2026-11-29. Se conserva `0.23.0` como iteración de Inicio.
- Pedido y decisión. Añadir un bloque con dos contenidos nuevos entre las builds recientes y las muestras. Zani abre la selección de builds destacadas y «Primeros pasos» ofrece apartados desplegables de Armas, Ecos y Equipos. El buscador abre Inicio en una franja compacta. Personajes y Armas quedan en el pie.
- Archivos. `src/components/HomePage.jsx` incorpora el bloque y simplifica la apertura. `src/App.jsx` integra los accesos al pie de Inicio. `src/styles.css` compone el bloque en dos columnas en escritorio y una en móvil. Se actualizó el índice.
- Verificación. esbuild y `git diff --check`. Chrome con Encore a 1440 × 900 y 390 × 844 comprobó el encaje, la apertura de los tres apartados con la tecla Espacio, los destinos de los enlaces y el buscador. Se cerraron Chrome y Vite. Las builds manuales conservan su huella.
- Pendiente. Revisión visual del usuario.

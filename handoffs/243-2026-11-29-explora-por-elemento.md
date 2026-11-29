# Explora por elemento al cierre de Inicio

- Fecha y versión. 2026-11-29, `0.23.0` → `0.24.0`. Versión menor por los accesos filtrados al catálogo.
- Pedido y decisión. Cerrar Inicio con seis accesos por elemento en el mismo marco de las otras secciones. Se reutilizan los nombres e iconos de Encore. Si falta un icono, se muestra el color del elemento.
- Archivos. `src/components/HomePage.jsx` y `src/styles.css` implementan la sección. `src/App.jsx` aplica el filtro de la URL y mantiene activa la carga de iconos después de montar el catálogo de datos. Se actualizaron `package.json` y el índice.
- Verificación. esbuild y `git diff --check`. Chrome con Encore comprobó los seis iconos desde una sesión nueva, los seis destinos a 1440 × 900 y 390 × 844, la recarga, Atrás, la limpieza de los otros filtros al entrar desde Inicio y el desmarcado. Se cerraron Chrome y Vite. Las builds manuales conservan su huella.
- Pendiente. Revisión visual del usuario y despliegue a su cargo.

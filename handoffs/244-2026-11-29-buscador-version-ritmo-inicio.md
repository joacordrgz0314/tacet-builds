# Buscador desplegable, versión del juego y ritmo de Inicio

- Fecha y versión. 2026-11-29, `0.24.0` → `0.24.1`. Parche de la interacción y el diseño de Inicio.
- Pedido y decisión. Mostrar los resultados del buscador en un desplegable sin mover el carrusel. La etiqueta a la derecha consulta `GameVer` de Release en Encore, se guarda en memoria durante la sesión y se omite ante un fallo. El retrato se integra en el fondo de la build destacada y el cierre muestra emblemas de elemento ampliados sobre un fondo común.
- Archivos. `src/api.js` integra la consulta de la versión. `src/components/HomePage.jsx` incorpora el desplegable y adapta los bloques. `src/styles.css` ajusta la composición. Se actualizaron `package.json` y el índice.
- Verificación. esbuild y `git diff --check`. Chrome comprobó la versión 3.8, la posición estable del carrusel, los estados del buscador, la navegación con flechas y Enter, el toque y el cierre con Escape o al pulsar fuera. Se verificó a 1440 × 900, 390 × 844 y 320 × 700. Al bloquear la petición de versión, el buscador siguió funcionando. Se cerraron Chrome y Vite. Las builds manuales conservan su huella.
- Pendiente. Revisión visual del usuario y despliegue a su cargo.

# Fundido cruzado en Últimos lanzamientos

- Fecha y versión. 2026-11-26. Se conserva `0.22.0` como iteración del carrusel.
- Pedido y decisión. Suavizar el cambio automático y manual. Las escenas se solapan durante un fundido de 750 ms. El texto entra desde la izquierda con un recorrido de 8 px. Se conserva el intervalo de cinco segundos.
- Archivos. `src/components/HomePage.jsx` mantiene montadas las escenas. `src/styles.css` aplica el fundido y el cambio inmediato con movimiento reducido. Se actualizó el índice de handoffs.
- Verificación. JSX y CSS validados con esbuild. Chrome a 1440 × 900 confirmó el solapamiento de opacidades y el cambio inmediato con movimiento reducido en una muestra aislada. `git diff --check` sin errores.
- Pendiente. Revisión visual con el arte real y los controles en Inicio.

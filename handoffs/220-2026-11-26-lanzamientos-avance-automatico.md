# Avance automático en Últimos lanzamientos

- Fecha y versión. 2026-11-26. Se conserva `0.22.0` como iteración del carrusel de Inicio.
- Pedido y decisión. Dejar los nombres como controles y avanzar cada cinco segundos de Lily a Suoming, de Suoming a Hsin y de Hsin a Lily. El orden se deriva de las fechas de estreno. El arte entra desde la derecha y el nombre, el elemento y el arma desde la izquierda, con un fundido suave.
- Archivos. `src/components/HomePage.jsx` agrega el temporizador y retira las flechas. `src/styles.css` ajusta las transiciones. Se actualizó el índice de handoffs.
- Verificación. JSX y CSS validados con esbuild. La simulación comprobó el orden, el intervalo, el regreso a Lily, la pestaña oculta y el movimiento reducido. `git diff --check` sin errores.
- Pendiente. Revisión visual en navegador a 1440 × 900 y con movimiento reducido.

# Botón Ver ficha en Últimos lanzamientos

- Fecha y versión. 2026-11-26. Se conserva `0.22.0` como iteración del carrusel de Inicio.
- Pedido y decisión. Usar un botón compacto con texto sobre un fondo oscuro translúcido y una flecha en un recuadro con el color del elemento. El borde y la flecha se realzan al pasar el mouse o al enfocar con teclado. Con movimiento reducido, la flecha conserva su posición.
- Archivos. `src/components/HomePage.jsx` incorpora la flecha decorativa. `src/styles.css` define el contraste, el foco y el movimiento. Se actualizó el índice de handoffs.
- Verificación. JSX y CSS validados con esbuild. `git diff --check` sin errores.
- Pendiente. Revisión visual sobre los tres fondos locales. Se rechazó el inicio de Vite para esta comprobación.

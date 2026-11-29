# Lanzamientos compactos con entrada desde la izquierda

- Fecha y versión. 2026-11-26. Se conserva `0.22.0` como iteración del carrusel.
- Pedido y decisión. Recuperar la altura compacta previa y hacer que el nombre, el elemento y el arma entren juntos desde la izquierda al cambiar de personaje.
- Archivos. `src/styles.css` restaura la altura mínima previa, ajusta el texto al panel compacto y anima su desplazamiento horizontal si se permite movimiento. Se actualizó el índice de handoffs.
- Verificación. CSS validado con esbuild y `git diff --check`.
- Pendiente. Revisión visual en navegador, incluido movimiento reducido.

# Avance de builds cada cinco segundos

- Fecha y versión. 2026-11-26. Se conserva `0.21.4` como iteración de Inicio.
- Pedido y decisión. Volver al avance de una tarjeta por vez, con un deslizamiento de 1,2 segundos que comienza cada cinco segundos. Se mantienen hasta siete builds, el bucle, la pausa y el movimiento reducido.
- Archivos. `src/components/HomePage.jsx` e índice de handoffs.
- Verificación. JSX validado con esbuild. La simulación confirmó el intervalo, el deslizamiento, el cierre del bucle y la detención fuera de vista. `git diff --check` sin errores.
- Pendiente. Revisión visual en navegador.

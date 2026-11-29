# Avance continuo de siete builds recientes

- Fecha y versión. 2026-11-26. Se conserva `0.21.4` como iteración de Inicio.
- Pedido y decisión. Mostrar hasta siete builds y avanzar de forma continua a 25 px/s, incluso en ventanas anchas. La animación funciona mientras la fila esté visible y la pestaña activa. Se mantienen la pausa y el desplazamiento manual con movimiento reducido.
- Archivos. `src/components/HomePage.jsx`, `src/styles.css` e índice de handoffs.
- Verificación. esbuild para JSX y CSS, simulación del avance, reinicio al completar la vuelta y detención fuera de vista, y `git diff --check`. Se confirmó la huella de `builds.json`.
- Pendiente. Revisión visual a 1440 × 900 y con movimiento reducido.

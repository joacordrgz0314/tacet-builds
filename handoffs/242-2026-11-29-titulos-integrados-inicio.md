# Títulos integrados en las secciones de Inicio

- Fecha y versión. 2026-11-29. Se conserva `0.23.0` como iteración de Inicio.
- Pedido y decisión. Integrar los títulos de builds recientes y muestras de combate en un fondo común con sus tarjetas. El borde se reserva para las tarjetas y el título se alinea con la primera.
- Archivos. `src/styles.css` e índice de handoffs.
- Verificación. esbuild y `git diff --check`. Chrome a 1440 × 900 y 390 × 844 comprobó que los títulos se alinean con la primera tarjeta, que las seis builds conservan su cuadrícula y que las muestras siguen desplazándose en móvil. Se cerraron Chrome y Vite. La huella de las builds manuales coincide con la anterior.
- Pendiente. Revisión visual del usuario antes de incorporar «Explora por elemento».

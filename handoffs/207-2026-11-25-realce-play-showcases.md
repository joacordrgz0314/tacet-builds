# Realce del botón de reproducción en los showcases

- Fecha y versión. 2026-11-25. Se conserva `0.21.0` como iteración de Inicio.
- Pedido y decisión. Quitar el borde celeste del recuadro para que la miniatura y el reproductor ocupen el ancho interior de la tarjeta. El realce se aplica al botón ▶ al pasar el mouse sobre la miniatura y también con foco de teclado. Se respeta el movimiento reducido.
- Archivos. `src/styles.css`, `docs/DEATH-NOTE-INICIO.md` e índice de handoffs.
- Verificación. esbuild y `git diff --check`. La regla conserva la proporción y la altura mínima del recuadro. El pie conserva su CSS y su estructura.
- Pendiente. Revisión visual en Chrome. Se rechazó la solicitud de ejecución.

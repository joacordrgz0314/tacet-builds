# Bucle suave de las builds recientes

- Fecha y versión. 2026-11-26. Se conserva `0.21.4` como iteración de la fila de Inicio.
- Pedido y decisión. La primera build vuelve a entrar por la derecha después de la última. Se conservan las seis builds y su orden. Cada avance dura 1,2 segundos, con unos seis segundos de reposo.
- Archivos. `src/components/HomePage.jsx` repite la secuencia cuando hay desbordamiento y excluye las copias de la navegación por Tab. Con movimiento reducido, la fila conserva el avance manual. Se actualizó el índice de handoffs.
- Verificación. JSX validado con esbuild y `git diff --check`. Se confirmó la huella de `builds.json`.
- Pendiente. Revisión visual en navegador del ritmo y del paso de la última tarjeta a la primera.

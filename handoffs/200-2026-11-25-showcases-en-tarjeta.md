# Reproducción de showcases dentro de la tarjeta

- Fecha y versión. 2026-11-25. Se conserva `0.21.0` como iteración de Inicio.
- Pedido y decisión. Mostrar un icono de reproducción sobre las miniaturas. El reproductor oficial de YouTube ocupa el mismo recuadro. Al cerrar o cambiar de video se restaura la miniatura anterior. El video activo ofrece «Abrir en YouTube».
- Archivos. `src/components/HomePage.jsx`, `src/styles.css`, `docs/DEATH-NOTE-INICIO.md` e índice de handoffs.
- Verificación. esbuild y `git diff --check`. Chrome reprodujo los tres showcases a 1440 × 900 y abrió el de Lily por toque emulado a 390 × 844. Se comprobó un solo reproductor activo, dimensiones estables, restauración del foco al cerrar y ausencia de desbordamiento horizontal a 844 × 390. Se detuvo Vite.
- Pendiente. Revisión del usuario.

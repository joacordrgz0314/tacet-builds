# Borde y pie compacto de las muestras de combate

- Fecha y versión. 2026-11-25. Se conserva `0.21.0` como iteración de Inicio.
- Pedido y decisión. Mostrar el borde fino únicamente al pasar el mouse sobre el recuadro del video. Recuperar el pie de 46 px y quitar la flecha de «Ver en YouTube». El enlace usa un realce de color propio, con transición cuando el usuario permite movimiento.
- Archivos. `src/components/HomePage.jsx`, `src/styles.css`, `docs/DEATH-NOTE-INICIO.md` e índice de handoffs.
- Verificación. esbuild y `git diff --check`. Chrome comprobó el borde sobre el recuadro, su estado al pasar por el nombre, el enlace y el cierre, el realce del enlace y el pie de 46 px con el reproductor abierto y cerrado a 1440 × 900 y 390 × 844. Se detuvo Vite.
- Pendiente. Revisión del usuario.

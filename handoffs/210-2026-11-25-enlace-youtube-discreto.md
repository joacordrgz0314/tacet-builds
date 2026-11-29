# Enlace de YouTube en las muestras de combate

- Fecha y versión. 2026-11-25, `0.21.1` → `0.21.2`. Parche visual.
- Pedido y decisión. Usar un icono rojo de YouTube junto al enlace «Ver en YouTube». El enlace queda disponible desde la miniatura, con fondo tenue al pasar el mouse y foco visible por teclado. El ▶ sigue siendo el control para reproducir en Inicio.
- Archivos. `src/components/HomePage.jsx`, `src/styles.css`, `package.json` e índice de handoffs.
- Verificación. esbuild y `git diff --check`. Chrome a 1440 × 900 y 390 × 844 comprobó el icono, el destino del enlace, el foco con Tab y el pie de 46 px con el reproductor abierto o cerrado. Se detuvo Vite.

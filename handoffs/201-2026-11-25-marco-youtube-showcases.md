# Marco y enlace de YouTube en las muestras de combate

- Fecha y versión. 2026-11-25. Se conserva `0.21.0` como iteración de Inicio.
- Pedido y decisión. Iluminar solo el recuadro del video al pasar el mouse sobre la tarjeta. El control sobre la miniatura reproduce dentro de Inicio. «Ver en YouTube ↗» abre el video oficial en otra pestaña. El nombre permanece visible durante la reproducción y el botón × cierra el video.
- Archivos. `src/components/HomePage.jsx`, `src/styles.css`, `docs/DEATH-NOTE-INICIO.md` e índice de handoffs.
- Verificación. esbuild y `git diff --check`. Chrome confirmó el realce limitado al recuadro, el destino de los tres enlaces, la reproducción en las tres tarjetas, el nombre y tamaño estables, y la restauración del foco al cerrar. Se comprobó la reproducción por toque a 390 × 844 y el encaje a 844 × 390. Se detuvo Vite.
- Pendiente. Revisión del usuario.

# Orden y desplazamiento de las builds recientes

- Fecha y versión. 2026-11-26, `0.21.3` → `0.21.4`. Parche independiente de Inicio.
- Pedido y decisión. Ocultar la barra horizontal de las builds, suavizar el avance automático y ordenar por fecha y hora de edición. La hora solo interviene en el orden de Inicio. El usuario actualizará Zani desde el editor.
- Archivos. `src/components/HomePage.jsx` ordena los empates y suaviza la animación. `src/styles.css` oculta la barra de la fila. `src/editor/local-server.js` guarda el instante en ISO junto a la fecha de Santiago al guardar un cambio. `package.json` registra la versión.
- Verificación. esbuild para JSX y CSS, sintaxis del servidor local, comparación por fecha y hora con copias en memoria de Zani y Ciaccona, y `git diff --check`. La huella de `builds.json` coincide antes y después.
- Pendientes. Revisión visual y guardado de Zani en el editor.

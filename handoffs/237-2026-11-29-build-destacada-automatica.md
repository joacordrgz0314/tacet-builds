# Selección automática de la build destacada

- Fecha y versión. 2026-11-29. Se conserva `0.23.0` como iteración de Inicio.
- Pedido y decisión. Destacar el lanzamiento más reciente que quede fuera del carrusel y tenga una build completa. La descripción se adapta a cualquier personaje.
- Archivos. `src/components/HomePage.jsx` comparte el orden de lanzamiento entre el carrusel y la build destacada. Se actualizó el índice.
- Verificación. esbuild y `git diff --check`. Chrome con Encore mostró a Jingran. Al simular su ficha en preparación en memoria, eligió la ficha siguiente, ID 1413. Se cerraron Chrome y Vite. Las builds manuales conservan su huella.
- Pendiente. Aprobación de la propuesta visual para «Primeros pasos».

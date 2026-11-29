# Selector compacto en Primeros pasos

- Fecha y versión. 2026-11-29. Se conserva `0.23.0` como iteración de Inicio.
- Pedido y decisión. Sustituir los desplegables por un selector de Armas, Ecos y Equipos. Se muestra un consejo a la vez y se reserva el espacio del más largo según el ancho disponible.
- Archivos. `src/components/HomePage.jsx` incorpora el selector y el anuncio del consejo al cambiar. `src/styles.css` define el estado activo y mantiene estable la altura. Se actualizó el índice.
- Verificación. esbuild y `git diff --check`. Chrome comprobó el cambio de consejo con teclado a 1440 × 900 y con toque a 390 × 844 y 320 × 700. La altura del bloque y la posición relativa del retrato se mantuvieron al cambiar entre los tres consejos. Se cerraron Chrome y Vite. La huella de las builds manuales coincide con la anterior.
- Pendiente. Revisión visual del usuario.

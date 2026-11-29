# Esquinas superiores del marco de video

- Fecha y versión. 2026-11-25. Se conserva `0.21.0` como iteración de Inicio.
- Pedido y decisión. Mantener rectas las esquinas inferiores del recuadro y conservar la línea inferior. El borde superior del marco usa un radio de 12 px y el contenido uno de 11 px para seguir la curva interior del borde de 1 px. Se recupera el radio original de la parte exterior inferior de la tarjeta.
- Archivos. `src/styles.css` e índice de handoffs.
- Verificación. Chrome a 1440 × 900 comprobó el contorno con la miniatura de Lily cargada y el video en reproducción. Se revisaron capturas ampliadas y se confirmó el tamaño estable al reproducir. A 390 × 844 se verificaron los radios y la línea inferior. Pasó `git diff --check` y se detuvo Vite.
- Pendiente. Revisión del usuario.

# Marco redondeado de las muestras de combate

- Fecha y versión. 2026-11-25. Se conserva `0.21.0` como iteración de Inicio.
- Pedido y decisión. Restaurar el realce debajo de la miniatura y redondear más las esquinas. El recuadro queda a 12 px y el borde exterior de la tarjeta a 13 px para acompañar su curva.
- Archivos. `src/styles.css` e índice de handoffs.
- Verificación. esbuild analizó el CSS y `git diff --check` pasó. La regla conserva el ancho, la altura mínima y la proporción del recuadro.
- Pendiente. Revisión visual en navegador.

# Flecha de YouTube más cerca del borde

- Fecha y versión. 2026-11-29. Se conserva `0.22.3` como iteración del enlace de YouTube.
- Pedido y decisión. Acercar la flecha 6 px al borde derecho de la tarjeta. El desplazamiento se aplica al dibujo dentro del área clicable de 44 × 40 px.
- Archivos. `src/styles.css` e índice de handoffs.
- Verificación. CSS validado con esbuild. Chrome comprobó el desplazamiento, el área clicable y la posición de la X a 1440 × 900 y 390 × 844, con el reproductor abierto y cerrado. La prueba móvil usó movimiento reducido. Se cerraron Chrome y Vite.
- Pendiente. Revisión del usuario.

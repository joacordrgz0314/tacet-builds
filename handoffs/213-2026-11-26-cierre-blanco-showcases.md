# Cierre blanco en las muestras de combate

- Fecha y versión. 2026-11-26, `0.21.2` → `0.21.3`. Parche visual independiente.
- Pedido y decisión. Mostrar una X blanca sin borde ni fondo. Se realza con un brillo blanco y crece un 15 % cuando se permite movimiento. Con movimiento reducido solo aparece el brillo.
- Archivos. `src/components/HomePage.jsx` incorpora el icono decorativo y conserva la etiqueta «Cerrar video» y el retorno de foco. `src/styles.css` define el icono de 16 px y el realce. `package.json` e índice de handoffs registran el cambio.
- Verificación. JSX y CSS validados con esbuild. `git diff --check` sin errores.
- Pendiente. El usuario revisará el resultado en el navegador.

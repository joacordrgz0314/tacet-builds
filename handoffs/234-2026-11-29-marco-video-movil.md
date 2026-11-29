# Marco de video compacto en móvil

- Fecha y versión. 2026-11-29, `0.22.3` → `0.22.4`. Parche visual de las muestras de combate en móvil.
- Pedido y decisión. Quitar el mínimo de 202 px del marco en pantallas de hasta 620 px para que la miniatura y el reproductor usen la proporción 16:9. El pie conserva sus 46 px.
- Archivos. `src/styles.css`, `package.json` e índice de handoffs.
- Verificación. CSS validado con esbuild. Chrome comprobó las dimensiones a 390 × 844, 320 × 700 y 1440 × 900, con el reproductor abierto y cerrado. Se cerraron Chrome y Vite. La huella de las builds manuales coincide con la anterior.
- Pendiente. Revisión del usuario en teléfono.

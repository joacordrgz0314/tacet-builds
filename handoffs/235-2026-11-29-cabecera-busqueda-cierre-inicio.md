# Cabecera con búsqueda y cierre de Inicio

- Fecha y versión. 2026-11-29, `0.22.4` → `0.23.0`. Versión menor por la búsqueda directa de personajes desde Inicio.
- Pedido y decisión. Darle a la portada una apertura con la marca, el emblema y el buscador. Tras las muestras de combate, añadir «¿A quién vas a construir?» con los accesos a Personajes y Armas y acercar los créditos.
- Archivos. `src/components/HomePage.jsx` incorpora la cabecera y el cierre. `src/App.jsx` comparte el criterio de búsqueda del catálogo y aplica el margen del pie solo en Inicio. `src/styles.css` adapta el diseño a escritorio y móvil. Se actualizaron `package.json` y el índice.
- Verificación. esbuild y `git diff --check`. Chrome con Encore a 1440 × 900 y 390 × 844 comprobó la composición, los nombres en español e inglés, una búsqueda con acento, el estado sin coincidencias, el acceso con teclado y toque y el regreso a Inicio. Se cerraron Chrome y Vite. La huella de las builds manuales se mantuvo intacta.
- Pendiente. Revisión visual del usuario y despliegue a su cargo.

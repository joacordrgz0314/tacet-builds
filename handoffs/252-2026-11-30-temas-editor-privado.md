# Temas del editor privado

- Fecha y versión. 2026-11-30. Se conserva `0.25.0` como iteración del diseño del editor.
- Pedido y decisión. Añadir Tema con Sistema, Claro y Oscuro en el encabezado, también antes de iniciar sesión. Sistema es el valor inicial. El navegador recuerda la elección y la vista previa mantiene el contexto visual de la ficha pública.
- Archivos. `editor.html` aplica el tema antes de mostrar el panel. `src/editor/main.jsx` actualiza la preferencia y escucha cambios del sistema. `src/editor/editor.css` define las dos paletas y los estados de selección. Se actualizó el índice.
- Verificación. JSX con esbuild y `git diff --check`. Chrome a 1440 × 900 y 390 × 844, con movimiento reducido, verificó el cambio del sistema, la preferencia manual y su persistencia tras F5, el selector con teclado y la conservación de un borrador. Se probó una publicación simulada con Encore en vivo. El fondo de la vista previa se mantuvo y el HTML público no recibió atributos del tema. Contraste medido del modo oscuro de 12,97:1 para el texto de la lista y 9,21:1 para el botón de publicación activo. Se cerró el servidor temporal.
- Pendiente. Verificar el editor con Supabase real en una vista previa de Vercel.

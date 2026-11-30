# Diseño del editor privado

- Fecha y versión. 2026-11-30. Se conserva `0.25.0` como iteración de la primera entrega del editor.
- Pedido y decisión. Dar al panel una interfaz independiente, clara y fácil de recorrer. Lista de personajes con búsqueda, formulario por pestañas, vista previa y acción de publicación visible. En pantallas estrechas se alterna entre editar y previsualizar.
- Archivos. `editor.html` carga Instrument Sans solo en el editor. `src/editor/editor.css` define el panel claro y mantiene el contexto oscuro de la vista previa. `src/editor/main.jsx` organiza navegación, estado de publicación, resúmenes y validación de estadísticas. El sitio público conserva su diseño.
- Verificación. JSX con esbuild y `git diff --check`. Chrome con Encore en vivo y Supabase simulado a 1440 × 900 y 390 × 844 verificó búsqueda, selección con teclado, publicación y vista previa con movimiento reducido. Una estadística incompleta abrió su bloque y mostró el aviso junto al formulario. Se detuvo el servidor temporal.
- Pendiente. Comprobar la publicación con Supabase real en la vista previa de Vercel. La sección de Inicio y la subida de banners se implementarán en su fase.

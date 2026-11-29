# Título centrado en Explora por elemento

- Fecha y versión. 2026-11-29. Se conserva `0.24.1` como iteración visual de Inicio.
- Pedido y decisión. Retirar el fondo azul del cierre, centrar el título y acompañarlo de dos líneas turquesa tenues que se acortan en móvil. Se conserva la distribución de los seis emblemas.
- Archivos. `src/components/HomePage.jsx`, `src/styles.css` e índice de handoffs.
- Verificación. esbuild y `git diff --check`. Chrome comprobó el fondo transparente, el centrado y la distribución a 1440 × 900 y 390 × 844. A 320 × 700, las líneas se redujeron a unos 29 px por lado y los seis enlaces siguieron dentro del ancho en dos filas. Se cerraron Chrome y Vite. Las builds manuales conservan su huella.
- Pendiente. Revisión visual del usuario.

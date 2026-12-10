# Ajustes finales de Equipos y Banners

- **Fecha y versión.** 2026-12-09. Se conserva `0.26.1`.
- **Equipos.** `src/editor/main.jsx` muestra «Apoyo +N» si hay alternativas y «Apoyo» si el conteo es cero. `src/editor/editor.css` extiende el panel abierto a todo el ancho de la fila. Los tres roles ocupan columnas iguales cuando hay espacio y los apoyos alternativos conservan su propia cuadrícula.
- **Banners.** `src/editor/Picker.jsx` reúne el selector reutilizado por Builds y Banners. `src/editor/HomeBannerEditor.jsx` usa retratos de Encore, búsqueda y teclado para elegir un personaje. Se excluyen los que ya tienen banner y se mantiene el límite de tres. El encuadre y los controles de la vista previa se conservan.
- **Verificación.** Chrome con el simulador a 1440 × 900 y 390 × 844. Las columnas de escritorio midieron 345 px cada una y conservaron su ancho con cero y cuatro alternativas. En móvil los roles se apilaron. Se comprobó la selección por teclado, la exclusión de duplicados, el retorno de foco y las medidas exteriores de la vista previa, 1059 × 310 px y 328 × 240 px. Pasaron esbuild y `git diff --check`.

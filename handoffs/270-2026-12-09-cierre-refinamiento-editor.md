# Cierre local del refinamiento del editor

- **Fecha y versión.** 2026-12-09. Se conserva `0.26.1`.
- **Equipos.** `src/editor/main.jsx` y `src/editor/editor.css` distribuyen los apoyos alternativos en hasta cuatro columnas iguales. Las columnas ocupadas llenan la fila, el quinto apoyo inicia otra y el límite de columnas baja con el ancho del formulario.
- **Validación.** Chrome con `pnpm dev:editor` y Encore a 1440 × 900 y 390 × 844. Se verificaron la cuadrícula de una a cinco alternativas, la navegación del editor, el desplazamiento independiente, los selectores, la validación de Ecos, la edición de Armas y Equipos, la vista previa de ficha, los temas y el movimiento reducido. También se comprobó la conservación del borrador al alternar secciones y cancelar un descarte, el reintento de lectura, los estados de envío pendiente, los errores simulados 503 y 409, y la publicación local.
- **Banners.** Verificados el límite de tres, la selección, el orden, la retirada, el reemplazo, la atribución, el encuadre horizontal y vertical, el volteo y la recarga. La vista previa conservó 1059 × 310 px y 328 × 240 px de tamaño exterior. Al mismo ancho, su encuadre y contenido coincidieron con la portada local.
- **Cierre.** Pasaron esbuild y `git diff --check`. El JSON original conservó su SHA-256. Las pruebas reales de publicación permanecen pendientes.

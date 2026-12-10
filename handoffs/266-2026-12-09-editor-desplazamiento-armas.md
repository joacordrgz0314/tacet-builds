# Desplazamiento del editor y refinamiento de Armas

- **Fecha y versión.** 2026-12-09. Se conserva `0.26.1`. Editor privado.
- **Estructura.** En escritorio el área de trabajo y la lista de personajes tienen desplazamientos independientes. Cabecera general, lateral, buscador y cuenta quedan fijos. La barra de la ficha mantiene visibles las acciones de publicación. Builds e Inicio recuperan la posición al volver. Un personaje o pestaña nuevos abren su contenido desde arriba dentro del área de trabajo.
- **Ecos.** El eco principal aprovecha el ancho cuando las alternativas están cerradas. Se compactaron las filas de subestadísticas y se ajustó la nota opcional. En móvil se conserva el desplazamiento de página con las acciones de ficha visibles.
- **Armas.** Las filas desplegables muestran imagen de Encore, jerarquía, rareza, refinamiento y etiquetas BP, F2P y Permanente. Se mantienen la búsqueda, el orden, el retiro y los controles de refinamiento y etiquetas.
- **Archivos.** `src/editor/main.jsx` y `src/editor/editor.css`. Equipos y Banners conservan su organización.
- **Verificación.** Chrome en el simulador a 1440 × 900 y 390 × 844. Se comprobaron las posiciones de la cabecera y el lateral, el desplazamiento independiente, el cambio de personaje, pestaña y sección, el foco del selector, el refinamiento, las etiquetas, añadir, reordenar y quitar armas, y la publicación simulada. Se revisaron los tres temas, movimiento reducido y el ancho móvil de Ecos y Armas. La vista previa de banners mantuvo sus dimensiones.

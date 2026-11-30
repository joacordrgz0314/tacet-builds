# Bloques y desplegables del editor

- Fecha y versión. 2026-11-30. Se conserva `0.25.0` como iteración del editor en Preview.
- Pedido y decisión. Usar negro y grafito en modo oscuro. Separar Ecos en bloques y ubicar Combinaciones alternativas debajo de Eco principal y sets. Mostrar Armas como filas compactas y organizar los tres roles de Equipos en horizontal cuando hay ancho. Los apoyos alternativos se apilan en la columna de Apoyo.
- Archivos. `src/editor/main.jsx` reorganiza el formulario y reutiliza el selector adaptable en los sets de Equipo. `src/editor/editor.css` define la paleta, los bloques y el desvanecido de los nombres desbordados.
- Verificación. esbuild, `git diff --check` y Chrome con Encore en vivo y Supabase simulado a 1440 × 900 y 390 × 844, con movimiento reducido. Se comprobó el orden de Ecos, Armas compactas, tres roles en escritorio, dos apoyos alternativos, una columna sin desbordamiento horizontal en móvil, apertura de sets en ambos sentidos y selección de un set. Los nombres largos se desvanecen en el selector y sus opciones y conservan el texto completo. Se detuvo el servidor temporal.
- Pendiente. Revisar esta iteración en un nuevo Preview de Vercel.

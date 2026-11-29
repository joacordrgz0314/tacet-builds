# Space Grotesk en la web pública

- Fecha y versión. 2026-11-25, `0.21.0` → `0.21.1`. Parche tipográfico.
- Pedido y decisión. Usar Space Grotesk como única familia de la web pública. Los títulos principales usan peso 700, los controles peso 600 y el texto de lectura peso 400. Las estadísticas y fechas usan cifras tabulares.
- Archivos. `index.html` carga la familia variable, `src/styles.css` aplica la tipografía al sitio público y `package.json` registra la versión. Las reglas compartidas con el editor conservan sus fuentes de respaldo.
- Verificación. esbuild y `git diff --check`. Chrome con Encore comprobó Inicio, los dos catálogos, la guía de Lily y la ficha de Milésima liberación a 1440 × 900, 390 × 844 y 844 × 390. Se verificaron la fuente, los pesos, las cifras tabulares y el encaje de nombres largos con una sola línea en Armas. Se comprobó el editor local y se detuvo Vite.

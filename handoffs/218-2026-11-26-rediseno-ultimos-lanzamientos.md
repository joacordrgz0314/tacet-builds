# Rediseño de Últimos lanzamientos

- Fecha y versión. 2026-11-26, `0.21.4` → `0.22.0`. Versión menor por el rediseño del carrusel de Inicio.
- Pedido y decisión. Adaptar la presentación del Modern Portfolio Showreel Slider a los tres estrenos de Tacet Builds. Se usa el arte disponible y se encuadra completo dentro del panel para admitir imágenes de cuerpo entero más adelante.
- Archivos. `src/components/HomePage.jsx` agrega flechas y coordina el cambio de arte y nombre. `src/styles.css` amplía el panel y la tipografía, aplica el degradado y limita las transiciones a quienes permiten movimiento. `package.json` e índice de handoffs registran el cambio.
- Verificación. JSX y CSS validados con esbuild. `git diff --check` sin errores.
- Pendientes. Revisión visual a 1440 × 900, navegación y movimiento reducido en navegador. Selección futura de imágenes de cuerpo completo.

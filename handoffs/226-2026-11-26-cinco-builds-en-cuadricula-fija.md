# Cinco builds en una cuadrícula fija

- Fecha y versión. 2026-11-26, `0.22.0` → `0.22.1`. Parche de la sección de builds recientes.
- Pedido y decisión. Mostrar las cinco últimas builds actualizadas en una cuadrícula adaptable, con el contenido centrado. Se retiraron el desplazamiento, los controles, las copias de tarjetas y el temporizador. Se conserva el orden por fecha y hora.
- Archivos. `src/components/HomePage.jsx`, `src/styles.css`, `package.json` e índice de handoffs.
- Verificación. esbuild para JSX y CSS, comprobación del límite y el orden con datos locales, huella de `builds.json` intacta y `git diff --check`.
- Pendiente. El usuario propuso probar seis tarjetas para mejorar la distribución.

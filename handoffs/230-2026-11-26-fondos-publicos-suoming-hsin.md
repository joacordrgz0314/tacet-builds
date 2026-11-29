# Fondos de Suoming y Hsin en la versión pública

- Fecha y versión. 2026-11-26, `0.22.1` → `0.22.2`. Parche visual del carrusel.
- Pedido y decisión. Incorporar los dos fondos a la versión pública con menos zoom. Se usa un fundido lateral para ocultar el logo sin recortar más por arriba. Suoming queda en espejo y Hsin conserva su orientación. Lily conserva su imagen solo en desarrollo y en la versión pública usa el color de Espectro.
- Archivos. `public/launches/` contiene los dos WebP de 1920 × 1080. `src/components/HomePage.jsx`, `src/App.jsx` y `src/styles.css` conectan los fondos por ID y retiran el respaldo de retrato del carrusel. Se actualizó `package.json` y el índice.
- Verificación. esbuild y `git diff --check`. Chrome a 1440 × 900, con Vite y `NODE_ENV=production`, comprobó la carga de los WebP, los encuadres y el ciclo completo. Se detuvo Vite.
- Pendientes. Confirmación de las condiciones de reutilización pública y despliegue a cargo del usuario.

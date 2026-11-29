# Fondos de lanzamientos solo en desarrollo local

- Fecha y versión. 2026-11-29, `0.24.1` → `0.24.2`. Parche visual de la versión pública.
- Pedido y decisión. Retirar las dos copias WebP de `public/launches/` y borrar esa carpeta. En desarrollo se usan los tres JPG de `local-preview/`. En la versión pública el carrusel usa los colores de los elementos.
- Archivos. `src/components/HomePage.jsx` limita los wallpapers al desarrollo. Se actualizaron `package.json` y el índice.
- Verificación. esbuild comprobó el JSX y la salida pública sin rutas locales. Chrome a 1440 × 900 confirmó los tres JPG en desarrollo y el carrusel público sin wallpapers. Ambas configuraciones mostraron los iconos de Encore y montaron el reproductor oficial de YouTube. Se cerraron Chrome y Vite. Los JPG y las builds manuales conservan sus huellas.
- Pendiente. Commit y despliegue a cargo del usuario. La autorización de reutilización de las ilustraciones sigue sin confirmarse.

# Wallpapers locales de Últimos lanzamientos

- Fecha y versión. 2026-11-26. Se conserva `0.22.0` por tratarse de una prueba exclusiva de desarrollo.
- Pedido y decisión. Probar los fondos de Lily, Suoming y Hsin a todo ancho en el carrusel real. En desarrollo, un personaje sin JPG disponible muestra el color de su elemento. Los wallpapers y su crédito se activan solo en desarrollo.
- Archivos. `src/components/HomePage.jsx` asigna los fondos por ID. `src/styles.css` define el encuadre y el crédito. `.gitignore` excluye `local-preview/`, donde se guardan los tres JPG fuera de `public`.
- Verificación. Chrome a 1440 × 900 cargó los tres JPG y completó el ciclo Lily → Suoming → Hsin → Lily. esbuild validó JSX y CSS y confirmó que la rama de producción elimina las referencias a los JPG. Se verificó la exclusión de Git y se detuvo Vite.
- Pendiente. Publicación de fondos mediante el editor en vivo y confirmación de las condiciones de reutilización pública.

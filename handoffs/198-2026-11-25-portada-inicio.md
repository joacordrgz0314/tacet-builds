# Portada de Inicio

- Fecha y versión. 2026-11-25, `0.20.0` → `0.21.0`. Versión menor por la nueva portada pública.
- Pedido y decisión. Activar Inicio con un carrusel de los tres últimos lanzamientos, accesos a Personajes y Armas, una fila de builds recientes y otra de los tres _Resonator Combat Showcase_ oficiales más recientes registrados. Cada video tiene miniatura estática y «Ver» abre YouTube. Los iniciales son Lily, Suoming y Hsin.
- Archivos. `src/App.jsx` conecta las rutas, `HomePage.jsx` y `src/styles.css` implementan la composición y los controles, y `src/data/combat-showcases.json` guarda el registro de videos. Se actualizaron `package.json`, los Death Note y el índice.
- Verificación. esbuild y `git diff --check`. Chrome con Encore en vivo a 1440 × 900, 844 × 390 y 390 × 844 confirmó Inicio, acceso a catálogos, regreso, controles con teclado y toque y movimiento reducido. Cargaron las tres miniaturas y YouTube oEmbed confirmó título y canal de los tres videos. Una muestra React comprobó orden y exclusiones, sustitución del showcase más antiguo, y acceso al catálogo cuando Encore falla. Se conservó el hash de builds y se detuvo Vite.
- Pendientes. Revisión del usuario. «Próximamente» sigue en Personajes y las vistas previas animadas quedan para una fase posterior.

# Inicio compacto, builds en movimiento y reproductor

- Fecha y versión. 2026-11-25. Se conserva `0.21.0` como iteración de Inicio.
- Pedido y decisión. Compactar el carrusel de estrenos con un recorte del arte y el icono como respaldo. Desplazar las builds recientes cuando hay tarjetas fuera de vista, con flechas, pausa y modo manual con movimiento reducido. «Ver» abre el reproductor de YouTube en un cuadro con un enlace externo.
- Archivos. `src/components/HomePage.jsx`, `src/styles.css`, `docs/DEATH-NOTE-INICIO.md` e índice de handoffs.
- Verificación. esbuild y `git diff --check`. Chrome revisó la composición a 1440 × 900, 844 × 390 y 390 × 844. Confirmó avance automático, pausa y flecha con movimiento reducido. Los videos de Lily, Suoming y Hsin iniciaron la reproducción dentro de Inicio. Escape cerró el cuadro, desmontó el reproductor y devolvió el foco a la tarjeta. Se conservó el hash de builds y se detuvo Vite.
- Pendiente. Revisión del usuario.

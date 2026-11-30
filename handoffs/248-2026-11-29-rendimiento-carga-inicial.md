# Carga inicial y resolución de retratos

- Fecha y versión. 2026-11-29. `0.24.2` → `0.24.3`. Parche de rendimiento y presentación de la carga.
- Pedido y decisión. Acelerar Inicio y Personajes, conservar el diseño y mostrar la pantalla personalizada en la primera visita, incluida la entrada por Inicio. La marca de visita es independiente de la caché.
- Archivos. `src/App.jsx` coordina la carga inicial. `src/api.js` comparte el listado español y la resolución de retratos, con caducidad de 24 horas por ruta válida y 15 minutos para fallos de rutas derivadas corroborados por un respaldo válido. `HomePage.jsx`, `CharacterCard.jsx` y `styles.css` reservan espacio y muestran respaldos de imagen. `WeaponCatalog.jsx` y `WeaponPage.jsx` avisan cuando termina la carga inicial de Armas. `package.json` e índice registran la entrega.
- Verificación. esbuild en los cinco JSX, sintaxis de API y `git diff --check`. Chrome a 1440 × 900 confirmó la primera visita, F5 sin pantalla personalizada tras vencer la caché general, movimiento reducido, la ficha de Lily, Armas y desplazamiento por Personajes sin imágenes rotas visibles en la muestra. Se cerraron los servidores temporales.

## Comparación local con Encore en vivo

Medianas de tres visitas frías y tres recargas por versión y ruta. Ambas versiones se sirvieron como compilaciones de producción en memoria en la misma máquina. Se repitió una tanda de Personajes tras fallar el listado de Encore.

| Métrica | Fría 0.24.2 → 0.24.3 | Recarga 0.24.2 → 0.24.3 |
| --- | --- | --- |
| Inicio, lanzamientos en el DOM | 1,40 → 1,66 s | 0,46 → 0,48 s |
| Inicio, LCP | 1,64 → 1,84 s | 0,47 → 0,50 s |
| Personajes, grilla en el DOM | 2,39 → 1,32 s | 0,47 → 0,48 s |
| Personajes, LCP | 2,45 → 2,28 s | 0,49 → 0,56 s |

En frío, el tiempo entre la descarga del listado español y los lanzamientos bajó de 474 a 17 ms. La llegada del listado varió entre corridas y el tiempo total de Inicio subió en esta muestra. En Personajes, la pantalla empezó a retirarse en 2,39 → 1,35 s en frío y quedó ausente en las recargas de 0.24.3. Los fallos de imágenes de Personajes en frío bajaron de 55 a 24 por corrida, con 11 → 0 repeticiones de la misma URL fallida. El desplazamiento de diseño medido en Inicio bajó de 0,320 a menos de 0,001.

- Pendiente. Verificar el cambio en Vercel después del próximo despliegue.

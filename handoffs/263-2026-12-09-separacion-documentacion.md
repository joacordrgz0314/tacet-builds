# Separación de la documentación de trabajo

- **Fecha y versión.** 2026-12-09. `0.26.1` → `0.26.1`. Cambio documental de preparación del portafolio.
- **Organización.** Las reglas del proyecto, las instrucciones del editor local y las entregas técnicas siguen en `docs/` y `handoffs/`. La documentación de trabajo local quedó excluida mediante `.gitignore`. Se ajustaron las referencias del Death Note y del índice técnico.
- **Verificación.** Enlaces relativos, imágenes del prototipo archivado y exclusión de Git comprobados. El área de preparación quedó intacta.

## Recuperación del catálogo público

El parche `0.26.1` conserva el catálogo JSON de respaldo y comparte una secuencia de hasta dos solicitudes por carga de la SPA. [`src/build-catalog.js`](../src/build-catalog.js) reintenta una vez tras dos segundos ante fallos de red, timeout o HTTP 5xx. Cuando recibe un catálogo válido, actualiza en memoria a todos los consumidores.

Las pruebas simuladas cubrieron éxito inicial, recuperación al segundo intento, dos fallos consecutivos, HTTP 403, respuestas inválidas y ausencia de configuración. Una prueba de Chrome con React Strict Mode verificó el respaldo inicial y la actualización de dos consumidores que compartían la misma secuencia de solicitudes.

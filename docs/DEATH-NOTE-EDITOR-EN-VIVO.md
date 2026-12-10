# Death Note · Editor en vivo

**29 de noviembre de 2026 · Rama `feat/editor-en-vivo` · Versión base `0.24.2`**

## Punto de partida

Inicio quedó aprobado en `0.24.2` e integrado en `main` mediante `03dc3bd`. La rama del editor parte de ese cierre. [Estado de Inicio](DEATH-NOTE-INICIO.md)

La primera entrega definió el flujo de editar y publicar una build desde el navegador para actualizar la ficha y «Últimas builds actualizadas». El acceso de propietario, el almacenamiento y las migraciones de builds y banners están implementados. El editor completo se puede probar con [publicaciones simuladas](REGLAS-PROYECTO.md#editor-completo-simulado).

## Objetivo

Crear un editor web privado para actualizar las builds, los fondos de Últimos lanzamientos y las muestras de combate desde el navegador. Los cambios se reflejarán en producción al publicar desde el editor, sin un commit ni un despliegue por actualización. El editor local sigue siendo el flujo actual.

## Builds

- Importar las builds existentes de `src/data/builds.json` y reaprovechar los formularios y las validaciones del editor local.
- Dar acceso con cuentas individuales. Los colaboradores podrán preparar cambios para revisión y el propietario podrá publicarlos. Los permisos concretos se definirán al diseñar el editor.
- Actualizar la fecha al publicar una build modificada. La ficha pública y «Últimas builds actualizadas» leerán los cambios publicados en vivo.

## Fondos de Últimos lanzamientos · Plan original

La implementación vigente permite gestionar hasta tres banners manuales. Consulta la [entrega de banners](../handoffs/255-2026-11-30-banners-manuales-inicio.md) y la [regla de vista previa](REGLAS-PROYECTO.md#vista-previa-de-banners-de-inicio).

- Mostrar automáticamente los mismos tres estrenos que aparecen en Inicio. El editor permite subir o reemplazar la imagen de cada personaje, revisar el encuadre a todo ancho y publicarla.
- Ofrecer «Voltear horizontalmente» y un ajuste de encuadre por personaje, con vista previa antes de publicar. Guardar ambos como configuración del fondo sin alterar el JPG original. La transformación se aplica a la imagen y deja legibles el texto y el crédito de la tarjeta.
- Guardar cada imagen por ID de personaje para que lo acompañe cuando cambie de posición. Si el estreno no tiene una imagen publicada, el editor muestra «Sin fondo personalizado» y la tarjeta pública usa solo el color del elemento, junto con sus datos y «Ver ficha».
- Conservar el enlace oficial de origen y verificar las condiciones de reutilización antes de publicar. El original horizontal sirve como referencia y se publica una copia WebP optimizada en el almacenamiento de Tacet Builds. Drive se usa como fuente de descarga.

## Muestras de combate

- Añadir una sección donde se elige el personaje, se pega la URL del _Resonator Combat Showcase_ del canal oficial de Wuthering Waves y se confirma la fecha del video. El editor extrae el ID y muestra la miniatura antes de publicar.
- **Límite estricto de cuatro registros guardados.** Inicio muestra los tres publicados y el cuarto queda reservado para revertir.
- Al publicar un showcase más reciente con los cuatro puestos ocupados, el nuevo entra en Inicio, el más antiguo de los visibles pasa a reserva y se elimina el registro que ocupaba la reserva. El reemplazo y la eliminación forman una sola operación, de modo que el almacenamiento nunca supere los cuatro registros, incluso si se publica en paralelo o se reintenta.
- La reserva permite restituir el showcase desplazado. El cuarto puesto queda dedicado a esa función. Los datos del formulario se revisan antes de publicar.

## Al retomar el trabajo

- [x] Definir y verificar almacenamiento, acceso privado de propietario y permisos de publicación para builds y banners.
- [x] Preparar la migración de builds y conectar la lectura pública. [Entrega de Builds](../handoffs/250-2026-11-30-editor-builds-supabase.md)
- [x] Preparar la migración de banners manuales y verificar el carrusel con publicación simulada. [Entrega de Inicio](../handoffs/255-2026-11-30-banners-manuales-inicio.md)
- [x] Verificar en `0.26.4` las reglas compartidas de estadísticas principales y variantes con `pnpm test` y el simulador local.
- [x] Verificar en `0.26.5` los bloqueos por tipo de arma confirmado y los avisos de referencias sin confirmar.
- [x] Verificar en `0.26.6` la concurrencia de banners con mocks y la recuperación del borrador en el simulador.
- [x] Verificar en `0.26.7` el error y la recuperación de la lectura pública de banners con respuestas simuladas en Chromium.
- [x] Registrar el cierre aprobado de la fase 4 en `0.26.7` local y conservar su cobertura y límites.
- [x] Registrar el cierre aprobado de la fase 5 en `0.26.10` local, incluida la comprobación del respaldo, la recuperación y la revalidación de Inicio con respuestas simuladas.
- [ ] Continuar los pendientes de rendimiento y Storage de la fase 6 según la auditoría interna.
- [x] Desacoplar la apertura de las fichas autorizadas de Encore y verificar el respaldo local de Personajes ES en `0.26.18`.
- [x] Verificar la carga selectiva de retratos del listado lateral y del selector de integrantes de Equipos en el simulador local.
- [x] Verificar en `0.26.13` los glifos de elemento en la vista previa de Banners del editor simulado, con Encore en vivo.
- [x] Cerrar la fase 6 con aprobación en `0.26.20`. La validación del catálogo con el editor abierto y el inventario efectivo de Storage pasan a la fase 8.
- [x] Registrar el cierre aprobado de fase 7 en `0.26.20` local y la confirmación del usuario de que Vercel sigue vinculado a [joacordrgz0314/tacet-builds](https://github.com/joacordrgz0314/tacet-builds).
- [ ] Identificar el commit candidato y validar el editor en el Preview autorizado durante fase 8.
- [ ] Verificar en la fase 8 la publicación real de builds y banners y su lectura en Inicio sin redespliegue. La comprobación requiere un entorno expresamente autorizado.
- [ ] Preparar la migración y la lectura pública de showcases.
- [ ] Comprobar reemplazo, reversión, reintentos y concurrencia con un máximo de cuatro showcases guardados.

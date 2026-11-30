# Death Note · Editor en vivo

**29 de noviembre de 2026 · Rama `feat/editor-en-vivo` · Versión base `0.24.2`**

## Punto de partida

Inicio quedó aprobado en `0.24.2` e integrado en `main` mediante `03dc3bd`. La rama del editor parte de ese cierre. [Estado de Inicio](DEATH-NOTE-INICIO.md)

La primera entrega busca completar un flujo de principio a fin. Entrar a una URL privada, editar una build existente y publicarla desde el navegador. La ficha y «Últimas builds actualizadas» deben reflejar el cambio al volver a cargar, sin iniciar `pnpm dev` ni desplegar por cada publicación. La elección del alojamiento, el almacenamiento y el acceso privado sigue pendiente. Los fondos y las muestras se incorporarán después de verificar este flujo.

## Objetivo

Crear un editor web privado para actualizar las builds, los fondos de Últimos lanzamientos y las muestras de combate desde el navegador. Los cambios se reflejarán en producción al publicar desde el editor, sin un commit ni un despliegue por actualización. El editor local sigue siendo el flujo actual.

## Builds

- Importar las builds existentes de `src/data/builds.json` y reaprovechar los formularios y las validaciones del editor local.
- Dar acceso con cuentas individuales. Los colaboradores podrán preparar cambios para revisión y el propietario podrá publicarlos. Los permisos concretos se definirán al diseñar el editor.
- Actualizar la fecha al publicar una build modificada. La ficha pública y «Últimas builds actualizadas» leerán los cambios publicados en vivo.

## Fondos de Últimos lanzamientos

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

- [ ] Elegir almacenamiento y definir el acceso privado y los permisos de publicación.
- [ ] Preparar la migración de builds y showcases y conectar la lectura pública.
- [ ] Verificar que una publicación actualice Inicio sin desplegar la web.
- [ ] Comprobar que un estreno nuevo entre con el color de su elemento y que al publicar su fondo el carrusel lo asocie al personaje aunque cambie de posición.
- [ ] Comprobar reemplazo, reversión, reintentos y concurrencia con un máximo de cuatro showcases guardados.

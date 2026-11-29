# Death Note · Inicio

**25 de noviembre de 2026 · Rama `feat/inicio` · Versión local `0.21.0`**

## Objetivo

Inicio será la portada de Tacet Builds. Debe mostrar los personajes recién lanzados, ayudar a encontrar una build y dar visibilidad a las fichas que se actualizan con el tiempo.

## Primera versión

1. **Últimos lanzamientos.** Carrusel compacto con hasta tres personajes ya lanzados, según el orden de `src/data/character-releases.json` y su disponibilidad en Encore. Cada diapositiva muestra un recorte del arte, el nombre, el elemento, el tipo de arma y «Ver ficha». El icono del personaje sirve de respaldo. Si la build está en preparación, se indica como en el catálogo. Al añadir un personaje con su fecha y tenerlo disponible en Encore, el carrusel se actualiza sin mantener una segunda lista. El avance es manual, mediante botones, teclado y gestos en móvil.
2. **Explorar.** Accesos visibles a Personajes y Armas. La búsqueda rápida y los accesos por elemento se pueden evaluar cuando esté lista la navegación básica.
3. **Últimas builds actualizadas.** Fila desplazable con fichas terminadas, ordenadas por `fechaActualizacion` de `src/data/builds.json`. Cada tarjeta lleva a la ficha e indica la fecha. La fila avanza cuando hay tarjetas fuera de vista y ofrece flechas y pausa. Con movimiento reducido se usa el desplazamiento manual.
4. **Muestras de combate.** Fila desplazable independiente del carrusel principal, con los tres _Resonator Combat Showcase_ más recientes de `src/data/combat-showcases.json`, por fecha de publicación. El botón de reproducción abre el reproductor oficial en el mismo recuadro, a todo el ancho interior de la tarjeta. Al pasar el mouse sobre la miniatura, se realza el botón de reproducción. Solo se reproduce un video a la vez. El nombre y «Ver en YouTube» permanecen debajo, junto al control de cierre cuando el video está activo. Lily, Suoming y Hsin son las primeras referencias verificadas. Al registrar un showcase más reciente, sale el más antiguo de la fila.

El contenido se ordena por su función. El carrusel ocupa el primer plano, los accesos quedan cerca de la portada y las dos filas permiten seguir explorando. El pie mantiene la identificación del sitio de fans. Una página «Quiénes somos» queda fuera de la primera versión.

## Rutas e implementación

- [x] Diseñar la portada y adaptar la composición a escritorio y móvil.
- [x] Activar Inicio en `#/` y como destino de la URL sin hash. Se mantienen las rutas propias de Personajes, Armas y sus fichas.
- [x] Implementar el carrusel y los accesos al catálogo.
- [x] Incorporar la fila de builds recientes y los tres showcases oficiales.
- [ ] Evaluar si conviene trasladar «Próximamente» desde Personajes cuando haya anuncios concretos para Inicio.

La planificación partió de `0.20.0`. La portada pública nueva sube a `0.21.0`. [Handoff](../handoffs/198-2026-11-25-portada-inicio.md)

## Verificación prevista

- Validar JSX con esbuild y comprobar la portada a 1440 × 900, 390 × 844 y 844 × 390.
- Probar acceso directo, menú e historial, navegación del carrusel con teclado y toque, y movimiento reducido.
- Probar un estreno añadido y una build actualizada con datos de muestra para comprobar el orden. Revisar que haya contenido usable si faltan estrenos, builds fechadas, arte o miniaturas.
- Comprobar con Encore en vivo los enlaces de ficha y verificar que el botón de reproducción cargue el video oficial en la tarjeta sin cambiar su tamaño. Verificar el destino de «Ver en YouTube», el cierre o cambio de video y que el foco vuelva al botón de reproducción al cerrar.

## Posibles mejoras posteriores

- Usar fondos personalizados a todo ancho en «Últimos lanzamientos», con un degradado que mantenga legible el texto. El carrusel seguirá seleccionando automáticamente los tres estrenos más recientes disponibles en Encore. Cada fondo publicado se vinculará al ID del personaje.
- Si un estreno no tiene un fondo personalizado publicado, su tarjeta mostrará solo el color de su elemento como fondo, sin retrato, icono ni wallpaper. Se mantienen el nombre, el elemento, el arma y «Ver ficha».
- El wallpaper horizontal de Lily (3840 × 2160) es una referencia para probar el encuadre en local. Se conserva el enlace oficial de origen y se verifica la autorización de uso antes de publicar. [Descarga oficial](https://drive.google.com/file/d/1j_-L9zg-DbsjJNQTjN61QlfURXIreMWH/view)
- Publicar builds y muestras de combate desde el [editor en vivo](DEATH-NOTE-EDITOR-EN-VIVO.md). El registro de showcases tendrá tres videos visibles y uno de reserva.
- Vista previa animada de 3–5 segundos al pasar el mouse si hay clips propios o autorizados. En la primera versión se usan miniaturas estáticas.
- Clips de rotación en la ficha del personaje, junto al equipo o la guía que explican.

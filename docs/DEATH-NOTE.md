# Death Note · Tacet Builds

**29 de noviembre de 2026 · Rama `feat/editor-en-vivo` · Versión base `0.24.2`**

## Estado y próximos pasos

**10 de diciembre de 2026 · `0.26.22` local**

- [x] Corregir el foco del menú móvil con Tab, Shift+Tab y Escape y verificar el cambio en Chromium.
- [x] Reproducir la ocultación del foco bajo la barra de Builds en el editor simulado y registrar la evidencia local.
- [x] Corregir y verificar la visibilidad del foco bajo la barra de Builds en el simulador.
- [x] Corregir el foco al añadir, retirar y reordenar banners y consolidar la revisión automatizada de la fase 3.
- [x] Registrar las comprobaciones manuales realizadas, corregir el contraste compuesto reproducido y cerrar la fase 3 dentro del alcance aprobado.
- [x] Iniciar la revisión en solo lectura de la fase 4, Calidad, datos y pruebas. El informe interno conserva los límites de la fase 3.
- [x] Implementar y verificar la validación compartida de estadísticas y variantes de Builds, incluida la equivalencia de las 61 fichas de respaldo.
- [x] Cerrar con aprobación la primera tanda de la fase 4.
- [x] Implementar y verificar la transformación de Encore y la validación de referencias.
- [x] Cerrar con aprobación la segunda tanda de la fase 4.
- [x] Corregir y verificar localmente la concurrencia y la recuperación de banners.
- [x] Completar la revisión global de la fase 4 tras el cierre aprobado de la tercera tanda.
- [x] Corregir y verificar el catálogo de Armas con datos parciales y la recuperación de la lectura de banners en Inicio.
- [x] Cerrar la fase 4 con aprobación del usuario en `0.26.7` local dentro del alcance acordado.
- [x] Iniciar la fase 5, Pulido de la web pública, con autorización.
- [x] Aplicar y verificar localmente los estados de lanzamientos en Inicio y de sets en Equipos y variantes, dentro de la primera tanda aprobada.
- [x] Cerrar con aprobación la primera tanda de la fase 5 en `0.26.9` local.
- [x] Diferenciar y verificar los estados de los catálogos de Personajes y Armas dentro de la segunda tanda aprobada.
- [x] Cerrar la fase 5 con aprobación del usuario en `0.26.10` local. La identidad visual actual queda aprobada dentro del alcance de la fase.
- [x] Iniciar la fase 6, aprobar el diagnóstico local y mantener Encore directo. El plan y las investigaciones se mantienen en la auditoría interna.
- [x] Implementar y verificar la carga selectiva de iconos de Armas en `0.26.11` local. La comparación de escritorio superó la reducción inicial del 30 %.
- [x] Cerrar con aprobación la primera tanda de la fase 6 y aprobar la investigación gráfica de Personajes.
- [x] Implementar y verificar la carga por proximidad de Personajes en pantallas estrechas en `0.26.12` local.
- [x] Cerrar con aprobación la optimización gráfica de Personajes y aprobar la resolución directa de los seis glifos de elemento conocidos.
- [x] Implementar y verificar en `0.26.13` la resolución directa de los seis glifos de elemento, incluido el respaldo de IDs futuros.
- [x] Cerrar con aprobación la optimización de glifos de elemento en `0.26.13` local.
- [x] Incorporar las cuatro rutas verificadas de arte de Personajes en `0.26.14` local, con respaldo dinámico y detalle compartido.
- [x] Cerrar con aprobación la optimización de rutas de arte de Personajes en `0.26.14` local.
- [x] Aprobar la investigación y la implementación de la variante mixta de catálogos del editor en `0.26.15` local.
- [x] Implementar y verificar la variante mixta de catálogos del editor en `0.26.15` local.
- [x] Cerrar con aprobación la variante mixta de catálogos del editor en `0.26.15` local.
- [x] Investigar la carga selectiva de retratos del listado del editor en `0.26.15` local.
- [x] Aprobar la investigación y la implementación de retratos de filas visibles del editor en `0.26.16` local.
- [x] Verificar en `0.26.16` la carga selectiva del listado lateral y el retrato de la fila enfocada con Tab.
- [x] Cerrar con aprobación la optimización de retratos del listado lateral en `0.26.16` local.
- [x] Completar la comparación al detener el desplazamiento móvil del listado lateral con la misma secuencia de foco.
- [x] Aprobar e implementar la carga selectiva de retratos del selector de integrantes de Equipos en `0.26.17` local.
- [x] Verificar en escritorio y móvil la apertura, reapertura, búsqueda, teclado y desplazamiento rápido del selector.
- [x] Cerrar con aprobación el selector de integrantes y el bloque de optimizaciones gráficas. Se aceptaron las contrapartidas de ambos recorridos.
- [x] Aprobar la investigación y la arquitectura de disponibilidad del editor con snapshot autorizado, memoria, IndexedDB y Encore directo.
- [x] Cerrar con aprobación la primera implementación de resiliencia del editor en `0.26.18` local.
- [x] Aprobar la reorganización de la auditoría y el diagnóstico de CLS de Armas y Lily.
- [x] Implementar y verificar la reserva temporal de espacio en `0.26.19` local para las entradas normales de Armas y Lily.
- [x] Cerrar con aprobación el CLS de `0.26.19` y las reglas de eficiencia de AGENTS.md. Se aceptaron los desplazamientos residuales del pie en casos excepcionales.
- [x] Medir e implementar el solapamiento del catálogo y el detalle de Armas en `0.26.20` local.
- [x] Cerrar con aprobación `0.26.20` y aceptar la petición adicional posible para un ID de arma numérico inexistente.
- [x] Consolidar la arquitectura y la propuesta de retención de banners en la auditoría interna de la fase 6.
- [x] Cerrar con aprobación las conclusiones arquitectónicas y la política de retención de banners de la fase 6.
- [x] Consolidar las mediciones finales locales de la fase 6 en `0.26.20`, con la comparación histórica disponible y sus límites.
- [x] Registrar el cierre aprobado de la fase 6 en `0.26.20`. El handoff interno 301 conserva el informe consolidado.
- [ ] En la fase 8, comprobar el inventario, las cuotas y el consumo efectivos de Storage con acceso autorizado de solo lectura.
- [ ] En la validación final, comprobar la caducidad y revalidación de Personajes con el editor abierto de forma prolongada, especialmente antes de publicar.
- [ ] En la fase 8, comprobar el emblema con la configuración del despliegue. La navegación fría Personajes → Lily ya se midió en el cierre local de fase 6.
- [ ] Verificar la publicación real de builds y banners durante la validación y el despliegue final, con autorización expresa.

- [x] Incorporar un reintento acotado a la lectura pública de builds y conservar el respaldo local. [Registro técnico](../handoffs/263-2026-12-09-separacion-documentacion.md#recuperación-del-catálogo-público)
- [x] Habilitar el modo de desarrollo del editor completo con publicaciones simuladas. [Uso local](REGLAS-PROYECTO.md#editor-completo-simulado)
- [x] Refinar la estructura general, la navegación lateral y los encabezados del editor. [Handoff](../handoffs/262-2026-12-09-estructura-visual-editor.md)
- [x] Implementar y verificar en el editor local el sistema visual compartido y la ficha de Ecos a 1440 × 900 y 390 × 844. [Handoff](../handoffs/265-2026-12-09-editor-ecos.md)
- [x] Separar el desplazamiento del formulario y la lista, ajustar Ecos y verificar el refinamiento de Armas en el simulador. [Handoff](../handoffs/266-2026-12-09-editor-desplazamiento-armas.md)
- [x] Ajustar los selectores compartidos y verificar el editor de Equipos a 1440 × 900 y 390 × 844. [Handoff](../handoffs/267-2026-12-09-editor-equipos-selectores.md)
- [x] Alinear los resúmenes de Equipos y verificar el refinamiento de Banners en el editor simulado. [Handoff](../handoffs/268-2026-12-09-editor-banners-equipos.md)
- [x] Verificar las columnas de Equipos y el selector compartido de personajes en Banners. [Handoff](../handoffs/269-2026-12-09-ajustes-finales-equipos-banners.md)
- [x] Verificar la cuadrícula flexible de apoyos y cerrar el refinamiento del editor con una validación integral en el simulador. [Handoff](../handoffs/270-2026-12-09-cierre-refinamiento-editor.md)

Si está disponible en la copia local, `.tacet-interno/INDEX.md` reúne la continuidad de trabajo.

### Fase 7 · GitHub y portafolio

- [x] Abrir la fase 7 en `0.26.20` local y verificar la primera tanda. [README del proyecto](../README.md).
- [x] Aprobar la primera tanda y ajustar el README y sus cinco capturas.
- [x] Implementar CI para pull requests y verificar localmente la instalación y las 44 pruebas.
- [x] Aprobar el README definitivo, las cinco capturas y los ajustes del handoff interno 303.
- [x] Confirmar los archivos candidatos y la integridad de las 61 fichas. Preparar metadatos y comprobaciones del renombre.
- [x] Aprobar las conclusiones de la segunda tanda y los metadatos de GitHub. Actualizar el criterio editorial del README y las reglas de fichas.
- [x] Cerrar la fase 7 con aprobación en `0.26.20` local. El usuario confirmó el renombre a [joacordrgz0314/tacet-builds](https://github.com/joacordrgz0314/tacet-builds), el nuevo `origin`, los metadatos y la continuidad de la integración con Vercel. El linter sigue pospuesto.

### Fase 8 · Validación final

- [x] Preparar el candidato original `41af90a`. El usuario confirmó el push manual, Preview y la apertura del PR #8.
- [x] Confirmar la primera ejecución de CI y el render del README, Mermaid y las cinco capturas en GitHub.
- [x] Corregir y verificar en local, a 1440 × 900 y 390 × 844, la visibilidad del foco de «Volver arriba» cuando termina de cargar Armas en `0.26.21`.
- [x] Implementar y verificar en local en `0.26.22` la edición de borradores en Preview y el rechazo directo de escritura editorial fuera de Production.
- [ ] Verificar en GitHub el CI actualizado y confirmar la corrección de foco en Preview cuando incluya el parche.
- [ ] Confirmar el SHA del próximo Preview y verificar sus lecturas autenticadas y la separación de credenciales de Production con la configuración autorizada.

La auditoría interna reúne la validación de Preview, accesibilidad pendiente, publicación real, Storage y los controles de despliegue aplazados.

### Antecedentes al cierre de Inicio

- [x] Publicar `0.18.9` con la marca Tacet Builds y la actualización del catálogo de personajes.
- [x] Crear el catálogo de Armas con búsqueda, filtros y datos de Encore. [Handoff](../handoffs/174-2026-11-24-catalogo-armas.md)
- [x] Ajustar el pie común para que llegue al fondo de la ventana en páginas cortas. [Handoff](../handoffs/180-2026-11-24-pie-al-fondo.md)
- [x] Implementar las fichas individuales de armas con estadísticas y pasiva de Encore y selector de refinamiento R1–R5. [Handoff](../handoffs/188-2026-11-25-fichas-individuales-armas.md)
- [x] Revisar Armas con datos en vivo en escritorio y móvil. [Iconos de estadísticas](../handoffs/193-2026-11-25-iconos-ps-armas.md) · [Detalle en móvil](../handoffs/194-2026-11-25-portada-armas-movil.md)
- [x] Cerrar el diseño de Inicio en `0.24.2` e integrarlo en `main` con el merge `03dc3bd`. [Death Note de Inicio](DEATH-NOTE-INICIO.md)
- [ ] Revisar la web pública con `0.24.2`, incluidas las fichas de Armas y el pie de página.

Las builds de personajes avanzan por separado, a cargo del usuario. Consulta el [Death Note del catálogo](DEATH-NOTE-CATALOGO.md) para el flujo de trabajo y la revisión de cambios antes de un commit.

[Reglas de proyecto](REGLAS-PROYECTO.md) · [Reglas de fichas](REGLAS-FICHAS.md) · [Reglas de entrega](REGLAS-ENTREGA.md) · [Índice de handoffs](../handoffs/INDEX.md)

## Hitos anteriores

- **13–14 de noviembre · Primer catálogo.** Se incorporaron la cuadrícula de personajes, el buscador, los filtros y una pantalla de carga. [Primer catálogo](../handoffs/02-2026-11-13-fase1-inicio.md) · [Pantalla de carga](../handoffs/05-2026-11-14-pantalla-de-carga.md)
- **14 de noviembre · Materiales.** Se añadieron los materiales de ascensión, nodos, habilidades y arma personal a las fichas. [Ascensión y nodos](../handoffs/09-2026-11-14-fase3a-materiales.md) · [Habilidades](../handoffs/10-2026-11-14-fase3b-habilidades.md) · [Arma personal](../handoffs/11-2026-11-14-fase3c-arma-personal.md)
- **16 de noviembre · Navegación y ambiente.** Se añadió el menú lateral y el fondo de lluvia ascendente y ondas. [Menú y ambiente](../handoffs/33-2026-11-16-menu-lateral-lluvia-gotas.md)
- **Fichas de personajes.** Navegación por pestañas, Guía con datos de Encore y primer diseño compartido de Armas, Ecos y Equipos. [Ficha de escritorio](../handoffs/63-2026-11-17-ficha-escritorio.md) · [Guía ampliada](../handoffs/59-2026-11-17-guia-ficha-ampliada.md)
- **Primeras entregas del catálogo.** Piloto de Hsin y trabajo posterior por tandas. [Entregas anteriores](DEATH-NOTE-CATALOGO.md#entregas-anteriores)
- **Reinicio del catálogo.** Comenzó la reconstrucción de recomendaciones ficha por ficha. [Handoff del reinicio](../handoffs/118-2026-11-19-reinicio-catalogo.md)
- **Editor local.** Se incorporó el editor para preparar las builds manualmente. [Editor local](../handoffs/119-2026-11-19-editor-local-fichas.md)
- **24 de noviembre · Tacet Builds.** Se adoptó el nombre y el emblema propios, se añadió el pie común y se compactó la navegación móvil con un menú desplegable. [Nombre](../handoffs/151-2026-11-24-tacet-builds.md) · [Emblema](../handoffs/158-2026-11-24-emblema-tacet-builds.md) · [Pie de página](../handoffs/160-2026-11-24-pie-de-pagina.md) · [Menú móvil](../handoffs/169-2026-11-24-menu-movil-desplegable.md)
- **24 de noviembre · Catálogo de Armas.** Se abrió una sección propia con datos de Encore, búsqueda, filtros y orden de exclusivas por estreno dentro de cada rareza. [Catálogo](../handoffs/174-2026-11-24-catalogo-armas.md) · [Orden de estrenos](../handoffs/177-2026-11-24-estrenos-y-rareza-armas.md)

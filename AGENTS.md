# AGENTS.md — WuWa Builds

Sitio personal de Wuthering Waves. React 18, Vite 5, JavaScript ESM y CSS plano. Datos en vivo desde Encore.

## Antes de actuar

- Lee únicamente archivos y fragmentos pertinentes. Consulta el índice correspondiente, la fase activa y el último handoff relevante. Usa `rg` para localizar el tema. La decisión explícita más reciente del usuario prevalece.
- Investiga en lectura y presenta un plan proporcional al cambio, incluidos archivos, verificación y versión si corresponde. Espera la aprobación explícita antes de editar, crear, mover o borrar archivos. Aplica únicamente lo aprobado y consulta cualquier ampliación. Si se pide solo un plan, entrega el plan.
- El modelo activo puede planificar y ejecutar. Si hay delegación autorizada, los subagentes investigan en lectura durante la planificación y ejecutan solo el alcance aprobado.
- Puedes agrupar investigación e implementación cuando el usuario haya dado autorización condicionada, la evidencia sea suficiente y el riesgo sea bajo.
- Solicita aprobación independiente para decisiones arquitectónicas, seguridad, cambios visuales importantes, nuevas dependencias, ampliaciones de alcance u operaciones remotas.

## Eficiencia

- Agrupa tareas y comprobaciones relacionadas. Evita investigaciones y verificaciones redundantes.
- Procesa localmente las trazas y salidas voluminosas. Extrae solo los resultados pertinentes.
- Evita duplicar información entre documentos y rellenar tablas Markdown con espacios innecesarios.
- Presenta informes concisos con resultados, verificaciones, limitaciones, pendientes y siguiente acción.
- Conserva las garantías de seguridad, integridad y calidad. Evita incorporar extensiones, herramientas o dependencias para ahorrar tokens.

## Consultas según la tarea

| Tema | Documento |
| --- | --- |
| Proyecto, hitos, stack y Encore | [Proyecto y datos](docs/REGLAS-PROYECTO.md) |
| Builds, diseño general, Equipos, Armas, Materiales, Ecos y Guía | [Reglas de fichas](docs/REGLAS-FICHAS.md) |
| Versionado, verificación, handoffs y Git | [Reglas de entrega](docs/REGLAS-ENTREGA.md) |
| Estado y próximos pasos | [Death Note](docs/DEATH-NOTE.md) |
| Builds manuales, plantilla y revisión antes de un commit | [Death Note del catálogo](docs/DEATH-NOTE-CATALOGO.md) |

## Implementación y cierre

- Usa pnpm, hooks, dos espacios, comillas simples, comas finales multilínea y código sin punto y coma. Interfaz y comentarios en español. Dependencias, tests y linter requieren aprobación.
- Integra Encore en `src/api.js`, verifica los recursos y consulta muestras acotadas. Los datos se consumen en vivo. Usa caché en memoria cuando corresponda. Cualquier otro almacenamiento requiere aprobación.
- Cada ajuste nuevo e independiente de la web sube la versión en `package.json` según su alcance. Las iteraciones del mismo ajuste abierto conservan la versión hasta el cierre o la publicación, salvo que el alcance requiera un salto mayor. La documentación y los cambios exclusivos del editor local conservan la versión. Si un cambio del editor afecta los datos que consume la web pública o cómo se muestran, se versiona según ese impacto.
- Si cambia JSX, verifica con esbuild. Para cambios visuales, revisa escritorio a 1440 × 900 y el movimiento reducido si aplica. Evita `pnpm build` en el sandbox. Reporta las verificaciones pendientes y detén los servidores que hayas iniciado.
- Verifica en local o en entornos expresamente autorizados. El antiguo Supabase TEST queda solo como antecedente histórico. Exclúyelo de la planificación y de los informes de continuidad.
- Al cerrar cada tarea o tanda, sincroniza las casillas pertinentes de Death Note y seguimiento, el estado de la auditoría interna y los bloqueos, aprobaciones y verificaciones pendientes. Marca como completado solo lo implementado, verificado y aprobado según corresponda. Actualiza el índice interno cuando cambie la continuidad y el roadmap cuando surjan ideas o cambie su estado. Mantén el material privado en `.tacet-interno/`.
- Cierra con un handoff breve y añade su entrada al principio del índice correspondiente, público o interno. Para cambios pequeños bastan pedido, decisión, archivos, versión, verificación y pendientes. Conserva el historial.
- Inserta cada actualización documental en su fase y subsección, en orden cronológico por versión y handoff. Mantén el mensaje de inicio antes de los resultados y separa el trabajo completado de los pendientes vigentes. Evita bloques de seguimiento fuera de su fase. Antes de finalizar, comprueba la estructura general, la jerarquía de encabezados y los enlaces internos.
- Git requiere aprobación para inicializar. Los tags, commits de release y push corresponden al usuario.

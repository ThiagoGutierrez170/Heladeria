# Fase 0 — Fundamentos para la modernización de Heladeria

**7 de diciembre de 2026 · Rama `docs/project-foundation` · HEAD `9be39603654c41017eb39c5887123ab87a150da1` · Estado: documentación para revisión.**

## Resumen ejecutivo

Se prepararon 19 archivos Markdown nuevos. El GAP contrasta los hallazgos de ambas auditorías con el código actual. La arquitectura propuesta conserva los dos paquetes MERN y organiza la transición por operaciones. El backlog ordena 12 entregas, con 11 decisiones pendientes y 12 grupos de casos de aceptación. El primer paso recomendado es aislar el desarrollo antes de cualquier prueba conectada.

La entrega tiene una limitación concreta: el sandbox rechazó la escritura en `.agents/skills/`. Las seis skills están redactadas en formato `SKILL.md` y disponibles para revisión en `docs/development/skills-propuestas/`. Su colocación en la ruta de descubrimiento queda pendiente.

## Entregables y archivos creados

| Entregable | Archivo y uso |
|---|---|
| GAP Analysis | [Análisis comparativo](../architecture/analisis-comparativo.md), con evidencia de Heladeria, patrones identificados en ServiciosEnc y brecha por fase. |
| TO-BE y organización frontend/backend | [Arquitectura objetivo](../architecture/arquitectura-objetivo.md), con diagrama, responsabilidades y mapa origen/destino por paquete. |
| Instrucciones y contribuciones | [AGENTS.md](../../AGENTS.md) y [CONTRIBUTING.md](../../CONTRIBUTING.md), con reglas del repositorio, Git, PR y Definition of Done. |
| Skills propuestas (seis archivos) | [technical-documentation](../development/skills-propuestas/technical-documentation/SKILL.md), [mern-development](../development/skills-propuestas/mern-development/SKILL.md), [security-review](../development/skills-propuestas/security-review/SKILL.md), [incremental-refactoring](../development/skills-propuestas/incremental-refactoring/SKILL.md), [testing-quality](../development/skills-propuestas/testing-quality/SKILL.md) y [database-integrity](../development/skills-propuestas/database-integrity/SKILL.md). |
| Estándares de programación y calidad | [Estándares](../development/estandares.md), con comprobaciones para API, datos, React y dependencias. |
| Trabajo y dependencias | [Backlog técnico y funcional](../roadmap/backlog-tecnico.md) por prioridad, riesgo, dependencias y criterio de salida. |
| Decisiones y aprobaciones | [Registro de decisiones](../roadmap/decisiones-pendientes.md), con alcance confirmado, preguntas abiertas, responsable de consulta y fase afectada. |
| Testing y aceptación | [Estrategia y matriz C01–C12](../testing/estrategia-y-aceptacion.md), con ejemplos sintéticos y resultados observables. |
| Refactorización | [Plan incremental](../roadmap/refactorizacion-incremental.md), con cortes, archivos implicados, validación y retorno. |
| Historia y producción | [Continuidad y datos](../development/continuidad-y-datos.md), con convivencia de versiones, conciliación y recuperación. |
| Ambientes | [Local y producción](../development/ambientes.md), con diferencias verificadas y propuesta para F1. |
| Informe de fase | Este archivo, `docs/reports/fase-0-fundamentos.md`, y el [acceso desde el roadmap](../roadmap/informe-fase-00.md) solicitado en el plan maestro. |

## Decisiones técnicas propuestas y autorizaciones pendientes

Se propone conservar la SPA y la API modular, separar composición y arranque, validar configuración antes de conectar, declarar permisos en Express y proyectar respuestas por finalidad. Para la refactorización, trasladar primero una lectura y comparar su contrato. Para los cambios de datos, desplegar primero lectores tolerantes y preservar colección, referencias e importes. Estos criterios requieren revisión antes de implementarse.

El responsable confirmó los requisitos funcionales. Siguen pendientes los permisos por operación, la sesión, el tratamiento de faltantes y correcciones, el precio histórico, las reglas de selección de turno, el uso histórico del clima y la clasificación del catálogo previo. También se requiere acordar orígenes, topología, restauración, criterios de corte y prioridades de UI. El registro identifica cada bloqueo. No se emitió ningún ADR de aprobación.

## Riesgos que condicionan el orden

| Riesgo | Consecuencia operativa | Medida propuesta |
|---|---|---|
| Destino o privilegios compartidos y bootstrap automático | Un arranque de desarrollo podría escribir en otro ambiente. | B01 antes de conectar y acreditación externa redactada de permisos y destino. |
| Autorización concentrada en UI y respuestas de cuenta demasiado amplias | Exposición de operaciones sobre inventario, usuarios o valores financieros. | B02/B03 con matriz por actor y objeto, proyecciones y pruebas negativas. |
| Escrituras separadas y doble cierre | Stock inconsistente o devolución duplicada. | B04 con conciliación por operación y ensayo de fallos/reintentos. |
| Precio actual aplicado al historial o cambio de modelo/colección | Liquidaciones inconsistentes o notas cuyos productos dejan de resolverse. | B05/B10 con ejemplos históricos sintéticos y conservación de identidad. |
| Despliegues incompatibles de API y SPA | Una jornada activa podría quedar sin posibilidad de cierre o comprobante. | Ensayar combinaciones de versiones y recuperar código y datos por separado. |

## Validación, archivos preexistentes y límites

- Al inicio, Git mostró un único archivo rastreado modificado en el árbol de trabajo: `server/config/Db.config.js`. Se verificó la selección exacta `Heladeria-dev` en el código. Antes y después coinciden sus bytes por SHA-256 y la entrada de índice. El cambio del desarrollador sigue sin preparar.
- El [plan maestro](../roadmap/plan-maestro-modernizacion-heladeria.md), el [AS-IS](../audit/analisis-inicial-as-is.md) y la [auditoría de ServiciosEnc](../reference/serviciosenc/auditoria-arquitectonica-serviciosenc.md) estaban sin seguimiento al inicio. Se leyeron completos. Sus huellas SHA-256 coinciden con las iniciales. Se consultó únicamente la copia local del informe de referencia.
- La revisión final incluye estado Git con archivos nuevos, rama y HEAD, inventario de Markdown, destinos de enlaces y rangos de referencias a líneas, bloque Mermaid y estructura de las seis skills. Cada propuesta contiene metadatos, procedimiento y criterio de finalización. Las nuevas rutas están sin seguimiento y el índice no tiene cambios preparados.
- Archivos preexistentes modificados por esta fase: ninguno. La evidencia sobre el software procede de lectura estática. Quedan sin verificar permisos efectivos de MongoDB, topología, contenido histórico, restauración, comportamiento visual y resultados de pruebas en ejecución.
- No se ejecutaron aplicación, lint, build, pruebas funcionales ni migraciones. No hubo instalaciones, acceso a archivos de entorno, bases o servicios externos, operaciones de integración ni despliegues.
- El rechazo del sandbox se respetó. Para completar el destino solicitado, el responsable puede colocar en un entorno autorizado cada `docs/development/skills-propuestas/<nombre>/SKILL.md` en `.agents/skills/<nombre>/SKILL.md` y verificar allí su descubrimiento. Esta sesión solo validó los archivos documentales disponibles.

## Recomendación para iniciar la Fase 1

Revisar **B01, aislamiento de ambientes**, como primer cambio. Solicitar a operación confirmación sin secretos de la identidad exclusiva de desarrollo, destino `Heladeria-dev`, puerto de API, orígenes y política de bootstrap. Preparar el alcance sobre conector, arranque, inicialización y proxy con participación del autor de la modificación local. El primer criterio es demostrar con configuración sintética que un destino incorrecto detiene el proceso antes de conectar, crear cuentas o escuchar. Si falla la validación, conservar el arranque detenido y restaurar solo la configuración verificada del ambiente correspondiente. La implementación de F1 requiere autorización expresa.

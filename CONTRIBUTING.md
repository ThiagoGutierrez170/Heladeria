# Contribuir a Heladeria

## Del backlog a una revisión

1. Elegir un elemento del [backlog](docs/roadmap/backlog-tecnico.md). Verificar rama, estado y cambios ajenos. Identificar el proceso de negocio, criterios de aceptación, consumidores y decisiones pendientes.
2. Presentar un alcance revisable con archivos previstos, dependencias, datos y contratos afectados, riesgos, pruebas y reversión. El responsable autoriza la implementación por fase o tarea. Documentar una decisión aprobada con fecha, responsable, alternativas y consecuencias en `docs/adr/` cuando exista.
3. `main` es la línea estable y `dev` la de integración. Para una tarea autorizada, proponer una rama corta desde `dev` actualizado. Usar `feature/`, `fix/`, `refactor/`, `test/` o `docs/` según la intención. `docs/project-foundation` corresponde a Fase 0. La creación de ramas y las operaciones de integración requieren autorización explícita.
4. Preparar una PR por cambio observable hacia `dev` cuando se autorice. Separar refactorización, modificación de reglas, rediseño y actualización de paquetes si pueden revisarse independientemente. El responsable decide integración y promoción a `main` tras revisar la evidencia operativa.

## Commits y contenido de una PR

Para commits autorizados, usar Conventional Commits con ámbito cuando aporte contexto. Ejemplos: `docs(arquitectura): documentar el cierre de notas`, `test(notas): caracterizar devoluciones al cierre`. Mantener cada mensaje vinculado a una intención y comprobar los archivos seleccionados.

La descripción de una PR debe permitir a otra persona reproducir la revisión: objetivo e ID del backlog, comportamiento anterior y esperado, ruta o pantalla afectada, compatibilidad con versiones y documentos previos, pruebas y resultados, riesgos, decisiones pendientes y cómo volver atrás. Para UI, incluir capturas con datos ficticios y al menos un recorrido completo. Para inventario, adjuntar conciliación de unidades e importes. Señalar cualquier restricción de entorno.

## Definition of Done para solicitar revisión

- Cada criterio del elemento tiene evidencia y un resultado explícito. Los controles bloqueados quedan pendientes junto con su impacto.
- El diff se limita al alcance y preserva cambios previos. Las rutas, datos, permisos y vistas afectados se revisaron con los [estándares](docs/development/estandares.md).
- La documentación describe el contrato vigente y distingue cambios propuestos. Las pruebas y el informe indican entorno, revisión y resultados reales.
- Una entrega productiva incluye compatibilidad entre versiones, recuperación de aplicación y tratamiento de datos. La aprobación de PR, integración y despliegue corresponde al responsable.

En Fase 0 la unidad de revisión es el conjunto de Markdown. El [informe consolidado](docs/reports/fase-0-fundamentos.md) registra el estado alcanzado.

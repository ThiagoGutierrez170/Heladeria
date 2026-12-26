# Contribuir a Heladeria

Aplicar [las reglas del proyecto](AGENTS.md). Formular la tarea con objetivo, alcance y aceptación del [backlog](docs/roadmap/backlog-tecnico.md). Presentar contratos afectados, riesgos y reversión. Registrar decisiones de arquitectura aprobadas en `docs/adr/` con fecha, responsable, alternativas y consecuencias.

`main` es la línea estable y `dev` la de integración. Proponer ramas cortas desde `dev` con prefijo `feature/`, `fix/`, `refactor/`, `test/` o `docs/`. Agrupar por intención revisable y usar Conventional Commits, por ejemplo `test(notas): caracterizar devoluciones al cierre`.

## Solicitud de revisión

Preparar una PR hacia `dev` con objetivo e ID, comportamiento anterior y esperado, compatibilidad, evidencia por criterio, riesgos, pendientes y reversión. En UI adjuntar capturas sintéticas y un recorrido completo. Para inventario conciliar las unidades e importes afectados. En entregas productivas describir recuperación de aplicación y datos. El responsable decide la integración y promoción a `main`.

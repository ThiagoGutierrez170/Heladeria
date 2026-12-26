---
name: incremental-refactoring
description: Extrae responsabilidades conservando el comportamiento observable.
---

# incremental-refactoring

1. Capturar un caso sintetico en el punto de entrada vigente. Extraer detras del contrato conservando metodos, claves, errores, casing de imports y nombres registrados en Mongoose, salvo cambios autorizados.
2. Repetir el caso por el mismo punto de entrada. Registrar defectos heredados y decisiones de negocio por separado.
3. Cerrar con comparacion antes/despues y una estrategia de reversion que preserve los documentos.

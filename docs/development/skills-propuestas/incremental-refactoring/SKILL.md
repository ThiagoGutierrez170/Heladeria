---
name: incremental-refactoring
description: Prepara o ejecuta una extracción de código autorizada conservando contratos y comportamiento observable.
---

# incremental-refactoring

Prepara o ejecuta una extracción de código autorizada conservando contratos y comportamiento observable.

## Procedimiento

1. Elegir una única operación, por ejemplo consultar una nota activa. Identificar pantalla, ruta, respuesta y modelos implicados. Capturar antes un ejemplo sintético comparable.
2. Extraer una responsabilidad detrás del punto de entrada vigente. Mantener método, claves, errores consumidos, imports con casing exacto y nombres registrados en Mongoose.
3. Repetir el caso inicial tras la extracción. Separar las diferencias deliberadas de los defectos heredados y mover estos últimos al backlog. Indicar cómo recuperar la versión previa sin transformar documentos.

## Criterio de finalización

Comparación antes/después por el mismo punto de entrada, diff limitado a la operación y reversión descrita. Si la extracción exige una regla nueva, registrar la decisión pendiente.

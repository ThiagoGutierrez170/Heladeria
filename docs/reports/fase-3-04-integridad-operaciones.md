# B04 · Fase 3.4 · Integridad de operaciones comerciales

**19/12/2026 · Rama `refactor/note-integrity` · Lista para revisión.** Crear, editar, recargar, finalizar y corregir confirman cantidades, estado, importes y recibo técnico en una escritura de la nota. La baja física comprueba la revisión observada antes de eliminar. Se conservaron los cambios locales de 3.3. [Contrato de 3.2](fase-3-02-contratos-y-decisiones-comerciales.md) · [Evidencia de 3.3](fase-3-03-eliminacion-deposito-tipos-y-turnos.md)

## Contrato implementado

| Operación | Confirmación y tratamiento del reintento |
|---|---|
| Crear | El cliente genera una clave antes de enviar. La nota guarda la clave de alta y el titular autenticado. Un índice único parcial sobre ambos campos arbitra altas concurrentes. El handler espera la inicialización del modelo. Si dos envíos colisionan, relee el recibo y devuelve el mismo ID y revisión. |
| Editar, recargar, cerrar y corregir | La solicitud lleva `claveOperacion` y `revision`. La API busca primero el recibo por nota, titular y clave. La clase de operación y la huella del cuerpo original permiten reconocer un reintento incluso después de otras ediciones o del cierre. La misma clave con otro contenido devuelve 409. Una operación nueva usa el estado como condición de escritura y el control de concurrencia optimista de Mongoose sobre `__v`. |
| Consultar resultado | `GET /api/nota/operaciones/:clave` recupera la confirmación del alta para su titular. Para una nota conocida se añade `?notaId=…`. La respuesta contiene ID de nota, clave, operación y revisión confirmada. El cliente consulta la nota por separado para leer su versión vigente. Los recibos y sus huellas se excluyen de la serialización comercial. |
| Eliminar | La confirmación en la interfaz envía la revisión vista. La consulta de borrado requiere ID, estado y revisión. Un cambio concurrente impide la baja obsoleta. Tras la baja, la nota y sus recibos dejan de existir. Repetir por ID devuelve 404. La ausencia del recibo de alta, por sí sola, no permite distinguir entre un envío que nunca llegó y una nota eliminada. |

En el navegador, la clave pendiente se conserva en `sessionStorage` por titular y ruta. Tras una respuesta incierta, el siguiente intento consulta la confirmación. Para un alta sin recibo, se requiere conciliación y confirmación explícita antes de crear otra intención. Si el operador cancela, conserva lo escrito en el formulario montado. Esta fase guarda la clave técnica. La recuperación del contenido de los cuatro formularios corresponde a RF-07.

## Cantidades y liquidación

La API acepta unidades enteras seguras desde cero. Comprueba también que la suma de inicial y recargas sea representable. El cierre contrasta cada devolución con las unidades entregadas del producto. Rechaza claves de producto ajenas, fracciones, negativos y excesos. Una devolución omitida de un producto conocido equivale a cero. Si falla la segunda línea o su precio, los cambios calculados en memoria para la primera quedan sin confirmar.

El cierre conserva devueltas y vendidas por renglón. La corrección directa acepta hasta la cantidad entregada, recalcula la devolución complementaria y guarda los tres totales junto con la revisión. Se mantiene la política de precios vigente. B05 aplicará D05. La forma comercial de la factura, la presentación a precio base, la descarga PNG, el clima, los tipos, los turnos y la autorización siguen cubiertos por las regresiones afectadas.

## Verificación

Windows con Node v24.18.0, datos sintéticos, routers Express y documentos Mongoose reales sobre colecciones simuladas. Los recorridos de cliente usan React, Axios y DOM aislado.

| Escenario | Resultado observado |
|---|---|
| Alta simultánea y pérdida de respuesta | Las dos peticiones llegaron al punto de inserción. El doble simuló la restricción única y la colisión. Quedó una nota y ambas respuestas identificaron la misma confirmación. |
| Recarga repetida o intencional | Dos envíos simultáneos de 3 con la misma clave dejaron una sola entrega. Una nueva clave sobre la revisión siguiente elevó el acumulado a 6. El reintento tardío recuperó la revisión original después de editar y cerrar. |
| Recarga frente a cierre | Se suspendió la primera escritura y se confirmó la segunda, en ambos órdenes. La operación obsoleta recibió 409. Solo la ganadora aumentó la revisión. Cuando ganó el cierre, la recarga tardía dejó intactas las cantidades liquidadas. |
| Fallo parcial y recuperación | Un error en la lectura del segundo precio y otro justo antes de guardar dejaron la nota idéntica a la relectura inicial, sin recibo. Un reintento válido confirmó una vez. |
| Devoluciones y corrección | Se rechazaron negativos, fracciones, valores de tipo incorrecto, exceso y suma fuera del rango seguro. En un mismo cierre se devolvieron todas las unidades de un producto y cero de otro. Una corrección hasta las 11 entregadas dejó devolución cero y costo/base/venta de 30/45/73 en la nota de dos productos. |
| Operación desde el navegador | Los formularios enviaron claves y revisiones. Se verificaron la corrección a cero, la revisión en la baja, la recuperación de un alta confirmada y la cancelación de un alta incierta tras una consulta sin recibo. En ambos casos de respuesta perdida hubo un solo POST. |

**37/37 pruebas afectadas de servidor y 39/39 de cliente aprobadas**, sin fallos, cancelaciones ni omisiones. Se ejecutaron además los diagnósticos de cantidades e historial y el de remontaje. Las 121 pruebas de B03 y los resultados de 3.3 son antecedentes. La aceptación integral de B04 queda pendiente de su cierre.

```powershell
node --test --test-reporter=spec server/tests/characterization/nota-activa.test.js server/tests/characterization/cantidades-liquidaciones.test.js server/tests/characterization/autorizacion-notas.test.js server/tests/characterization/historial-comprobantes.test.js server/tests/characterization/integridad-operaciones.test.js
node --test --test-reporter=spec cliente/tests/characterization/recorridos-dom.test.js cliente/tests/characterization/sesion-dom.test.js
node --test --test-reporter=spec server/tests/characterization/diagnosticos-cantidades.js server/tests/characterization/diagnosticos-historial.js
node --test --test-reporter=spec cliente/tests/characterization/diagnostico-remontaje.js
git diff --check
```

## Archivos y pendientes

- **API y persistencia.** `nota.models.js`, `nota.routes.js`, `notas.controller.js` y `operaciones-nota.js` contienen el índice, los recibos privados, las guardas de estado y revisión, la consulta de confirmación y las validaciones.
- **Interfaz.** `useOperacionNota.js` y las pantallas `CrearNota`, `EditarNota`, `RecargarCatalogo`, `FinalizarNota`, `EditarFinalizado`, `NotaActiva` y `DetalleNota` coordinan las claves, la revisión leída y los envíos.
- **Pruebas.** Se adaptaron los fixtures de persistencia, formularios y DOM, las caracterizaciones de cantidades, historial, autorización y recorridos, y el diagnóstico de reintentos. Los nuevos intercalados y rechazos reproducibles están en `integridad-operaciones.test.js`.
- **Riesgo operativo.** La evidencia aislada verifica los filtros de escritura y el comportamiento ante una colisión simulada. Verificar el índice único efectivo, los permisos para crearlo, la durabilidad y la concurrencia del motor requiere un ensayo con un destino aislado autorizado. Los recibos crecen mientras viva la nota. Queda pendiente contrastar su tamaño con el volumen operativo.
- **Alcance posterior.** La baja física limita la confirmación al tiempo de vida de la nota. El historial comercial agrupado por recarga y su edición corresponden a 3.5. Las capturas de precios unitarios corresponden a B05. El corte y su reversión permanecen bajo RF-08. Este incremento no ejecutó migraciones ni conexiones a MongoDB.

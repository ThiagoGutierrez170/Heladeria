# Fase 2A · Primer bloque de caracterización de nota activa

**7 de diciembre de 2026 · Rama `test/characterization` · Referencia `211b5bb`.** Se implementaron los dos casos autorizados, T01 y T02. Se dividió T01 en dos pruebas para distinguir la lectura exitosa de la respuesta por ID ausente. Las tres pruebas nuevas y las 33 de B01 pasaron en dos ejecuciones independientes.

## Objetivo y alcance

Proteger el contrato vigente de lectura de nota activa y la identidad de sus documentos antes de las extracciones. Al inicio del bloque ya había nueve Markdown modificados y dos informes de planificación sin seguimiento. Este bloque añade únicamente [nota-activa.test.js](../../server/tests/characterization/nota-activa.test.js) y el presente informe. Se conservaron las fuentes, ambas suites B01, los manifiestos y lockfiles. [Plan aprobado](fase-2a-plan-caracterizacion.md) · [Requisitos de producto](revision-requisitos-stock-y-borradores.md)

## Aislamiento y datos

- Antes de la primera importación de los modelos, y de nuevo al preparar cada prueba, el arnés desactiva `bufferCommands`, `autoCreate` y `autoIndex`. Vigila la conexión predeterminada, bloquea `Connection.openUri`, conexión TCP y escucha de servidores, y falla si se intenta una de estas operaciones aunque se capture el error. El evento de colección `operation-start` bloquea cualquier operación que exceda las lecturas sustituidas. Cada prueba comprueba cero intentos inesperados y conexión desconectada al terminar. Se retiran el listener y los dobles y se restituyen las opciones, incluida la ausencia de un valor previo. [Preparación por prueba](../../server/tests/characterization/nota-activa.test.js#L16)
- Para T01 se despacha el GET con `router.handle` y se espera la llamada a `res.json`. La respuesta se serializa a JSON para comprobar los IDs como los recibiría la SPA. Se ejecutan el enrutamiento, el controlador, el casteo de ID, la hidratación y los dos `populate` de Mongoose. Solo se sustituyen `Nota.collection.findOne` y, para el éxito, los dos `collection.find` que devuelven cursores mínimos. Los dobles de referencias comprueban ID y proyección. Ningún doble calcula cantidades. [Lecturas y despacho](../../server/tests/characterization/nota-activa.test.js#L75)
- Cada prueba construye datos sintéticos nuevos con ObjectId fijos. T02 usa los tres modelos reales, valida los documentos en memoria y serializa sus identificadores e importes. El fixture del producto aporta `stock` y `cantidadCaja` únicamente para satisfacer los campos obligatorios actuales. RF-06 preserva las cantidades de nota. RF-07 queda fuera de este GET de lectura. RF-08 limita la caracterización de colecciones y referencias a esta versión.

## Resultados dinámicos

| Caso y prueba | Estímulo | Resultado observado en ambas pasadas |
|---|---|---|
| T01 · detalle activo | GET al sufijo `/activas/:id` del router real con el ID de la nota de prueba | 200. IDs de nota, vendedor y producto correctos. Playa y clima de la nota, nombre y apellido del vendedor, nombre e imagen del producto presentes. Una línea con inicial 7, recargas `[3]` y total 10. Una lectura de nota, una de vendedores y una de productos. Cero escrituras. |
| T01 · ausencia | Mismo recorrido con otro ObjectId válido | 404 con `error: 'Nota activa no encontrada'`. Una consulta por el ID recibido, sin lecturas de referencias ni escrituras. |
| T02 · identidad y esquema | Construir y validar Nota, Helado y Vendedor. Resolver las referencias declaradas y serializar a JSON | `catalogo[].helado_id` refiere al modelo registrado `Helado` y `vendedor_id` a `Vendedor`. Las colecciones efectivas son `notas`, `helados` y `vendedors`. Se conservaron IDs de nota, vendedor, producto y renglón. `totalCosto=16`, `totalBase=24` y `totalVenta=40` conservaron sus valores independientes. |

Los tres importes de T02 son valores testigo para detectar pérdidas o cruces de campos al validar y serializar. Su cálculo en el cierre pertenece a otro bloque. [Modelo de nota](../../server/src/models/nota.models.js) · [Prueba T02](../../server/tests/characterization/nota-activa.test.js#L141)

## Montaje y consumidor comprobados por lectura de fuente

Express monta el router en `/api/nota`, y el router asocia `GET /activas/:id` con `TraerNotaActiva`. La ruta pública resultante es `GET /api/nota/activas/:id`. La prueba despacha el sufijo del router sin importar el arranque. [Montaje](../../server/server.js#L27) · [Router](../../server/src/routes/nota.routes.js#L8) · [Controlador](../../server/src/controllers/notas.controller.js#L52)

En React, `/nota-activa/:id` monta `NotaActiva`, que toma el parámetro, pide `/nota/activas/` seguido del ID con la instancia Axios y consume `response.data`. El componente lee playa/clima, nombre y apellido del vendedor, ID, imagen y nombre del producto y `cantidadTotal`. T01 contrasta esos campos en el JSON del controlador. El prefijo Axios y el montaje del componente se revisaron estáticamente. El DOM, el transporte HTTP y el arranque Express completo quedaron fuera de la ejecución. [Ruta React](../../cliente/src/App.jsx#L114) · [Instancia Axios](../../cliente/src/utils/api.js) · [Prefijo](../../cliente/src/utils/apiBaseUrl.js) · [Consumidor](../../cliente/src/components/Notas/NotaActiva.jsx)

## Ejecución y sensibilidad

Node `v24.18.0`, Express `4.21.1` y Mongoose `8.7.3`, con las dependencias ya instaladas. Cada pasada arrancó procesos nuevos. Las cifras expresan pruebas automatizadas, no el número de filas de la matriz.

| Grupo | Pasada 1 | Pasada 2 |
|---|---:|---:|
| B01 servidor | 28/28 | 28/28 |
| B01 cliente | 5/5 | 5/5 |
| B02 servidor · T01 | 2/2 | 2/2 |
| B02 servidor · T02 | 1/1 | 1/1 |
| **Total** | **36/36** | **36/36** |

Comandos ejecutados en cada pasada desde el directorio del paquete correspondiente.

```powershell
# server/
node --check tests/characterization/nota-activa.test.js
node --test --test-reporter=tap tests/environment.test.js tests/characterization/nota-activa.test.js

# cliente/
node --test --test-reporter=tap tests/apiBaseUrl.test.js
```

**Control negativo independiente.** Entre las pasadas se cambió únicamente la expectativa de `item.cantidadTotal` de 10 a 11. Desde `server/` se ejecutó `node --test --test-reporter=tap --test-name-pattern="el detalle activo devuelve" tests/characterization/nota-activa.test.js`. T01 falló con `ERR_ASSERTION`, valor real 10, esperado 11 y código de salida 1. Un bloque `finally` restauró inmediatamente los bytes originales. Se comprobó igualdad de SHA-256 y la segunda pasada aprobó con la expectativa 10. Este fallo deliberado se cuenta por separado.

## Hallazgos, límites y revisión

- El controlador usa `findById` sin filtrar por estado. Los resultados acreditan lectura de una activa y ausencia por ID válido. La política para una finalizada sigue en R09. Conviene resolverla cuando se revise el alcance de las lecturas por estado. [Consulta actual](../../server/src/controllers/notas.controller.js#L52)
- La colección de vendedores se llama efectivamente `vendedors` en esta revisión. Al extraer estos modelos, repetir el bloque para detectar cambios involuntarios de colección. Para v2, acordar sus propios nombres y comprobar la integridad dentro de la base nueva.
- La población y sus proyecciones se verifican contra cursores sintéticos. Resolución por el motor MongoDB, índices, permisos y topología productiva requieren evidencia propia. En las pruebas nuevas los bloqueos de conexión, escucha y persistencia inesperada registraron cero intentos. B01 conservó su aislamiento original. No se usaron entornos reales, servidores ni Atlas.
- `node --check` y `git diff --check` pasaron. La revisión de los dos archivos nuevos cubre espacios, contenido y posibles secretos por separado del diff con seguimiento. Solo contienen código de prueba, fixtures sintéticos y documentación. T03 y los bloques siguientes quedan pendientes de revisión y autorización.

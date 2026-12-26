# Fase 2A · Cantidades y liquidaciones de notas

**8 de diciembre de 2026 · B02, tercer bloque · Rama `test/characterization` · Revisión `211b5bb` con los dos bloques previos en el árbol local.**

Los cinco casos T10, T11, T12, T13 y T22 cumplieron sus expectativas. Pasaron las 48 pruebas anteriores y las 9 nuevas en dos ejecuciones independientes. El ciclo de referencia cerró con 8 unidades vendidas, costo 16, base 24 y venta 40. En el diagnóstico de concurrencia, una recarga llegó a modificar una nota que ya se había liquidado. El cuarto bloque queda pendiente de autorización.

## Objetivo y archivos del bloque

Caracterizar las cantidades, la identidad de los productos y los tres importes de la nota a través del router vigente. Las expectativas proceden de la matriz actualizada y los resultados previos constituyen la línea base. [Plan de caracterización](fase-2a-plan-caracterizacion.md) · [Requisitos revisados](revision-requisitos-stock-y-borradores.md) · [Primer bloque](fase-2a-01-caracterizacion-nota-activa.md) · [Segundo bloque](fase-2a-02-caracterizacion-sesiones-y-maestros.md)

| Archivo nuevo | Contenido |
|---|---|
| [cantidades-liquidaciones.test.js](../../server/tests/characterization/cantidades-liquidaciones.test.js) | Ocho escenarios individuales y un recorrido integrado. |
| [persistencia-notas.js](../../server/tests/characterization/persistencia-notas.js) | Fixtures por prueba, lecturas independientes y confirmación en memoria de operaciones de colección. |
| [diagnosticos-cantidades.js](../../server/tests/characterization/diagnosticos-cantidades.js) | Doce ensayos observacionales ejecutables por separado. Cada paso emite estado, identificadores, cantidades, importes y saldos heredados. |
| Este informe | Resultados de regresión, mediciones diagnósticas y límites. |

## Aislamiento y alcance

Cada prueba instala el aislamiento antes de importar los modelos y el router. El arnés compartido desactiva buffering, creación de colecciones e índices, bloquea apertura de conexión, conexión TCP, escucha y operaciones de colección inesperadas. Al terminar comprueba los intentos inesperados y el estado desconectado, retira el listener y restaura las opciones. El contexto de `node:test` restaura los dobles. Las pruebas usan `node:assert/strict`. [Arnés compartido](../../server/tests/support/router-aislado.js)

El despacho ejecuta el router Express, los controladores, la hidratación, `populate`, la validación al guardar y la generación de escrituras de Mongoose. Cada lectura de colección devuelve una copia. Los mapas reciben exclusivamente los datos de la inserción o los cambios emitidos por Mongoose al actualizar. El doble admite las formas de `$set`, `$push/$each` e incremento de versión utilizadas, y respeta `__v` cuando figura en el filtro. Un fallo antes de confirmar deja intacto ese documento. Ningún doble calcula entregas, vendidas, precios ni totales. La relectura consulta una copia del registro guardado por separado de la respuesta serializada.

H1, H2, el vendedor y los renglones precargados usan IDs sintéticos fijos. Las altas y renglones reconstruidos conservan los IDs generados por el modelo durante cada ejecución. Se comparan sus relaciones y los IDs devueltos con los persistidos. RF-08 limita esta comprobación a la versión actual. El campo de cajas permite validar los productos del fixture. Los saldos solo se miden en los diagnósticos de escrituras heredadas. RF-06 centra la aceptación en las cantidades y liquidaciones de la nota. No fue necesario investigar R01.

El cliente llama a la API desde las pantallas de alta, lista, edición, recarga y cierre. `FinalizarNota` consume `cantidadTotal` y envía devoluciones por ID. Express monta el router en `/api/nota`. Se comprobó en fuente que el detalle general consume mínima, base y venta, el del supervisor consume subtotal y total de venta, y la factura consume base. La comprobación dinámica de este bloque termina en el JSON del router y la nota persistida en memoria. RF-05 y la experiencia móvil requieren evidencia en dispositivo. [App](../../cliente/src/App.jsx) · [Axios](../../cliente/src/utils/api.js) · [FinalizarNota](../../cliente/src/components/Notas/FinalizarNota.jsx) · [Montaje](../../server/server.js#L27) · [Router](../../server/src/routes/nota.routes.js) · [Controladores](../../server/src/controllers/notas.controller.js) · [Modelo](../../server/src/models/nota.models.js) · [Detalle general](../../cliente/src/components/Notas/DetalleNota.jsx) · [Detalle supervisor](../../cliente/src/components/Notas/Supervisores/DetalleNota.jsx) · [Factura](../../cliente/src/components/Notas/Factura.jsx)

## Resultados individuales de la matriz

| Caso | Operación y expectativa | Resultado observado en ambas pasadas |
|---|---|---|
| T10 | Abrir con 8 de H1 y listar junto a una finalizada | POST 201. Activa con el vendedor, H1 e inicial 8. GET 200 con una sola nota y vendedor poblado. La finalizada siguió almacenada. |
| T11 | Editar de 8 a 7. En otro fixture retirar H2 con inicial 2 y recarga 1 | Ambos PUT dieron 200 con `mensaje,nota`. El primer registro quedó con inicial 7. En el segundo quedó únicamente H1 con inicial 7 y recargas `[3]`. |
| T12 | Recargar 3 a H1. En otro fixture entregar 2 de H2 por primera vez | Ambos PUT dieron 200. H1 conservó su renglón y quedó con inicial 7 y recargas `[3]`. Al incorporar H2 se conservaron los datos de H1 y se creó un renglón distinto con inicial 2 y recargas vacías. |
| T13 | Devolver 2 de 10. En otro fixture intentar devolver 11 | El cierre respondió 200 con `message`. Quedó finalizada con 8 vendidas, precio base 3, subtotal 24 y totales 16/24/40. El exceso respondió 400 con `error`. La relectura coincidió con toda la nota activa anterior. |
| T22 | H1 con 4 a precios 2/3/5, H2 con 3 a 4/6/9. Devolver 4 y 0 respectivamente | Cierre 200. Persistieron ambos productos y sus IDs de renglón. Vendidas 0 y 3, subtotales base 0 y 18. La nota finalizada conservó costo 12, base 18 y venta 27. |

## Conciliación del ciclo integrado

Una sola nota creada por el POST recorrió los cuatro handlers de escritura. En cada paso se releyeron el ID de nota y vendedor, el renglón de H1, las cantidades, el estado y los tres importes. El GET de detalle permitió verificar las 10 entregadas que recibe el formulario. El esquema conserva inicial, recargas y vendidas. La devolución de 2 procede del cuerpo del cierre. [Controlador de cierre](../../server/src/controllers/notas.controller.js#L532) · [Modelo de nota](../../server/src/models/nota.models.js)

| Paso | Código | Estado persistido | Inicial | Recargas | Vendidas | Costo / base / venta |
|---|---:|---|---:|---|---:|---|
| Apertura | 201 | activo | 8 | [] | 0 | 0 / 0 / 0 |
| Edición | 200 | activo | 7 | [] | 0 | 0 / 0 / 0 |
| Recarga | 200 | activo | 7 | [3] | 0 | 0 / 0 / 0 |
| Detalle activo, 10 entregadas en la respuesta | 200 | activo | 7 | [3] | 0 | 0 / 0 / 0 |
| Cierre con devolución de 2 | 200 | finalizado | 7 | [3] | 8 | **16 / 24 / 40** |

## Diagnósticos y defectos heredados

Cuatro filas R de la matriz dieron lugar a doce ensayos. Las observaciones siguientes se reprodujeron en las dos pasadas de diagnóstico. El runner comprueba que se alcanza el punto de fallo o intercalado previsto y que se mantiene el aislamiento. Los códigos y discrepancias se registran como evidencia para revisar. Las regresiones obligatorias se ejecutan en otro archivo.

### R02 · Fallos parciales

Se inició una nota con H1/H2 de 4/3 unidades, saldos auxiliares 30/30 y devoluciones 2/1. Se inyectó un error antes de la escritura seleccionada y se retiró antes de reintentar.

| Punto de fallo | Tras el error 500 | Tras el reintento 200 |
|---|---|---|
| Escritura de H2 | Maestros 32/30. Nota activa con vendidas 0/0 e importes cero. | Maestros 34/31. Nota finalizada con vendidas 2/2 e importes 12/18/28. |
| Escritura final de la nota | Maestros 32/31. Nota activa con vendidas 0/0 e importes cero, aunque el controlador ya había calculado el cierre. | Maestros 34/32. Nota finalizada con vendidas 2/2 e importes 12/18/28. |

El reintento completó la liquidación y volvió a aplicar los abonos ya confirmados. La modernización debe permitir reconocer qué operación se completó al recuperar un cierre. RF-06 prevé retirar esas escrituras en los maestros.

### R03 · Operaciones concurrentes

El ensayo detuvo la primera petición al entrar en la escritura de nota, ejecutó la segunda hasta obtener su respuesta y después reanudó la primera. Ambas habían partido de una nota activa con inicial 8. El intercalado usa una llamada esperada con `await`, sin temporizadores.

| Primera y segunda petición | Estado intermedio y final |
|---|---|
| Edición a 7, luego recarga de 3 | La edición ya había llevado el saldo de H1 de 30 a 31. La recarga respondió 200 y guardó inicial 8 con `[3]`. Al reanudarse, la edición recibió 500 por conflicto de versión. Persistió la nota activa de la recarga con totales cero. El saldo quedó en 28 e incluyó el efecto previo de la edición rechazada. |
| Recarga de 3, luego cierre con devolución de 2 | El cierre respondió 200 con 6 vendidas e importes 12/18/30. La recarga reanudada también respondió 200 y añadió `[3]` al renglón finalizado. El resultado contiene 11 entregadas, devolución solicitada de 2 y solo 6 vendidas. Quedaron 3 unidades fuera de la liquidación. |

### R04 · Reintentos después de perder la respuesta

Se observó el resultado del servidor, se descartó para el solicitante y se reenvió el mismo cuerpo. El experimento reproduce la incertidumbre **después** de confirmar la escritura. En RF-07 ese estado puede aparecer al recuperar un borrador móvil.

| Operación | Primer envío y repetición |
|---|---|
| Crear | 201 y 201. Dos notas activas de IDs distintos, ambas con 8 del mismo producto. |
| Editar | 200 y 200. Misma nota, inicial 7 y saldo 31 en ambos intentos. El controlador reconstruyó el renglón con otro ID y la versión pasó de 1 a 2 en el reintento. |
| Recargar | 200 al entregar 3 y 200 al repetir. Las recargas pasaron de `[3]` a `[3,3]`. Una nueva entrega intencional de 3 también obtuvo 200 y dejó `[3,3,3]`. El resultado suma 16 entregadas frente a las 13 correspondientes a las dos entregas intencionales sobre la inicial 7. |
| Cerrar | 200 y 200. En ambos casos finalizada, 8 vendidas y 16/24/40. El saldo auxiliar de H1 pasó de 30 a 32 y después a 34 por la misma devolución. |

Para B04 y RF-07 queda distinguir el reintento del mismo envío de una nueva entrega, incluso si el dispositivo perdió la respuesta de creación antes de conocer el ID. También queda decidir cómo verificar la versión vigente antes de recuperar una edición.

### R06 · Devolución, corrección y anulación

| Estímulo sobre 7 iniciales y recarga de 3 | Código | Estado y liquidación tras la relectura |
|---|---:|---|
| Devolver −1 | 200 | Finalizada, 11 vendidas sobre 10 entregadas. Costo 22, base 33, venta 55. |
| Devolver 0,5 | 200 | Finalizada, 9,5 vendidas. Costo 19, base 28,5, venta 47,5. D04 debe resolver la política de fracciones. |
| Devolver 11 | 400 | Activa, 0 vendidas e importes cero. |
| Corregir a 8 una finalizada con 7 vendidas y 14/21/35 | 400 | Persistieron las 7 vendidas y los tres importes. La corrección aplicó el límite de la inicial aunque se habían entregado 10. |
| Corregir esa nota a 6 con precios vigentes 4/6/9 | 200 | Finalizada con 6 vendidas. Conservó base unitaria histórica 3 y subtotal 18. Recalculó costo 24 y venta 54 con precios vigentes. |
| Anular esa nota corregida | 200 | La relectura devolvió cero notas. El saldo auxiliar permaneció en 30. La colección simulada perdió el documento que contenía la liquidación. |

## Validaciones reproducibles

Node `v24.18.0`, Windows, dependencias locales existentes. Cada pasada inició procesos nuevos. Hubo cero fallos, cancelaciones y omisiones del runner.

| Grupo | Pasada 1 | Pasada 2 |
|---|---:|---:|
| B01 servidor | 28/28 | 28/28 |
| B01 cliente | 5/5 | 5/5 |
| B02 primer bloque | 3/3 | 3/3 |
| B02 segundo bloque | 12/12 | 12/12 |
| B02 tercer bloque, 8 individuales + 1 integrado | 9/9 | 9/9 |
| **Regresión obligatoria** | **57/57** | **57/57** |
| Diagnósticos independientes R02/R03/R04/R06 | 2 + 2 + 4 + 4 | 2 + 2 + 4 + 4 |

Comandos desde la raíz del repositorio, con archivos explícitos.

```powershell
node --test --test-reporter=tap server/tests/environment.test.js server/tests/characterization/nota-activa.test.js server/tests/characterization/sesiones-usuarios.test.js server/tests/characterization/maestros.test.js server/tests/characterization/cantidades-liquidaciones.test.js
node --test --test-reporter=tap cliente/tests/apiBaseUrl.test.js
node --test --test-reporter=tap server/tests/characterization/diagnosticos-cantidades.js
node --check server/tests/characterization/cantidades-liquidaciones.test.js
node --check server/tests/characterization/persistencia-notas.js
node --check server/tests/characterization/diagnosticos-cantidades.js
git diff --check
```

Los tres controles de sintaxis y el control del diff pasaron. Se revisaron los cuatro archivos nuevos por separado, incluidos espacios finales, marcadores de conflicto, enlaces y posibles secretos. La comparación de estado y huellas de los archivos locales preexistentes preservó los dos bloques previos y la documentación del desarrollador. La aplicación, la configuración de base y los paquetes quedaron fuera del cambio.

## Límites y decisiones pendientes

La evidencia cubre el contrato del router y las escrituras que construyen los modelos en estos escenarios. El almacenamiento simulado representa la confirmación de un documento. Las garantías de durabilidad, transacciones, índices y concurrencia del motor requieren pruebas independientes en un destino de desarrollo autorizado. El ensayo de respuesta perdida tampoco mide transporte real, recuperación en navegador ni continuidad en un dispositivo. Las pruebas se ejecutaron sin servidores, conexión externa ni archivos de entorno reales.

Para B04 conviene priorizar el cruce recarga/cierre y la identificación de un envío incierto. D04/D05 requieren acuerdo del responsable sobre unidades admitidas, precios históricos al corregir y trazabilidad de la anulación. Los diagnósticos se conservan para contrastar esas decisiones cuando se autorice implementarlas. El presente bloque queda listo para revisión.

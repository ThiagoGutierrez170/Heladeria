# Fase 2A · Segundo bloque de caracterización de sesiones y maestros

**7 de diciembre de 2026 · `test/characterization` · referencia `211b5bb` · Node `v24.18.0`.** Los siete casos autorizados se cubrieron con 12 pruebas nuevas. En dos pasadas independientes de la versión final aprobaron 48 de 48, incluidas las 36 pruebas anteriores. R07 y R08 quedan como hallazgos defensivos para B03 y fuera del cómputo de casos ejecutados.

## Objetivo y cambios

El bloque caracteriza sesiones, cuentas, catálogo, vendedores, protección de referencias y respuestas de error de la API actual. La planificación y los resultados del primer bloque sirvieron de línea base. Al comenzar ya existían nueve Markdown modificados, tres documentos sin seguimiento y la suite de nota activa sin seguimiento. Se preservaron esos cambios y las aserciones de T01/T02. [Matriz aprobada](fase-2a-plan-caracterizacion.md) · [Requisitos actualizados](revision-requisitos-stock-y-borradores.md) · [Primer bloque](fase-2a-01-caracterizacion-nota-activa.md)

| Archivo | Cambio en este bloque |
|---|---|
| [sesiones-usuarios.test.js](../../server/tests/characterization/sesiones-usuarios.test.js) | Nuevo. Seis pruebas para T03, T04 y T05. |
| [maestros.test.js](../../server/tests/characterization/maestros.test.js) | Nuevo. Seis pruebas para T06, T08, T09 y T18. |
| [router-aislado.js](../../server/tests/support/router-aislado.js) | Nuevo. Reutiliza el aislamiento y despacho aprobados. Añade cabeceras, cuerpo y preparación de identidades de prueba. |
| [maestro-en-memoria.js](../../server/tests/support/maestro-en-memoria.js) | Nuevo. Conserva el documento insertado y aplica los campos actualizados por Mongoose. Se usa en las tres secuencias de alta y edición. |
| [nota-activa.test.js](../../server/tests/characterization/nota-activa.test.js) | Modificado para llamar al arnés compartido. Mantiene los fixtures de nota, los dos escenarios de T01 y las comprobaciones de T02. |
| Este informe | Nuevo. Resultados, límites y decisiones que quedan abiertas. |

## Aislamiento y alcance de la evidencia

Antes de importar modelos y routers se desactivan buffering, creación de colecciones e índices. En cada prueba B02 se interceptan apertura de conexión Mongoose, conexión TCP y escucha de servidores. Un listener detiene cualquier operación de colección que no se haya sustituido expresamente. Al terminar, el arnés exige cero intentos inesperados y conexión desconectada, retira el listener y restaura las opciones. El contexto de `node:test` restaura los dobles y la propiedad de entorno sustituida. B01 conserva su aislamiento original.

Cada caso despacha el método y el sufijo de ruta mediante `router.handle`. Se ejecutan router, controlador, validaciones aplicables del modelo y construcción de consultas reales. La respuesta se serializa a JSON. Se sustituyen las operaciones de colección concretas utilizadas por el caso. Las listas verifican filtro, proyección u orden enviados al driver antes de devolver las filas de prueba. Las bajas miden el número de eliminaciones y el estado del maestro. Los dobles viven solo durante la prueba.

Las firmas, contraseñas y sales son efímeras. Para las pruebas de sesión se sustituye temporalmente `process.env` por un objeto sintético con la firma del caso. Se usan `bcryptjs` y `jsonwebtoken` reales. Las comparaciones de clave producen booleanos. Los datos funcionales y el resultado son reproducibles sin fijar el valor de un hash, token, hora de emisión o ID generado por el alta de usuario. Las operaciones administrativas llevan la identidad sintética prevista. Ninguna prueba requiere configuración real, socket, arranque de Express ni conexión a MongoDB.

El prefijo `/api` y las rutas de la SPA se comprobaron en fuente. Login, cuentas, catálogo y vendedores usan la instancia Axios con los sufijos de los routers. T18 comprueba el contrato de factura en el router de notas. La evidencia dinámica cubre los handlers y su JSON. La navegación por rol, el montaje HTTP completo y el comportamiento del navegador quedan fuera de estas ejecuciones. [Montaje Express](../../server/server.js#L25) · [App](../../cliente/src/App.jsx) · [Axios](../../cliente/src/utils/api.js)

## Resultados por caso

| Caso | Pruebas | Resultado observado en las dos pasadas |
|---|---:|---|
| T03 · Sesión | 3 | Administrador, usuario y supervisor sintéticos iniciaron sesión con 200. La firma del JWT se verificó independientemente y sus claims conservaron ID y rol. El verificador devolvió la misma identidad y logout respondió 200 con mensaje. |
| T04 · Rechazos | 2 | Una clave incorrecta para cuenta conocida y un JWT auténtico del ensayo ya vencido devolvieron 401. La respuesta contenía solo la clave `error`. Se comprobó que el mensaje no incluyera la clave presentada, hash de la cuenta o token correspondiente. |
| T05 · Gestión de usuarios | 1 | Alta 201 con ID. Listado público 200 con ID, nombre de usuario, correo y rol. Detalle y edición 200. Cambiar nombre y rol conservó ID y validez de la clave anterior. Tras sustituir la clave, bcrypt aceptó la nueva y rechazó la anterior. Baja 200 y consulta posterior 404. |
| T06 · Catálogo | 1 | Alta 201. De tres productos, se solicitaron y devolvieron los dos activos por precio de venta ascendente. Detalle 200. La edición parcial y su relectura conservaron el ID, el costo 2, la base 3 y la venta 5, con nombre e imagen nuevos. Los campos de depósito solo completan el alta bajo el esquema actual. |
| T08 · Vendedores | 1 | Alta 201, lista 200 con activo primero e inactivo presente, detalle 200 del ID creado. Editar el checkbox con `off` devolvió y dejó almacenado `false` para el mismo vendedor. |
| T09 · Referencias y bajas | 2 | Para producto se comprobó la búsqueda de `catalogo.helado_id` y para vendedor la de `vendedor_id`. En cada caso, con nota asociada se obtuvo 400 y cero eliminaciones. Sin referencia se obtuvo 200 con `mensaje`, se eliminó exactamente el maestro libre y se conservó el vinculado. |
| T18 · Formas de error | 2 | El detalle de producto respondió 400 para ID inválido antes de consultar, 404 para ID válido ausente y 500 al inyectar un fallo de lectura. La factura de una nota activa existente devolvió 404. Todos incluyeron `error` textual. |

## Hallazgos de seguridad pendientes

| Diagnóstico | Evidencia y efecto | Seguimiento |
|---|---|---|
| R07 · Autorización por operación y objeto | En la revisión estática, el montaje y los routers de cuentas y maestros delegan en los handlers sin declarar una política de autorización por rol y objeto. Los resultados positivos con identidad administrativa acreditan el contrato funcional. El filtrado de rutas en React solo condiciona la navegación. | B03/D02 debe acordar la matriz por operación y ámbito y comprobar denegaciones, ausencia de escritura al denegar y proyecciones por rol. [Router de usuarios](../../server/src/routes/usuario.routes.js) · [Montaje](../../server/server.js#L25) |
| R07 · Proyección de cuentas | T05 comprobó la lista pública. En fuente, alta, detalle y edición serializan documentos más amplios y pueden incluir el campo que contiene el hash. La suite compara credenciales solo contra el registro sintético en memoria. | En B03, proyectar salidas permitidas por operación y añadir comprobaciones de exclusión. Evitar snapshots de documentos de cuenta completos. [Controlador de usuarios](../../server/src/controllers/usuario.controller.js) |
| R08 · Verificación y errores | T04 verificó expiración y clave incorrecta. La lectura estática identifica tratamiento frágil de una cabecera ausente y respuestas diferenciadas para correo desconocido y clave incorrecta. | B03/D03 debe fijar una respuesta controlada y revisar la información que revelan los errores. Los dos defectos quedan fuera de las expectativas permanentes de T04. [Sesiones](../../server/src/controllers/sesiones.controller.js) |
| R08 · Cierre y continuidad en móvil | T03 verificó la confirmación de logout. En fuente, el cierre devuelve un mensaje y la SPA usa estado local de sesión. Quedan pendientes revocación efectiva, distinción entre red y expiración y recuperación segura tras reautenticar. | B03/D03 define la política de sesión. B07/B11 retoman RF-07 por titular y operación. La duración actual del JWT y el medio de almacenamiento siguen abiertos. [Login](../../cliente/src/components/Auth/Login.jsx) · [RutaPrivada](../../cliente/src/components/utils/RutaPrivada.jsx) · [App](../../cliente/src/App.jsx) |

**Otro defecto heredado.** El alta de vendedor comprueba contacto y estado por valor verdadero, mientras que el esquema admite contacto opcional y la edición permite estado inactivo. T08 ejerce un alta válida y la desactivación posterior. La paridad de validaciones corresponde a R10/B06–B07. [Controlador](../../server/src/controllers/vendedores.controller.js) · [Modelo](../../server/src/models/vendedor.models.js)

## Validación reproducible

| Suite | Pasada 1 | Pasada 2 |
|---|---:|---:|
| B01 servidor | 28/28 | 28/28 |
| B01 cliente | 5/5 | 5/5 |
| B02 primer bloque · T01/T02 | 3/3 | 3/3 |
| B02 segundo bloque · siete casos | 12/12 | 12/12 |
| **Total** | **48/48** | **48/48** |

Cada pasada final inició procesos nuevos en ambos paquetes. El servidor reportó 43 pruebas y el cliente 5. Hubo cero fallos, cancelaciones y omisiones. Las dos pasadas corresponden a las mismas 48 pruebas.

```powershell
# Desde server/
node --test --test-reporter=tap tests/environment.test.js tests/characterization/nota-activa.test.js tests/characterization/sesiones-usuarios.test.js tests/characterization/maestros.test.js

# Desde cliente/
node --test --test-reporter=tap tests/apiBaseUrl.test.js
```

`node --check` pasó para los cinco JavaScript nuevos o modificados. Se verificaron `git diff --check`, el estado de Git y los archivos sin seguimiento por separado. Se revisaron espacios, marcadores de conflicto y posibles secretos de los archivos del bloque. Las suites originales, las fuentes y los archivos de configuración permanecieron fuera del cambio.

## Límites y recomendación para el tercer bloque

Los dobles verifican las consultas que Mongoose emite y el contrato que recibe la SPA. La aplicación efectiva de índices, ordenación y proyecciones por un motor real, los permisos en Atlas, las carreras entre comprobación y baja, y la UX móvil requieren evidencia independiente. RF-08 circunscribe las identidades a la versión bajo prueba. RF-05 y RF-07 mantienen sus pruebas de dispositivo y recuperación previstas. T07 continúa retirado por RF-06.

Tras autorización, abordar T10–T13 y T22 con cantidades iniciales, recargas, devoluciones, vendidas y tres importes conciliados. Conservar el bloqueo de E/S y preparar fixtures por operación, con el saldo heredado solo cuando el esquema actual lo exija. R02–R04/R06 requieren evidencia diferenciada de fallos parciales, repetición y concurrencia. El tercer bloque queda pendiente de autorización.

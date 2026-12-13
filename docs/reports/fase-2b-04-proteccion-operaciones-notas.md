# B03 · Fase 2B.4 · Protección de operaciones de notas

## Alcance y decisiones

En la rama `fix/backend-authorization`, el router montado en `/api/nota` aplica el middleware de autenticación de 2B.2 y el de autorización de 2B.3 antes de sus 13 handlers. El rol procede de la cuenta vigente. Los filtros comerciales de playa y vendedor siguen disponibles y ninguna cuenta requiere asignación territorial. La línea base aprobada era de 70 pruebas del servidor y 20 del cliente. [Matriz D02](fase-2b-01-plan-seguridad-y-autenticacion.md#d02--matriz-aprobada) · [Cierre de 2B.3](fase-2b-03-proteccion-cuentas-y-maestros.md)

## Operaciones verificadas

| Métodos y rutas relativos a /api/nota | Roles | Resultado esperado y observado |
|---|---|---|
| GET /activas, GET /activas/:id | Administrador y usuario | Lista activa y detalle con vendedor, producto, cantidades y recargas. Un ID finalizado en el detalle activo devuelve 404. |
| POST /, PUT /activas/:id, PUT /recargar/:id | Administrador y usuario | Apertura, edición y recarga válidas. Una nota finalizada rechaza edición y recarga con 404. |
| PUT /activas/:id/finalizar | Administrador y usuario | Diez unidades entregadas y dos devueltas producen ocho vendidas, costo 16, base 24 y venta 40. Un segundo cierre secuencial devuelve 404 y conserva nota y stock. |
| GET /finalizadas, GET /finalizadas/:id/detalle, GET /finalizadas/:id/factura | Administrador y usuario | Historial paginado, detalle general y comprobante en ambas playas ensayadas. Los detalles y comprobantes de una activa devuelven 404. |
| GET /finalizadas/supervisor, GET /finalizadas/:id/detalle-supervisor | Administrador y supervisor | Lista y conteo de finalizadas; detalle por ID con vendedor, playa, clima, fecha, cantidades y total histórico de venta. Un ID activo devuelve 404. Usuario recibe 403. |
| PUT /finalizadas/:id, DELETE /:id | Administrador y usuario | Corrección solo de finalizadas. Baja por ID según el contrato vigente, sin filtro nuevo de estado. Supervisor recibe 403. |

[Métodos y middleware](../../server/src/routes/nota.routes.js) · [Handlers de notas](../../server/src/controllers/notas.controller.js)

## Hallazgos y correcciones

- **Alta · acceso a notas y escrituras.** Las rutas comerciales admitían peticiones sin sesión. Se probaron las 13 con sesión ausente, JWT vencido y sesión retirada (401), las 11 generales con supervisor (403) y las dos de supervisión con usuario (403). El arnés detecta cualquier operación inesperada de colección y verifica que las denegaciones no alcancen la persistencia comercial. Se probaron dos vendedores, Evento y San José, incluidas consultas directas por ID. [Pruebas por operación](../../server/tests/characterization/autorizacion-notas.test.js)
- **Alta · exposición de la base privada.** El detalle de supervisor enviaba el subtotal base del renglón como venta. Por decisión expresa, conserva la clave `subtotalVenta` con valor `null` cuando falta respaldo histórico por fila. El esquema actual solo conserva la venta histórica total. La consulta proyecta los campos permitidos y recupera nombre e imagen del producto. Un cambio del precio de venta vigente conserva tanto el valor nulo de la fila como el total histórico 40. [Contrato de historial y comprobantes](../../server/tests/characterization/historial-comprobantes.test.js)
- **Estado · lectura cruzada y repetición de cierre.** El detalle activo y el de supervisor filtran por ID y estado antes de poblar las referencias. Finalizar verifica el estado activo antes de procesar devoluciones. Los demás handlers conservan sus controles de estado. [Recorrido de apertura a baja](../../server/tests/characterization/cantidades-liquidaciones.test.js)
- **Media · exposición de fallos internos.** Las rutas públicas de notas, helados y vendedores devolvían mensajes del motor y algunas registraban la excepción. Ahora conservan el código HTTP y las claves públicas, con textos controlados en las respuestas. Los mensajes comerciales de referencias y las validaciones explícitas siguen disponibles. La inyección de fallos en las tres colecciones verificó el contrato de error. [Notas](../../server/src/controllers/notas.controller.js) · [Productos](../../server/src/controllers/helados.controller.js) · [Vendedores](../../server/src/controllers/vendedores.controller.js)

## Pruebas y controles

PowerShell, Node v24.18.0, routers Express y modelos Mongoose reales, sesiones sintéticas y colecciones en memoria. El arnés impide conexiones y escucha. Se adaptaron las peticiones de caracterización y diagnóstico para usar el Bearer de un actor autorizado. [Detalle activo](../../server/tests/characterization/nota-activa.test.js) · [Persistencia de pruebas](../../server/tests/characterization/persistencia-notas.js) · [Lecturas de historial](../../server/tests/characterization/lecturas-historial.js) · [Diagnóstico de historial](../../server/tests/characterization/diagnosticos-historial.js)

Durante el desarrollo pasaron 26/26 casos de caracterización afectados y después 20/20 de autorización y cantidades. Tras acordar el subtotal nulo pasaron 16/16 casos de autorización e historial y 82/82 de la suite completa del servidor. Se preservaron las 90 pruebas iniciales y se añadieron 12 al servidor. Los 22 diagnósticos de historial y cantidades se ejecutaron por separado, incluida concurrencia y fallo parcial. Su terminación permite observar el comportamiento y no certifica atomicidad. El control de diferencias terminó con código 0.

```powershell
node --test --test-reporter=tap server/tests/characterization/historial-comprobantes.test.js server/tests/characterization/autorizacion-notas.test.js
node --test --test-reporter=tap server/tests/environment.test.js "server/tests/characterization/*.test.js"
node --test --test-reporter=tap server/tests/characterization/diagnosticos-historial.js server/tests/characterization/diagnosticos-cantidades.js
node --test --test-reporter=tap cliente/tests/apiBaseUrl.test.js "cliente/tests/characterization/*.test.js"
node --test --test-concurrency=1 --test-reporter=tap cliente/tests/apiBaseUrl.test.js "cliente/tests/characterization/*.test.js"
git diff --check
```

En el primer cierre del cliente pasaron los 20 casos, pero el proceso salió con código 1 por actividad asíncrona posterior al desmontaje de la prueba DOM de factura (window is not defined). La repetición serial de la suite completa aprobó 20/20, código 0, con avisos de React y MUI. Cierre combinado de 102/102, sin omisiones ni cancelaciones. La intermitencia del arnés queda registrada para revisión.

## Riesgos y pendientes

- La interfaz de supervisor convierte un importe nulo en «0 Gs». El bloque de frontend deberá mostrar que el subtotal histórico de la fila no está disponible y completar el envío del Bearer. [Formato actual](../../cliente/src/components/Notas/Supervisores/DetalleNota.jsx)
- El diagnóstico de un cierre autorizado con fallo en el segundo producto observó una devolución parcial en el primero. Las escrituras acopladas y el solapamiento de peticiones requieren tratamiento posterior de concurrencia e idempotencia. El control de estado cubre el reintento posterior a un cierre ya guardado.
- D05 sigue abierta para la semántica histórica de importes. El ensayo con MongoDB y la integración de navegador con API real quedan pendientes de un ambiente autorizado. Se preservaron los cambios locales previos, los modelos de negocio y la selección de base. La entrega queda en el árbol de trabajo para revisión y aprobación.

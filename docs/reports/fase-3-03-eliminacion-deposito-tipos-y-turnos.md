# B04 · Fase 3.3 · Eliminación del depósito, tipos y turnos

**17/12/2026 · Implementación local para revisión en `refactor/note-integrity`, base `d550c02`.** Las cuatro operaciones comerciales de la nota funcionan con productos sin stock ni cantidad por caja. La recarga de una nota sigue disponible. Un mismo vendedor puede tener notas de Helados y de Golosinas en ambos turnos. [Contrato aprobado de 3.2](fase-3-02-contratos-y-decisiones-comerciales.md)

## Cambios por punto de entrada

| Entrada | Comportamiento verificado |
|---|---|
| Maestro de productos | Alta con tipo obligatorio y valores técnicos `helados` o `golosinas`. El ID conserva su tipo desde la creación. La edición parcial acepta los campos comerciales editables y rechaza un intento de reclasificación con 409. La consulta admite `?tipo=golosinas` y conserva el criterio de activos y el orden por precio. Se retiraron saldo, cantidad por caja, acción de inventario y `PUT /api/helado/recargar/:id`. |
| Crear nota | La pantalla y la API usan Helados y Día por defecto. Cambiar de tipo antes de confirmar descarta las cantidades seleccionadas y presenta el catálogo compatible. La API valida todos los IDs recibidos, incluso una línea con cantidad cero, antes de crear. |
| Editar y recargar | El tipo de la nota queda fijo. Editar admite corregir el turno y conserva clima. Ambos formularios filtran los productos ofrecidos. La API comprueba las referencias y sus tipos con una consulta por conjunto. Una mezcla devuelve 400. Intentar cambiar el tipo en Editar devuelve 409. El turno se conserva al recargar. |
| Cierre, listados y factura | Cerrar lee los precios para la liquidación vigente y guarda la nota. Las cuatro escrituras de notas prescinden de escrituras a productos. Las listas de activas y finalizadas siguen unificadas. La factura conserva sus campos comerciales, los importes a base y la descarga PNG manual. Las proyecciones financieras por rol siguen cubiertas por las pruebas B03. |

## Pruebas y expectativas reemplazadas

Windows, Node v24.18.0, datos sintéticos, router Express, colecciones en memoria y DOM aislado. Las pasadas afectadas cubrieron **46 pruebas de servidor y 37 de cliente**. La evidencia inicial de 43 y 34 forma parte de estos resultados. Los seis casos nuevos cubren tipos, turnos y filtrado. Las otras 44 pruebas de la referencia B03 conservan su evidencia anterior hasta la pasada integral de cierre. [Referencia de 121 pruebas B03](fase-2b-06-revision-final-b03.md)

| Caso | Esperado y observado |
|---|---|
| T06/T24, maestro y permisos | Se reemplazó la expectativa de aumentar el saldo por cajas por la ausencia de esa ruta en el router autenticado. El alta funciona sin campos de inventario y una escritura de saldo se rechaza. En DOM, el usuario conserva Editar, carece de baja definitiva y desaparece el botón de recargar stock. Se conserva la matriz de acceso a las rutas vigentes. |
| C08/C10, tipos y turnos | Se crearon las cuatro combinaciones con un mismo vendedor, se corrigió el turno y se recargó el producto compatible. La lista activa devolvió las cuatro notas. Los listados de finalizadas general y supervisor conservaron paginación, filtros y acceso a notas de ambos tipos. Crear en DOM permitió cambiar de Helados a Golosinas y envió únicamente el producto seleccionado. |
| Validación sin cambios parciales | El alta mixta dejó intacto el número de notas. Tras intentar editar turno y dos renglones, o recargar primero un producto válido y luego otro incompatible, se releyó el documento completo y coincidió con el anterior. También se rechazaron una segunda cantidad negativa en recarga y una fraccionaria en edición. El arnés rechaza escrituras de productos durante estas operaciones. |
| C03, comprobante y sesión | Abrir con 8, editar a 7, recargar 3 y devolver 2 dejó 8 vendidas. A precios 2/3/5 persistieron costo 16, base 24 y venta 40. T22 mantuvo las devoluciones total y nula. Se verificaron las respuestas financieras por rol, la factura a base y la conversión/descarga PNG del área de factura en DOM. |

Comandos desde la raíz, con las dependencias locales existentes:

```powershell
node --test --test-reporter=spec server/tests/characterization/maestros.test.js server/tests/characterization/autorizacion-maestros.test.js server/tests/characterization/autorizacion-notas.test.js server/tests/characterization/cantidades-liquidaciones.test.js server/tests/characterization/nota-activa.test.js server/tests/characterization/historial-comprobantes.test.js
node --test --test-reporter=spec cliente/tests/characterization/recorridos-dom.test.js cliente/tests/characterization/sesion-dom.test.js cliente/tests/characterization/rutas-iniciales.test.js
node --test --test-reporter=spec server/tests/characterization/cantidades-liquidaciones.test.js
node --test --test-reporter=spec server/tests/characterization/diagnosticos-cantidades.js
node --test --test-reporter=spec cliente/tests/characterization/diagnostico-remontaje.js
git diff --check
```

La repetición de cantidades tras ampliar la comprobación de rechazo parcial pasó 12/12, ya incluidos en los 46. Por separado, se completaron 12 diagnósticos de cantidades y 4 de remontaje. El fallo que antes se inyectaba al escribir el segundo producto se inyecta ahora al leerlo durante el cierre. El remontaje sigue perdiendo entradas pendientes de RF-07. La búsqueda de stock, cantidadCaja y recarga de cajas en las fuentes de aplicación terminó sin coincidencias. Se cotejaron estado Git, diff y archivos nuevos con el alcance inicial.

## Archivos afectados

- Servidor, en `server/src`: modelos `helado.models.js` y `nota.models.js`, controladores `helados.controller.js` y `notas.controller.js`, y `routes/helado.routes.js`. Se conservan nombres registrados, colecciones y montaje de la recarga comercial.
- Cliente, en `cliente/src/components`: formularios de producto `CrearHelado`, `EditarHelado`, lista y detalle `ListaHelados`, `HeladoDetalle`, y eliminación de `RecargaHelado.jsx`. En notas cambiaron `CrearNota`, `EditarNota`, `RecargarCatalogo` y el mensaje de `FinalizarNota`. `utils/Navbar.jsx` identifica el catálogo como Productos.
- Pruebas de servidor: los seis módulos de regresión enumerados en el comando, el fixture `persistencia-notas.js` y `diagnosticos-cantidades.js`. En cliente cambiaron `recorridos-dom.test.js`, `sesion-dom.test.js` y `support/formularios.js`.
- Documentación: registro D05, backlog B05, referencia financiera del plan maestro y este informe. Se preservaron los cambios previos de planificación y aceptación de 3.1/3.2.

## Riesgos y pendientes

- **3.4 y 3.5.** Un rechazo durante la validación conserva el documento. Las carreras entre dos escrituras válidas y los reintentos tras perder una respuesta siguen pendientes de revisión e idempotencia en 3.4. La primera entrega de un producto nuevo mediante recarga conserva la representación anterior hasta el historial por operación de 3.5. La validación heredada del cierre aún requiere cubrir en B04 devoluciones negativas y fraccionarias.
- **B05.** Producto aprobó conservar en cada renglón los tres precios unitarios de su primer ingreso y aplicarlos durante edición, recarga, cierre y corrección. La factura seguirá mostrando solo los importes a precio base y descargándose en PNG para envío manual. No se incorporan automatizaciones de envío, integración con WhatsApp, historial de cambios de precio ni colecciones adicionales. Esta fase registró la decisión. [D05](../roadmap/decisiones-pendientes.md) · [Backlog B05](../roadmap/backlog-tecnico.md)

> **Nota del 24/12/2026:** esta definición de D05 (precios del primer ingreso) fue sustituida por la fijación al finalizar. Se conserva como evidencia. Ver el [informe de B05](fase-3-07-integridad-precios-historicos.md).
- **Compatibilidad y corte.** Los datos anteriores carecen de tipo o turno fiable. Se conserva RF-08 con base nueva, clasificación explícita de maestros y corte sin notas activas. La reversión requiere considerar conjuntamente API, cliente y datos ya escritos con los nuevos tipos. No se realizaron migraciones, ensayos con MongoDB ni actuaciones en producción.
- **Aceptación.** La pasada integral queda para el cierre de B04. El alcance comprobado aquí es el router y el DOM sintéticos. La evidencia física móvil corresponde a B11. Fase 3.3 lista para revisión.

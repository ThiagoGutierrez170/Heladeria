# B05 · Fase 3.7 · Integridad de precios históricos

**24/12/2026 · Rama `refactor/price-snapshots`, base `69301cd` · Listo para revisión.** Sin escrituras Git, cambios de dependencias, conexiones a MongoDB, producción ni lectura de archivos de entorno.

## Objetivo y decisiones

Que los nombres e importes de una nota finalizada no cambien cuando cambia el catálogo. Aplica [D05](../roadmap/decisiones-pendientes.md) **modificada el 24/12/2026**, que sustituye la fijación de precios desde el primer ingreso:

- Las notas activas usan el nombre y los precios vigentes del producto.
- Al finalizar se guardan nombre, costo, precio base y precio de venta en cada renglón. No vuelven a cambiar.
- Importes exclusivamente en **guaraníes enteros**, validados con `Number.isSafeInteger`, sin redondeo. Los formularios separan los miles con punto.
- Productos: `0 ≤ costo ≤ precioBase ≤ precioVenta`, los tres obligatorios. Cero e igualdad permitidos.
- La factura sigue solo a precio base, con descarga PNG manual.
- Se mantienen las bajas autorizadas y las restricciones para eliminar productos.
- El responsable **acepta el riesgo** de concurrencia entre edición del catálogo y cierre (dos usuarios, normalmente uno operando).

## Estrategia y modelo de datos

- **Activas:** no guardan precios, así que no hay actualizaciones masivas ni sincronización. Sus pantallas no muestran importes; el cambio de precio se refleja al finalizar.
- **Renglón de nota:** `precio` se reemplaza por `costo`, `precioBase` y `precioVenta`, y se agrega `nombre`, sin valores por defecto. No se copian imágenes. `subtotal` sigue siendo el importe a base. Sin colecciones nuevas, migraciones ni compatibilidad.
- **Cálculo:** `liquidar` obtiene subtotales y totales solo de cantidades y precios del renglón, tanto al cerrar como al corregir. Los subtotales de costo y venta se derivan al leer.
- **Lecturas:** detalle, supervisor y factura toman nombre e importes del renglón y del producto solo la imagen, consultada aparte para conservar el ID aunque el producto falte. Ningún renglón se descarta. El historial de recargas toma esos nombres. Una activa sin producto muestra «Producto no disponible» y su cierre responde 404 sin efectos.
- **Formato:** [`propsPrecio`](../../cliente/src/utils/precios.js) agrega los puntos al teclear y conserva el cursor. Admite pegar dígitos o miles bien formados; rechaza con mensaje lo ambiguo (`1,5`, `1.5`, `0.500`, signos, letras) y deja el valor anterior. Vacío y cero son distintos. Usa `inputMode="numeric"`, envía enteros y no agrega dependencias.
- **Regla de precios:** [`errorPrecios`](../../server/src/models/precios.js) en el servidor (autoridad) y [`validarPrecios`](../../cliente/src/utils/precios.js) en los formularios.

## Garantías de integridad

- Precios, cantidades, subtotales, totales, estado y recibo de operación se guardan en **una sola escritura del documento de la nota**, con revisión optimista e idempotencia de B04.
- Antes de guardar una finalizada se exige que cada renglón tenga nombre y tres precios válidos, y que subtotales y totales sean enteros seguros.
- Un rechazo o un fallo no deja cambios. Un reintento devuelve la confirmación sin volver a leer precios.
- Los nombres, precios, subtotales y ganancias enviados por el cliente se ignoran.
- Las correcciones no tocan nombres, precios ni historial de recargas.

### Concurrencia entre catálogo y finalización

Garantizado, para cambios hechos por la API:

- Los tres precios **de un mismo producto** son coherentes: se cambian juntos, en una sola escritura de su documento. Por eso una edición con un solo precio ahora responde 400.
- Lo leído es lo que se guarda: un cambio posterior a la lectura no altera ese cierre.

**No garantizado:**

- **No hay atomicidad entre colecciones** ni transacción entre `helados` y `notas`.
- La consulta agrupada de precios **no es una foto única del catálogo**. Si se editan varios productos mientras se cierra, la nota puede quedar con unos precios anteriores y otros nuevos.
- Un cambio de precio simultáneo al cierre puede entrar o no en la nota. La pantalla de finalizar no muestra precios, así que quien confirma no los ve de antemano. Una nota ya finalizada no se vuelve a calcular con precios nuevos.
- Una escritura directa en la base, fuera de la API, puede saltarse la validación; el cierre la detecta y se rechaza.

**Riesgo aceptado por el responsable (24/12/2026):** se mantiene la solución actual, sin transacciones entre colecciones ni versionado del catálogo. La atomicidad sigue siendo por nota.

## Cambios en contratos

| Ruta | Antes | Ahora |
|---|---|---|
| `POST /api/helado` | Aceptaba decimales, negativos, textos convertibles y precios desordenados | 400 con el motivo en español |
| `PUT /api/helado/:id` | Admitía un precio suelto | Si incluye un precio, exige los tres válidos. Nombre, imagen o estado siguen siendo parciales |
| `PUT /api/nota/activas/:id/finalizar` | Guardaba base y subtotal | Guarda nombre y tres precios; 400 si algún producto incumple la regla |
| `PUT /api/nota/finalizadas/:id` | Costo y venta con el maestro | Solo precios del renglón |
| `GET .../detalle` y `.../factura` | Recurrían al maestro | Nombre y precios del renglón; imagen vigente si existe |
| `GET /api/nota/activas/:id` | Producto ausente: `helado_id: null` | `_id` y «Producto no disponible» |
| `GET .../detalle-supervisor` | `subtotalVenta: null` | Vendidas × precio de venta guardado. Sin costo ni base |

Las rutas y los permisos D02/D14 no cambian. El supervisor pasa a ver la columna «Subtotal Venta», pendiente desde B03.

## Archivos

- **Servidor:** `models/precios.js` (nuevo), `models/nota.models.js`, `controllers/notas.controller.js`, `controllers/operaciones-nota.js`, `controllers/helados.controller.js`, `routes/nota.routes.js`. Se retiraron el bloque comentado de migración que copiaba precios del maestro a finalizadas y su ruta comentada.
- **Cliente:** `utils/precios.js` (nuevo), `CrearHelado.jsx` y `EditarHelado.jsx`: formatean, validan, envían enteros y muestran el error del servidor. Los precios son campos de texto con teclado numérico.
- **Pruebas:** nuevas `precios-historicos.test.js` y `precios-producto-dom.test.js`; adaptadas las de cantidades, historial, autorización, sus fixtures y dobles.
- **Documentación:** D05, plan maestro, backlog, estrategia (C05/C06), continuidad, nota de sustitución en el [informe 3.3](fase-3-03-eliminacion-deposito-tipos-y-turnos.md) y este informe.

### Expectativas modificadas en pruebas existentes

| Cambio | Cobertura |
|---|---|
| Renglón activo sin `precio: 0`; finalizado con nombre y tres precios | Más estricta |
| Subtotal de supervisor: de `null` a 40 | Cambia el contrato. Se agregó la proyección exacta de la consulta de la nota |
| Proyección de producto en detalle y factura: solo imagen | Se sigue comparando de forma exacta |
| Doble de persistencia: proyección de nombre y precios, cambio y ausencia de producto | Conserva la comprobación exacta de cada proyección |

El caso válido con decimales (`2.5/3/3`) de la primera entrega de B05 pasó a ser un rechazo, por el contrato de guaraníes enteros. No se modificaron rutas de autorización.

## Verificaciones

| Control | Código de salida | Resultado | Línea base (B04) |
|---|---|---|---|
| Servidor: `environment.test.js` y `characterization/*.test.js` | 0 | 126/126 | 104/104 (123/123 en la primera entrega de B05) |
| Cliente: `apiBaseUrl.test.js` y `characterization/*.test.js` | 0 | 56/56 | 51/51 (53/53 en la primera entrega de B05) |
| Diagnósticos (cantidades, historial, remontaje) | 0 | 26/26 | 26/26 |
| `npm run build` del cliente (salida fuera del repositorio) | 0 | Correcto, aviso de paquete mayor de 500 kB | Igual |
| `npm run lint` del cliente | **1** | **74 errores**, 0 avisos | 76 errores |
| `git diff --check` | 0 | Sin errores | Igual |

El lint baja en 2 respecto de B04 porque los formularios de producto ahora usan la variable `error`, y no cambia respecto de la primera entrega de B05. Los archivos nuevos no tienen errores. No se desactivaron reglas. El servidor no tiene script de lint.

## Riesgos y limitaciones

- **Sin ensayo en MongoDB.** Atomicidad, concurrencia y proyecciones se verificaron con persistencia simulada.
- **Concurrencia (aceptado).** Ver arriba.
- **Teclados móviles.** El formato se probó en jsdom con eventos de tecleo, borrado y pegado, no en un dispositivo.
- **Formato fuera del alcance.** El listado y el detalle de productos siguen mostrando los precios sin separadores.
- **Datos de prueba anteriores.** Las notas finalizadas antes de B05 no tienen nombre ni los tres precios: se ven incompletas y no se pueden corregir; descartarlas. Un producto que incumpla la regla (por ejemplo, con decimales) impide cerrar hasta corregirlo.
- **Despliegue conjunto** de API y cliente: el cliente anterior envía los precios como texto y recibe 400.
- **Referencia rota.** Las lecturas finalizadas la toleran. La API impide borrar productos usados en notas, aunque esa comprobación no es atómica con un alta simultánea. En una activa así, editar o recargar se rechaza; esas pantallas no se probaron con ese caso.

## Pendientes

- Ensayo autorizado con MongoDB sobre base nueva.
- Comprobación visual y móvil (C11), incluidos el teclado numérico, el cursor, los mensajes de los formularios y la columna del supervisor.

## Recomendación

**B05 está listo para revisión y commit.** No equivale a listo para producción: faltan el ensayo en MongoDB, la prueba móvil y el corte RF-08 (B12).

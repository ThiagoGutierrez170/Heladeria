# Fase 2A.4 · Historial, detalles y comprobantes

**8 de diciembre de 2026 · Rama `test/characterization` · Referencia `211b5bb` con los tres bloques aprobados en el árbol local.**

Los cinco casos autorizados cumplieron la matriz. En cada una de dos pasadas independientes aprobaron **62/62 pruebas obligatorias**, incluidas las 57 anteriores. La misma nota finalizada produjo costo 16, base 24 y venta 40 en el detalle general, total de venta 40 en el supervisor y base 24 en la factura. R05 detectó que el supervisor recibe el subtotal base de 24 en el campo que la pantalla etiqueta como venta. R09 detectó que el rango de un día en Asunción puede abarcar solo tres horas del día civil anterior. Ambos resultados quedan como diagnósticos para decisión.

## Alcance y decisiones de producto

Se caracterizaron dos listados, tres lecturas por ID y una corrección. Las 2 unidades devueltas de la nota de referencia representan productos sin vender. El operador introduce cero o una cantidad positiva hasta la entrega total. Entregadas = inicial + suma de todas las recargas. Vendidas = entregadas − devueltas. Con 10 iniciales, 5 adicionales y 3 devueltas quedan 12 vendidas. Con devolución cero se vende todo y con devolución total se venden cero. El negativo de R06 fue una entrada inválida de diagnóstico. D04 mantiene abierta la propuesta de unidades enteras. [Decisiones](../roadmap/decisiones-pendientes.md) · [Diagnóstico original R06](fase-2a-03-caracterizacion-cantidades-y-liquidaciones.md)

**RF-09** incorpora el registro individual de recargas de cada nota y su consulta exclusivamente en detalles. En v1 el arreglo numérico por renglón pierde la agrupación entre productos, la identidad y la fecha de la operación. T12 comprobó que un producto incorporado durante la recarga puede quedar como cantidad inicial. Una lectura posterior de esa línea por sí sola carece de la información para reconstruir el evento.

Para v2 se propone identificar cada operación, fecharla y agrupar referencias de productos y cantidades adicionales, incluyendo productos nuevos con entrega inicial cero. Se evaluarán operaciones embebidas o en una colección separada. Ambas opciones deberán evitar el doble cómputo al liquidar. Se propone una sección desplegable en detalles activos y finalizados con resumen inicial/recargado/entregado y operaciones en orden cronológico. Recarga y cierre conservan acumulados y datos operativos. El historial individual queda fuera del comprobante. Producto y desarrollo resolverán el modelo, la presentación definitiva y la visibilidad por rol en D14/D02. La autorización de este bloque para RF-09 es documental.

| Documento actualizado | Cambio |
|---|---|
| [Plan maestro](../roadmap/plan-maestro-modernizacion-heladeria.md) | RF-09, regla de devolución y relación con RF-05–RF-08. |
| [Backlog](../roadmap/backlog-tecnico.md) | B04 reconoce la intención y preserva cantidades. B06 define escritura y lectura. B07 vincula borrador, respuesta incierta y detalle. B11 valida pantallas en móvil. |
| [Decisiones](../roadmap/decisiones-pendientes.md) | D04 parcialmente resuelta. D14 abre diseño y presentación del historial con D02/D09. D05 y D06 conservan las decisiones financieras y de fecha. |
| [Arquitectura objetivo](../architecture/arquitectura-objetivo.md) | Limitaciones del arreglo actual, alternativas de persistencia y relación entre operaciones y liquidación. |
| [Estrategia de aceptación](../testing/estrategia-y-aceptacion.md) | C05 precisa los límites confirmados. C14 incorpora el historial en v2. |
| [Matriz de caracterización](fase-2a-plan-caracterizacion.md) | Cuatro casos futuros con identificadores nuevos y estado de los bloques autorizados. |

**Aceptación futura pendiente.** T34 agrupa dos recargas con varios productos, uno nuevo, y comprueba sus identidades, orden y cantidades. T35 distingue el reintento de una segunda entrega intencional. T36 relee historia y liquidación tras cerrar con 12 y 0 vendidas e importes 24/36/60. T37 verifica los detalles autorizados, los formularios operativos y el alcance de la factura. RF-08 sitúa esas pruebas dentro de la nueva base. El diseño prescinde del depósito y de reconstruir operaciones de v1.

## Implementación y aislamiento

| Archivo de pruebas | Cambio |
|---|---|
| [historial-comprobantes.test.js](../../server/tests/characterization/historial-comprobantes.test.js) | Nuevo. Dos pruebas de listado, una comparación conjunta de las tres vistas y dos correcciones. |
| [lecturas-historial.js](../../server/tests/characterization/lecturas-historial.js) | Nuevo. Nota cruda y maestros sintéticos, cursores de lectura, registro de las consultas y sus proyecciones. |
| [diagnosticos-historial.js](../../server/tests/characterization/diagnosticos-historial.js) | Nuevo. Diez ensayos de R05/R09/R10 con salida TAP de las observaciones. |
| [router-aislado.js](../../server/tests/support/router-aislado.js) | El despacho compartido entrega los parámetros de la URL en `req.query`. Se repitieron también los diagnósticos del tercer bloque. |

Cada caso aisló la conexión y los sockets antes de importar los modelos y el router. Se ejecutaron los handlers reales y la hidratación, construcción de consultas y población de Mongoose. Solo se sustituyeron las operaciones de colección. Las lecturas reciben copias, aplican el filtro y las opciones solicitadas sobre fechas fijas e incluyen las proyecciones efectivas. Para historia y comprobantes el arnés solo permite lecturas y detecta cualquier escritura inesperada incluso si el controlador captura el error. Se verificó cero intentos. T23 reutiliza la persistencia previa, que confirma las escrituras en un mapa independiente del documento hidratado. Ningún doble calcula precios o vendidas. El contexto de cada prueba restaura los dobles y el arnés retira sus bloqueos. [Persistencia de T23](../../server/tests/characterization/persistencia-notas.js)

La SPA usa Axios y Express monta el router en `/api/nota`. El detalle general consume los tres importes, el supervisor lee `subtotalVenta` y `totalGeneralVenta`, y la factura usa `gananciaBase` y `gananciaTotalBase`. Se revisaron las pantallas en fuente. La evidencia dinámica cubre el JSON consumido. La autorización efectiva por rol y objeto corresponde a B03/D02. [App](../../cliente/src/App.jsx) · [Axios](../../cliente/src/utils/api.js) · [Montaje](../../server/server.js#L27) · [Router](../../server/src/routes/nota.routes.js) · [Controladores](../../server/src/controllers/notas.controller.js#L262) · [Modelo](../../server/src/models/nota.models.js) · [Detalle general](../../cliente/src/components/Notas/DetalleNota.jsx) · [Detalle supervisor](../../cliente/src/components/Notas/Supervisores/DetalleNota.jsx) · [Factura](../../cliente/src/components/Notas/Factura.jsx)

## Resultados de los cinco casos

| Caso | Escenario y resultado observado en las dos pasadas |
|---|---|
| T14 · Historial | Siete notas sintéticas, dos playas, una activa y fechas antes, dentro y después del rango. Ambos listados seleccionaron las tres finalizadas de Evento que correspondían. Con límite 2 devolvieron los días 15 y 14, después el 13 y finalmente una página vacía. En las tres respuestas conservaron 3 registros y 2 páginas, con página actual 1, 2 y 3. Se verificaron el filtro de conteo idéntico al de filas, orden descendente por creación, desplazamientos 0/2/4, límite y proyección de vendedor. General devolvió base 24 y supervisor recaudación 40. |
| T15 · Detalle general | 200. ID de H1, nombre e imagen, 8 vendidas a base histórica 3 y subtotal 24. Fila y cabecera coincidieron en 16/24/40 con precios vigentes iguales a los de cierre. Vendedor, playa, clima y fecha correspondieron al fixture. |
| T16 · Supervisor | 200. Vendedor con su ID, producto con nombre e imagen, 8 vendidas y total de venta 40. La respuesta excluyó los campos de costo y base. La regresión comprueba la presencia del campo numérico de subtotal. Su valor inconsistente se mide en R05. |
| T17 · Factura | 200 antes y después de subir únicamente la base del maestro de 3 a 11. Con 7 iniciales y recarga de 3 conservó 10 entregadas, 8 vendidas, fila base 24 y total base 24. Se comprobaron producto, vendedor, playa, clima y fecha. |
| T23 · Corrección | La nota finalizada tenía inicial 8, vendidas 6 y precios estables 2/3/5. El PUT a 5 devolvió 200 con mensaje y nota. La relectura confirmó IDs de nota, vendedor, producto y renglón, estado finalizado, inicial 8, vendidas 5, subtotal 15 y totales 10/15/25. La misma operación sobre una activa respondió 404 y la nota releída coincidió íntegramente con la anterior. R06 conserva la evidencia previa sobre recargas y precios al corregir. |

## Diagnósticos independientes

### R05 · Fuentes históricas y conciliación

Cada variante pasó por los dos listados, el detalle general, el de supervisor y la factura. En la tabla, los tres importes del general están en orden costo/base/venta. En supervisor y factura, la pareja representa fila/total.

| Fixture | Listas general/supervisor | General, fila y cabecera | Supervisor | Factura base |
|---|---|---|---|---|
| Cierre de referencia | 24/40 | Fila 16/24/40 y cabecera 16/24/40 | 24/40 | 24/24 |
| Maestro cambia de 2/3/5 a 4/6/9 | 24/40 | Fila 32/48/72, subtotal histórico 24 y cabecera 16/24/40 | 24/40 | 24/24 |
| Base histórica cero legítimo | 0/40 | Fila 16/24/40 y subtotal 24, cabecera 16/0/40 | 0/40 | 24/24 |
| Sin precio, subtotal ni los tres totales en el documento crudo | 0/0 | Fila 16/24/40 y subtotal 24, cabecera 0/0/0 tras hidratar | 0/0 | 24/24 |
| Referencia de producto sin resolver | 24/40 | Cero filas y cabecera 16/24/40 | 500 | Cero filas y total 24 |

D05/B05 deben acordar el instante que fija cada precio, la fuente del subtotal de venta, el tratamiento de valores conocidos en cero, campos ausentes y referencias no resueltas. La factura conservó la base positiva histórica en T17 pero sustituyó la base cero en R05. La aceptación futura debe proteger los datos generados dentro de v2.

### R09 · Fechas y estados

Node informó la zona **America/Asuncion**. Se usaron instantes fijos alrededor de medianoche UTC y de la medianoche local de enero de 2026 (UTC−03). Las notas se prepararon finalizadas con última modificación el 17 de enero, día de cierre del ejemplo. El esquema dispone de `createdAt` y `updatedAt`. La última modificación no acredita por sí sola la fecha de cierre.

Ambos listados filtraron por `createdAt`. Con solo inicio 15/01, aplicaron un límite inclusivo en `2026-01-15T00:00:00.000Z`. Con solo fin 15/01, aplicaron `2026-01-15T02:59:59.999Z`: el controlador interpreta la fecha inicialmente en UTC y luego fija la hora final en horario local. Con ambos filtros devolvieron solo los testigos de esos dos extremos, equivalentes a las 21:00–23:59:59.999 locales del **14 de enero**. El testigo del 15 a las 00:00 locales quedó fuera. Desde el 17 devolvieron cero notas pese a que todas tenían última modificación ese día. D06 debe definir fecha y zona de negocio.

| Ruta por ID en el router de notas | Activa | Finalizada |
|---|---:|---:|
| Detalle activo | 200 | 200 |
| Detalle general de finalizada | 404 | 200 |
| Detalle supervisor de finalizada | 200 | 200 |
| Factura de finalizada | 404 | 200 |

Las cuatro consultas buscaron por ID. General y factura comprobaron el estado en el handler. Los otros dos recorridos devolvieron también el estado ajeno al nombre de la ruta. La decisión sobre acceso por estado y ámbito sigue en D02/B03.

### R10 · Contratos discrepantes

| Tema | Evidencia y pendiente |
|---|---|
| Vendedor | Ejecución actual: el modelo validó tanto vendedor activo sin contacto como inactivo con contacto. Ambos POST respondieron 400 sin insertar. T08 del segundo bloque verificó edición a inactivo mediante `off` y volvió a pasar. El formulario y el contrato definitivo de campos requeridos quedan para B06/B07. [Modelo](../../server/src/models/vendedor.models.js) · [Controlador](../../server/src/controllers/vendedores.controller.js) |
| Error de apertura | Ejecución actual: producto ausente dio 404 con `error`. Playa inválida dio 400 con `error,detalle`. Cero notas creadas. Inspección: CrearNota busca `message` y usaría su aviso genérico en ambos casos. El mensaje visible en navegador queda pendiente. [CrearNota](../../cliente/src/components/Notas/CrearNota.jsx#L97) |
| Baja de usuario | T05 había confirmado la baja sintética por la API y posterior 404, y volvió a pasar. En fuente, el router se monta en `/api/usuario` y declara DELETE por ID. El detalle de usuario contiene una URL de baja distinta y App monta lista, edición y alta. La lista navega a edición. Se reutilizó T05. El alcance permitido por rol y objeto requiere la política y comprobaciones de B03. [Router](../../server/src/routes/usuario.routes.js) · [DetalleUsuario](../../cliente/src/components/Usuarios/DetalleUsuario.jsx) · [ListaUsuario](../../cliente/src/components/Usuarios/ListaUsuario.jsx) · [Segundo bloque](fase-2a-02-caracterizacion-sesiones-y-maestros.md) |

## Validación y límites

Node `v24.18.0` en Windows. Cada pasada abrió procesos nuevos. Los diagnósticos se ejecutaron con comandos independientes. Hubo cero fallos, cancelaciones y omisiones del runner.

| Grupo | Pasada 1 | Pasada 2 |
|---|---:|---:|
| B01 servidor / cliente | 28 + 5 | 28 + 5 |
| B02 bloques 1 / 2 / 3 | 3 + 12 + 9 | 3 + 12 + 9 |
| B02 bloque 4 | 5/5 | 5/5 |
| **Total obligatorio** | **62/62** | **62/62** |
| R05 / R09 / R10 | 5 + 3 + 2 | 5 + 3 + 2 |
| R02 / R03 / R04 / R06 previos | 12/12 | 12/12 |

Comandos desde la raíz. El patrón del servidor selecciona exclusivamente las suites obligatorias de caracterización.

```powershell
node --test --test-reporter=tap server/tests/environment.test.js "server/tests/characterization/*.test.js"
node --test --test-reporter=tap cliente/tests/apiBaseUrl.test.js
node --test --test-reporter=tap server/tests/characterization/diagnosticos-historial.js
node --test --test-reporter=tap server/tests/characterization/diagnosticos-cantidades.js
```

Pasaron `node --check` sobre los cuatro JavaScript nuevos o modificados y `git diff --check`. Se revisaron estado, archivos sin seguimiento, alcance, posibles secretos, enlaces locales y unicidad de identificadores en sus tablas de definición. Se comprobaron 119 enlaces locales y la secuencia completa de RF-01–RF-09, T01–T37 y R01–R11. El plan maestro conserva sus saltos Markdown preexistentes con dos espacios al final de las líneas 3–6. T34–T37 quedan pendientes. Se preservaron las suites anteriores, los informes históricos y los cambios locales ajenos al bloque.

Las pruebas recorren routers, modelos y controladores, con almacenamiento en memoria. La ordenación e índices del motor, permisos reales, experiencia móvil y calidad del PNG requieren otra evidencia. Para el quinto bloque se recomienda contrastar T19–T21 en los componentes reales, con transporte sintético y DOM o navegador aprobado, y registrar por separado navegación, retorno desde detalle y descarga. El cuarto bloque queda listo para revisión. El quinto espera autorización explícita.

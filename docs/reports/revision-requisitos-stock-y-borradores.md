# Revisión de requisitos de stock, borradores y nueva base productiva

**7 de diciembre de 2026 · Fase 2A, antes de B02 · `test/characterization` · referencia `211b5bb`.** Objetivo: ajustar el plan existente y sus criterios a las decisiones del responsable. El plan B02 ya estaba presente como archivo sin seguimiento. La evidencia de esta revisión es documental y de lectura de fuente.

## Decisiones de producto y alcance

| Confirmada por el responsable | Resultado esperado de la versión modernizada |
|---|---|
| El depósito dejó de utilizarse. Históricamente se admitieron negativos para continuar la operación. | RF-06 retira saldo general por producto, cajas, descuentos y reposiciones, validación de disponibilidad y UI de inventario. RF-04 conserva catálogo, nombres, imágenes, costo unitario, precios base y de venta, vendedores, cantidades por nota, liquidaciones, historia v2 y comprobantes. |
| Aproximadamente el 99 % del uso es móvil. El operador necesita volver al formulario después de usar mensajería, consultar el banco, pagar, bloquear el equipo o recargar el navegador. | RF-07 exige guardado y recuperación automáticos al crear, editar, recargar y finalizar una nota. La edición no genera escrituras definitivas en MongoDB. |
| El único operador productivo es el padre del responsable. Se puede detener el trabajo cuando no queden notas activas. | RF-08 permite estrenar una base de producción con modelos propios. Se prescinde de migrar notas de v1 y de conservar identificadores entre versiones. Dentro de v2 sí se conservan relaciones e historia. |

## Dependencias del depósito verificadas en fuente

| Recorrido actual | Efecto actual | Cambio previsto |
|---|---|---|
| Maestro `Helado`, API `/api/helado` y formularios CrearHelado/EditarHelado | El esquema exige `stock` y `cantidadCaja`. Alta y edición admiten datos del formulario. ListaHelados muestra saldo en tarjeta y columna, y ofrece recarga. | Retirar saldo de esquema, contratos, controles y vistas. Conservar el alta, la edición, el listado y los precios de productos. [Modelo](../../server/src/models/helado.models.js) · [Controlador](../../server/src/controllers/helados.controller.js) · [Lista](../../cliente/src/components/Helados/ListaHelados.jsx) |
| RecargaHelado → `PUT /api/helado/recargar/:id` → `recargarHelados` | Interfaz y servidor calculan saldo más cajas por unidades de caja. El servidor lee el saldo y escribe el resultado. | Retirar botón, diálogo y endpoint de depósito. `cantidadCaja` también se captura al crear/editar y HeladoDetalle la muestra como «Cantidad». Esa pantalla no figura montada en App. En los recorridos de nota revisados no participa en el cálculo. D08 debe confirmar si tiene valor descriptivo o consumidores adicionales antes de retirar el campo. [Diálogo](../../cliente/src/components/Helados/RecargaHelado.jsx) · [Detalle](../../cliente/src/components/Helados/HeladoDetalle.jsx) · [Router](../../server/src/routes/helado.routes.js) |
| Crear y editar nota → `Crear` y `EditarNotaActiva` | Crear descuenta por renglón y fija el saldo en cero si el descuento lo haría negativo. Editar aplica la diferencia de inicial y recargas, y repone la línea retirada. | Eliminar los ajustes del maestro. Preservar vínculo a vendedor/producto, inicial, cambios de renglón y edición de recargas. [Crear](../../server/src/controllers/notas.controller.js#L6) · [Editar](../../server/src/controllers/notas.controller.js#L166) |
| RecargarCatalogo → `PUT /api/nota/recargar/:id` | Reduce saldo del producto antes de guardar la nota. Según el renglón registra recarga o primera entrega. | Conservar esta ruta de negocio y las entregas por nota. Eliminar descuento y cualquier dependencia de disponibilidad. [Recarga de nota](../../server/src/controllers/notas.controller.js#L93) |
| FinalizarNota → `FinalizarNota` | Lee devolución, calcula vendidas, acredita cada producto y guarda la nota con tres totales. El mensaje de éxito menciona el stock. Borrar una nota no compensa ese saldo. | Retirar acreditación y mensaje de depósito. Validar todos los renglones y estado antes de confirmar devolución y liquidación. Conservar comprobante y navegación. [Cierre](../../server/src/controllers/notas.controller.js#L532) · [Pantalla](../../cliente/src/components/Notas/FinalizarNota.jsx#L77) |

**Ejemplo de control.** Abrir con 8, editar a 7, recargar 3 y devolver 2 deja 8 vendidas. Con precios sintéticos 2/3/5, corresponden 16 de costo, 24 de base y 40 de venta. En la fuente actual, el detalle general expone los tres totales, el supervisor usa `totalVenta` pero recibe el subtotal base como venta de renglón y la factura usa base. R05 debe distinguir el defecto de las reglas esperadas. Quitar el depósito reduce escrituras entre documentos. Persisten los riesgos de doble envío, cambios concurrentes, corrección con precios vigentes y cierre parcial o repetido. [Modelo Nota](../../server/src/models/nota.models.js) · [Detalle general](../../server/src/controllers/notas.controller.js#L429) · [Supervisor](../../server/src/controllers/notas.controller.js#L481) · [Factura](../../server/src/controllers/notas.controller.js#L372)

## Pérdida de progreso y recuperación

**Hechos en la revisión.** App monta pantallas por ruta. Los cuatro formularios mantienen entradas en `useState`. Sus efectos de carga reconstruyen el estado inicial y no se encontró guardado o restauración de campos editables en esos recorridos. Axios compone la URL de API y los formularios envían al confirmar. Login almacena material de sesión y rol. El rol por sí solo no identifica al titular de un borrador. [App](../../cliente/src/App.jsx) · [Axios](../../cliente/src/utils/api.js) · [Login](../../cliente/src/components/Auth/Login.jsx) · [Montaje Express](../../server/server.js) · [Router de notas](../../server/src/routes/nota.routes.js)

| Prioridad y pantalla | Qué se reconstruye al montar | Qué debe recuperar RF-07 |
|---|---|---|
| 1 · Creación | Vendedor y playa parten vacíos y el catálogo remoto inicializa cantidades vacías. | Vendedor, playa, cantidades y demás entradas vigentes del esquema, con ID local de creación. [CrearNota](../../cliente/src/components/Notas/CrearNota.jsx#L11) |
| 2 · Edición | La pantalla vuelve a leer nota, catálogo y vendedores, y reconstruye iniciales y recargas a partir de lo confirmado. | Cambios de cabecera y renglones, incluidas las recargas editadas, sobre la revisión compatible. [EditarNota](../../cliente/src/components/Notas/EditarNota.jsx#L29) |
| 3 · Recarga | La carga de la nota genera un mapa de entradas vacías por producto. | Cantidades adicionales pendientes específicas de esa nota. [RecargarCatalogo](../../cliente/src/components/Notas/RecargarCatalogo.jsx#L18) |
| 4 · Finalización | La carga de la nota genera un mapa de devoluciones vacías. | Devoluciones por renglón y estado de confirmación del cierre. [FinalizarNota](../../cliente/src/components/Notas/FinalizarNota.jsx#L27) |

**Hipótesis operativa.** Una recarga de página o un desmontaje explica la pérdida de las entradas que solo existen en memoria. Cambiar de aplicación puede dejar la pestaña viva. El sistema móvil también podría descartar el proceso en segundo plano, o la navegación a login podría desmontar el formulario. No se reprodujo el incidente en un dispositivo ni se identificó cuál de estos eventos ocurrió. R11 compara una vuelta con pestaña viva, una recarga deliberada, bloqueo y reautenticación.

### Alternativas técnicas pendientes de D12

| Medio candidato | Ventaja para el operador | Límite o riesgo a contrastar |
|---|---|---|
| `localStorage` | Adecuado para pocos campos serializables, fácil de recuperar tras recargar o reabrir en el mismo origen. | Acceso síncrono, cuota y errores de escritura. Compartido por pestañas y cuentas del origen. Evaluar tamaño, latencia, colisiones y protección del dispositivo. |
| `sessionStorage` | Recuperación sencilla al recargar la misma pestaña. Separación natural entre pestañas. | Cerrar o perder la sesión de pestaña compromete la recuperación. Insuficiente por sí solo para prometer continuidad tras reapertura. También requiere validar el titular. |
| IndexedDB | Escrituras asíncronas, registros por clave y transacciones locales para borrador y estado del envío. | Mayor complejidad de versiones y aperturas entre pestañas. También sujeto a cuotas, eliminación de datos y acceso de scripts del mismo origen. |
| Memoria de la página como respaldo degradado | Permite seguir editando cuando el navegador rechaza la persistencia. | Se pierde al recargar. Indicar «sin guardar en este dispositivo» y conservar la entrada mientras la página siga viva. |

Comparar los candidatos con cantidades y tamaños sintéticos representativos, recarga, cierre/reapertura, cuotas y dos cuentas en el mismo teléfono. Ninguna opción local garantiza recuperación tras borrar el almacenamiento. La sincronización remota de borradores requeriría un caso de uso adicional, control de acceso y conexión. No se necesita para proponer la recuperación en el mismo equipo. La tecnología, el plazo de retención y el tratamiento de dos pestañas siguen abiertos.

### Contrato propuesto de recuperación y confirmación

**Actualización del 24/12/2026.** D12 aprobó `localStorage` y el contrato se implementó en B07. El texto vigente está en la [arquitectura](../architecture/arquitectura-objetivo.md#contrato-de-recuperación-vigente-b07); lo que sigue es la propuesta original.

1. Guardar automáticamente al cambiar campos mediante una lista permitida. Conservar ediciones parciales, titular validado por la sesión, operación y nota o ID local de creación, versión del formato y revisión de partida. Excluir contraseñas, tokens y secretos. Evaluar la frecuencia de guardado y el último cambio antes de pasar a segundo plano. Mostrar un indicador discreto tras guardar o recuperar.
2. Al reabrir, identificar al titular y cargar la versión vigente antes de aplicar entradas compatibles. Una carga tardía de la API debe respetar las entradas recuperadas. Si faltan red o sesión, conservar el progreso local y posponer la comprobación. Tras expirar, exigir reautenticación. Mantener ocultos los borradores para otras cuentas, también del mismo rol.
3. Para edición, recarga y cierre, comprobar que la nota existe, sigue activa, es accesible y admite la revisión de partida. Ante eliminación, cierre o modificación incompatible informar del conflicto y evitar la aplicación automática. Para creación, comprobar además si la operación pendiente ya creó una nota.
4. Enviar solo al confirmar. Proponer identidad estable por intención y consulta de su resultado con el backend. Si la respuesta se pierde, conservar el intento pendiente incluso después de recargar. Resolver por identidad antes de reenviar o limpiar. El bloqueo temporal del botón por sí solo no cubre un remontaje. Dos recargas intencionales iguales tienen identidades distintas.
5. Eliminar el borrador tras confirmación inequívoca o descarte explícito. Mantenerlo ante error de validación, fallo de red o resultado incierto. Si la cuota o el almacenamiento fallan, informar del estado real y mantener las entradas disponibles en memoria. Si ya se purgaron, permitir iniciar el formulario y explicar la ausencia cuando sea detectable.

## Nueva base y tareas que se simplifican

- Incorporar directamente turnos Día/Noche en notas y categorías Helados/Golosinas en productos. Omitir clima y stock del esquema nuevo. Retirar backfills históricos, equivalencias inventadas, convivencia obligatoria de lectores v1/v2 y conservación universal de IDs entre bases.
- Mantener estables los contratos que se caractericen en la rama actual durante las extracciones. Dentro de v2 probar referencias de vendedor y producto, precios históricos, totales por rol y factura ante cambios del maestro.
- Proponer base anterior como archivo restringido, respaldo recuperable verificado mediante restauración aislada y credenciales independientes. Evaluar `Heladeria-v2`. B01 admite hoy exclusivamente `Heladeria` en producción. Revisar más adelante esa restricción y asegurar que destinos cruzados sigan rechazados.
- Antes del corte el responsable debe resolver por separado productos, imágenes, costos y precios, vendedores y usuarios. Se mantienen abiertas conservación, importación selectiva o carga nueva. Una eventual importación requiere validar correspondencias, categorías y accesos.
- Pausar con cero notas activas, verificar fin de escrituras, respaldo y maestros. Si se requiere reversión, preservar las operaciones ya ingresadas en v2, conciliarlas y acordar su tratamiento antes de volver a v1. El procedimiento contempla también la reversión sin operaciones nuevas. [Continuidad y datos](../development/continuidad-y-datos.md) · [Ambientes](../development/ambientes.md)

## Matriz de disposición de casos

La tabla permite revisar los 23 casos T y los 11 diagnósticos R originales sin reasignar sus IDs. Los escenarios, fixtures, prioridades y tipos de prueba se detallan en el [plan de caracterización](fase-2a-plan-caracterizacion.md). **Estado observado de ejecución en esta revisión: pendiente para todos los casos vigentes.** T07 se retira sin ejecución. Las afirmaciones sobre el código describen inspección estática.

| Caso | Disposición | Trazabilidad | Justificación o resultado a contrastar |
|---|---|---|---|
| T01 | Conservar | C02 | Detalle activo y ausencia por ID protegen la lectura antes de cualquier extracción. |
| T02 | Reformular | C02/C12 | Validar colección, referencias e identidad en la versión bajo prueba. La base nueva admite sus propios IDs. |
| T03 | Conservar | C07 | Login, verificación y logout sostienen los recorridos actuales por rol. |
| T04 | Conservar | C07 | Credencial incorrecta y sesión vencida conservan su contrato negativo. |
| T05 | Conservar | C02/C07 | El ciclo de cuentas y sus proyecciones sigue siendo necesario. |
| T06 | Reformular | C02 | Editar nombre, imagen o precio del catálogo y comprobar los otros importes. Se retira la edición de saldo. |
| T07 | Retirar | RF-06 | Ingreso de cajas y validación de su cantidad pertenecen al depósito retirado. T24 cubre su ausencia en v2. |
| T08 | Conservar | C02 | Alta, consulta y estado del vendedor están en el recorrido de apertura. |
| T09 | Conservar | C02/C06 | La baja de maestros referenciados afecta la lectura de notas dentro de cada base. |
| T10 | Reformular | C02/C03 | Abrir con 8 y consultar activas verifica estado, cantidades e identidad de la nota. |
| T11 | Reformular | C03/C05 | Editar de 8 a 7 y retirar otro renglón conserva el catálogo esperado y sus recargas. |
| T12 | Reformular | C03 | Distinguir una recarga de 3 de la primera entrega de 2 a un producto nuevo en la nota. |
| T13 | Reformular | C03/C05 | Devolver 2 de 10 da 8 vendidas y 16/24/40. Exceso en un único renglón deja la nota activa. |
| T14 | Conservar | C02/C06 | Historia, filtros, páginas y proyecciones por rol aplican al historial de cada versión. |
| T15 | Conservar | C06 | Detalle general presenta por separado 16 de costo, 24 de base y 40 de venta. |
| T16 | Conservar | C06/C07 | Supervisor recibe ventas y total 40. R05 investiga la discrepancia de subtotal. |
| T17 | Conservar | C06 | La factura retiene 24 de base aunque cambie el precio base del maestro. |
| T18 | Conservar | C02 | El consumidor distingue ID inválido, ausente, fallo interno y factura de nota activa. |
| T19 | Conservar | C07/C11 | Acceso directo, redirección y navegación por rol siguen vigentes. |
| T20 | Reformular | C02/C11/C13 | Conservar payload, navegación y error de los cuatro formularios. Caracterizar el remontaje antes de exigir recuperación. |
| T21 | Conservar | C06/C11 | Filtrado por rol y descarga de comprobante siguen vigentes. |
| T22 | Reformular | C03/C06 | Dos renglones con devolución total y nula deben dar vendidas 0 y 3 y costo/base/venta 12/18/27. |
| T23 | Reformular | C05/C06 | La corrección válida a 5 vendidas liquida 10/15/25. Investigar límites y precios con R06. |
| R01 | Temporal | RF-06/B04 | Solo si es necesario localizar un acoplamiento: comparar nota y maestro al exceder el saldo actual. Retirar al demostrar T24. |
| R02 | Reformular | C04 | Fallar en el segundo renglón o justo antes de guardar. Medir estado parcial, recuperación y reintento. |
| R03 | Reformular | C04 | Intercalar dos cambios en la misma nota y recarga frente a cierre. Toda operación aceptada debe poder conciliarse. |
| R04 | Reformular | C04/C13 | Perder la respuesta tras crear, editar, recargar o cerrar. El mismo intento tiene un efecto, una recarga intencional nueva sí se aplica. |
| R05 | Reformular | C06 | Comparar historia de cada versión por rol tras cambio de precio, cero y referencia ausente. No reconstruir el archivo v1. |
| R06 | Reformular | C05/C06 | Negativos, fracciones, exceso, corrección y anulación afectan cantidades y liquidación propias. Reglas residuales en D04/D05. |
| R07 | Conservar | C07 | Permisos por objeto, rol y proyección de cuenta siguen siendo necesarios. |
| R08 | Reformular | C07/C13 | Distinguir red y expiración y recuperar tras reautenticar solo al titular. |
| R09 | Conservar | C02/C08 | Contrastar día del filtro y estado exigido por la operación. D06 resuelve fecha de negocio. |
| R10 | Conservar | C02 | Contrastar discrepancias de alta de vendedor, error de apertura y rutas de usuario. |
| R11 | Reformular | C11/C12/C13 | Validar interrupción y recuperación en equipos reales, PNG y tacto. Ensayo conectado de persistencia separado y condicionado. |

### Casos incorporados para aceptación posterior

| ID nuevo | Entrega y criterio | Estado inicial | Estímulo | Resultado esperado |
|---|---|---|---|---|
| T24 | B04 · C02–C05 | Producto v2 sin stock ni ingreso por cajas | Abrir, editar, recargar y cerrar. Revisar maestro, API y catálogo antes y después. | Nota y tres importes concilian. Cero escrituras de saldo, ruta, controles y columna de cajas/stock retirados. Producto conserva nombre, imagen y precios. |
| T25 | B07/B11 · C13 | Creación con vendedor, playa y cantidades, sin ID de nota aún | Editar, cambiar de aplicación y recargar la página. | Reaparece el borrador del titular con todos los valores y aviso discreto. Cero notas creadas hasta confirmar. |
| T26 | B07/B11 · C13 | Edición sobre revisión conocida | Cambiar iniciales y recargas, bloquear y remontar el formulario. | Se recuperan los cambios compatibles después de cargar la nota. La carga inicial no los sobrescribe. |
| T27 | B07/B11 · C13 | Dos notas activas del mismo titular | Introducir recargas distintas, perder conexión durante el envío y reabrir cada nota. | Cada recarga pendiente conserva sus cantidades en su nota. Confirmar tras resolver el estado aplica una sola entrega. |
| T28 | B07/B11 · C13 | Cierre con 10 entregadas y 2 devueltas | Interrumpir, recuperar, confirmar y reabrir. Repetir en otra nota con descarte explícito. | Antes de confirmar sigue activa. Tras éxito, vendidas 8, totales 16/24/40 y borrador eliminado. Descartar solo quita el borrador elegido. |
| T29 | B03/B07 · C07/C13 | Dos cuentas del mismo rol y borradores de distintas operaciones | Expirar sesión, entrar como otra cuenta y después reautenticar al titular. | La otra cuenta no ve ni aplica borradores ajenos. Solo el titular autorizado recupera el suyo. Inspeccionar campos permitidos, sin secretos. |
| T30 | B04/B07 · C04/C13 | Borrador sobre nota activa | Eliminar, finalizar o modificar de forma incompatible la nota desde otra sesión antes de restaurar. | Mostrar conflicto sin aplicar datos ni enviar. Solo recuperar sobre estado y revisión compatibles. |
| T31 | B07/B11 · C11/C13 | Almacenamiento bloqueado, sin cuota o purgado | Editar y recargar en cada condición. | Aviso fiel a la capacidad disponible, entradas en memoria mientras siga la página, ausencia tratada sin romper el formulario ni mostrar guardado ficticio. |
| T32 | B04/B07 · C04/C13 | Solicitud identificable y borrador pendiente, también creación sin ID del servidor | Aplicar la operación, perder respuesta y reabrir. Consultar el resultado antes de reintentar. | Misma confirmación y destino, un efecto. Mientras sea incierto se conserva el borrador y se evita reenvío automático. |
| T33 | B12 · C01/C12 | Dos bases sintéticas aisladas y plan de maestros acordado | Ensayar respaldo restaurado, corte sin activas y retorno con y sin operaciones nuevas. | Archivo v1 íntegro. Referencias válidas en v2 y cada operación posterior conciliada antes de reabrir v1. |

## Orden propuesto, riesgos y decisiones pendientes

1. **B02, después de aprobación.** Mantener las 28 pruebas de servidor y 5 de cliente de B01. Empezar por la lectura activa, maestros y sesión. Caracterizar después unidades y liquidación, comparar vistas y comprobar recorridos de UI. Registrar los diagnósticos de defecto por separado. B02 se puede plantear sin base conectada.
2. **B03–B05.** Resolver identidad, alcance y reautenticación (D02/D03). Retirar depósito y proteger estado, revisión e identidad del intento (B04/D04/D09). Acordar en D05 la procedencia de precios y la corrección de notas. Evitar diseñar transacciones para movimientos de depósito que dejarán de existir.
3. **B06 y B07.** Extraer por contrato. La frecuencia del uso móvil y la pérdida de una carga completa justifican proponer creación como primer corte de formularios, sin esperar al rediseño. Puede adelantarse un piloto tras caracterizar creación, disponer de identidad verificable y poder resolver un envío ambiguo en B03/B04, aun si quedan otras extracciones de B06. Seguir con edición, recarga y cierre. La decisión de adelantar el piloto y la tecnología corresponde a D12.
4. **B08–B10.** Construir y revisar por separado turnos, retiro de clima y categorías sobre el nuevo esquema. Resolver `cantidadCaja` y necesidades comerciales en D08. D06 define asignación de turno y fecha de negocio.
5. **B11.** Validar integralmente interrupciones reales, red limitada, sesiones y almacenamiento en los cuatro recorridos. Mantener accesibilidad, filtros y comprobantes en los siete anchos de C11.
6. **B12.** D13 condiciona los maestros iniciales. D01 y D11 condicionan aislamiento, recuperación, corte y retorno. Siguen pendientes de acreditación los privilegios exclusivos de desarrollo en Atlas y la configuración efectiva de producción. Un ensayo con dobles no acredita esos permisos ni la durabilidad del motor.

## Documentos actualizados y comprobaciones

| Documento | Cambio revisable |
|---|---|
| [Plan maestro](../roadmap/plan-maestro-modernizacion-heladeria.md) | RF-01–RF-05 ajustados y trazabilidad nueva RF-06–RF-08, fases y corte. |
| [Backlog](../roadmap/backlog-tecnico.md) | Dependencias y aceptación de B02–B12, prioridad del guardado móvil. |
| [Decisiones](../roadmap/decisiones-pendientes.md) | Confirmaciones de producto, D07 resuelta, D12/D13 abiertas. |
| [Refactorización incremental](../roadmap/refactorizacion-incremental.md) | Cortes de retiro, confirmación, recuperación móvil y esquema v2. |
| [Arquitectura objetivo](../architecture/arquitectura-objetivo.md) | Responsabilidades de borrador, operación de nota y catálogo. |
| [Estándares](../development/estandares.md) | Validación, ámbito de cuenta y evidencia de recuperación. |
| [Continuidad y datos](../development/continuidad-y-datos.md) | Maestro por maestro, archivo, ensayo de corte y retorno con escrituras v2. |
| [Ambientes](../development/ambientes.md) | Contrato vigente de B01 y cambio posterior necesario para nueva producción. |
| [Estrategia de testing](../testing/estrategia-y-aceptacion.md) | C01–C12 preservan IDs, C13 acepta borradores. |
| [Plan de Fase 2A](fase-2a-plan-caracterizacion.md) | Disposición T01–T23/R01–R11 y alta T24–T33. |

`git diff --check` terminó con código 0. El estado final en `test/characterization` muestra nueve Markdown con seguimiento modificados y dos Markdown sin seguimiento (el plan B02 preexistente y este informe). La revisión local de los once documentos comprobó 136 enlaces y sus destinos. En cada matriz se verificaron los mismos 44 identificadores, sin duplicados, y se revisaron por separado los espacios finales de ambos archivos sin seguimiento. El diff de `cliente/`, `server/`, `AGENTS.md` y `.agents/` está vacío. Las 33 pruebas B01 conservan sus resultados previos, sin nueva ejecución. B02 espera revisión y aprobación explícita del responsable.

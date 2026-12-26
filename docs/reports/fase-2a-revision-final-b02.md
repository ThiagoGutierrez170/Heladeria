# Revisión final de B02 · Fase 2A

8 de diciembre de 2026 · `test/characterization` → `dev` · base local `211b5bb` · Node `v24.18.0` en Windows.

**Dictamen de entrega: aprobado para integración en `dev`.** Producto aprobó los cinco bloques. La revisión acredita 22/22 casos de línea base y 77/77 pruebas en la pasada final, después de dos pasadas independientes con idéntico resultado. Las 26 observaciones diagnósticas se contabilizan aparte. La ejecución de las operaciones Git y la apertura de la PR esperan aprobación explícita del responsable. [Matriz de aceptación](fase-2a-plan-caracterizacion.md) · [Dos pasadas previas](fase-2a-05-complemento-pruebas-dom.md)

## Inventario y validación

Al inicio, HEAD, `dev`, `origin/dev` y `origin/test/characterization` locales apuntaban a la misma revisión. El índice estaba vacío de cambios. El trabajo incluía 19 archivos rastreados modificados y 26 sin seguimiento. Se contrastaron `git status --short --branch`, `git diff`, `git diff --cached` y `git ls-files --others --exclude-standard` con los archivos por commit enumerados abajo. El alcance incluye pruebas, documentación, guías, skills y los dos archivos de dependencias del cliente. El inventario cubre las fuentes y la configuración de arranque del servidor, incluida la selección de base en `server/config/Db.config.js`, sin diferencias respecto de `dev`.

**Cambios de esta revisión.** Se añadió este informe y se actualizó el estado vigente en la matriz, el backlog y el plan maestro, que aún describían el cuarto o el quinto bloque como pendientes. Los informes históricos conservan el estado que documentaron en su fecha. El inventario de entrega suma 19 archivos modificados y 27 nuevos. Se contrastaron las huellas del trabajo previo y se revisaron los archivos sin seguimiento individualmente, incluidos los que Git agrupa por directorio. Los controles de espacios incluyeron `git diff --check` y comparación sin índice para los archivos nuevos.

**Dependencias.** El único cambio del manifiesto es `devDependencies.jsdom = ^31.0.1`. La comparación estructural del lockfile v3 con el de HEAD encontró 27 entradas añadidas, todas alcanzables desde jsdom y marcadas `dev`. El único registro previo modificado fue el del paquete raíz. Ninguna entrada nueva declara `hasInstallScript`. El lock resuelve 31.0.1 y el Node utilizado satisface su rango. Las siete skills tienen su archivo local y las dos guías fueron aprobadas por el responsable. [Cierre de instalación manual](optimizacion-skills-y-metodologia-codex.md)

| Evidencia | Servidor | Cliente | Resultado |
|---|---:|---:|---|
| Cierre del quinto bloque, pasadas 1 y 2 | 57 cada vez | 20 cada vez | 77/77 en ambas |
| Revisión final, una pasada en procesos nuevos | 57 | 20 | 77/77, cero fallos, cancelaciones u omisiones |

Desde la raíz se ejecutaron directamente las dos suites obligatorias. El cliente incluye sus cinco pruebas de configuración, una de render inicial y catorce de DOM. En servidor se conservan las 28 de B01.

```powershell
node --test --test-reporter=tap server/tests/environment.test.js "server/tests/characterization/*.test.js"
node --test --test-reporter=tap cliente/tests/apiBaseUrl.test.js "cliente/tests/characterization/*.test.js"
git diff --check
```

**Diagnósticos reutilizados.** Doce de cantidades y liquidaciones (R02–R04/R06), diez de historial y contratos (R05/R09/R10) y cuatro remontajes RF-07. La revisión documental conserva sus fixtures, utilidades, fuentes y alcance de aceptación. R07/R08 son observaciones defensivas, R01 es condicional al depósito y R11 corresponde a dispositivo e integración. [Cantidades](fase-2a-03-caracterizacion-cantidades-y-liquidaciones.md) · [Historial](fase-2a-04-caracterizacion-historial-y-comprobantes.md) · [Remontajes](fase-2a-05-complemento-pruebas-dom.md)

## Cobertura comprobada

Cada fila identifica la prueba por su ID en el archivo indicado y el observable que pasó. T07 fue retirado por RF-06. El denominador comprende T01–T23 salvo T07. Un mismo test puede contrastar varias salidas, y algunos casos requieren varias pruebas.

| Caso | Evidencia ejecutada | Archivo |
|---|---|---|
| T01 | Detalle activo, referencias pobladas, 7 + 3 = 10 y 404 para ID ausente | [Nota activa](../../server/tests/characterization/nota-activa.test.js) |
| T02 | Validación, referencias y colecciones efectivas, serialización de IDs y tres totales | Nota activa |
| T03 | Login, verificación de identidad y logout para tres roles | [Sesiones y usuarios](../../server/tests/characterization/sesiones-usuarios.test.js) |
| T04 | 401 ante clave incorrecta y token vencido | Sesiones y usuarios |
| T05 | Alta, listado público, detalle, cambio y conservación de clave, baja y relectura | Sesiones y usuarios |
| T06 | Producto activo, orden por precio e identidad y precios al editar | [Maestros](../../server/tests/characterization/maestros.test.js) |
| T08 | Alta de vendedor, activos primero, edición a inactivo con el mismo ID | Maestros |
| T09 | Bajas de producto y vendedor con referencia rechazadas y sin referencia confirmadas | Maestros |
| T10 | Apertura con 8 y lista que contiene solo activas | [Cantidades](../../server/tests/characterization/cantidades-liquidaciones.test.js) |
| T11 | Edición de 8 a 7 y eliminación de un renglón conservando el otro | Cantidades |
| T12 | Recarga de 3 e incorporación de otro producto con 2 | Cantidades |
| T13 | Diez entregadas menos dos devueltas, ocho vendidas, costo/base/venta 16/24/40. Exceso rechazado | Cantidades |
| T14 | Dos listados con filtros, orden, paginación y página vacía con metadatos | [Historial y comprobantes](../../server/tests/characterization/historial-comprobantes.test.js) |
| T15 | Detalle general con 8 vendidas, subtotal base 24 y cabecera 16/24/40 | Historial y comprobantes |
| T16 | Detalle supervisor con 8 vendidas, total venta 40 y campos propios del rol | Historial y comprobantes |
| T17 | Factura con base 24 tras cambiar el precio base del maestro | Historial y comprobantes |
| T18 | Producto con ID inválido, ausente o fallo interno y factura de activa con 404 | Maestros |
| T19 | URL directa por rol, ID en lectura y edición, registro y detalle supervisor, llegada efectiva a login | [Recorridos DOM](../../cliente/tests/characterization/recorridos-dom.test.js) |
| T20 | Cuatro formularios × éxito/rechazo. Un envío, método, URL, JSON, aviso y destino. Cierre abre factura del mismo ID | Recorridos DOM |
| T21 | En ambos registros, página 2, filtro y retorno a 1. Detalles por rol y clic del enlace de factura con nombre PNG | Recorridos DOM |
| T22 | Dos productos con devolución total y cero, vendidas 0 y 3, importes 12/18/27 | Cantidades |
| T23 | Corrección a 5 vendidas, importes 10/15/25 y rechazo de corrección de activa | Historial y comprobantes |

## Calidad y límites de la evidencia

El router Express procesa la solicitud y los modelos Mongoose ejecutan validación, hidratación, populate y generación de escrituras. Las pruebas de sesión usan bcrypt y JWT reales con firma efímera. El doble de colección copia documentos y aplica los operadores emitidos por Mongoose, incluida la versión cuando figura en el filtro. El doble de historial interpreta predicados, orden, proyección y paginación. T14 contrasta por separado los filtros de filas y conteo y los parámetros emitidos. Los precios y totales esperados son valores literales de fixtures. La liquidación, la elegibilidad de la baja y las decisiones por estado se ejercitan en los handlers de la aplicación. [Persistencia de notas](../../server/tests/characterization/persistencia-notas.js) · [Lecturas de historial](../../server/tests/characterization/lecturas-historial.js) · [Maestros en memoria](../../server/tests/support/maestro-en-memoria.js)

En servidor se interceptan conexión, escucha y operaciones de colección inesperadas. El cierre del caso retira el listener, verifica la desconexión y restituye opciones Mongoose. Los mocks de `node:test` son locales al caso. Los diagnósticos de concurrencia usan una barrera de escritura esperada y las fechas de historial son fijas. IDs generados y firmas efímeras se comprueban por identidad o validez. Las fechas límite locales requieren conservar la zona del ensayo al reproducir R09. [Router aislado](../../server/tests/support/router-aislado.js) · [Diagnósticos de cantidades](../../server/tests/characterization/diagnosticos-cantidades.js)

En cliente, App, MemoryRouter, formularios, portales y avisos son reales. El adaptador Axios devuelve respuestas predefinidas por método y URL. Las aserciones comprueban el JSON tras serialización, cada solicitud y el efecto visible. Se bloquea E/S de la aplicación, se desmonta la raíz, se restaura el adaptador, se vacía la sesión sintética y al terminar el archivo se restauran los descriptores globales y se elimina el bundle temporal. El PNG se verifica hasta el clic del enlace con la URL de datos simulada. Los montajes comparten globales por archivo y dependen de la ejecución secuencial de sus casos. Las advertencias de geometría MUI y anidación de tabla ya constaban en el complemento. [Utilidad DOM](../../cliente/tests/characterization/support/dom.js) · [Fixtures](../../cliente/tests/characterization/support/formularios.js)

## Requisitos, defectos y decisiones por fase

| Requisito | Coherencia y aceptación reservada |
|---|---|
| RF-01 | En v1 se caracteriza clima. B09/C09 verifica su retirada de esquema, API, UI y comprobante v2. D07 resuelta. |
| RF-02 | B08/C08 incorpora Día/Noche con igual liquidación. Asignación, edición y fecha de negocio en D06. |
| RF-03 | B10/C10 prueba catálogo Helados/Golosinas y nota mixta. D08/D09/D13 cubren unidades comerciales, referencias y eventual carga de maestros. |
| RF-04 | B02 conserva operación y concilia unidades y costo/base/venta. B04/B05 deben resolver las diferencias históricas y proteger el cierre. |
| RF-05 | DOM acredita recorridos por rol. B11/C11 requiere siete anchos, tacto, foco, red limitada y comprobante legible. Prototipo y presentación en D10. |
| RF-06 | El depósito y sus efectos pertenecen a v1. T24/B04 verificará su retirada y la de cajas con C02–C05. |
| RF-07 | Cuatro remontajes pierden entradas. T25–T28 cubren crear, editar, recargar y finalizar en ese orden. T29–T32 cubren titular, conflicto, almacenamiento y envío incierto. B03/B04/B07/B11, D02/D03/D09/D12. |
| RF-08 | T33/B12 exige base nueva, corte sin activas, respaldo restaurado y retorno conciliado. D01/D11/D13 cubren destino, reversión y maestros. |
| RF-09 | T34–T37 exigen identidad y agrupación de cada recarga, reintento distinguible, conciliación y conservación tras cierre. Consulta en detalles autorizados. Los formularios operativos muestran acumulados y la factura conserva su alcance. B04/B06/B07/B11, D02/D14. |

T24–T37 permanecen como aceptación futura. El desplegable de recargas, las cantidades enteras y el nombre productivo de la base siguen en evaluación. El intervalo de devolución desde cero hasta todas las unidades entregadas está confirmado. [Decisiones de producto](../roadmap/decisiones-pendientes.md) · [Criterios C01–C14](../testing/estrategia-y-aceptacion.md)

| Severidad y ubicación | Hallazgo, efecto y responsable |
|---|---|
| Alta · sesiones y cuentas, R07/R08 | El control por operación y objeto, la proyección de cuentas y la revocación efectiva siguen pendientes. Errores de sesión y acceso por estado requieren política. B03/C07 con D02/D03. [Informe de sesiones](fase-2a-02-caracterizacion-sesiones-y-maestros.md) |
| Alta · escrituras de nota, R02–R04 | Un fallo parcial deja efectos en el maestro. La repetición puede duplicar apertura, recarga o abono. Un intercalado permitió recargar una finalizada y dejó tres unidades fuera de la liquidación. B04 debe validar antes de confirmar y reconocer la misma intención y versión. [Informe de cantidades](fase-2a-03-caracterizacion-cantidades-y-liquidaciones.md) |
| Alta · cierre, corrección y anulación, R06 | Se aceptó una devolución negativa y una fracción. La corrección limita por inicial pese a las recargas, combina precios de distintos momentos y la anulación elimina el documento. B04/B05 con D04/D05. |
| Alta · salidas históricas, R05 | Con el fixture de 8 vendidas, el supervisor recibe fila 24 y total de venta 40. Cambiar el maestro puede alterar las filas del detalle general. Ceros legítimos, valores ausentes y referencias rotas producen salidas diferentes por vista. B05/C06 con D05. [Informe de historial](fase-2a-04-caracterizacion-historial-y-comprobantes.md) |
| Media · fechas, estado y contratos, R09/R10 | El filtro por creación combina límites UTC y locales. Dos detalles admiten un estado ajeno al nombre de la ruta. El alta de vendedor difiere del esquema y la apertura puede mostrar error genérico. B03/B05/B06/B07 con D02/D06. |
| Alta para continuidad · RF-07 | Apertura pierde vendedor, playa, clima y cantidad. Edición vuelve a la lectura inicial y pierde la recarga añadida. Recarga y devolución quedan vacías. B07/C13, aceptación móvil B11. [Diagnóstico DOM](fase-2a-05-complemento-pruebas-dom.md) |
| Pendiente operativo · MongoDB | Configurar `Heladeria-test` para fixtures, verificar destino y permisos exclusivos y obtener autorización antes de integrar. `Heladeria-dev` corresponde a desarrollo. Durabilidad, índices y concurrencia del motor quedan para integración B04/B12. [Ambientes](../development/ambientes.md) |
| Pendiente de clasificación · dependencias | El responsable documentó 34 vulnerabilidades reportadas por npm. Falta determinar paquetes, severidad y alcance efectivo en una revisión de dependencias autorizada. El número procede del informe previo y no permite atribución causal a jsdom. [Informe de optimización](optimizacion-skills-y-metodologia-codex.md) |

Los hallazgos altos describen riesgos de la aplicación vigente. El alcance autorizado permite integrar la evidencia de caracterización en desarrollo. La habilitación de producción, la certificación móvil y las decisiones abiertas siguen sus propios criterios.

## Secuencia propuesta de commits

Rutas relativas a la raíz. Los tres archivos compartidos entre los commits 1 y 6 se dividen por hunk. Los demás se incluyen completos una sola vez.

### 1. `docs(requisitos): definir la línea base y la aceptación de v2`

Parte de B01. Agrupa acuerdos de producto, criterios, ambientes y diseño documental de la matriz. En backlog, plan maestro y matriz reservar para el commit 6 únicamente los hunks de estado de esta revisión.

- `docs/architecture/arquitectura-objetivo.md`
- `docs/development/ambientes.md`
- `docs/development/continuidad-y-datos.md`
- `docs/development/estandares.md`
- `docs/reports/fase-2a-plan-caracterizacion.md`
- `docs/reports/revision-requisitos-stock-y-borradores.md`
- `docs/roadmap/backlog-tecnico.md`
- `docs/roadmap/decisiones-pendientes.md`
- `docs/roadmap/plan-maestro-modernizacion-heladeria.md`
- `docs/roadmap/refactorizacion-incremental.md`
- `docs/testing/estrategia-y-aceptacion.md`

### 2. `test(api): caracterizar sesiones, maestros, notas e historial`

Depende de la matriz del commit 1 y de las dependencias de servidor de B01. Incluye las utilidades compartidas, los ensayos diagnósticos separados y los informes 1–4 junto a sus pruebas.

- `docs/reports/fase-2a-01-caracterizacion-nota-activa.md`
- `docs/reports/fase-2a-02-caracterizacion-sesiones-y-maestros.md`
- `docs/reports/fase-2a-03-caracterizacion-cantidades-y-liquidaciones.md`
- `docs/reports/fase-2a-04-caracterizacion-historial-y-comprobantes.md`
- `server/tests/characterization/cantidades-liquidaciones.test.js`
- `server/tests/characterization/diagnosticos-cantidades.js`
- `server/tests/characterization/diagnosticos-historial.js`
- `server/tests/characterization/historial-comprobantes.test.js`
- `server/tests/characterization/lecturas-historial.js`
- `server/tests/characterization/maestros.test.js`
- `server/tests/characterization/nota-activa.test.js`
- `server/tests/characterization/persistencia-notas.js`
- `server/tests/characterization/sesiones-usuarios.test.js`
- `server/tests/support/maestro-en-memoria.js`
- `server/tests/support/router-aislado.js`

### 3. `chore(cliente): incorporar jsdom como dependencia de desarrollo`

Independiente del backend. El manifiesto y su resolución reproducible deben entrar juntos y preceder al primer import de jsdom.

- `cliente/package.json`
- `cliente/package-lock.json`

### 4. `test(cliente): caracterizar navegación, formularios y comprobantes`

Depende del commit 3 para el DOM y del 1 para la matriz. Agrupa los dos niveles de render, los fixtures compartidos, el diagnóstico de remontaje y ambos informes del bloque aprobado.

- `cliente/tests/characterization/diagnostico-remontaje.js`
- `cliente/tests/characterization/recorridos-dom.test.js`
- `cliente/tests/characterization/rutas-iniciales.test.js`
- `cliente/tests/characterization/support/dom.js`
- `cliente/tests/characterization/support/formularios.js`
- `docs/reports/fase-2a-05-caracterizacion-recorridos-frontend.md`
- `docs/reports/fase-2a-05-complemento-pruebas-dom.md`

### 5. `chore(metodologia): actualizar las guías y las siete skills`

Agrupa la instalación manual, las guías aprobadas y el informe que conserva el bloqueo histórico. Independiente para ejecutar las suites. Su informe enlaza la evidencia del commit 4.

- `.agents/skills/database-integrity/SKILL.md`
- `.agents/skills/incremental-refactoring/SKILL.md`
- `.agents/skills/mern-development/SKILL.md`
- `.agents/skills/release-preparation/SKILL.md`
- `.agents/skills/security-review/SKILL.md`
- `.agents/skills/technical-documentation/SKILL.md`
- `.agents/skills/testing-quality/SKILL.md`
- `AGENTS.md`
- `CONTRIBUTING.md`
- `docs/reports/optimizacion-skills-y-metodologia-codex.md`

### 6. `docs(b02): cerrar la revisión de los cinco bloques`

Depende de 1–5. Incluir el informe final y solamente los hunks de estado reservados en el commit 1. El plan y el backlog podrán enlazar el dictamen dentro de este mismo commit.

- `docs/reports/fase-2a-revision-final-b02.md`
- `docs/reports/fase-2a-plan-caracterizacion.md`
- `docs/roadmap/backlog-tecnico.md`
- `docs/roadmap/plan-maestro-modernizacion-heladeria.md`

## Borrador de Pull Request

**Título** · `test(b02): caracterizar los recorridos de Heladeria y cerrar la fase 2A`
**Origen y destino** · `test/characterization` → `dev`

**Objetivo y comportamiento.** B01 aportaba 33 pruebas de configuración y arranque aislado. B02 añade evidencia reproducible de las operaciones existentes para medir futuras modificaciones. La PR incorpora pruebas, requisitos, guías, skills y jsdom de desarrollo. Los contratos de producción, los datos y los puntos de entrada conservan su versión de partida.

**Evidencia para revisar.** Los 22 casos de la matriz están caracterizados. Las dos pasadas de aceptación y la pasada final dieron 57/57 en servidor y 20/20 en cliente. Los 26 diagnósticos quedan separados. El recorrido de nota abre con 8, edita a 7, recarga 3, devuelve 2 y liquida 8 vendidas por 16/24/40. El recorrido DOM cubre entrada por rol, confirmaciones, rechazos y factura. Desde la segunda página de historial, aplicar un filtro vuelve a la primera y permite abrir detalle o solicitar `factura-nota-17.png`. La entrega de caracterización conserva la UI actual. Capturas en dispositivo, tacto y legibilidad del PNG corresponden a B11/C11. [Matriz](fase-2a-plan-caracterizacion.md) · [Recorridos](fase-2a-05-complemento-pruebas-dom.md)

**Compatibilidad y riesgos.** Usar Node compatible con el lock de jsdom para las pruebas de cliente. Los dobles de colección y el adaptador Axios cubren contratos aislados. La matriz de permisos, las anomalías de escritura y de liquidación y el destino MongoDB de integración quedan asignados arriba. La PR permite revisar estos defectos como deuda heredada.

**Reversión propuesta.** Si un caso resulta inconsistente, contrastar el fixture y la aserción con la revisión base. Ante retirada del bloque, revertir primero el cierre documental y las pruebas dependientes, y después jsdom con manifiesto y lockfile juntos. Conservar B01. La entrega carece de migraciones o escrituras sobre datos que requieran restauración.

**Decisión solicitada al responsable.** Aprobar explícitamente la secuencia de commits y las operaciones de publicación que correspondan. El borrador está preparado localmente. La integración en `dev` y el comienzo de B03 son decisiones separadas.

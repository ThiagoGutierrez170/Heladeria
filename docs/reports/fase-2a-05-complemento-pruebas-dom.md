# Fase 2A.5 · Complemento de pruebas DOM

8 de diciembre de 2026. Rama `test/characterization`, revisión `211b5bb` más el árbol local del responsable. El objetivo es completar la evidencia de interacción de T19–T21 y registrar por separado el remontaje de RF-07. La matriz define la aceptación y el informe anterior conserva las 63 pruebas, los 22 diagnósticos y los 19 casos ya caracterizados. [Matriz T19–T21](fase-2a-plan-caracterizacion.md#casos-originales-de-b02-y-disposición-revisada) · [Resultado previo](fase-2a-05-caracterizacion-recorridos-frontend.md#estado-por-caso)

**B02 alcanza 22 de 22 casos de línea base caracterizados.** Las dos pasadas independientes aprobaron las 63 pruebas anteriores y las 14 nuevas. La aceptación de producto queda pendiente de revisión del responsable.

| Suite obligatoria | Pasada 1 | Pasada 2 |
|---|---:|---:|
| Servidor | 57/57 | 57/57 |
| Cliente (5 de configuración, 1 de render inicial, 14 de DOM) | 20/20 | 20/20 |
| Total, sin diagnósticos | **77/77** | **77/77** |

Ambas pasadas terminaron con cero fallos, cancelaciones y omisiones. La ejecución afectada previa aprobó 14/14. Los cuatro diagnósticos nuevos se completaron aparte.

## Montaje y fronteras

Node 24.18.0 creó un documento con jsdom 31.0.1 y leyó el texto de un botón. La utilidad transforma el JSX real de `App` con esbuild, omite las importaciones CSS y resuelve los componentes de MUI desde los paquetes instalados. Cada escenario crea su raíz React, sesión sintética y MemoryRouter. Un observador lee `useLocation().pathname`. Los clics y cambios en controles reales ejecutan los manejadores y efectos del componente. [Montaje y adaptador](../../cliente/tests/characterization/support/dom.js) · [App y rutas](../../cliente/src/App.jsx)

El adaptador de la instancia Axios registra método, URL y JSON serializado. Cada escenario declara las respuestas literales admitidas y cualquier solicitud inesperada hace fallar la prueba, incluso si la pantalla captura la excepción. El adaptador se restaura al desmontar. Las respuestas representan lecturas independientes de fixtures, sin simular liquidaciones, escrituras persistentes ni filtrado del servidor. La prueba bloquea socket, fetch y XHR. La factura sustituye la conversión a imagen y captura el clic del enlace. [Fixtures de formularios](../../cliente/tests/characterization/support/formularios.js) · [Escenarios y aserciones](../../cliente/tests/characterization/recorridos-dom.test.js)

## Evidencia por caso

| Caso | Operación y esperado | Resultado observado |
|---|---|---|
| T19 · aprobado en DOM | Entrar por URL como administrador y usuario, conservar el ID al editar, seguir el registro del supervisor y redirigir la sesión sin token. | Ambos roles abrieron `/nota-activa/nota-17`, leyeron `GET /nota/activas/nota-17`, vieron el producto del fixture y llegaron por clic a `/editar-nota/nota-17`, con los campos cargados para ese ID. El supervisor abrió «Control de Ventas» y su detalle mediante el recorrido compartido con T21. Con rol residual y sin token, la ruta observada fue `/login` y se montaron «Iniciar Sesión» y el campo de contraseña. |
| T20 · aprobado en DOM | Introducir datos como usuario y comprobar una escritura por clic, con éxito y rechazo para cada formulario. | Los ocho escenarios comprobaron las lecturas de montaje, el JSON completo de la escritura y el aviso de SweetAlert2 en el DOM. En los cuatro rechazos la confirmación dejó los campos editados y el envío habilitado en la ruta original. En los éxitos se observó además un GET de la pantalla de destino. |
| T21 · aprobado en DOM | Desde la segunda página de cada registro, aplicar playa y fechas, volver a la primera, abrir el detalle o la factura de la fila elegida. | Se observaron tres GET de listado por recorrido, con páginas 1, 2 y 1. La edición de los filtros conservó el contador hasta pulsar «Filtrar». El tercer GET llevó `limit=20`, `playa=Evento`, `startDate=2026-01-01` y `endDate=2026-01-31`. El paginador marcó 1 y el DOM mostró la fila filtrada. |

El general pidió `/nota/finalizadas` y el supervisor `/nota/finalizadas/supervisor`. Los botones de detalle abrieron `/nota-detalle/nota-17` y `/S-detalle-nota/nota-17`, respectivamente. Las pantallas pidieron `/nota/finalizadas/nota-17/detalle` y `/nota/finalizadas/nota-17/detalle-supervisor` y mostraron al vendedor. Desde el general, «Factura» abrió `/factura/nota-17` y pidió `/nota/finalizadas/nota-17/factura`. «Descargar Imagen» llamó una vez a `toPng` con el nodo real `#area-factura`. El enlace recibió su URL de datos y un clic con el nombre `factura-nota-17.png`. [RegistroFinalizados](../../cliente/src/components/Notas/RegistroFinalizados.jsx) · [Registro del supervisor](../../cliente/src/components/Notas/Supervisores/RegistroNotas.jsx) · [Factura.handleDescargarImagen](../../cliente/src/components/Notas/Factura.jsx)

### Escrituras de T20

Los cuatro manejadores `handleSubmit` recibieron eventos de los formularios montados. Las URL de las tablas son las que recibe el adaptador de la instancia compartida. W y H son los IDs sintéticos de vendedor y producto.

| Pantalla | Escritura observada | Datos del JSON verificado | Aviso de éxito y destino | Texto ante rechazo HTTP 422 simulado |
|---|---|---|---|---|
| [CrearNota](../../cliente/src/components/Notas/CrearNota.jsx) | POST `/nota` | Vendedor W, Evento, lluvia, estado activo. Catálogo con H, nombre, imagen e inicial numérica 8. | «Nota creada!» y `/notas-activas` | «Hubo un problema al crear la nota.» ante un cuerpo con clave `error`. |
| [EditarNota](../../cliente/src/components/Notas/EditarNota.jsx) | PUT `/nota/activas/nota-17` | Vendedor W, Evento, lluvia. `catalogoNuevosDatos` con H, inicial numérica 7 y `recargas: []`. | «Actualizado» y `/notas-activas` | «Error de prueba» del cuerpo recibido. |
| [RecargarCatalogo](../../cliente/src/components/Notas/RecargarCatalogo.jsx) | PUT `/nota/recargar/nota-17` | `{"recargas":{"H":"3"}}` | «Recarga Exitosa» y `/notas-activas/` | «Hubo un problema al recargar el catálogo». |
| [FinalizarNota](../../cliente/src/components/Notas/FinalizarNota.jsx) | PUT `/nota/activas/nota-17/finalizar` | `{"devoluciones":{"H":2}}` con 10 entregadas en el fixture. | «Nota Finalizada» y `/factura/nota-17` | «Error de prueba» del cuerpo recibido. |

### Diagnóstico RF-07

Cada ensayo desmontó el árbol y lo volvió a montar en la misma ruta y sesión, con las mismas lecturas sintéticas y sin enviar el formulario. El diagnóstico informa los valores observados para poder detectar una recuperación futura. La pérdida de un borrador sigue pendiente de resolución en RF-07. [Diagnóstico ejecutable](../../cliente/tests/characterization/diagnostico-remontaje.js)

| Formulario | Antes de desmontar | Tras volver a montar |
|---|---|---|
| Apertura | W, Evento, lluvia, inicial 8 | Vendedor, playa, clima y cantidad vacíos. |
| Edición | W, Evento, lluvia, inicial 7 y renglón de recarga añadido con 4 | V, San José, soleado e inicial 8 del fixture. Desapareció el renglón añadido. |
| Recarga | Cantidad 3 | Campo vacío. |
| Cierre | Devolución 2 | Campo vacío. |

## Reproducción

Desde la raíz, ejecutar las dos primeras líneas dos veces en procesos nuevos. La tercera ejecuta solo el diagnóstico de esta entrega. La transformación JSX del grafo de App forma parte del montaje.

```powershell
node --test --test-reporter=tap server/tests/environment.test.js "server/tests/characterization/*.test.js"
node --test --test-reporter=tap cliente/tests/apiBaseUrl.test.js "cliente/tests/characterization/*.test.js"
node --test --test-reporter=tap cliente/tests/characterization/diagnostico-remontaje.js
node --check cliente/tests/characterization/recorridos-dom.test.js
node --check cliente/tests/characterization/diagnostico-remontaje.js
node --check cliente/tests/characterization/support/dom.js
node --check cliente/tests/characterization/support/formularios.js
git diff --check
```

La evidencia cubre interacción DOM simulada. Layout a los siete anchos, tacto, reanudación del navegador móvil, legibilidad del comprobante, codificación del PNG y guardado físico quedan pendientes de pruebas en dispositivo. Las autorizaciones de API y la persistencia en MongoDB tienen evaluación independiente.

## Controles, archivos y alcance

La verificación de sintaxis cubrió los cuatro JavaScript añadidos. También se ejecutó `esbuild.transformSync` con `loader: 'jsx'` y JSX automático sobre App, Login, RutaPrivada, NotaActiva, los cuatro formularios, los dos registros, ambos detalles y Factura. Durante la preparación se corrigió en la utilidad de pruebas la carga de CSS externo, la resolución de exportaciones CommonJS de MUI y la disponibilidad de `Image` en jsdom. La ejecución conservó las advertencias de MUI por falta de geometría y el aviso de React por espacios dentro de una tabla.

El cambio añade `recorridos-dom.test.js`, `diagnostico-remontaje.js` y los dos módulos de `support/` enlazados arriba, todos en `cliente/tests/characterization/`. La documentación comprende este complemento y la sección de cierre sobre las siete skills instaladas por el responsable. [Cierre de instalación](optimizacion-skills-y-metodologia-codex.md#cierre-de-la-instalación-manual--8-de-diciembre-de-2026)

Los 22 ensayos independientes de cantidades e historial proceden del informe anterior (12 y 10). Sus utilidades quedaron fuera del cambio. Los cuatro ensayos de remontaje aportan observaciones nuevas y se ejecutan aparte de la suite obligatoria.

El cotejo SHA-256 cubrió las 41 rutas del inventario inicial de cambios y archivos nuevos, incluida la comprobación adicional de `server/config/Db.config.js`. En 40 coincidieron todos los bytes. En el informe de optimización coincidió el hash del prefijo histórico completo antes de la sección añadida. El inventario final incorporó cinco archivos. Se verificaron el estado Git, el diff y los espacios de los archivos nuevos. Las ejecuciones usaron datos sintéticos locales sin arrancar servidores ni conectar bases. La entrega queda en B02 para revisión y aprobación del responsable.

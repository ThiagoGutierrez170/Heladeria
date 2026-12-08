# Fase 2A.5 · Recorridos del frontend

**8 de diciembre de 2026 · Rama `test/characterization` · Referencia `211b5bb` con los cuatro bloques anteriores en el árbol local.**

**La línea base sigue en 19 de 22 casos completos.** Se obtuvo evidencia nueva de la selección del registro por rol al renderizar la aplicación real. T19, T20 y T21 requieren además efectos de React e interacción con un DOM. Los dos navegadores locales terminaron antes del montaje y falta un DOM de pruebas en el cliente. El cuarto bloque está aprobado por producto. La revisión final de B02 espera autorización.

## Herramientas y ejecución alcanzada

Node `v24.18.0` dispone de `node:test` y `node:assert/strict`. El cliente ya contiene React, React DOM, React Router, Axios, Vite y esbuild. Se comprobó la transformación de JSX con `transformWithEsbuild` de Vite. Las resoluciones locales del cliente y la inspección de los paquetes instalados en el proyecto no encontraron jsdom, happy-dom ni un controlador Playwright o Puppeteer disponible para estos ensayos.

| Nivel | Método | Resultado |
|---|---|---|
| Navegador local · prueba de arranque | Chrome headless con perfil temporal independiente, resolución de red bloqueada y una página de datos. | El proceso gráfico terminó repetidamente con `-1073741790`. Chrome finalizó con `GPU process isn't usable` y código 2147483651, sin devolver el DOM. |
| Navegador local · intento de montaje | Se compiló la pantalla real FinalizarNota con React DOM, MemoryRouter y la instancia Axios del cliente. Un adaptador admitía solo el GET sintético de la nota. Se abrió el HTML local en Edge headless con perfil temporal y política de contenido que bloqueaba conexiones y recursos externos. | Edge terminó con el mismo fallo y código antes de devolver el formulario. El bundle se generó, pero el GET y el montaje quedaron sin evidencia. Los archivos del ensayo se retiraron. |
| Render inicial en Node | La prueba nueva transforma el JSX de App y sus pantallas con el esbuild instalado. Ejecuta React DOM `renderToStaticMarkup` dentro de MemoryRouter, con almacenamiento sintético y el adaptador de la misma instancia Axios bloqueado. Omite CSS en el render de texto y bloquea fetch y conexión de sockets. | El HTML del administrador y del usuario incluyó «Registro de Notas Finalizadas». El del supervisor incluyó «Control de Ventas (Supervisores)». Al retirar el token y conservar el rol residual, la ruta protegida dejó de renderizar ese registro. |

La prueba restaura el almacenamiento global y el adaptador, libera el módulo temporal y su directorio, y exige cero intentos de transporte. React Router advierte que los efectos de layout no se ejecutan en el render de servidor. El HTML inicial acredita selección de vista. Los clics, la redirección por efecto, el dibujo a 360 px, la descarga y el remontaje con datos introducidos siguen pendientes. [Prueba de render](../../cliente/tests/characterization/rutas-iniciales.test.js) · [App](../../cliente/src/App.jsx) · [RutaPrivada](../../cliente/src/components/utils/RutaPrivada.jsx) · [Instancia Axios](../../cliente/src/utils/api.js)

## Estado por caso

| Caso | Evidencia disponible | Pendiente para aprobar |
|---|---|---|
| T19 · navegación | Render dinámico de ambos registros y del guard de sesión. En fuente, administrador y usuario comparten la ruta de nota activa, el supervisor tiene rutas de registro y detalle propias, y App dirige al visitante al login mediante un efecto. | Abrir una nota por URL para ambos roles, comprobar el ID en lectura y destino, abrir el detalle desde el registro del supervisor y observar la llegada efectiva del visitante al login. B03/D02 resolverán los permisos de la API. |
| T20 · operaciones frecuentes | Se siguieron los cuatro componentes hasta la instancia Axios. El ciclo del backend ya concilió 8 iniciales, edición a 7, recarga de 3 y devolución de 2 con 8 vendidas e importes 16/24/40. | Cargar y editar en DOM, enviar, contar escrituras por acción y observar payload, feedback y navegación ante éxito y fallo. El ciclo de backend conserva su cobertura independiente. |
| T21 · filtros y comprobante | Render dinámico de los dos registros antes de ejecutar sus efectos. Los listados de backend ya se probaron con dos páginas y página vacía. Se revisaron las acciones de detalle y factura en fuente. | Interactuar en ambos registros con un historial de dos páginas, registrar los GET, aplicar filtros desde la segunda página, comprobar retorno a la primera y los IDs en detalle y factura. Capturar el clic de descarga y el nombre. |

Los resultados previos corresponden a los contratos de la API y a la liquidación en memoria. [Bloque 3](fase-2a-03-caracterizacion-cantidades-y-liquidaciones.md) · [Bloque 4](fase-2a-04-caracterizacion-historial-y-comprobantes.md)

### T20 · Contratos leídos en fuente

H y V representan IDs sintéticos de producto y vendedor. El prefijo público de las operaciones de notas es `/api/nota`. La tabla describe el envío que construye cada componente y los destinos declarados. No se observó ninguna escritura desde una interacción de formulario en este bloque.

| Pantalla y carga inicial | Solicitud prevista en el ciclo | Respuesta y destino en el código |
|---|---|---|
| CrearNota pide catálogo activo y vendedores. Vendedor, playa, clima y cantidades empiezan vacíos. | POST `/nota` con `vendedor_id=V`, playa, clima, estado activo y catálogo de H con nombre, imagen e inicial 8. | Ante éxito espera la confirmación del aviso y navega a `/notas-activas`. Ante fallo busca `message`, mientras la API puede devolver `error` o `error,detalle`. En esos casos el código selecciona el mensaje genérico. |
| EditarNota pide la nota por ID, catálogo y vendedores. Construye los renglones con iniciales y recargas. | PUT `/nota/activas/<id>` con vendedor, playa, clima y `catalogoNuevosDatos` de H con inicial 7 y arreglo de recargas. | Espera el aviso de actualización y navega a la lista. El bloque de error muestra el texto de la API o un mensaje de actualización. |
| RecargarCatalogo pide catálogo y nota activa. Las entradas por producto existente empiezan vacías. | PUT `/nota/recargar/<id>` con `recargas[H]="3"`. La pantalla conserva la cadena introducida. | Muestra aviso de éxito y navega a `/notas-activas/`. Ante fallo muestra aviso y rehabilita el envío. |
| FinalizarNota carga la nota activa con `cantidadTotal=10`. Inicializa las devoluciones en blanco. | PUT `/nota/activas/<id>/finalizar` con `devoluciones[H]=2`. | Con 200 presenta el aviso y navega a `/factura/<id>`. El bloque de error muestra el texto de la API o un mensaje genérico. |

En fuente, el cierre convierte un cero explícito en cadena vacía en el campo y el aviso de éxito menciona el stock. D04 admite la devolución cero, la devolución total y todas las recargas en el cálculo de las entregadas. Conviene contrastar el valor enviado y la presentación al disponer de DOM. [CrearNota](../../cliente/src/components/Notas/CrearNota.jsx) · [EditarNota](../../cliente/src/components/Notas/EditarNota.jsx) · [RecargarCatalogo](../../cliente/src/components/Notas/RecargarCatalogo.jsx) · [FinalizarNota](../../cliente/src/components/Notas/FinalizarNota.jsx)

### T21 · Filtros, navegación y descarga en fuente

Ambos registros componen `page`, `limit=20`, `playa`, `startDate` y `endDate`. El general consulta `/nota/finalizadas` y el supervisor `/nota/finalizadas/supervisor`. Al aplicar filtros solicitan la página 1. La selección usa el ID de la fila para abrir `/nota-detalle/<id>` o `/S-detalle-nota/<id>`. El general ofrece además `/factura/<id>`. Factura consulta `/nota/finalizadas/<id>/factura`, llama a `toPng` sobre el área de factura y, si la promesa se resuelve, asigna `factura-<id>.png` a un enlace y llama a su clic. El despacho, la calidad del archivo y su legibilidad requieren evidencia adicional. [Registro general](../../cliente/src/components/Notas/RegistroFinalizados.jsx) · [Registro supervisor](../../cliente/src/components/Notas/Supervisores/RegistroNotas.jsx) · [Factura](../../cliente/src/components/Notas/Factura.jsx)

### Diagnóstico RF-07 y evaluación de jsdom

Los cuatro formularios mantienen las entradas en estado React y cargan los datos iniciales al montar. El ensayo local terminó antes de introducir valores. **Cero diagnósticos de remontaje completados**. Sigue pendiente medir campo por campo qué se pierde al desmontar y montar otra vez. La interrupción móvil real, el tacto, la recuperación de sesión y la matriz de siete anchos permanecen en B07/B11. RF-09 reserva el historial individual a detalles. T24–T37 siguen como aceptación futura. [Revisión de borradores](revision-requisitos-stock-y-borradores.md) · [Matriz](fase-2a-plan-caracterizacion.md)

Se solicita autorización para añadir **solo `jsdom` a las dependencias de desarrollo del cliente**, en una versión compatible con Node 24, y actualizar su lockfile con las dependencias transitivas resueltas. El cambio previsto se limita a `cliente/package.json` y `cliente/package-lock.json` para la instalación. Antes de esta aprobación se conservaron ambos archivos. La ejecución seguiría usando componentes reales, MemoryRouter, eventos DOM y el adaptador Axios controlado. Para T21 se aislarían solo la generación de la imagen y la descarga. jsdom permitiría comprobar efectos, entradas, payloads, destinos y remontajes. Quedarían pendientes layout, calidad PNG y continuidad real en dispositivo. Se mantendrían los permisos de red actuales.

## Decisión sobre integración con MongoDB

Producto aprobó **planificar** MongoDB real después de Fase 2A. Se conserva la suite aislada. `Heladeria-dev` servirá para desarrollo y validaciones manuales, `Heladeria-test` para pruebas automatizadas con fixtures sintéticos, y `Heladeria`, producción actual, queda excluida. Antes de cualquier conexión se requieren permisos efectivos verificados, aislamiento entre bases, ambiente de pruebas configurado, preparación y limpieza segura de fixtures, revisión de permisos de red de Codex y autorización específica del responsable. RF-08 mantiene el corte futuro a una base independiente. En este bloque la decisión generó únicamente documentación. [Ambientes](../development/ambientes.md) · [Estrategia](../testing/estrategia-y-aceptacion.md) · [Plan maestro](../roadmap/plan-maestro-modernizacion-heladeria.md)

## Archivos y comprobaciones

Se añadió la prueba de render inicial y este informe. Se actualizaron ambientes, estrategia de pruebas y plan maestro para la decisión sobre MongoDB, y el estado del [plan de caracterización](fase-2a-plan-caracterizacion.md). Los informes de resultados anteriores conservan sus observaciones originales.

| Grupo | Pasada 1 | Pasada 2 |
|---|---:|---:|
| Pruebas obligatorias anteriores, servidor y cliente | 57 + 5 | 57 + 5 |
| Prueba nueva de render inicial | 1 | 1 |
| Total automatizado sin diagnósticos | 63/63 | 63/63 |
| Ensayos previos de cantidades e historial, separados | 12 + 10 | 12 + 10 |

Comandos desde la raíz en procesos independientes.

```powershell
node --test --test-reporter=tap server/tests/environment.test.js "server/tests/characterization/*.test.js"
node --test --test-reporter=tap cliente/tests/apiBaseUrl.test.js
node --test --test-reporter=tap cliente/tests/characterization/rutas-iniciales.test.js
node --test --test-reporter=tap server/tests/characterization/diagnosticos-cantidades.js
node --test --test-reporter=tap server/tests/characterization/diagnosticos-historial.js
node --check cliente/tests/characterization/rutas-iniciales.test.js
git diff --check
```

Ambas pasadas terminaron con cero fallos, cancelaciones u omisiones del runner. Los tres casos de matriz pendientes se cuentan fuera de esas cifras. Pasaron el control de sintaxis y `git diff --check`. Se comprobaron los destinos de 105 enlaces locales en los cinco documentos, se revisaron los archivos sin seguimiento y se buscaron indicadores de credenciales en los seis archivos del bloque. Al comparar las huellas de los archivos locales preexistentes, solo cambiaron los cuatro documentos autorizados.

Para la revisión final conviene exigir evidencia de las tres interacciones pendientes y mantener identificado el nivel de cada resultado. La aprobación para instalar una dependencia, la autorización de revisión final y una eventual autorización de conexión son decisiones distintas.

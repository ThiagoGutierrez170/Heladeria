# B03 · Fase 2B.5 · Gestión de sesiones en frontend

## Objetivo y alcance

Integrar la SPA con las sesiones individuales y los permisos D02 aprobados en la API. La rama es `fix/backend-authorization`. La línea base es de 82 pruebas del servidor y 20 del cliente. La revisión se limitó al ciclo de sesión, los recorridos por rol, las bajas y el detalle supervisor. [Ciclo D03](fase-2b-01-plan-seguridad-y-autenticacion.md#d03--ciclo-de-sesión-aprobado) · [Cierre de notas y antecedentes de factura](fase-2b-04-proteccion-operaciones-notas.md)

## Contrato antes y después

| Flujo | Antes | Comportamiento implementado |
|---|---|---|
| Login y reapertura | La presencia de un token y el rol en localStorage habilitaban las pantallas. | El login guarda el token. La SPA llama a GET /sesiones/verificar-sesion antes de montar las vistas privadas y usa el rol de la cuenta devuelto por el servidor. Conserva el vencimiento absoluto de siete días. La expiración del JWT verificado programa el bloqueo de la pantalla abierta. |
| Transporte | La mayoría de los consumidores omitía el Bearer y la lista de cuentas lo añadía manualmente. | La instancia Axios valida el origen y el prefijo /api configurados antes de enviar el Bearer. Excluye el login, rechaza destinos ajenos y usa el adaptador Fetch de Axios con redirecciones deshabilitadas. Los errores entregados a los componentes omiten la configuración de transporte y sus cabeceras. |
| Cierre | El menú borraba el token local y anunciaba éxito. | El menú y /logout bloquean las vistas y solicitan POST /sesiones/logout. Una respuesta satisfactoria o la invalidación de la sesión permite limpiar el almacenamiento. Un fallo de conexión deja un cierre pendiente, con reintento incluso tras recargar. |
| Errores en uso | La navegación se guiaba por el rol guardado. | Un 401 de la sesión actual limpia el acceso y conduce a login. Un 403 conserva la sesión y comunica la denegación. Cuando el servicio está indisponible, una verificación inicial bloquea el montaje y ofrece reintento. Un fallo en una escritura conserva la pantalla y los datos introducidos. |
| Detalle supervisor | Una fila con subtotal nulo se mostraba como cero. | Las filas muestran producto y cantidad vendida. Un subtotal nulo queda vacío y si todos son nulos se oculta la columna completa. La pantalla conserva el total histórico de venta recibido. |
| Descarga de factura | El aviso de progreso usaba una ventana SweetAlert con apertura diferida y restauración de foco, incluso para conversiones inmediatas. | El botón indica el progreso y evita dobles clics. La conversión comprueba que la misma área de factura siga montada antes de descargar o actualizar la pantalla. |

El rol persistido por versiones anteriores se descarta. Las pestañas reaccionan a cambios de almacenamiento y la restauración desde la caché de navegación vuelve a verificar. Solo la API decide sobre cada escritura. [Axios](../../cliente/src/utils/api.js) · [Sesión](../../cliente/src/utils/useSesion.js) · [Login](../../cliente/src/components/Auth/Login.jsx)

## Operaciones y archivos

- **Administrador.** Acceso a cuentas, productos, vendedores, notas y comprobantes, además de la vista de ventas. La baja definitiva del producto requiere confirmación. Los formularios de cuentas y su listado quedan tras la ruta administrativa. [Rutas](../../cliente/src/App.jsx) · [Control por rol](../../cliente/src/components/utils/RutaPrivada.jsx) · [Menú](../../cliente/src/components/utils/Navbar.jsx) · [Productos](../../cliente/src/components/Helados/ListaHelados.jsx)
- **Usuario.** Conserva consulta, alta, edición y recarga de productos, gestión de vendedores y operaciones generales de notas. Puede confirmar bajas de vendedores y notas. La baja de producto y las rutas de cuentas quedan reservadas al administrador. [Vendedores](../../cliente/src/components/Vendedores/VendedoresList.jsx) · [Nota activa](../../cliente/src/components/Notas/NotaActiva.jsx)
- **Supervisor.** El inicio conduce al listado de finalizadas para supervisor. Su detalle usa exclusivamente la vista de venta. Un enlace directo a factura, escritura o maestros muestra el rechazo de acceso antes de consultar datos comerciales. [Detalle de venta](../../cliente/src/components/Notas/Supervisores/DetalleNota.jsx)
- Se retiraron las comprobaciones duplicadas de rol local en ListaUsuario, CrearUsuario y EditarUsuario. La descarga de factura conserva el nombre del PNG y su área de captura. [Cuentas](../../cliente/src/components/Usuarios) · [Factura](../../cliente/src/components/Notas/Factura.jsx)

## Evidencia reproducible

PowerShell y Node v24.18.0. Los ensayos montan la aplicación React en MemoryRouter y jsdom y ejercitan la instancia Axios. Las respuestas y JWT son sintéticos. El arnés bloquea socket, fetch y XHR reales. La prueba específica de transporte sustituye fetch e inspecciona el objeto Request creado por el adaptador real de Axios. [Soporte DOM](../../cliente/tests/characterization/support/dom.js) · [Pruebas de sesión](../../cliente/tests/characterization/sesion-dom.test.js)

- La reapertura envió el mismo Bearer a verificación y usó el rol del servidor a pesar de un rol residual administrativo. Se comprobaron login con fallo de red, recuperación, navegación directa y bloqueo antes de verificar en render inicial. [Render inicial](../../cliente/tests/characterization/rutas-iniciales.test.js)
- Con sesión vencida se observó login. Un fallo al verificar conservó el enlace original para reintento. Un cierre remoto interrumpido mantuvo la pantalla privada bloqueada al remontar, y el reintento satisfactorio limpió token, rol y marca de cierre.
- Los rechazos 403 y 503 conservaron los valores editados. Cancelar la advertencia en productos, vendedores y notas activas produjo cero DELETE. Confirmar envió una sola baja al ID esperado. Se revisó además la confirmación existente en el detalle de nota finalizada.
- La prueba de supervisor comprobó las celdas reales de producto y unidades, el total de 40 Gs y la ausencia de la columna de subtotal nulo. La prueba de factura cubre el PNG normal y la resolución de una conversión después de salir de la vista. [Recorridos de caracterización](../../cliente/tests/characterization/recorridos-dom.test.js)

Comandos desde la raíz.

```powershell
node --test --test-reporter=tap cliente/tests/characterization/recorridos-dom.test.js
node --test --test-reporter=tap cliente/tests/characterization/sesion-dom.test.js
node --test --test-reporter=tap server/tests/environment.test.js "server/tests/characterization/*.test.js"
node --test --test-reporter=tap cliente/tests/apiBaseUrl.test.js "cliente/tests/characterization/*.test.js"
git diff --check
```

## Cierre de la revisión

El fallo guardado era reproducible en la secuencia de pruebas. La descarga tardía quedaba bloqueada, pero el diálogo de confirmación de la baja anterior permanecía en el documento compartido. jsdom aplica los estilos de cierre sin emitir el fin de la animación CSS. El arnés ahora entrega ese evento al diálogo en cierre y espera el evento de destrucción de SweetAlert, que se produce después de restaurar el foco. Se conservó la aserción de ausencia de diálogos tras salir de factura.

**Archivos afectados en 2B.5**, relativos a la raíz del repositorio.

| Área | Archivos |
|---|---|
| Sesión, rutas y navegación | `cliente/src/utils/api.js`, `cliente/src/utils/useSesion.js`, `cliente/src/App.jsx`, `cliente/src/components/Auth/Login.jsx`, `cliente/src/components/utils/RutaPrivada.jsx`, `cliente/src/components/utils/Navbar.jsx` |
| Cuentas y maestros | `cliente/src/components/Usuarios/CrearUsuario.jsx`, `cliente/src/components/Usuarios/EditarUsuario.jsx`, `cliente/src/components/Usuarios/ListaUsuario.jsx`, `cliente/src/components/Helados/ListaHelados.jsx`, `cliente/src/components/Vendedores/VendedoresList.jsx` |
| Notas y factura | `cliente/src/components/Notas/NotaActiva.jsx`, `cliente/src/components/Notas/Supervisores/DetalleNota.jsx`, `cliente/src/components/Notas/Factura.jsx` |
| Pruebas e informe | `cliente/tests/characterization/rutas-iniciales.test.js`, `cliente/tests/characterization/sesion-dom.test.js`, `cliente/tests/characterization/support/dom.js` y este informe |

En la reanudación se modificaron únicamente el soporte DOM y este informe.

**Resultados definitivos del 13 de diciembre de 2026.** En Windows con Node v24.18.0, la pasada afectada de los dos archivos DOM aprobó 33/33. Las suites completas, ejecutadas con la concurrencia predeterminada del comando documentado, aprobaron 82/82 en servidor y 39/39 en cliente. Total de 121/121, con las 102 pruebas de la línea base y 19 casos nuevos de cliente. Hubo cero fallos, cancelaciones, omisiones o casos pendientes en TAP. Node no reportó actividad asíncrona posterior al cierre. El cotejo final de estado y archivos nuevos respetó el alcance, y `git diff --check` terminó con código 0.

## Riesgos y pendientes

- B05 resolverá los subtotales históricos por fila. La vista actual representa la respuesta aprobada de 2B.4.
- RF-07 queda pendiente para borradores persistentes. Los datos en formularios sobreviven al fallo de una petición mientras la vista siga montada. La expiración, el cambio de cuenta y el cierre bloquean el contenido privado.
- Un cierre sin conexión conserva la credencial y la marca de cierre para poder revocar la sesión cuando vuelva el servicio. El almacenamiento persistente está sujeto al acceso de scripts del mismo origen. El servidor mantiene el límite absoluto de siete días.
- La prueba móvil visual, la accesibilidad en dispositivo físico y la integración con el servicio real quedan pendientes de un ambiente autorizado. Se respetaron los cambios locales de las fases anteriores y la selección de base. La entrega queda pendiente de revisión y aprobación.

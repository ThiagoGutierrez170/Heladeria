# B03 · Revisión final y preparación de entrega

**13/12/2026 · Dictamen favorable para revisión de la PR hacia `dev`.** Producto aprobó la implementación hasta 2B.5. No se identificaron defectos bloqueantes para la entrega de B03 en el alcance C07. La aprobación de integración corresponde al responsable. El trabajo está en el árbol local de `fix/backend-authorization`.

## Alcance y verificación

Se cotejaron los montajes de Express, los middleware y las rutas de React con D02 y D03, reutilizando la evidencia de los bloques aprobados. El ingreso es público. Las tres clases de cuenta pueden verificar o cerrar su propia sesión. La API protege las 16 operaciones de cuentas y maestros y las 13 de notas, también por URL e ID directos. No existen asignaciones de playa ni de vendedor. [Matriz completa por método y ruta](fase-2b-01-plan-seguridad-y-autenticacion.md#d02--matriz-aprobada) · [Montaje API](../../server/server.js) · [Rutas SPA](../../cliente/src/App.jsx)

| Operación | Roles y resultado cotejado | Evidencia |
|---|---|---|
| Alta, lista, detalle, edición y baja de cuentas | API exclusiva del administrador. Las respuestas de cuenta exponen ID, nombre, correo y rol. La SPA monta lista, alta y edición administrativas. La baja está probada en la API; el componente histórico DetalleUsuario carece de ruta montada. | [CRUD y revocación](../../server/tests/characterization/sesiones-usuarios.test.js) |
| Productos y depósito | Administrador y usuario consultan, crean, editan y recargan. La baja definitiva exige administrador. | [Maestros y bajas con referencias](fase-2b-03-proteccion-cuentas-y-maestros.md) |
| Vendedores | Administrador y usuario gestionan y pueden eliminar. Las notas asociadas impiden el borrado. La SPA solicita confirmación para las bajas comerciales. | [Permisos API](../../server/tests/characterization/autorizacion-maestros.test.js) · [Confirmación y cancelación en DOM](../../cliente/tests/characterization/sesion-dom.test.js) |
| Notas activas, historial general, detalle, corrección, baja y factura | Administrador y usuario conservan las operaciones generales. Edición, recarga y cierre requieren nota activa. Corrección, factura y detalles históricos requieren finalizada. La baja conserva el contrato por ID. | [Evidencia por endpoint y estado](fase-2b-04-proteccion-operaciones-notas.md) |
| Historial y detalle de venta | Administrador y supervisor acceden a la vista de supervisor. El supervisor solo lee finalizadas. Las proyecciones excluyen costo y base. El detalle conserva productos, unidades y total histórico y la SPA oculta los subtotales nulos. | [Controlador](../../server/src/controllers/notas.controller.js) · [Detalle de venta](../../cliente/src/components/Notas/Supervisores/DetalleNota.jsx) |
| Sesión, errores y transporte | El servidor comprueba firma, vencimiento absoluto de siete días, sesión individual y versión de cuenta. Lee el rol vigente. Logout revoca esa sesión; contraseña, cambio de rol y baja invalidan las sesiones de la cuenta. Axios limita Bearer al destino API autorizado y rechaza redirecciones. Un 401 bloquea y limpia la sesión, un 403 conserva la identidad, y una verificación indisponible bloquea el montaje privado y permite reintentar. | [Autenticación API](fase-2b-02-implementacion-autenticacion.md) · [Sesión, reapertura y fallos de conexión en SPA](fase-2b-05-gestion-sesiones-frontend.md) |

En el recorrido sintético se abre con 8 unidades, se edita a 7, se recargan 3 y se devuelven 2. Las 8 vendidas conservan costo 16, base 24 y venta 40. La factura conserva la base 24 y la vista de supervisor el total histórico 40. Las pruebas también cubren rechazos previos a escrituras y un segundo cierre secuencial con nota y stock intactos. [Cantidades](../../server/tests/characterization/cantidades-liquidaciones.test.js) · [Comprobantes](../../server/tests/characterization/historial-comprobantes.test.js)

## Evidencia final

La pasada de 2B.5 estableció 121/121. Se repitieron las dos suites obligatorias desde la raíz, con Node v24.18.0 en Windows y concurrencia predeterminada. Se utilizaron datos sintéticos, colecciones simuladas, routers y DOM aislados.

| Control de cierre | Resultado |
|---|---|
| Servidor | 82/82 aprobadas |
| Cliente | 39/39 aprobadas, incluida factura tras desmontar. Ningún aviso de actividad posterior al cierre en TAP. |
| Total | 121/121. Cero fallos, cancelaciones, omisiones o casos pendientes en TAP. |
| Integridad del diff | `git diff --check` con código 0. Índice vacío. |

```powershell
node --test --test-reporter=tap server/tests/environment.test.js "server/tests/characterization/*.test.js"
node --test --test-reporter=tap cliente/tests/apiBaseUrl.test.js "cliente/tests/characterization/*.test.js"
git diff --check
```

## Riesgos residuales y seguimiento

| Severidad o fase | Ubicación, impacto y decisión |
|---|---|
| Media · sesión en navegador | El token persistente está disponible para scripts del mismo origen. Al cerrar sin red, la SPA bloquea la vista y guarda la intención de cierre para reintentar la revocación. El vencimiento absoluto sigue aplicando. Conservar este límite de D03 en la revisión operativa. |
| Media · operación | El límite de login se aplica por IP y proceso. D01 debe verificar proxy, topología y cuentas de servicio. En un ensayo controlado específicamente autorizado sobre MongoDB se comprobarán permisos exclusivos, índice TTL, persistencia y revocación con usuarios sintéticos. El middleware ya comprueba el vencimiento aunque la limpieza TTL esté pendiente. |
| Alta para integridad · trabajo posterior | Un fallo parcial de stock entre renglones o escrituras concurrentes puede alterar existencias en operaciones autorizadas. Es el riesgo comercial ya caracterizado en 2B.4. La concurrencia, atomicidad e idempotencia corresponden a B04. |
| B05 y RF-07 | B05 resolverá la semántica y persistencia de subtotales históricos de venta. Los formularios conservan lo escrito ante fallos recuperables mientras sigan montados. Los borradores persistentes por titular quedan para B07/B11. |
| B11 · validación móvil diferida | Por el futuro rediseño, las pruebas físicas, visuales y de usabilidad móvil, las capturas y el ensayo de accesibilidad en dispositivo se posponen expresamente hasta B11. En B03 la evidencia funcional es DOM sintético. |

## Inventario y orden de commits propuestos

Base local de HEAD y dev: `210a4a8`. La comparación de commits `dev...HEAD` dio 0/0 antes de preparar la entrega. El diff rastreado, el índice y los archivos nuevos se revisaron mediante comandos de lectura. El inventario siguiente usa rutas exactas desde la raíz. M indica archivo rastreado modificado y A indica archivo nuevo aún sin seguimiento. Los cambios previos de ambientes y planificación corresponden a decisiones aprobadas en 2B.1; se preservan y se identifican con documentación. La configuración de selección de base no figura en el diff. En 2B.6 solo se editó documentación. Preparar los grupos en el orden indicado si el responsable autoriza la escritura Git.

### 1. `docs(seguridad): registrar matriz D02, sesiones D03 y ambientes aprobados`

```text
M  docs/development/ambientes.md
A  docs/reports/fase-2b-01-plan-seguridad-y-autenticacion.md
```

### 2. `feat(api): verificar sesiones y autorizar operaciones comerciales por rol`

```text
A  docs/reports/fase-2b-02-implementacion-autenticacion.md
A  docs/reports/fase-2b-03-proteccion-cuentas-y-maestros.md
A  docs/reports/fase-2b-04-proteccion-operaciones-notas.md
A  server/config/autorizar.js
M  server/config/initAdmin.js
M  server/config/jwt.config.js
M  server/src/controllers/helados.controller.js
M  server/src/controllers/notas.controller.js
M  server/src/controllers/sesiones.controller.js
M  server/src/controllers/usuario.controller.js
M  server/src/controllers/vendedores.controller.js
A  server/src/models/sesion.models.js
M  server/src/models/usuario.models.js
M  server/src/routes/helado.routes.js
M  server/src/routes/nota.routes.js
M  server/src/routes/sesiones.routes.js
M  server/src/routes/usuario.routes.js
M  server/src/routes/vendedor.routes.js
A  server/tests/characterization/autorizacion-maestros.test.js
A  server/tests/characterization/autorizacion-notas.test.js
M  server/tests/characterization/cantidades-liquidaciones.test.js
M  server/tests/characterization/diagnosticos-historial.js
M  server/tests/characterization/historial-comprobantes.test.js
M  server/tests/characterization/lecturas-historial.js
M  server/tests/characterization/maestros.test.js
M  server/tests/characterization/nota-activa.test.js
M  server/tests/characterization/persistencia-notas.js
M  server/tests/characterization/sesiones-usuarios.test.js
M  server/tests/support/router-aislado.js
```

### 3. `feat(cliente): verificar sesiones y aplicar permisos a la navegación`

```text
M  cliente/src/App.jsx
M  cliente/src/components/Auth/Login.jsx
M  cliente/src/components/Helados/ListaHelados.jsx
M  cliente/src/components/Notas/Factura.jsx
M  cliente/src/components/Notas/NotaActiva.jsx
M  cliente/src/components/Notas/Supervisores/DetalleNota.jsx
M  cliente/src/components/Usuarios/CrearUsuario.jsx
M  cliente/src/components/Usuarios/EditarUsuario.jsx
M  cliente/src/components/Usuarios/ListaUsuario.jsx
M  cliente/src/components/utils/Navbar.jsx
M  cliente/src/components/utils/RutaPrivada.jsx
M  cliente/src/components/Vendedores/VendedoresList.jsx
M  cliente/src/utils/api.js
A  cliente/src/utils/useSesion.js
M  cliente/tests/characterization/rutas-iniciales.test.js
A  cliente/tests/characterization/sesion-dom.test.js
M  cliente/tests/characterization/support/dom.js
A  docs/reports/fase-2b-05-gestion-sesiones-frontend.md
```

### 4. `docs(entrega): actualizar aceptación y preparar revisión final de B03`

```text
A  docs/reports/fase-2b-06-revision-final-b03.md
M  docs/roadmap/backlog-tecnico.md
M  docs/roadmap/decisiones-pendientes.md
M  docs/roadmap/plan-maestro-modernizacion-heladeria.md
M  docs/testing/estrategia-y-aceptacion.md
```

Total final de 42 rutas modificadas y 12 nuevas. Los dos commits funcionales incluyen sus pruebas para conservar juntos los cambios de contrato y sus consumidores de prueba.

## Borrador de PR hacia dev

**Título:** `feat(seguridad): proteger sesiones y operaciones por rol (B03)`
**Origen:** `fix/backend-authorization` · **Destino:** `dev`

**Objetivo.** Aplicar C07 y las decisiones D02/D03 al backend y al frontend. Antes, operaciones comerciales admitían peticiones sin control común y la navegación confiaba en un rol local. Ahora Express verifica identidad y permisos por operación y React habilita vistas tras verificar la cuenta.

**Compatibilidad y recorrido de revisión.** Los JWT anteriores requieren iniciar sesión de nuevo. Revisar API y SPA como entrega conjunta. Con fixtures sintéticos, abrir una nota como usuario, editar, recargar, cerrar, revisar factura y descargar PNG. Reabrir el navegador y verificar la sesión. Como supervisor, abrir la finalizada por ID, verificar cantidades y venta histórica, e intentar el enlace directo a factura. Como administrador, revisar cuentas y cancelar y confirmar una baja de producto libre. Se mantienen las restricciones de referencias. Los resultados por operación y los importes conciliados figuran arriba. Capturas físicas y revisión visual móvil diferidas a B11 por decisión de producto.

**Validación.** 82 pruebas backend y 39 frontend aprobadas, cero fallos u omisiones, control de diff correcto. [Evidencia de API](fase-2b-04-proteccion-operaciones-notas.md) · [Recorridos de interfaz](fase-2b-05-gestion-sesiones-frontend.md)

**Riesgos y reversión.** La verificación depende de la disponibilidad de la API y de la persistencia de sesión. Un ensayo con MongoDB real requiere autorización separada. Ante una regresión, el responsable puede retirar juntos cliente y API de la entrega en integración y exigir nuevo login. Volver al backend anterior reabriría rutas comerciales y perdería las garantías de revocación; mantener el acceso restringido mientras se prepara la corrección. Preservar las notas, el stock, las cuentas y los datos de sesión, sin purgas ni migraciones de reversión. La promoción y cualquier actuación en producción corresponden al responsable.

**Solicitud.** Revisar el inventario, los cuatro commits propuestos, el dictamen y las limitaciones. La PR queda como borrador local en este informe; integración y comienzo de B04 quedan pendientes de decisión.

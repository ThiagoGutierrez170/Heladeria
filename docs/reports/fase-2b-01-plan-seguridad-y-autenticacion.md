# B03 · Fase 2B.1 · Plan de seguridad y autenticación

**08/12/2026 · fix/backend-authorization · 210a4a8 · Para revisión.** El objetivo de C07 es que Express decida cada acceso según la cuenta vigente, la operación, el objeto y los campos. Producto aprobó el destino de desarrollo y pruebas controladas. Actualización 2B.2: producto aprobó D02 y D03. La implementación autorizada cubre solo la sesión API. [Backlog B03](../roadmap/backlog-tecnico.md) · [Registro de decisiones](../roadmap/decisiones-pendientes.md)

## Evidencia y alcance

La [auditoría inicial](../audit/analisis-inicial-as-is.md) identifica el montaje de los cinco routers. La [revisión final B02](fase-2a-revision-final-b02.md) acredita 22/22 casos, 57 pruebas de servidor y 20 de cliente aprobadas en la pasada final. Son resultados históricos con persistencia simulada. En esta fase se cotejaron en fuente los métodos, handlers y roles de la SPA. Las denegaciones siguientes son criterios futuros.

| Evidencia por operación | Severidad e impacto | Corrección propuesta |
|---|---|---|
| R07 · Los montajes de [Express](../../server/server.js) y handlers de la matriz carecen de una política común. | Alta · lectura o modificación fuera de rol. | Autenticar antes del router protegido y autorizar cada operación, también listas, conteos y referencias de entrada. |
| R07 · crearUsuario, traerUsuario y editarUsuario pueden serializar el hash. | Alta · exposición de material de autenticación. | Respuestas por lista positiva también en altas, bajas y errores. [Caracterización de cuentas](fase-2a-02-caracterizacion-sesiones-y-maestros.md) |
| R08 · login distingue credenciales inválidas, verificarSesion maneja mal la cabecera ausente y logout solo confirma. | Alta · enumeración, fallo de verificación o reutilización del token tras salir. | Error uniforme, verificación central y revocación comprobable. [Sesiones](../../server/src/controllers/sesiones.controller.js) |
| R05/R10 · getDetalleNotaSupervisor puede representar base como venta y los detalles de finalizadas pueden aceptar activas. | Alta para confidencialidad de importes, media para estado. | Filtrar estado y proyectar campos desde servidor. Conservar la visibilidad vigente y resolver la semántica del importe en D05. [Evidencia de historial y factura](fase-2a-04-caracterizacion-historial-y-comprobantes.md) |

## D02 · Matriz aprobada

Prefijo /api. A = administrador, U = usuario operativo, S = supervisor. Los permisos comerciales aplican con las protecciones vigentes de referencias y la visibilidad actual de importes. Las bajas requieren advertencia y confirmación en la interfaz. No se asignan playas ni vendedores a las cuentas.

| Método y ruta | Roles permitidos | Recurso y efecto |
|---|---|---|
| POST sesiones/login | Público | Iniciar sesión. |
| GET sesiones/verificar-sesion · POST sesiones/logout | A, U, S | Consultar o cerrar la sesión presentada. |
| GET usuario/lista · GET usuario/:id · POST usuario · PUT usuario/:id · DELETE usuario/:id | A | Gestión exclusiva de cuentas. |
| GET vendedor · GET vendedor/:id · POST vendedor · PUT vendedor/:id · DELETE vendedor/:id | A, U | Consulta y gestión de vendedores. |
| GET helado · GET helado/:id · POST helado · PUT helado/:id · PUT helado/recargar/:id | A, U | Catálogo y depósito actual. |
| DELETE helado/:id | A | Eliminación definitiva de producto. |
| GET nota/activas · GET nota/activas/:id · POST nota · PUT nota/activas/:id · PUT nota/recargar/:id · PUT nota/activas/:id/finalizar | A, U | Consultar, abrir, editar, recargar y cerrar notas. |
| GET nota/finalizadas · GET nota/finalizadas/:id/detalle · GET nota/finalizadas/:id/factura | A, U | Historial, detalle general y comprobante con sus importes actuales. |
| GET nota/finalizadas/supervisor · GET nota/finalizadas/:id/detalle-supervisor | A, S | Historial de venta y detalle de finalizadas de supervisor. U conserva su vista general. |
| PUT nota/finalizadas/:id · DELETE nota/:id | A, U | Corregir y eliminar según reglas del negocio. |

Trazabilidad del montaje a los símbolos de cada handler por método y ruta: [sesiones](../../server/src/routes/sesiones.routes.js), [usuarios](../../server/src/routes/usuario.routes.js), [vendedores](../../server/src/routes/vendedor.routes.js), [helados](../../server/src/routes/helado.routes.js) y [notas](../../server/src/routes/nota.routes.js). Las migraciones comentadas quedan fuera del contrato.

RF-09 reserva la cronología de recargas para los detalles autorizados, incluso después del cierre.

## D03 · Ciclo de sesión aprobado

JWT Bearer con siete días de duración absoluta y persistencia al cerrar pestaña o navegador. Cada login crea una sesión individual. Logout revoca solo esa sesión. Cambio de contraseña, cambio de rol y eliminación de cuenta invalidan todas. El servidor valida el JWT, la sesión persistida y la cuenta vigente en cada verificación. Se requiere reautenticación de los tokens antiguos. La integración móvil debe distinguir credencial inválida (401) de una verificación temporalmente indisponible (503). [Diseño y alcance de 2B.2](fase-2b-02-implementacion-autenticacion.md)

## Datos privados y continuidad RF-07

Aplicar proyecciones explícitas también a documentos poblados, respuestas de mutación y facturas. Excluir contraseñas y hashes siempre. Registrar para revisión administrativa actor, operación, objeto, fecha, resultado y motivo de corrección, restringiendo acceso al registro. Excluir tokens, cabeceras, CI, contacto, cuerpos completos, importes y trazas internas de errores públicos y registros ordinarios. Confirmar responsable de auditoría y retención antes de habilitarla.

Para B07/B11, vincular borrador a ID estable de cuenta, operación y nota (ID local de intento al crear). Conservar progreso ante expiración o fallo de red y ocultarlo hasta reautenticar al mismo titular. Volver a validar rol, estado y revisión antes de restaurar. Otra cuenta nunca ve ni envía esas entradas. Minimizar contenido, sin credenciales, liquidaciones ni fichas completas. En dispositivos compartidos proponer purga al salir explícitamente y caducidad corta acordada en D12. Ante respuesta perdida, consultar el resultado por ID de operación antes de reenviar. Bloquear si el resultado sigue incierto. B04/D09 debe proveer esa consulta y detección de conflictos. Pilotar en orden creación, edición, recarga y finalización. D12 decidirá almacenamiento, cuota y plazo con pruebas móviles.

## Bloques posteriores a la aprobación

| Bloque y archivos previstos | Pruebas sintéticas y aceptación |
|---|---|
| 1. Sesión API · server/config/jwt.config.js, sesiones.controller.js, usuario.models.js y sesiones.routes.js | Login correcto e inválido, cabecera ausente, firma inválida, expiración al límite, token antiguo, logout individual, sesiones simultáneas, revocación global por contraseña y cambio de rol. Verificación rechaza la siguiente petición revocada. |
| 2. Cuentas y maestros · server/server.js, routers y controladores de usuario, vendedor y helado | Por cada fila, sesión ausente/vencida, rol permitido y prohibido, ID ajeno y campos sensibles. Comprobar respuesta y ausencia de efectos en toda denegación. Conservar depósito vigente. |
| 3. Notas · nota.routes.js y notas.controller.js | Dos playas, dos vendedores y ambos estados. Verificar apertura, edición, recarga y cierre, conteo paginado, factura, detalle por rol, corrección y baja según matriz. Comparar campos e importes con fixtures B02 y comprobar que las denegaciones preservan nota y stock. |
| 4. Sesión SPA · cliente/src/utils/api.js, App.jsx, Login.jsx, RutaPrivada.jsx y Navbar.jsx | En celular por rol, comprobar recarga, enlace directo, pestaña cerrada, cambio de cuenta, 401/403 y pérdida de red durante verificación y salida. Ninguna vista privada reaparece tras salir. |
| 5. Aceptación C07 y enlace RF-07 · suites de server/tests y cliente/tests, estrategia de aceptación | Ejecutar suites afectadas por bloque y completas al cierre. Actualizar expectativas B02 solo para cambios aprobados, documentando equivalencias. Ensayar reautenticación y titular en móvil. Recuperación persistente e idempotencia quedan para los bloques RF-07 indicados. |

## Decisiones y cierre

D02 y D03 están aprobadas. Quedan pendientes la aplicación de la matriz a rutas comerciales, la integración SPA, la semántica de importes D05 y la retención de borradores D12.

La única resolución operativa de esta fase adopta Heladeria-dev para desarrollo y pruebas controladas descartables y pospone Heladeria-test. Se actualizaron [ambientes](../development/ambientes.md), [estrategia](../testing/estrategia-y-aceptacion.md) y [plan maestro](../roadmap/plan-maestro-modernizacion-heladeria.md). B01 sigue vinculando el modo test a Heladeria-test. Un ensayo futuro en desarrollo requiere autorización expresa, destino aislado, identidad con permisos exclusivos verificados y limpieza solo de fixtures de la ejecución. Esta fase fue documental. Las pruebas de C07, la integración real y la validación móvil siguen pendientes. Para revisar el alcance, cotejar las rutas enlazadas en 210a4a8, el informe B02, git diff y git status --short --branch.

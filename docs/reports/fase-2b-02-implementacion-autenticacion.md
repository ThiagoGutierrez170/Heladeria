# B03 · Fase 2B.2 · Autenticación y sesiones API

**08/12/2026 · fix/backend-authorization · base 210a4a8 · Para revisión.** Se implementó el bloque 1. El servidor comprueba la sesión en verificación y logout. La autorización comercial de cuentas, maestros y notas sigue pendiente, por lo que esta entrega aislada aún no satisface C07 completo.

## Decisiones y alcance

D02 mantiene la operación comercial del usuario, incluidas las bajas de vendedores y notas con confirmación. Administración gestiona cuentas y tiene exclusividad para la baja definitiva de productos. Supervisor consulta finalizadas y sus detalles de venta. Se mantienen importes y protecciones de referencias, sin asignaciones por playa ni vendedor. La advertencia y confirmación corresponden al flujo de interfaz. D03 establece siete días absolutos, persistencia entre aperturas del navegador, logout individual y revocación global por contraseña, rol o baja. [Registro](../roadmap/decisiones-pendientes.md) · [Matriz y bloques](fase-2b-01-plan-seguridad-y-autenticacion.md) · [Aceptación C07](../testing/estrategia-y-aceptacion.md)

## Contrato implementado

| Operación en /api/sesiones | Antes | Resultado de 2B.2 |
|---|---|---|
| POST /login con correo y contraseña | JWT de un minuto con rol. Errores distintos para cuenta desconocida y contraseña incorrecta. | 200 con message, token y usuario (id, nombreUsuario, rol). JWT HS256 con id de cuenta, jti individual y vencimiento fijo. Credenciales inválidas o de tipo incorrecto reciben 401 uniforme. Exceso de intentos recibe 429 con Retry-After. |
| GET /verificar-sesion con Authorization Bearer | Consultaba claims del JWT y fallaba al faltar la cabecera. | 200 con message y usuario (id, rol de la cuenta). Cabecera inválida, token incompatible, expiración, sesión revocada o cuenta ausente reciben 401. |
| POST /logout con el mismo Bearer | Confirmaba sin invalidar el JWT. | Elimina la sesión presentada y confirma con 200. Una verificación posterior y un nuevo logout con ese token reciben 401. Las otras sesiones siguen vigentes. |

Cada emisión guarda un documento de sesión con cuenta, versión de seguridad y vencimiento. El token completo solo se entrega en el login correcto. Login y verificación indican Cache-Control: no-store. El middleware exige firma HS256, exp y dos identificadores válidos. Busca la sesión por jti y titular, comprueba su fecha y lee de la cuenta solo rol y versión. El índice TTL propuesto por el esquema libera registros vencidos. La autorización verifica la fecha incluso si MongoDB todavía conserva el registro. Verificar o usar el token nunca amplía su vida. Los JWT antiguos requieren nuevo login. [Controladores](../../server/src/controllers/sesiones.controller.js) · [authenticate](../../server/config/jwt.config.js) · [Modelo Sesion](../../server/src/models/sesion.models.js)

Las cuentas existentes parten de versión nula. editarUsuario guarda una versión aleatoria nueva en la misma escritura que cambia rol o contraseña. El filtro de actualización incluye el rol leído para detectar una edición concurrente incompatible (409). Una edición ordinaria de nombre o correo conserva la versión. Una sesión emitida con la versión anterior falla aunque su inserción termine después del cambio. La eliminación de cuenta invalida sus sesiones al consultar el titular. El TTL puede retirar después esas filas. Ante error de persistencia en login, verificación o logout, la respuesta es 503 genérica. Un logout fallido requiere reintento y no acredita revocación. [Modelo Usuario](../../server/src/models/usuario.models.js) · [editarUsuario y cuentaPublica](../../server/src/controllers/usuario.controller.js)

Alta, detalle y edición de cuenta exponen solo _id, nombreUsuario, correo y rol. Lista conserva su proyección. Las respuestas de error omiten mensajes internos de persistencia y el inicializador evita registrar detalles del error de creación. Los handlers de sesión no registran cabeceras ni credenciales. [Inicializador](../../server/config/initAdmin.js)

## Límites y riesgos

- **Alta · autorización comercial.** El middleware se monta exclusivamente en verificar-sesion y logout. Una sesión revocada falla en esas rutas, pero las rutas de negocio aún carecen de la protección general de D02. La gestión exclusiva de cuentas y las confirmaciones de baja quedan para los bloques siguientes.
- **Alta · navegador y logout.** Login.jsx ya conserva token y rol en localStorage al cerrar el navegador. Ese almacenamiento es legible por JavaScript del mismo origen. IndexedDB comparte ese riesgo y sessionStorage pierde persistencia al cerrar la pestaña. La SPA actual no centraliza Bearer ni confirma revocación al salir. El bloque SPA debe integrar verificación al reabrir, envío solo a la API autorizada sobre HTTPS, cierre remoto, limpieza local y tratamiento separado de 401 y caída de red. Para mayor protección del secreto en reposo frente a scripts, evaluar cookie persistente HttpOnly/Secure con SameSite apropiado, control CSRF, orígenes exactos y transición de clientes antes de cambiar el transporte. [Cliente HTTP](../../cliente/src/utils/api.js) · [Login](../../cliente/src/components/Auth/Login.jsx) · [Navbar](../../cliente/src/components/utils/Navbar.jsx)
- **Media · límite de login.** Se eligieron 30 peticiones por IP en ventana fija de 15 minutos por proceso, con máximo de 10 000 IP por ventana. Cuenta también accesos correctos. Reiniciar el proceso reinicia el límite, varias réplicas lo multiplican y una ventana fija admite ráfagas en el límite temporal. Express usa su configuración actual de proxy y req.ip identifica al par directo. Un proxy o una red compartida puede agrupar operadores. D01 debe confirmar topología, saltos de confianza y capacidad antes de ajustar el umbral o coordinar límites entre réplicas. [Router y limitarLogin](../../server/src/routes/sesiones.routes.js)
- **Operación pendiente.** Verificar creación efectiva del índice TTL, durabilidad y concurrencia del motor en un ensayo futuro autorizado. La atribución de sesiones y sus proyecciones se probaron con documentos sintéticos. La recuperación RF-07 tras reautenticación continúa en B07/B11. [Ambientes](../development/ambientes.md)

## Pruebas y controles

Node v24.18.0. Router Express, modelos Mongoose, bcrypt y JWT reales, firmas efímeras y colecciones simuladas en memoria. El soporte bloquea conexión y escucha. Se extendió el doble HTTP para req.ip y res.set. Se mantuvieron los casos de los tres roles y la cobertura B02 de CRUD de cuentas. La expectativa del claim de rol se sustituyó por identidad individual, vida de siete días y rol vigente en la respuesta. [Pruebas afectadas](../../server/tests/characterization/sesiones-usuarios.test.js) · [Soporte](../../server/tests/support/router-aislado.js)

| Comprobación | Resultado observado |
|---|---|
| Login y verificación | Respuestas compatibles para los tres roles. Una cuenta heredada sin versión funciona. El rol presentado por el cliente o incluido en un JWT firmado no modifica el rol devuelto. |
| Reloj y datos persistidos | Verificación válida un milisegundo antes del vencimiento y 401 en el límite. Una fila ya vencida también se rechaza con JWT aún vigente. |
| Revocación | Dos sesiones simultáneas se distinguen al cerrar una. El cambio de rol invalida ambas sesiones abiertas en ese momento. Rotación de contraseña y eliminación invalidan la sesión previa a cada operación. |
| Entradas y fallos | Cabecera ausente o inválida, algoritmo distinto, firma ajena, JWT sin exp y token heredado reciben 401. Fallos de escritura, lectura y borrado reciben 503 sin detalle interno. El intento 31 recibe 429 incluso variando la cabecera de reenvío, y la siguiente ventana admite intentos. |
| Proyecciones | Alta, lista, detalle y edición devuelven los campos públicos comprobados. Las credenciales se contrastan únicamente contra registros sintéticos privados. |

Comandos ejecutados desde la raíz:

```powershell
node --test --test-reporter=tap server/tests/characterization/sesiones-usuarios.test.js
node --test --test-reporter=tap server/tests/environment.test.js "server/tests/characterization/*.test.js"
node --test --test-reporter=tap cliente/tests/apiBaseUrl.test.js "cliente/tests/characterization/*.test.js"
```

La pasada afectada durante desarrollo aprobó 10/10. La suite final del servidor incluye además el caso de cuenta heredada y vencimiento persistido. **62/62 servidor y 20/20 cliente, 82/82 en total**, cero fallos, cancelaciones u omisiones. La línea base B02 fue 77/77. Los cinco casos nuevos corresponden al backend. Las pruebas del cliente son regresión de la interfaz vigente. [Evidencia histórica B02](fase-2a-revision-final-b02.md)

Se conservaron los cambios documentales previos de ambientes y planificación. Los archivos fuente, pruebas y documentos de esta entrega se identifican en sus secciones anteriores. Revisar el bloque de sesión y sus límites antes de autorizar la aplicación de D02 a los routers comerciales.

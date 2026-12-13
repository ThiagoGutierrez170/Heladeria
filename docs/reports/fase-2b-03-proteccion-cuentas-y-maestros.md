# B03 · Fase 2B.3 · Protección de cuentas y maestros

## Objetivo y alcance

Aplicar D02 en la API de cuentas, productos y vendedores sobre la autenticación aprobada en 2B.2. La rama de trabajo es `fix/backend-authorization`. El montaje de los tres routers en `server/server.js` ya cubre las 16 operaciones. [Matriz aprobada](fase-2b-01-plan-seguridad-y-autenticacion.md#d02--matriz-aprobada) · [Línea base de 82 pruebas](fase-2b-02-implementacion-autenticacion.md#pruebas-y-controles)

## Cambios y resultados por operación

Los tres routers ejecutan primero `authenticate`, que verifica el Bearer y la sesión y recupera el rol actual de la cuenta. El nuevo middleware compara ese rol con los permitidos y devuelve 403 antes de invocar al controlador. Para la baja definitiva del producto se exige también administrador. [Autenticación existente](../../server/config/jwt.config.js) · [Autorización](../../server/config/autorizar.js)

| Router bajo /api | Métodos y rutas relativas | Roles autorizados | Resultado observado con sesión permitida |
|---|---|---|---|
| [usuario](../../server/src/routes/usuario.routes.js) | GET /lista, GET /:id, POST /, PUT /:id, DELETE /:id | Administrador | CRUD de una cuenta distinta del actor. Alta, lista, detalle y edición exponen únicamente _id, nombreUsuario, correo y rol. El cliente no controla versionSesiones. |
| [helado](../../server/src/routes/helado.routes.js) | GET /, GET /:id, POST /, PUT /:id | Administrador y usuario | Alta, lista activa ordenada por precio, detalle y edición parcial. Costo 2, base 3 y venta 5 tras editar. |
| helado | PUT /recargar/:id | Administrador y usuario | Tres cajas de una unidad elevan el stock de 0 a 3 en la respuesta y el registro. |
| helado | DELETE /:id | Administrador | Con referencia en nota devuelve 400 y conserva el producto. Sin referencia devuelve 200 y lo elimina. |
| [vendedor](../../server/src/routes/vendedor.routes.js) | GET /, GET /:id, POST /, PUT /:id, DELETE /:id | Administrador y usuario | Alta, listado por estado, detalle y cambio de estado mediante checkbox. Ambos roles pueden eliminar al vendedor libre y reciben 400 al intentar eliminar uno vinculado. |

**Hallazgo alto corregido.** Los tres routers permitían llegar a sus handlers sin comprobar identidad ni rol. Esto exponía cuentas, datos de vendedores, importes y escrituras de catálogo y depósito. Las pruebas ejercitan las 16 operaciones sin sesión y con JWT vencido (401), las 16 como supervisor (403), y las cinco de cuentas y la baja de producto como usuario (403). Las denegaciones solo devuelven un error. El aislamiento detecta operaciones de colección inesperadas, incluidas escrituras. Un rol administrador declarado en el cuerpo o en el JWT de prueba no eleva el rol persistido. Una baja con sesión retirada devuelve 401 y con persistencia de sesión indisponible devuelve 503 genérico. [Matriz de denegaciones](../../server/tests/characterization/autorizacion-maestros.test.js)

## Pruebas y controles

PowerShell y Node v24.18.0. Las pruebas de API invocan los routers Express con JWT y modelos Mongoose reales, claves efímeras, datos sintéticos y persistencia en memoria. El soporte bloquea conexión y escucha. Se adaptó el CRUD de cuentas para operar con una sesión administrativa distinta de la cuenta editada y conservar sus comprobaciones de revocación. Los recorridos comerciales se ejecutaron con cada rol autorizado. [Soporte](../../server/tests/support/router-aislado.js) · [Cuentas y sesiones](../../server/tests/characterization/sesiones-usuarios.test.js) · [Maestros y depósito](../../server/tests/characterization/maestros.test.js)

Comandos desde la raíz del repositorio.

```powershell
node --test --test-reporter=tap server/tests/characterization/autorizacion-maestros.test.js server/tests/characterization/maestros.test.js server/tests/characterization/sesiones-usuarios.test.js
node --test --test-reporter=tap server/tests/environment.test.js "server/tests/characterization/*.test.js"
node --test --test-reporter=tap cliente/tests/apiBaseUrl.test.js "cliente/tests/characterization/*.test.js"
git diff --check
```

La primera pasada afectada aprobó 24/24. El cierre del servidor, con el caso adicional de sesión retirada o indisponible y las aserciones sobre la versión de cuenta, aprobó 70/70. El control de diferencias terminó con código 0 y avisos de conversión de finales de línea en Windows.

La suite del cliente aprobó 20/20 con avisos de renderizado de React y MUI. El total fue 90/90, con cero fallos, cancelaciones u omisiones. Los ocho casos añadidos al servidor son cinco de autorización y tres recorridos comerciales repetidos con rol usuario.

## Riesgos y pendientes

- **Alta, continuidad de B03.** Las operaciones de notas requieren su propio bloque de autorización. La integración del Bearer, el manejo de 401/403 y la confirmación de bajas en la SPA corresponden a la fase de frontend. Hasta entonces, una petición de la interfaz que omita el Bearer recibe 401.
- **Riesgo residual en maestros.** Algunos errores de persistencia de los controladores de productos y vendedores devuelven el mensaje interno en el campo detalle. Revisar su saneamiento preservando el contrato comercial. [Productos](../../server/src/controllers/helados.controller.js) · [Vendedores](../../server/src/controllers/vendedores.controller.js)
- La evidencia de depósito cubre la recarga secuencial vigente. La concurrencia del motor y la integración con MongoDB quedan pendientes de un ensayo aislado expresamente autorizado. No se inició el servidor ni se accedió a producción.
- La entrega queda en el árbol de trabajo, con los cambios locales previos de 2B.2 y planificación preservados. El siguiente paso es la revisión y aprobación de 2B.3.

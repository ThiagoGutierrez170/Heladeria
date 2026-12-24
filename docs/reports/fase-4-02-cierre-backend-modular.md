# B06 · Fase 4 · Backend modular: incrementos restantes y cierre

**24/12/2026 · Rama `refactor/backend-architecture`, punto de recuperación `2956a08` · Pendiente de revisión y commit.** Sin escrituras Git, cambios de dependencias o de ambientes, conexiones a MongoDB, producción ni lectura de credenciales.

## Objetivo y resultado

Completar la [arquitectura objetivo](../architecture/arquitectura-objetivo.md) del backend sin cambiar contratos ni reglas. El primer incremento consta en el [informe 4.1](fase-4-01-extraccion-lectura-nota-activa.md). Sus enlaces al antiguo controlador de notas ya no resuelven, porque ese archivo se repartió.

## Estructura

```text
server/server.js            entrada (mismos scripts)
server/config/              ambientes, conexión, arranque validado y cuenta administrativa
server/src/app.js           composición de Express, sin efectos
server/src/start.js         dependencias del arranque y escucha
server/src/middlewares/     autenticacion, autorizar, limitar-login
server/src/modules/
  auth/  usuarios/  vendedores/  productos/   router, controlador y modelo
  notas/
```

| Archivo de `modules/notas/` | Responsabilidad |
|---|---|
| `nota.routes.js` | Las mismas rutas, métodos y roles, con importaciones directas. |
| `nota-activa.controller.js` | Lista y detalle de activas. |
| `activas-escritura.controller.js` | Apertura, recarga y edición. |
| `cierre.controller.js` | Finalización y corrección de vendidas. |
| `finalizadas-lista.controller.js` | Listados general y de supervisor. |
| `finalizadas-detalle.controller.js` | Factura y ambos detalles. |
| `operaciones-nota.js` | Revisión optimista, recibos, idempotencia, confirmación y consulta. |
| `reglas-nota.js` | Cantidades, importes, liquidación y respuesta sin historial. No consulta la base. |
| `productos-de-nota.js` | Comprobación y lectura de productos referenciados. |
| `nota.models.js` | Esquema, sin cambios. |

La regla de precios quedó en `productos/precios.js`.

### Decisiones

- **Sin capas de servicio o repositorio.** Los controladores ya concentran un caso de uso cada uno.
- **`config/` no se movió**, salvo autenticación y roles, que son middlewares. En `initAdmin.js` solo cambió una importación.
- **Sin manejador global de errores.** Cambiaría las respuestas actuales. Las validaciones siguen junto a su módulo.
- **Sin archivos puente.** Las rutas anteriores no tenían más consumidores que el servidor y las pruebas, ya actualizados.

### Código retirado

- Ruta y función comentadas de migración de turno y clima.
- Validación de ID en `RecargarCatalogo`, inalcanzable: `operacionNota` ya rechaza con 400 todo ID que no sea hexadecimal de 24 caracteres.

## Garantías verificadas

- Rutas, métodos, roles, estados y claves de respuesta conservados.
- Las 65 respuestas de error caracterizadas antes de mover el código, con su orden de operaciones, son idénticas byte a byte después. También las 13 salidas de nota activa.
- Comparación línea a línea contra `2956a08`: fuera de importaciones, exportaciones, registro de rutas y composición, no cambió ninguna línea de lógica.
- En las pruebas existentes solo cambiaron rutas de importación.
- Importar `app.js` o `start.js`, o crear la aplicación, no conecta, no escucha ni consulta colecciones.
- El arranque conserva el orden conectar, cuenta administrativa y escucha, probado con conexión y escucha simuladas.
- Se conservan las reglas de B04 y B05: revisión optimista, idempotencia, atomicidad por documento de nota, nombres y precios históricos. Sin colecciones nuevas ni migraciones.

## Verificaciones

| Control | Resultado |
|---|---|
| Servidor: `environment.test.js` y `characterization/*.test.js` | 204/204 (136 previas, 65 de errores y 3 de composición) |
| Cliente | 56/56 |
| Diagnósticos (servidor 22, cliente 4) | 26/26 |
| Compilación del cliente | Correcta |
| ESLint del cliente | 74 errores y 0 advertencias, igual que la línea base |
| `git diff --check` sobre todos los cambios desde `2956a08`, incluidos archivos nuevos | Sin errores. Una primera revisión omitió los archivos sin preparar y el commit inicial tenía cinco líneas heredadas con espacios finales, ya corregidas |
| `node --check` sobre el código del servidor | Sin errores |

Cobertura de líneas del código del servidor antes de la prueba de arranque: 97 % global. `initAdmin.js` y `Db.config.js` siguen sin ejercitarse.

## Defectos heredados, sin corregir

Cambiar cualquiera requiere autorización.

| Defecto | Efecto | Evidencia |
|---|---|---|
| ID mal formado en lectura de nota activa, factura y detalles | 500 en lugar de 400 | Prueba (activa); inspección (resto) |
| ID mal formado al editar o borrar un usuario | 500; la consulta individual da 400 | Pruebas |
| R09 · filtro de fechas | Combina inicio en UTC con fin en hora local, sobre la fecha de creación. Filtrar un solo día devuelve las 21:00–23:59 del anterior en Asunción | Diagnóstico |
| R10 · alta de vendedor | Rechaza inactivo o sin contacto, que el esquema y la edición admiten | Diagnóstico |
| R10 · error al crear nota | `CrearNota` lee `message` y el servidor envía `error`: se ve el aviso genérico | Diagnóstico e inspección |
| R10 · baja de usuario en la SPA | `DetalleUsuario` llama a `/usuario/eliminar/:id`, que no existe | Inspección |
| JSON mal formado | Express responde 400 en HTML y sin cabecera CORS; fuera de producción incluye la traza | Prueba (HTML); inspección (resto) |
| Rol inválido o correo duplicado simultáneo en usuarios | 500 en lugar de 400 | Inspección |
| Alta de nota | No comprueba que el vendedor exista | Inspección |
| Baja de producto o vendedor | La comprobación de uso y el borrado no son atómicos frente a un alta de nota simultánea | Inspección |

La parte de R09 sobre lecturas por estado ya no se reproduce: cada ruta responde 404 para el estado que no le corresponde.

## Riesgos y reversión

- Sin ensayo con MongoDB, arranque real ni despliegue. `server.js` sigue siendo la entrada, pero conviene un arranque controlado en desarrollo antes de integrar.
- Un servicio o script externo que importara las rutas antiguas fallaría. No se encontró ninguno en el repositorio.
- Los informes históricos y el [análisis comparativo](../architecture/analisis-comparativo.md) enlazan rutas anteriores. Se conservan como evidencia fechada.
- Reversión: volver a `2956a08`. No hay cambios de datos.

## Deuda técnica

- Límite de login en memoria, por proceso.
- Paginación y filtros de finalizadas sin validar.
- `bcrypt` y `cookieparser` declaradas sin uso, y `cookie-parser` montado aunque nada lee cookies.
- El servidor carece de lint.
- Validación de propiedades del cliente, ya asignada a B07.

## Pendientes y próximos pasos

- Revisión y commit.
- En desarrollo, con autorización: arranque real, prueba de D09 con MongoDB y recorrido móvil.
- Decidir qué defectos heredados se corrigen y en qué bloque.
- B07 no se inició.

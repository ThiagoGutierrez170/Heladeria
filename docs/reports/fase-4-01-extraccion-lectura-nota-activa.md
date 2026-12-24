# B06 · Fase 4.1 · Extracción de la lectura de nota activa

**24/12/2026 · Rama `refactor/backend-architecture`, base `3c6450e` · Listo para revisión.** Sin escrituras Git, cambios de dependencias, conexiones a MongoDB, producción ni lectura de archivos de entorno.

## Objetivo y alcance

Trasladar `GET /api/nota/activas/:id` al módulo de notas de la [arquitectura objetivo](../architecture/arquitectura-objetivo.md), aprobada el 24/12/2026, sin cambiar su comportamiento. Es el primer corte del [plan incremental](../roadmap/refactorizacion-incremental.md). No se tocaron fórmulas, colecciones, permisos ni reglas de B04 y B05.

## Cambios

| Archivo | Cambio |
|---|---|
| [`modules/notas/nota-activa.controller.js`](../../server/src/modules/notas/nota-activa.controller.js) | Nuevo. `traerNotaActiva` atiende la petición; `vistaActiva` arma la respuesta. |
| [`modules/notas/productos-de-nota.js`](../../server/src/modules/notas/productos-de-nota.js) | Nuevo. `productosDe`, que también usan factura, ambos detalles y el cierre. |
| [`controllers/notas.controller.js`](../../server/src/controllers/notas.controller.js) | Se retira el código trasladado y delega en el módulo. Conserva la clave `TraerNotaActiva`. |
| [`nota-activa-lectura.test.js`](../../server/tests/characterization/nota-activa-lectura.test.js) | Nuevo, 10 casos. |

El router no cambió: sesión y rol se siguen declarando allí.

### Decisiones de diseño

- Sin capa de servicio ni repositorio: una lectura no las necesita.
- El módulo todavía importa `recargado` y `sinHistorial` de `controllers/operaciones-nota.js`, y el modelo desde `models/`. Se moverán cuando se trasladen las escrituras, para no alterar imports ni registros de Mongoose en este corte.
- **No se separó la composición del arranque.** Las pruebas importan el router sin efectos, así que este corte no lo requiere. `server.js`, los scripts y el despliegue no cambian.

## Paridad

La caracterización se escribió y aprobó **antes** de mover el código (10/10). Después se repitió: 10/10, y las 13 salidas capturadas (estado y cuerpo literal) son idénticas byte a byte.

Cubre: respuesta completa para usuario y administrador; vistas `detalle` y `edicion`; vendedor y producto ausentes; 404; ID mal formado; fallo al leer nota, vendedor o producto; 403 de supervisor; y que no salen `recibos` ni `claveAlta`. Las suites anteriores cubren 401 y la nota finalizada.

## Verificaciones

| Control | Código de salida | Resultado |
|---|---|---|
| Caracterización nueva, antes y después | 0 / 0 | 10/10 y 10/10 |
| Comparación de salidas | 0 | Idénticas |
| Servidor: `environment.test.js` y `characterization/*.test.js` | 0 | 136/136 (126 previas y 10 nuevas) |
| Diagnósticos del servidor | 0 | 22/22 |
| `git diff --check` | 0 | Sin errores |

No se repitieron las pruebas del cliente (56/56), su diagnóstico (4/4), la compilación ni ESLint (74 errores, 0 avisos): el cliente no cambió y vale la evidencia de B05. El servidor no tiene script de lint.

## Comportamientos heredados (sin corregir)

- **ID mal formado:** responde 500 y no 400, porque el error de conversión cae en el manejo genérico. Queda fijado en una prueba; corregirlo cambia el contrato y requiere decisión.
- **Vendedor sin documento:** `vendedor_id` llega como `null`.
- **Vista de detalle:** además del historial, devuelve los campos internos de la nota (`creador`, `__v`, totales), igual que sin él.
- R09 y R10 no pertenecen a esta operación y no se tocaron.

## Riesgos y reversión

- Riesgo bajo: verificado con persistencia simulada, no con MongoDB.
- Reversión: restaurar `notas.controller.js` y eliminar los dos archivos de `modules/notas/`. No hay cambios de datos.

## Pendientes y próximo paso

- Revisión y commit.
- Siguiente corte según el plan: las otras lecturas de notas, previa autorización.
- Sigue pendiente verificar D09 en MongoDB.

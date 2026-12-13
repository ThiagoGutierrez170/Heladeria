# Registro de decisiones

## Alcance confirmado por el responsable

El 7 de diciembre de 2026 el responsable de producto confirmó tres decisiones para la versión modernizada. Esta revisión autoriza exclusivamente análisis y planificación en `test/characterization`. [Requisitos RF-01–RF-08](plan-maestro-modernizacion-heladeria.md)

| Decisión de producto | Consecuencia y trazabilidad |
|---|---|
| Retirar completamente el depósito, en desuso. Se permitían saldos negativos para dar continuidad a la operación. | RF-04/RF-06, B02/B04. Desaparecen cajas, saldos, disponibilidad y movimientos del maestro. Cantidades y liquidación de la nota conservan sus controles. |
| Recuperar automáticamente el progreso de los cuatro formularios críticos. | RF-07, B07/B11, C13. Incluye errores, sesión y confirmación ambigua. La selección técnica y el piloto quedan en D12. |
| Estrenar base productiva en una pausa sin notas activas. | RF-08, B08–B10/B12. Modelos propios con categorías y turnos, sin clima ni stock. Las notas previas quedan fuera de la migración. Propuestas de archivo, respaldo y reversión en D11. Maestros en D13. |

**Mobile First es un requisito transversal confirmado por el responsable del producto.** Según su estimación, aproximadamente el 99 % del uso ocurre en dispositivos móviles. La prioridad de los celulares aplica a las refactorizaciones del frontend y la implementación integral corresponde a la Fase 7. [Requisito RF-05](plan-maestro-modernizacion-heladeria.md#34-mobile-first-como-requisito-transversal-del-frontend)

## Resoluciones abiertas

El 08/12/2026 producto confirmó RF-09 y el límite inclusivo de las devoluciones en D04. El historial individual pertenece solo a los detalles. Se propone ofrecerlo en activas y finalizadas. Los formularios de recarga y cierre muestran acumulados y datos operativos. [Plan maestro](plan-maestro-modernizacion-heladeria.md)

D02 y D03 quedaron aprobadas el 08/12/2026. D07 queda resuelta por producto para v2. En las demás filas se indican las cuestiones que siguen abiertas. El responsable aprueba cada resolución y su alcance antes de implementar.

| ID | Pregunta que requiere resolución | Opciones o evidencia para decidir | Consulta y fase bloqueada |
|---|---|---|---|
| D01 | ¿Cuáles son las raíces de despliegue, orígenes, puertos, versiones, permisos, clientes API y política de restauración reales? | Inventario redactado por operación, acreditar privilegios exclusivos para `Heladeria-dev` y validar configuración productiva efectiva, separación de secretos y cuenta de servicio. Acordar DNS local y aprovisionamiento explícito. | Operación y desarrollo · F1 para ejecución conectada, F8 para release |
| D02 · resuelta | Administrador con acceso completo y exclusividad sobre gestión de cuentas y eliminación definitiva de productos. Usuario con la operación comercial actual, incluidas altas, ediciones y bajas de vendedores y notas. Supervisor solo lee finalizadas y sus detalles de venta. | Advertencia y confirmación al eliminar, protecciones de referencias y visibilidad de importes vigentes. Sin asignaciones por playa o vendedor. | [Matriz aprobada](../reports/fase-2b-01-plan-seguridad-y-autenticacion.md) · Aplicada en API y SPA · [revisión final de B03](../reports/fase-2b-06-revision-final-b03.md) |
| D03 · resuelta | JWT Bearer persistente al cerrar pestaña o navegador, siete días absolutos sin renovación. Logout revoca solo la sesión actual. | Cambio de contraseña, rol o baja invalidan todas las sesiones. Rol derivado de la cuenta vigente. | [Implementación API](../reports/fase-2b-02-implementacion-autenticacion.md) · [Integración SPA aprobada](../reports/fase-2b-05-gestion-sesiones-frontend.md) |
| D04 · parcialmente resuelta | Confirmado al cierre: la devolución son unidades sin vender entre 0 y lo entregado, inclusive. Entregadas = inicial + todas las recargas. Vendidas = entregadas − devueltas. | Cero conserva la venta de todas las unidades y la devolución total deja cero vendidas. Una devolución negativa en R06 fue una entrada diagnóstica inválida. Se proponen cantidades enteras, pendientes de confirmación. Acordar correcciones, anulaciones, actor y trazabilidad. C03/C05. | Producto y operación · F3 |
| D05 | ¿Qué significan costo, base, venta y ganancia? ¿Qué precio rige al abrir, recargar, cerrar o corregir? | Liquidación ficticia aprobada por vista y rol. Resolver precios faltantes, referencias ausentes y naturaleza del comprobante. | Negocio y administración · F3 y F6c |
| D06 | ¿Cómo asignar y cambiar turno, incluso tras cierre? | Propuesta `dia`/`noche`, elección explícita. Acordar horarios y cruce de medianoche si aplican, zona y fecha del filtro, notas simultáneas por vendedor, columna, comprobante y representación en la nota nueva. | Negocio · F6a |
| D07 · resuelta | El esquema y los consumidores v2 prescinden de clima. | Decisión del responsable, 07/12/2026. La base anterior mantiene su historia. Se retiran la conversión clima-turno y la convivencia obligatoria de esquemas. | RF-01, B09, C09 |
| D08 | ¿Qué información comercial necesitan ambas categorías? | Confirmar si `cantidadCaja` tiene utilidad descriptiva independiente de la carga por cajas. Validar tres precios, cambios de categoría, filtros y comprobante. Clasificar cada maestro que se decida reutilizar. | Producto · F6c, con D13 |
| D09 | ¿Qué contratos internos y mecanismo de consistencia se aprueban? | Comparar escritura condicional de nota, revisión de versión y registro de operación. Evaluar transacciones solo si quedan escrituras coordinadas. Definir modelo, colección y referencias válidas dentro de v2 y transición de API. | Desarrollo · F3/F4/F5/F6c |
| D10 | ¿Qué recorridos por rol se prototipan primero en celular y qué identidad visual se aplicará? | Prototipo de apertura/cierre por rol, navegación con teclado, lectura en móvil y salida de comprobante. Confirmar identidad y uso del MUI existente. | Operadores y responsable · F7 |
| D11 | ¿Cómo se estrena la base y cómo se vuelve atrás? | Proponer archivo de solo lectura, respaldo recuperable, restauración aislada, credenciales independientes y nombre candidato `Heladeria-v2`. Validar cambio de B01 y tratamiento de cada escritura v2 previa al retorno. | Operación y producto · F8 |
| D12 | ¿Qué medio de borrador, retención y piloto aprobar? | Comparar persistencia, cuota, aislamiento y conflictos en los móviles usados. Acordar identidad tras reautenticación, revisión de nota y consulta de resultado por operación con B03/B04. | Producto y desarrollo · B07/B11 |
| D13 | ¿Qué conservar, importar o volver a cargar de cada maestro? | Decidir por separado productos, imágenes, costos/precios, vendedores y usuarios. Documentar fuente, correspondencia y aceptación antes del corte. | Producto y operación · B10/B12 |
| D14 | ¿Cómo registrar y presentar las operaciones RF-09? | Evaluar registro dentro de la nota o separado, identidad frente a reintento, reloj y orden en empates, edición posterior y conservación al cerrar. D02 define visibilidad por rol y ámbito. Acordar con operadores el resumen y desplegable en detalles activos y finalizados. | Producto y desarrollo · B04/B06/B07/B11 |

La [estrategia de continuidad](../development/continuidad-y-datos.md) propone cómo obtener evidencia para D04, D05, D08, D09 y D11. Las opciones de esta tabla no autorizan cambios en producción.

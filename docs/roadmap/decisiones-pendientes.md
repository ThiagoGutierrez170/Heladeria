# Registro de decisiones

## Alcance confirmado por el responsable

El 7 de diciembre de 2026 el responsable de producto confirmó tres decisiones para la versión modernizada. Esta revisión autoriza exclusivamente análisis y planificación en `test/characterization`. [Requisitos RF-01–RF-08](plan-maestro-modernizacion-heladeria.md)

| Decisión de producto | Consecuencia y trazabilidad |
|---|---|
| Retirar completamente el depósito, en desuso. Se permitían saldos negativos para dar continuidad a la operación. | RF-04/RF-06, B02/B04. Desaparecen cajas, saldos, disponibilidad y movimientos del maestro. Cantidades y liquidación de la nota conservan sus controles. |
| Recuperar automáticamente el progreso de los cuatro formularios críticos. | RF-07, B07/B11, C13. Incluye errores, sesión y confirmación ambigua. La selección técnica y el piloto quedan en D12. |
| Estrenar base productiva en una pausa sin notas activas. | RF-08, B04/B09/B12. Modelos propios con categorías y turnos, sin clima ni stock. Las notas previas quedan fuera de la migración. Propuestas de archivo, respaldo y reversión en D11. Maestros en D13. |

**Mobile First es un requisito transversal confirmado por el responsable del producto.** Según su estimación, aproximadamente el 99 % del uso ocurre en dispositivos móviles. La prioridad de los celulares aplica a las refactorizaciones del frontend y la implementación integral corresponde a la Fase 7. [Requisito RF-05](plan-maestro-modernizacion-heladeria.md#34-mobile-first-como-requisito-transversal-del-frontend)

## Resoluciones vigentes y decisiones pendientes

La fase 3.2 consolida D04, D06, D08 y D14 y fija la dirección técnica de D09. La aprobación de estas reglas precede a la revisión del incremento ejecutable. [Contratos y fixtures de B04](../reports/fase-3-02-contratos-y-decisiones-comerciales.md)

D02 y D03 siguen vigentes desde B03. D07 se implementará en B09. Las filas siguientes indican las decisiones resueltas y los asuntos pendientes.

| ID | Pregunta que requiere resolución | Opciones o evidencia para decidir | Consulta y fase bloqueada |
|---|---|---|---|
| D01 | ¿Cuáles son las raíces de despliegue, orígenes, puertos, versiones, permisos, clientes API y política de restauración reales? | Inventario redactado por operación, acreditar privilegios exclusivos para `Heladeria-dev` y validar configuración productiva efectiva, separación de secretos y cuenta de servicio. Acordar DNS local y aprovisionamiento explícito. | Operación y desarrollo · F1 para ejecución conectada, F8 para release |
| D02 · resuelta | Administrador con acceso completo y exclusividad sobre gestión de cuentas y eliminación definitiva de productos. Usuario con la operación comercial actual, incluidas altas, ediciones y bajas de vendedores y notas. Supervisor solo lee finalizadas y sus detalles de venta. | Advertencia y confirmación al eliminar, protecciones de referencias y visibilidad de importes vigentes. Sin asignaciones por playa o vendedor. | [Matriz aprobada](../reports/fase-2b-01-plan-seguridad-y-autenticacion.md) · Aplicada en API y SPA · [revisión final de B03](../reports/fase-2b-06-revision-final-b03.md) |
| D03 · resuelta | JWT Bearer persistente al cerrar pestaña o navegador, siete días absolutos sin renovación. Logout revoca solo la sesión actual. | Cambio de contraseña, rol o baja invalidan todas las sesiones. Rol derivado de la cuenta vigente. | [Implementación API](../reports/fase-2b-02-implementacion-autenticacion.md) · [Integración SPA aprobada](../reports/fase-2b-05-gestion-sesiones-frontend.md) |
| D04 · resuelta | Cantidades enteras no negativas. Entregadas = inicial + recargas vigentes. Devolución de 0 a entregadas inclusive. Vendidas = entregadas − devueltas. | Corrección directa y baja física confirmada de notas activas y finalizadas. Sin auditoría, rectificaciones históricas ni anulación lógica. | B04 · C03–C05. D05 conserva las decisiones financieras. |
| D05 · aprobada para B05 | Al primer ingreso de cada producto en una nota, por apertura, edición o recarga, guardar los precios unitarios de costo, base y venta en su renglón. Conservarlos en ediciones, recargas, cierre y correcciones, y usarlos en cada cálculo correspondiente. | La factura conserva exactamente sus datos comerciales, importes solo a base y descarga PNG para envío manual al vendedor. Sin envío automático, WhatsApp, historial de cambios de precios ni colecciones adicionales. | Implementación diferida a B05 · C05/C06 |
| D06 · resuelta | Turno Día por defecto al crear, Noche seleccionable. Editar nota permite cambiar el turno. | Independiente del tipo y de la hora del servidor. | Implementación B04 · C08 |
| D07 · resuelta | El esquema y los consumidores v2 prescinden de clima. | Decisión del responsable, 07/12/2026. La base anterior mantiene su historia. Se retiran la conversión clima-turno y la convivencia obligatoria de esquemas. | RF-01, B09, C09 |
| D08 · resuelta | Helados y Golosinas. Un tipo por nota, Helados por defecto, inmutable desde la creación. Catálogo compatible en alta, edición y recarga, validado por API. | Listas unificadas y vendedores compartidos. Retirar stock y cantidadCaja sin sustitutos. Sin marcas ni proveedores. Conservar el tipo de productos referenciados. | Implementación B04 · C03/C10. Carga de maestros en D13. |
| D09 · dirección aprobada | Una escritura atómica por nota, condicionada por estado y revisión. Reconocer la misma intención con mecanismos locales sin dependencias nuevas. | Confirmación recuperable mientras existe la nota, incluso tras editar. La baja física elimina también los recibos. Verificar unicidad y concurrencia en ensayo autorizado. | Contrato mínimo en fase 3.2 · B04/C04/C13 |
| D10 | ¿Qué recorridos por rol se prototipan primero en celular y qué identidad visual se aplicará? | Prototipo de apertura/cierre por rol, navegación con teclado, lectura en móvil y salida de comprobante. Confirmar identidad y uso del MUI existente. | Operadores y responsable · F7 |
| D11 | ¿Cómo se estrena la base y cómo se vuelve atrás? | Proponer archivo de solo lectura, respaldo recuperable, restauración aislada, credenciales independientes y nombre candidato `Heladeria-v2`. Validar cambio de B01 y tratamiento de cada escritura v2 previa al retorno. | Operación y producto · F8 |
| D12 | ¿Qué medio de borrador, retención y piloto aprobar? | Comparar persistencia, cuota, aislamiento y conflictos en los móviles usados. Acordar identidad tras reautenticación, revisión de nota y consulta de resultado por operación con B03/B04. | Producto y desarrollo · B07/B11 |
| D13 | ¿Qué conservar, importar o volver a cargar de cada maestro? | Decidir por separado productos, imágenes, costos/precios, vendedores y usuarios. Documentar fuente, correspondencia y aceptación antes del corte. | Producto y operación · B12 |
| D14 · resuelta | Recargas embebidas por operación con identidad y fecha/hora del servidor. Editar nota corrige cantidades directamente conservando identidad, agrupación y fecha. Recalcular entregadas. | Inicial cero para primer ingreso por recarga. Historia vigente en detalles autorizados de activas y finalizadas. Edición accede a lo necesario para corregir. Recarga y cierre usan acumulados. Listas y comprobantes excluyen historia. | B04 · C14. Diseño visual en B11. |

La [estrategia de continuidad](../development/continuidad-y-datos.md) aporta antecedentes para D05, D09 y D11. Las opciones de esta tabla no autorizan cambios en producción.

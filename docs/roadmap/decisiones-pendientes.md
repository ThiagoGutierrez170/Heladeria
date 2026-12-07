# Registro de decisiones

## Alcance confirmado por el responsable

La única ejecución autorizada es la Fase 0 documental. Están confirmados el retiro de clima de flujos activos, los turnos Día y Noche, exactamente las categorías Helados y Golosinas, la continuidad del resto de la operación, la mejora de UI/UX y la reorganización del código con compatibilidad histórica. La base destinada al desarrollo se llama exactamente `Heladeria-dev`. La selección local preexistente pertenece al desarrollador. [Alcance RF-01 a RF-05](plan-maestro-modernizacion-heladeria.md)

**Mobile First es un requisito transversal confirmado por el responsable del producto.** Según su estimación, aproximadamente el 99 % del uso ocurre en dispositivos móviles. La prioridad de los celulares aplica a las refactorizaciones del frontend y la implementación integral corresponde a la Fase 7. [Requisito RF-05](plan-maestro-modernizacion-heladeria.md#34-mobile-first-como-requisito-transversal-del-frontend)

## Resoluciones abiertas

Todas las filas están **pendientes**. El responsable del proyecto aprueba. La columna «consulta» identifica a quién corresponde aportar evidencia o validar la regla, sin asignar personas. Una resolución debe citar ID, opción elegida, motivos, fecha, aprobador, criterios afectados y tarea habilitada. Registrar la decisión técnica efectiva en `docs/adr/` y enlazarla aquí.

| ID | Pregunta que requiere resolución | Opciones o evidencia para decidir | Consulta y fase bloqueada |
|---|---|---|---|
| D01 | ¿Cuáles son las raíces de despliegue, orígenes, puertos, versiones, permisos, clientes API y política de restauración reales? | Inventario redactado por operación, credencial limitada ya verificada para `Heladeria-dev`, separación de secretos y cuenta de servicio. Acordar DNS local y aprovisionamiento explícito. | Operación y desarrollo · F1 para ejecución conectada, F8 para release |
| D02 | ¿Qué autorizan administrador, usuario y supervisor por operación y por playa, vendedor o nota? | Matriz con leer/crear/editar/eliminar cuentas y productos, mover stock, abrir, cerrar, anular, corregir y ver cada importe. Identificar quién audita cambios. | Negocio y seguridad · F2b |
| D03 | ¿Cómo transportar, expirar y revocar sesiones ya emitidas? | Bearer compatible o transición controlada a cookie HttpOnly. Evaluar clientes, expiración, logout, cambio de rol y CSRF según orígenes confirmados. | Seguridad y operación · F2b |
| D04 | ¿Hay depósito común, se tolera faltante y qué cantidades deben ser enteras? ¿Cómo se anula o corrige una nota? | Ejemplos con dos playas, recarga, devolución y doble envío. Precisar rechazo o entrega parcial, movimiento físico tras corrección, actor y trazabilidad. | Negocio y depósito · F3 |
| D05 | ¿Qué significan costo, base, venta y ganancia? ¿Qué precio rige al abrir, recargar, cerrar o corregir? | Liquidación ficticia aprobada por vista y rol. Resolver precios faltantes, referencias ausentes y naturaleza del comprobante. | Negocio y administración · F3 y F6c |
| D06 | ¿Cómo asignar y cambiar turno, incluso tras cierre? | Propuesta `dia`/`noche`, elección explícita. Acordar horarios y cruce de medianoche si aplican, zona y fecha del filtro, notas simultáneas por vendedor, columna, comprobante y representación del dato ausente. | Negocio · F6a |
| D07 | ¿Dónde mostrar clima en detalle histórico o comprobante y qué acepta el contrato durante convivencia? | Preservar valores guardados. Acordar ventana para clientes que aún envían clima y cese del valor por defecto. Una supresión física requeriría expediente separado. | Negocio y consumidores API · F6b |
| D08 | ¿Cómo clasificar productos anteriores y liquidar golosinas? | Propuesta `helados`/`golosinas`. Confirmar unidades por caja, tres precios, cambios de categoría después de vender, filtros, totales y presencia en comprobante. Solicitar evidencia por producto antes de clasificar. | Negocio y depósito · F6c |
| D09 | ¿Qué contratos internos, estructura y mecanismo de consistencia se aprueban? | Comparar transacción según topología, actualización condicional de un saldo y recuperación entre documentos. Acordar compatibilidad de `Helado`, colección, referencias, errores y API. Validar por corte antes del traslado. | Desarrollo y operación · F3/F4/F5/F6c |
| D10 | ¿Qué recorridos por rol se prototipan primero en celular y qué identidad visual se aplicará? | Prototipo de apertura/cierre por rol, navegación con teclado, lectura en móvil y salida de comprobante. Confirmar identidad y uso del MUI existente. | Operadores y responsable · F7 |
| D11 | ¿Qué condiciones permiten desplegar, parar o volver atrás? | Responsable de corte, tolerancias aprobadas, respaldo/restauración, ventana, pérdida y tiempo de recuperación aceptables, manejo de operaciones posteriores al corte. | Operación y negocio · F8 y antes de cualquier migración |

La [estrategia de continuidad](../development/continuidad-y-datos.md) propone cómo obtener evidencia para D04, D05, D08, D09 y D11. Las opciones de esta tabla no autorizan cambios en producción.

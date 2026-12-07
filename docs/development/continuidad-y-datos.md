# Compatibilidad histórica y continuidad de producción

**Propuesta pendiente de aprobación.** La unidad que debe sobrevivir a cada entrega es una nota consultable con su vendedor, productos, movimientos e importes. En el esquema actual, `catalogo[].helado_id` referencia `Helado`. Al cierre se guarda precio y subtotal base por renglón, además de `totalCosto`, `totalBase` y `totalVenta`. Algunos caminos de lectura o corrección recurren al maestro actual. El código no permite inferir qué variantes ni cuántos documentos existen en producción. [Esquema](../../server/src/models/nota.models.js) · [Cierre y corrección](../../server/src/controllers/notas.controller.js#L532)

| Forma de dato o consumidor | Lectura y escritura compatibles propuestas | Riesgo y criterio de salida |
|---|---|---|
| Nota antigua con clima y sin turno | Leerla, editarla y cerrarla aunque falte turno. Admitir temporalmente el contrato anterior aprobado. Conservar el clima almacenado al actualizar otros campos de una nota. | Un guardado completo o un valor por defecto puede sobrescribir historia. Comprobar el documento antes/después. Retirar clima del alta nueva y del flujo activo. D06/D07 resuelven presentación histórica. |
| Nota nueva con turno | Agregar `turno` de forma compatible, con etiquetas Día y Noche y valores técnicos por aprobar. Exigirlo a nuevas operaciones tras la transición de consumidores. | Tratar ausencia como información histórica desconocida. Evitar inferencias desde clima, hora o fecha y una tercera opción de negocio. Ensayar cliente anterior y nuevo con la API compatible. |
| Producto antiguo sin categoría | Conservar `_id`, colección existente y `ref`. Mostrar la ausencia de clasificación y permitir operar con datos previos según el contrato de transición. | Generalizar la etiqueta visible a Producto puede cambiar la colección si se renombra el modelo. Verificar identidad de colección y resolución de notas antes y después. Clasificación masiva requiere evidencia y D08. |
| Productos nuevos de ambas categorías | Compartir catálogo y stock con reglas por caja y precio ratificadas. Validar solo Helados y Golosinas; distinguir ausencia histórica de valor nuevo inválido. | Probar nota mixta con recarga, devolución y comprobante. Decidir si la categoría histórica se conserva al cambiar el maestro. |
| Nota finalizada con importes incompletos, cero o referencia ausente | Preservar importes guardados y procedencia de cada valor. Documentar cómo se mostrará un dato desconocido y someter cualquier reconstrucción a D05. | Un total cero puede ser legítimo. Comparar renglones y totales por separado en listado general, supervisor y factura. Una consulta nunca debe persistir un recálculo. |

Las rutas comentadas de migración que aparecen en el router no son procedimientos aprobados. Asignar el mismo turno a todo el historial y eliminar clima perdería información. La estrategia inicial consiste en ampliar lectores y contratos; una migración solo se considera si persiste una necesidad demostrada. [Router de notas](../../server/src/routes/nota.routes.js#L25)

### Secuencia de entrega propuesta

1. Inventariar consumidores y variantes con fixtures sintéticos. Operación confirma respaldo disponible, punto de recuperación, responsable de corte y política para escrituras en curso. Cualquier evaluación sobre datos reales requiere un procedimiento separado y autorizado.
2. Publicar primero, si se autoriza, lectores compatibles con campos ausentes y escrituras parciales que preserven campos desconocidos. Comparar cliente anterior/API candidata y cliente candidato/API candidata. Si el cliente candidato requiere una API nueva, condicionar su activación a que esa versión esté disponible.
3. Habilitar la nueva escritura por flujo tras la aceptación del responsable. Ensayar lectura de datos nuevos por la versión a la que se pretende volver, incluyendo edición/cierre, no solo consulta. Mantener la posibilidad de retirar el cliente nuevo antes de retirar compatibilidad en la API.
4. Para una migración futura, aprobar el mapeo, ensayar en una copia aislada autorizada y ejecutar primero en simulación. Acotar lotes, seleccionar documentos pendientes, registrar progreso y conteos sin datos sensibles. Reanudar tras interrupción y repetir con cero cambios adicionales. Un campo histórico desconocido conserva esa condición hasta que exista evidencia.
5. Conciliar antes/después por identificador de nota y producto: referencias resueltas e incidencias preexistentes, estado, unidades iniciales, recargas, vendidas, stock y totales por tipo de precio. Comparar además una salida de cada vista por rol. Ante nueva referencia rota, doble movimiento, diferencia inexplicada o pérdida de una acción de caja, detener la promoción.

### Reversión y recuperación

| Evento | Acción propuesta bajo control del responsable | Evidencia para reanudar |
|---|---|---|
| Falla una pantalla o contrato | Volver primero al cliente compatible. Mantener la API capaz de leer lo escrito y detener la nueva escritura del flujo afectado. | Clientes en uso completan apertura, recarga y cierre, y leen historia y comprobante. |
| Fallo después de mover stock | Preservar identificador de operación y estados de nota/productos; contener el flujo y conciliar antes de reintentar o compensar. | Cada movimiento físico tiene una explicación y un único efecto. Las reglas D04/D05 determinan la corrección autorizada. |
| Transformación con datos inconsistentes | Detener lotes, conservar punto de corte y operaciones posteriores. Ensayar restauración en destino aislado desde copia autorizada. Evaluar compensación selectiva o recuperación con conciliación de movimientos posteriores. | Conteos, referencias, cantidades e importes explicados. El responsable acepta el corte y la pérdida/tiempo de recuperación acordados antes de cualquier acción en producción. |

Volver a la versión de código anterior no revierte escrituras. Cerrar la ventana de compatibilidad solo cuando los consumidores estén identificados y la restauración haya sido ensayada. [Pruebas C03–C12](../testing/estrategia-y-aceptacion.md) · [Decisiones D04–D11](../roadmap/decisiones-pendientes.md)

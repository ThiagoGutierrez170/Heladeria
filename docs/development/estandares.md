# Estándares de programación y calidad

Guía de revisión para tareas aprobadas. Aplicar cada control donde el flujo lo requiera. La evidencia mínima es un ejemplo concreto del contrato y de su consumidor.

| Ámbito | Convención propuesta | Comprobación de revisión |
|---|---|---|
| JavaScript y módulos | Seguir ES modules y estilo del archivo. Nombrar operaciones por dominio. Distinguir ingreso de cajas al depósito de recarga de una nota. Respetar mayúsculas en imports. | Seguir el import desde su entrada real, incluida la coincidencia exacta de nombre de archivo en Linux. Mantener el diff legible y acotado. |
| Express | Mantener método, ruta y claves consumidas. Validar `params`, `query` y `body` en la frontera. Usar el resultado validado para operar. Traducir errores conocidos a respuestas estables y reservar detalles internos al diagnóstico autorizado. | Comparar peticiones y respuestas de éxito, entrada inválida, registro ausente y acceso denegado. Contrastar claves `error`, `message` o `mensaje` con la pantalla correspondiente. |
| Acceso | Declarar la política en el router, verificar rol vigente y ámbito del objeto, proyectar campos explícitos en lecturas y escrituras. Separar datos de supervisor y de operador. | Revisar respuesta serializada y efecto sobre datos para cada actor autorizado o denegado. Logs sin cuerpos de sesión, contraseñas ni datos personales innecesarios. |
| Mongoose e inventario | Conservar `_id`, referencias y campos históricos. Comprobar validadores en guardado y actualizaciones por consulta. Extraer coordinación de escrituras cuando una regla afecta varios documentos. | Documentar estado previo/posterior y efecto de un reintento. Comparar costo, base y venta independientemente y registrar el origen temporal del precio. |
| React | Una pantalla orquesta un recorrido. Reutilizar Axios, extraer campos o hooks ante repetición demostrada y respetar el contrato del formulario. Mantener rutas profundas y navegación por rol. | Verificar carga, vacío, error, éxito y doble envío, etiqueta accesible, foco y teclado, escritorio/móvil. En factura, verificar la salida descargable. |
| Cambios y dependencias | Reutilizar React, MUI, Express y Mongoose existentes. Justificar cualquier biblioteca adicional por un problema medible, opciones existentes, coste y compatibilidad. | Revisar manifiesto y lockfile solo si la tarea autorizó cambiarlos. Las actualizaciones mayores tienen revisión propia. |
| Evidencia | Describir el caso con datos sintéticos, resultado esperado, observado y limitación. Diferenciar inspección estática, prueba ejecutada y confirmación operativa. | Revisar diff, rutas alcanzables y vínculos a criterios. Una dependencia declarada o una respuesta simulada no acredita por sí sola el recorrido integrado. |

La selección de casos, estados de aceptación y controles por nivel está en la [estrategia de testing](../testing/estrategia-y-aceptacion.md).

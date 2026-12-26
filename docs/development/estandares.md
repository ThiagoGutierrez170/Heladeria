# Estándares de programación y calidad

Guía de revisión para tareas aprobadas. Aplicar cada control donde el flujo lo requiera. La evidencia mínima es un ejemplo concreto del contrato y de su consumidor.

| Ámbito | Convención propuesta | Comprobación de revisión |
|---|---|---|
| JavaScript y módulos | Seguir ES modules y estilo del archivo. Nombrar operaciones por dominio. Distinguir ingreso de cajas al depósito de recarga de una nota. Respetar mayúsculas en imports. | Seguir el import desde su entrada real, incluida la coincidencia exacta de nombre de archivo en Linux. Mantener el diff legible y acotado. |
| Express | Mantener método, ruta y claves consumidas. Validar `params`, `query` y `body` en la frontera. Usar el resultado validado para operar. Traducir errores conocidos a respuestas estables y reservar detalles internos al diagnóstico autorizado. | Comparar peticiones y respuestas de éxito, entrada inválida, registro ausente y acceso denegado. Contrastar claves `error`, `message` o `mensaje` con la pantalla correspondiente. |
| Acceso | Declarar la política en el router, verificar rol vigente y ámbito del objeto, proyectar campos explícitos en lecturas y escrituras. Separar datos de supervisor y de operador. | Revisar respuesta serializada y efecto sobre datos para cada actor autorizado o denegado. Logs sin cuerpos de sesión, contraseñas ni datos personales innecesarios. |
| Mongoose y notas | Validar cantidades y referencias de la misma base. La nota nueva mantiene unidades iniciales, recargas, devueltas, vendidas y precios de liquidación. Retirar saldos y escrituras al depósito. | Verificar estado tras fallo parcial, reintento y concurrencia. Comparar costo, base y venta por renglón y rol con la procedencia temporal aprobada. |
| React | Una pantalla orquesta un recorrido. Reutilizar Axios, extraer campos o hooks ante repetición demostrada y respetar el contrato del formulario. Mantener rutas profundas y navegación por rol. | Verificar carga, vacío, error, éxito y doble envío, etiqueta accesible, foco y teclado, escritorio/móvil. En factura, verificar la salida descargable. |
| Mobile First (obligatorio) | Diseñar desde celular y ampliar a tablet y computadora. Priorizar acciones frecuentes, controles táctiles separados, campos con etiquetas visibles y teclado adecuado al dato. Adaptar tablas anchas con tarjetas o vistas compactas cuando ayuden a consultar y operar. | Revisar que el contenido sea legible, la navegación predecible y el foco visible. Evitar el desplazamiento horizontal innecesario de la página. Comprobar respuesta y estados de carga en móvil con conexión limitada. |
| Borradores RF-07 | Guardar al editar, con campos permitidos y ámbito de usuario, operación y nota. Excluir secretos. Separar el borrador local de la confirmación del backend. | Comprobar recuperación tras recarga y reautenticación, conflicto, descarte explícito, cuota y respuesta perdida. Mostrar guardado o recuperación solo cuando ocurra. C13. |
| Cambios y dependencias | Reutilizar React, MUI, Express y Mongoose existentes. Justificar cualquier biblioteca adicional por un problema medible, opciones existentes, coste y compatibilidad. | Revisar manifiesto y lockfile solo si la tarea autorizó cambiarlos. Las actualizaciones mayores tienen revisión propia. |
| Evidencia | Describir el caso con datos sintéticos, resultado esperado, observado y limitación. Diferenciar inspección estática, prueba ejecutada y confirmación operativa. | Revisar diff, rutas alcanzables y vínculos a criterios. Una dependencia declarada o una respuesta simulada no acredita por sí sola el recorrido integrado. |

### Validación de propiedades en React

El cliente usa React 18. React 19 deja de comprobar `propTypes`, por lo que no se incorpora `prop-types`.

1. Validar los datos en sus fronteras (respuestas de la API, almacenamiento local y formularios), no entre componentes.
2. Mantener pequeñas las interfaces entre componentes y documentar con JSDoc las que no sean evidentes. Cuando la lógica compartida solo arma una interfaz local, puede devolverse desde un hook.
3. No desactivar `react/prop-types`. Los errores actuales son deuda visible y no se admiten nuevos.
4. Al planificar React 19, decidir entre comprobación estática (`checkJs` o TypeScript) y retirar la regla. Es una decisión pendiente, no aprobada.

La selección de casos, estados de aceptación y controles por nivel está en la [estrategia de testing](../testing/estrategia-y-aceptacion.md).

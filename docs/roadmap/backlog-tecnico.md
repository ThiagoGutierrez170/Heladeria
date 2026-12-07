# Backlog técnico y funcional

**Estado común: pendiente de revisión y autorización.** El orden expresa dependencias y riesgo, sin calendario comprometido. P0 protege producción, acceso e integridad. P1 conserva contratos y habilita los cambios funcionales. P2 mejora la experiencia sobre flujos ya caracterizados. RF-04 (preservación de la operación) atraviesa todas las entregas. Cada ID C remite a un caso de la [matriz de aceptación](../testing/estrategia-y-aceptacion.md) y cada ID D al [registro de decisiones](decisiones-pendientes.md).

| ID · fase | Prioridad y alcance | Depende de | Riesgo principal | Resultado exigible para revisión |
|---|---|---|---|---|
| B01 · 1 | P0 · aislamiento y arranque | Revisión F0, D01 | Conexión cruzada y alta de administrador | Configuración inválida falla antes de conectar, permisos exclusivos acreditados, puertos coherentes, DNS local optativo solo si procede. C01 |
| B02 · 2a | P0 · caracterizar contratos actuales | B01 para integración, fixtures sintéticos | Convertir defectos o precios actuales en regla | Baseline por actor de inventario, vendedores, notas, historial y comprobante. Discrepancias marcadas. C02–C06, C11 |
| B03 · 2b | P0 · proteger API, sesión y cuentas | B02, D02–D03 | Exposición de usuarios/importes o corte de sesiones | Política por operación y objeto con resultados positivos y negativos, proyección segura y transición compatible. C07 |
| B04 · 3 | P0 · consistencia de inventario y notas | B02, B03, D04, D09 | Pérdida de stock o doble devolución | Conciliar ingreso, apertura, edición, recarga y cierre, incluso tras fallo, repetición y concurrencia. C03–C05 |
| B05 · 3 | P0 · integridad financiera e histórica | B04, D04–D05 | Correcciones con precios vigentes o sin rastro de stock | Ejemplos aceptados de corrección/anulación y comparación separada de costo/base/venta por actor. C05–C06 |
| B06 · 4 | P1 · extraer backend por operación | B02–B05, D09 | Alterar rutas, respuesta o colección al mover código | Una lectura con paridad, luego escrituras por módulo con errores compatibles. C02–C07 |
| B07 · 5 | P1 · organizar frontend | B02, B06, D09 | Perder navegación por rol o romper manejo de error | Comparar servicio Axios y pantalla con su versión previa, incluida recarga de URL y comprobante. Aplicar Mobile First al revisar el recorrido afectado y registrar regresiones de uso en celular. C02, C06–C07, C11 |
| B08 · 6a | P1 · RF-02, turnos | B05–B07, D06 | Asignar un turno inventado o cambiar el día consultado | Día y Noche disponibles y validados, histórico ausente legible, mismos saldos e importes. C08 |
| B09 · 6b | P1 · RF-01, retirar clima activo | B06–B07, D07, convivencia con B08 | Cliente anterior exige clima o el esquema sigue generándolo | Alta/edición/cierre sin clima, notas existentes legibles y sin borrado. C09 |
| B10 · 6c | P1 · RF-03, dos categorías | B04–B07, D05, D08–D09 | Referencias rotas, stock duplicado o cálculo erróneo en golosinas | Alta/edición de ambas, nota mixta completa, categorías inválidas rechazadas, historial conserva vínculos. C10 |
| B11 · 7 | P2 · RF-05, modernización UI | B07–B10, D10 | Fricción operativa o pérdida de acceso a una acción | Implementar integralmente Mobile First a partir del prototipo móvil aprobado. Verificar los recorridos por rol en los siete anchos de C11, con controles táctiles, teclado y descarga. C11 |
| B12 · 8 | P0 antes del release · controles y recuperación | Incrementos aprobados, D01, D11 | Despliegues cliente/API desalineados o restauración con pérdida | Controles reproducibles por paquete, despliegue compatible y ensayo de restauración conciliado. C12 |

Se pueden diseñar controles mínimos con B02. La consolidación de CI y release corresponde a B12. La reorganización integral se distribuye entre B06/B07 y los cortes de negocio que consumen sus interfaces. [Plan de refactorización](refactorizacion-incremental.md)

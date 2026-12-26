# Backlog técnico y funcional

B01 conserva su evidencia de 33 pruebas y tiene acreditaciones operativas pendientes en D01. Producto aprobó los cinco bloques de B02. La línea base cubre 22/22 casos. B02 quedó integrada. B03 llega a revisión de entrega hacia `dev` con la implementación de 2B.5 aprobada. Véase la [revisión final de B03](../reports/fase-2b-06-revision-final-b03.md). [Revisión final](../reports/fase-2a-revision-final-b02.md). P0 protege operación, acceso e integridad. RF-04 atraviesa las entregas. [Criterios de aceptación](../testing/estrategia-y-aceptacion.md) · [Decisiones](decisiones-pendientes.md)

**B04 (24/12/2026):** integrado en `dev` (`69301cd`) y verificado con dobles de persistencia. Incluye los turnos de B08 y los tipos de nota de B10, ambos absorbidos por B04. Quedan fuera de esta verificación el ensayo con MongoDB (C04/C13) y la prueba móvil (C11). [Informe de cierre](../reports/fase-3-06-integracion-y-cierre-b04.md)

**B05 (24/12/2026):** integrado en `dev` (`3c6450e`) y verificado con dobles de persistencia. Pendientes: sin ensayo con MongoDB ni prueba móvil. [Informe](../reports/fase-3-07-integridad-precios-historicos.md)

**B06 · fase 4 (24/12/2026):** completado e integrado en `dev` (`000507f`), con contratos conservados. Pendiente la prueba de arranque real. [Cierre](../reports/fase-4-02-cierre-backend-modular.md) · [Informe 4.1](../reports/fase-4-01-extraccion-lectura-nota-activa.md)

**B07 · fase 5 (24/12/2026):** recuperación de los cuatro formularios integrada en `dev` (`b119592`). Pendiente: sin prueba en dispositivos (B11). [Informe](../reports/fase-5-01-recuperacion-formularios.md)

**B09 · fase 6b (24/12/2026):** retiro del clima integrado en `dev` desde `refactor/remove-weather` y verificado con dobles de persistencia. Pendientes: revisión visual en navegador y celular (B11) y ensayo con MongoDB. [Informe](../reports/fase-6-01-retiro-clima.md)

**B11 · fase 7 (24/12/2026):** rediseño aprobado, con sus ajustes finales, para integrar `feature/ui-redesign` en `dev`. Anchos de C11 comprobados en navegador sin interfaz. Pendientes: dispositivo real, accesibilidad, recorridos contra la API y evaluación de RF-09 con operadores. [Informe](../reports/fase-7-02-implementacion-rediseno.md)

**B12 · fase 8, parte de desarrollo (25/12/2026):** consolidada en `dev`. **No está lista para producción.** [Preparación](../reports/fase-8-01-preparacion-b12.md) · [Resumen de ventas](../reports/fase-7-03-resumen-de-ventas.md) · [Carga de maestros](../development/carga-catalogo.md)

| Aprobado por el responsable en desarrollo | Pendiente antes de producción |
|---|---|
| Carga de 15 productos y 20 vendedores en `Heladeria-dev` | Crear `Gestion-Heladeros`, cargar `helados` y `vendedors` y verificar el primer arranque |
| Vendedores sin edad ni contacto, con año de nacimiento opcional | Revisar dos cédulas dudosas y decidir usuarios iniciales (D13) |
| Colores de acciones y selectores | Inventario real de despliegue y permisos (D01) |
| Resumen de ventas y fecha de finalización | Ensayo de respaldo restaurado, corte y reversión (C12) |
| | Paso de sesiones de V1 a V2, índices y concurrencia en MongoDB |
| | Prueba en el teléfono del usuario principal y contraste |
| | CI y monitoreo |

**Defecto observado en B11, para otra etapa:** tras un alta, `VendedoresForm` deja el estado desmarcado y bloquea el siguiente envío sin mostrar el motivo. La desactivación desde la edición quedó corregida en B11.

**Defecto registrado para otra etapa (R10):** `DetalleUsuario` intenta la baja en `/usuario/eliminar/:id`, ruta inexistente. La API declara `DELETE /api/usuario/:id`.

**Deuda técnica para la refactorización del frontend (B07):** definir una estrategia unificada de validación de propiedades considerando React 19 y la arquitectura prevista. Hay 39 errores `react/prop-types` en 9 archivos, incluidos 7 introducidos en B04. Por decisión del 24/12/2026 no se incorpora `prop-types` por ahora.

| ID · fase | Prioridad y alcance | Depende de | Riesgo principal | Resultado exigible para revisión |
|---|---|---|---|---|
| B01 · 1 | P0 · aislamiento y arranque | Revisión F0, D01 | Conexión cruzada y alta de administrador | Configuración inválida falla antes de conectar, permisos exclusivos acreditados, puertos coherentes, DNS local optativo solo si procede. C01 |
| B02 · 2a | P0 · caracterizar recorridos vigentes | B01 como línea base, fixtures aislados | Fijar efectos obsoletos o discrepancias como contrato | Cantidades, recargas, devoluciones, vendidas y tres importes por rol. Un diagnóstico transitorio de depósito si ayuda a comprobar su retiro. C02–C06, C11 |
| B03 · 2b | P0 · proteger API, sesión y cuentas | B02, D02–D03 | Exposición de usuarios/importes o corte de sesiones | Política por operación y objeto con resultados positivos y negativos, proyección segura y transición compatible. C07 |
| B04 · 3 | P0 · integridad, retiro del depósito, tipos y turnos | B02/B03, decisiones de 3.2 | Mezcla de tipos, cierre obsoleto o recarga duplicada | Retirar stock y cajas. Nota de tipo fijo, turno editable, corrección directa de cantidades, recargas agrupadas y baja física confirmada. Revisión y confirmación por intención con límite tras baja. C03–C05, C08, C10, C13–C14. [Contratos](../reports/fase-3-02-contratos-y-decisiones-comerciales.md) |
| B05 · 3 | P0 · integridad financiera e histórica | B04, D05 | Correcciones con precios vigentes o vendidas incoherentes | Aplicar D05 modificada: activas con nombre y precios vigentes, nombre y tres precios fijos por renglón al finalizar, guaraníes enteros y orden costo ≤ base ≤ venta. Conciliar por rol al cerrar y corregir. Conservar factura a base y descarga PNG manual. C05–C06 |
| B06 · 4 | P1 · extraer backend por operación | B02–B05, D09 | Alterar rutas, respuesta o colección al mover código | Una lectura con paridad, luego escrituras por módulo con errores compatibles. Conservar el contrato B04 de escritura y lectura de operaciones RF-09 con D09/D14 y preservar su agrupación. C02–C07, C14 |
| B07 · 5 | P0 en formularios · RF-05/RF-07 | B02, B03/B04 para identidad y envíos ambiguos, B06 por ruta, D09/D12 | Pérdida de entradas, exposición entre cuentas o reenvío | Guardado y recuperación tras interrupción por usuario/operación/nota. Empezar por crear, después editar, recargar y finalizar. Vincular RF-09 a RF-07 en un envío incierto y presentar cronología solo en detalles según D02/D14. C02, C06–C07, C11, C13–C14 |
| B08 · absorbido por B04 | RF-02 · turnos | B04 | Duplicación de implementación | C08 se entrega y verifica en B04. |
| B09 · 6b | P1 · RF-01, retirar clima v2 | B06–B07, turnos entregados en B04 | Default o consumidor residual | Alta, edición, cierre y comprobante sin clima. D07 resuelta. C09 |
| B10 · funcionalidad absorbida por B04 | RF-03 · tipos | B04 | Duplicación de implementación | C10 se entrega y verifica en B04. D13 conserva la decisión sobre maestros para el corte B12. |
| B11 · 7 | P2 · RF-05, modernización UI | B07–B10, D10 | Fricción operativa o pérdida de acceso a una acción | Implementar integralmente Mobile First a partir del prototipo móvil aprobado. Verificar los recorridos por rol en los siete anchos de C11, con controles táctiles, teclado, descarga y recuperación de los cuatro formularios en dispositivo. Evaluar el detalle desplegable RF-09 con operadores y verificar formularios de recarga y cierre con acumulados. C11, C13–C14 |
| B12 · 8 | P0 antes del release · RF-08 | Incrementos aprobados, D01/D11/D13 | Destino equivocado o pérdida de operaciones durante la reversión | Comprobar `MONGODB_DB_NAME` y permisos de Atlas. Ensayar restauración, carga de maestros acordada, corte sin notas activas y retorno conciliado. C01, C12 |

Se pueden diseñar controles mínimos con B02. La consolidación de CI y release corresponde a B12. La reorganización integral se distribuye entre B06/B07 y los cortes de negocio que consumen sus interfaces. [Plan de refactorización](refactorizacion-incremental.md)

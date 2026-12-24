# Compatibilidad histórica y continuidad de producción

**Decisión de producto del 7 de diciembre de 2026.** El responsable puede coordinar el corte con el único operador, su padre, cuando no haya notas activas. La versión modernizada estrenará una base productiva. El procedimiento de respaldo, archivo, carga inicial y reversión que sigue se propone para revisión en B12.

### Contratos dentro de cada versión

Hoy `catalogo[].helado_id` referencia `Helado`. El cierre guarda precio y subtotal base por renglón y `totalCosto`, `totalBase` y `totalVenta`. Algunas consultas y correcciones recurren al maestro vigente. B02 caracteriza esas diferencias con fixtures y mantiene los IDs y la colección de la versión que se prueba. [Esquema actual](../../server/src/models/nota.models.js) · [Cierre y corrección](../../server/src/controllers/notas.controller.js#L532)

En v2 se omiten stock general y clima. La categoría del producto y el turno de la nota nacen en sus modelos. La base anterior conserva su historia por separado. Se elimina el trabajo de migrar notas antiguas, inferir categorías o turnos para su historial, preservar IDs entre bases o construir lectores v2 para documentos v1. Los consumidores de una misma entrega sí deben ser compatibles con su API y base.

Cada nota v2 debe conservar vendedor, referencias de productos, cantidades e importes consultables aunque cambie el maestro. D05 fija los tres precios de cada renglón al finalizar; las activas usan los vigentes. Distinguir cero conocido de importe ausente. Probar listados, detalle general, supervisor y comprobante. En el ejemplo C03 se entregan 7 + 3 unidades y se devuelven 2. Las 8 vendidas liquidan costo 16, base 24 y venta 40. Un reenvío del cierre conserva ese único resultado.

### Datos maestros pendientes (D13)

| Conjunto | Opciones pendientes de producto y evidencia de aceptación |
|---|---|
| Productos | Conservar en archivo, importar una selección o cargar catálogo nuevo. Acordar activos, nombres, categoría real y posible uso descriptivo de `cantidadCaja`. |
| Imágenes | Identificar si las referencias siguen resolviendo con acceso apropiado, acordar reutilización o carga y comprobar la imagen del producto nuevo. |
| Costos y precios | Confirmar costo unitario, precio base y de venta vigentes por producto y su fecha de aplicación antes de abrir la primera nota. |
| Vendedores | Decidir altas nuevas o selección con correspondencia documentada, verificar estado y selección al abrir nota. |
| Usuarios | Decidir altas y roles autorizados o procedimiento de importación explícito. Acreditar acceso del operador y recuperación sin exponer credenciales. |

### Corte y reversión propuestos (D01/D11)

1. Operación acredita destinos e identidades distintos de desarrollo, pruebas, producción anterior y producción nueva. Validar nombre elegido y la futura revisión de la restricción productiva de B01. Confirmar D13 por conjunto y preparar las parejas de artefactos y configuración de ambas versiones.
2. Ensayar el corte en aislamiento. Generar un respaldo recuperable de la base anterior y restaurarlo en destino separado con autorización. Verificar conteos, referencias y una liquidación con sus tres salidas. Documentar responsable, tiempo de recuperación, política de acceso al archivo y criterio de parada.
3. En la ventana acordada, verificar **cero notas activas**, detener operaciones y confirmar que cesaron las escrituras. Verificar respaldo del punto de corte. Conservar la base anterior como archivo de acceso restringido, preferentemente de solo lectura. Aprovisionar la nueva con credenciales independientes y cargar solo maestros aprobados.
4. Validar destino, permisos, catálogo, acceso del operador y resolución de referencias. Habilitar cliente/API v2 juntos con aprobación del responsable. Registrar el punto de apertura y las operaciones posteriores para conciliar notas, unidades e importes.
5. Si falla la promoción, detener escrituras en v2 y preservar respaldo y registro de lo ocurrido. Antes de abrir v1, distinguir un corte sin actividad de uno con altas, recargas o cierres. En el segundo, inventariar y conciliar cada operación v2 por vendedor, renglón y tres totales. Producto decide continuidad en v2, registro controlado en v1 o custodia consultable con tratamiento operativo documentado. Evitar duplicaciones y pérdidas. Solo entonces restituir la pareja v1/base anterior bajo control del responsable y verificar con el operador.

Cada base conserva sus identificadores internos. Una eventual correspondencia de maestros se limita al conjunto que se apruebe importar. C12 exige evidencia del ensayo para ambas ramas de reversión. Los accesos efectivos de desarrollo y producción siguen pendientes de acreditación. [Ambientes](ambientes.md) · [Decisiones](../roadmap/decisiones-pendientes.md) · [Aceptación](../testing/estrategia-y-aceptacion.md)

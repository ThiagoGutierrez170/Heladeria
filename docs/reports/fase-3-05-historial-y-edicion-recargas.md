# Fase 3.5 · B04 · Historial individual y edición de recargas

**24/12/2026 · Rama `refactor/note-integrity`, base `93d1d7e` · Lista para revisión.** Sin escrituras Git, dependencias nuevas, conexiones a MongoDB ni lectura de archivos `.env`. [Contrato de 3.2](fase-3-02-contratos-y-decisiones-comerciales.md) · [Evidencia de 3.4](fase-3-04-integridad-operaciones.md)

## Objetivo

Registrar cada recarga como una operación propia de la nota, permitir corregir sus cantidades y mostrarla en los detalles autorizados (RF-09, D14).

## Decisión tomada en esta fase

El **supervisor no ve el historial de recargas** (confirmado por el responsable el 24/12/2026). Su detalle conserva cantidad vendida y total de venta. Pendiente reflejarlo en D14 del [registro](../roadmap/decisiones-pendientes.md), que no se modificó.

## Cambios

| Área | Comportamiento |
|---|---|
| Modelo | `nota.recargas[]`: `_id`, `fecha` del servidor y `productos[{helado_id, cantidad}]`, en orden de confirmación. Se eliminó el arreglo `recargas` de cada renglón. Es la única fuente: entregadas = inicial + suma de las operaciones. |
| Recargar | Una confirmación crea una operación con todos sus productos. Un producto nuevo entra con inicial cero. Las celdas en cero no generan línea. |
| Editar activa | `correcciones[{recarga_id, helado_id, cantidad}]` cambia solo cantidades. ID, fecha, orden y productos se conservan. Cero mantiene la operación visible. |
| Rechazos (400) | Par inexistente o repetido, cantidad no entera o negativa, envío de `recargas` completas y quitar un producto que figura en una recarga. No hay efectos parciales. |
| Lecturas | `GET /activas/:id` incluye historial solo con `?vista=detalle` o `?vista=edicion`. El detalle finalizado de administrador y usuario lo incluye. Listas, respuestas de escritura y baja, factura y detalle de supervisor lo excluyen. |
| Pantallas | Desplegable «Historial de recargas» en los detalles activo y finalizado, con inicial, recargado y entregado. En el activo queda fuera de la imagen descargable. Editar nota agrupa las correcciones por recarga, sin tabla ancha. |

Editar nota ya no permite agregar ni quitar recargas sueltas: las operaciones nuevas se crean en Recargar. Revisión, recibos e idempotencia de 3.4 se mantienen. La factura conserva contenido, importes a precio base y descarga PNG.

## Archivos

- Servidor, en `server/src`: `models/nota.models.js`, `controllers/notas.controller.js`, `controllers/operaciones-nota.js`.
- Cliente, en `cliente/src/components/Notas`: `HistorialRecargas.jsx` (nuevo), `EditarNota.jsx`, `NotaActiva.jsx`, `DetalleNota.jsx`.
- Pruebas: `server/tests/characterization/historial-recargas.test.js` (nuevo) y adaptaciones en las suites, ayudantes y diagnósticos existentes de servidor y cliente.

## Pruebas y resultados

| Control | Resultado |
|---|---|
| Suites completas de servidor y cliente | 149/149. Ejecutadas antes de los últimos ajustes, que solo tocaron pruebas. |
| Afectadas por esos ajustes (historial, comprobantes, cantidades) | 25/25. |
| Diagnósticos (cantidades, historial, remontaje) | 26/26. |
| `vite build` (salida fuera del repositorio) | Correcto. |
| `git diff --check` | Sin errores. Solo avisos de conversión LF/CRLF. |
| ESLint de los cuatro componentes | 12 errores y 1 aviso, ver limitaciones. |

| Criterio | Cobertura |
|---|---|
| T34 | Dos operaciones, productos agrupados, H1 10/5/15 y H2 nuevo 0/4/4. |
| T35 | Parcial: el reintento con la misma clave no duplica y una intención nueva crea otra operación. La recuperación desde un borrador corresponde a B07. |
| T36 | Cierre con H1 12 vendidas y H2 0, totales 24/36/60, operaciones intactas. |
| T37 | Detalles con historial, Recargar y Finalizar solo con acumulados, respuestas de factura sin historial. La validación del diseño desplegable corresponde a B11. |
| C14 | Corrección a cero y a otro entero, reintentos de la recarga original y de la corrección, acceso por rol y cierre posterior. |

Cambios de expectativa en pruebas:

- **T11.** Antes se podía retirar un renglón con recargas. Ahora devuelve 400, según el contrato.
- **T23.** La comparación anterior sobrescribía `recargas` antes de comparar. Ahora exige que la respuesta no tenga el campo, compara el resto de la nota y verifica por separado que la recarga guardada siga intacta. Se aplicó el mismo criterio en `cantidades-liquidaciones.test.js`.
- **Diagnóstico de remontaje (RF-07).** Pulsaba el botón retirado de agregar recarga. Ahora carga una recarga existente de 2, la corrige a 4, remonta y registra los valores. Resultado: el borrador `4` vuelve a `2`, es decir, la pérdida de entradas sin guardar sigue pendiente. Deja de probarse agregar un campo desde Editar, función que ya no existe.

## Riesgos y limitaciones

- **Notas anteriores con recargas por renglón (incluidas las de prueba en `Heladeria-dev`).** No se convierten. Sus recargas antiguas no se suman, por lo que mostrarían entregadas menores y un cierre o corrección calcularía mal. No usarlas; descartarlas o trabajar sobre una base nueva, en línea con RF-08.
- **Publicación conjunta.** API y cliente deben desplegarse juntos: un cliente anterior que edite recibe 400.
- Las pruebas usan persistencia simulada. La concurrencia contra MongoDB real no está verificada.
- No se comprobó visualmente en navegador ni en dispositivo móvil.
- ESLint informa importaciones de `React` sin uso, una variable `error` sin uso, validación de `prop-types` y un aviso de recarga rápida por exportar `formatearFecha` desde el componente. No se comparó con la línea base.

## Pendientes y próximos pasos

- Revisión del responsable y prueba manual móvil de Editar nota y del desplegable.
- Registrar la decisión sobre el supervisor en D14.
- B05 (precios unitarios), B07 (borradores) y B11 (diseño). La Fase 3.6 no se inició.

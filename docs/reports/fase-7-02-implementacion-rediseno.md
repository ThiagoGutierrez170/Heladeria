# B11 · Rediseño de la interfaz

**24/12/2026.** Rama `feature/ui-redesign` sobre `dev` (`f28a208`). **Aprobado por el responsable el 24/12/2026**, con los ajustes finales incluidos.

## Objetivo

Aplicar a todas las familias de pantallas la línea visual aprobada en la [propuesta](fase-7-01-propuesta-visual-b11.md) (D10), con prioridad Mobile First y sin cambiar rutas, permisos, contratos de API, reglas comerciales ni backend.

## Cambios

- **Base común:** tema MUI único (`cliente/src/theme.js`) y piezas reutilizables (`cliente/src/components/ui/vistas.jsx`): encabezado, estados de carga, vacío y error, tarjetas de producto, cantidad con − y +, grupos de opciones, filtros y disposición con acción fija.
- **Notas:** apertura, edición, recarga, cierre, listado y detalle activos, comprobante, registro, detalle y edición de finalizadas, y vistas de supervisor.
- **Maestros:** productos, vendedores y usuarios. Inicio, login, barra y menú, acceso prohibido, ruta inexistente, sesión y diálogos.
- **CSS global:** se retiran los estilos que afectaban a todos los botones, textos y títulos, y `Navbar.css`.

## Cambios de comportamiento

| Pantalla | Ahora |
|---|---|
| Apertura | Valida al intentar enviar. Marca cada campo, resume junto al botón y limpia el error al corregir. |
| Recarga | Muestra «Entregadas: anterior → nueva» y el total agregado. Bloquea negativos y decimales. |
| Cierre | Muestra vendidas por producto y total. Marca el exceso y deshabilita el envío. |
| Edición de finalizada | La cantidad vendida admite − y +. |
| Formularios de nota | «Cancelar» y «Volver» pasan a la flecha del encabezado. La validación nativa del navegador se reemplaza por la propia. |
| Borrador | El aviso dice «Borrador guardado», ocupa una línea y tiene espacio reservado. |
| Listado activo | El botón «+» pasa a «Nueva nota». |
| Productos (menos de 1200 px) | Tarjetas con búsqueda y 20 por página. **Sin orden ni filtros por columna**, que siguen en escritorio ancho. |
| Vendedores (menos de 600 px) | Tarjetas con búsqueda por nombre. Sin orden por columna. |
| Comprobante | «Descargar Imagen» se habilita cuando la nota cargó. |

### Ajustes finales tras la revisión

- Productos muestra los precios en guaraníes (`5.000 Gs`) en tarjetas, grilla y detalle.
- Desmarcar el estado de un vendedor ahora lo desactiva: la casilla lee `checked`. La API ya aceptaba `estado: false`.
- Las tarjetas móviles de productos y vendedores tienen pruebas funcionales: búsqueda, paginación, detalle, edición, baja confirmada y permisos.
- Se cerró la vista previa temporal con API simulada y se eliminaron los prototipos de `cliente/prototipos/`. Se conservan los informes y las capturas.

### Corrección en la descarga PNG

El generador copiaba los anchos de pantalla dentro de una imagen de 370 px: la nota activa salía recortada en escritorio y el comprobante con margen sobrante en celular. Ahora el área se fija a 370 px mientras se genera. El contenido de los comprobantes no cambia.

## Controles

| Control | Resultado |
|---|---|
| Pruebas cliente | 90/90 (81 anteriores y 9 nuevas) |
| Pruebas servidor | 205/205 |
| Diagnósticos | Cliente 4/4, servidor 22/22 |
| Build | Correcto. Mantiene el aviso de tamaño del paquete. |
| ESLint `src` | 46 errores, antes 70. Ningún archivo suma errores por regla. Quedan 36 `react/prop-types` y 10 `no-unused-vars`. |
| `git diff --check` | Sin observaciones |
| Anchos C11 | 27 pantallas × 7 anchos (189 mediciones): sin desbordamiento, desplazamiento horizontal interno ni controles de menos de 40 px. Se excluye el interior de la grilla AG Grid. |

**Pruebas adaptadas:** playa, tipo y turno dejaron de ser listas. El ayudante `formularios.js` y una línea de C10 eligen ahora el botón; las aserciones no cambian. Las pruebas nuevas están en `interfaz-dom.test.js` y `tarjetas-dom.test.js`.

La comprobación visual usó la aplicación real empaquetada con datos sintéticos, en Edge sin interfaz, sin backend ni base de datos. Los errores de consola de esa ejecución se deben a que, abierta como archivo local, el generador de PNG no puede leer la hoja de estilos. Las acciones de las tarjetas se prueban simulando el ancho angosto en jsdom.

## Capturas

| Apertura | Recarga | Cierre con exceso |
|---|---|---|
| ![Apertura](../design/b11/implementacion/apertura-celular.png) | ![Recarga](../design/b11/implementacion/recarga-celular.png) | ![Exceso](../design/b11/implementacion/cierre-error.png) |

| Errores de apertura | Edición | Nota activa |
|---|---|---|
| ![Errores](../design/b11/implementacion/apertura-errores.png) | ![Edición](../design/b11/implementacion/editar-nota-celular.png) | ![Nota](../design/b11/implementacion/nota-activa-celular.png) |

| Finalizadas | Detalle finalizada | Productos |
|---|---|---|
| ![Finalizadas](../design/b11/implementacion/finalizadas-celular.png) | ![Detalle](../design/b11/implementacion/detalle-finalizada-celular.png) | ![Productos](../design/b11/implementacion/productos-celular.png) |

| Comprobante PNG | Nota activa PNG | Menú |
|---|---|---|
| ![Factura](../design/b11/implementacion/comprobante-factura-320.png) | ![Nota](../design/b11/implementacion/comprobante-nota-activa-1280.png) | ![Menú](../design/b11/implementacion/menu-celular.png) |

El resto (escritorio, 320 px, borrador, error de carga, login, inicio, vendedores, usuarios y supervisor) está en `docs/design/b11/implementacion/`.

## Verificaciones pendientes

- Teléfono real: teclado en pantalla, toque de − y +, barra fija con el teclado abierto y descarga y envío del PNG.
- Recuperación de los cuatro formularios en dispositivo (B07).
- Lector de pantalla, navegación completa por teclado y medición de contraste.
- Evaluación del historial desplegable con operadores (RF-09).
- Recorridos contra la API y MongoDB reales.

## Defectos previos observados, sin corregir

- Alta de vendedor: tras guardar, el formulario queda con el estado desmarcado y un segundo envío se bloquea sin mostrar el motivo.
- `DetalleUsuario` (R10) y `BeachDateFilter` no tienen ruta ni uso y no se rediseñaron.

## Riesgos y próximos pasos

El inicio conserva sus imágenes externas. La entrega a `dev` fue autorizada junto con la aprobación. Sigue la prueba del responsable desde `dev`. B12 no se inició.

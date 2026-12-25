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

## Ajuste de legibilidad (antes de B12)

**25/12/2026.** Rama `fix/mobile-readability` desde `dev` (`cb21758`). **Aprobado por el responsable el 25/12/2026**, con la corrección de la vista previa. La vista previa temporal quedó detenida.

### Objetivo y alcance

El usuario principal lee con dificultad textos pequeños en el celular. Se amplían tamaños, contraste y controles sobre el diseño aprobado, sin cambiar rutas, permisos, contratos de API, reglas comerciales, fórmulas, borradores, envíos inciertos ni backend. Sin dependencias nuevas.

### Cambios

| Elemento | Antes | Ahora |
|---|---|---|
| Título de pantalla | 20 px | 28 px |
| Vendedor | 16 px | 22 px |
| Producto | 15–16 px | 18 px |
| Cantidades | 13–18 px | 22–24 px, negrita |
| Ganancias y totales | 16–20 px | 24–28 px, negrita |
| Texto general / secundario | 16 / 13–14 px | 18 / 16 px |
| Botones | 14 px, 44 px de alto | 18 px, 48–52 px |
| Imagen de producto | 35–50 px | 72 px (56 px bajo 360 px; 60 px en la grilla de escritorio) |

- **Tema** (`theme.js`): escala tipográfica en `rem`, texto secundario y bordes más oscuros, botones, campos, chips y paginación. Diálogos en `index.css`.
- **Tarjetas:** imagen a la izquierda; nombre arriba y, debajo, datos y control. Nombres, botones y acciones pasan de renglón cuando no entran.
- **Apertura:** Tipo y Turno se apilan en celular.
- **Historial de recargas:** en celular cada producto muestra el nombre arriba y las tres cantidades debajo.
- **Texto ampliado:** las tablas de nota activa y factura se reacomodan; con poca altura la acción deja de estar fija; las etiquetas de campos y el título de la barra limitan su crecimiento según el ancho de pantalla.
- **PNG:** mismos datos y 370 px de ancho, con letra mayor y fija, independiente de la ampliación de texto. Seguía sin fotos; ahora tampoco reserva su columna.

### Controles

| Control | Resultado |
|---|---|
| Pruebas cliente | 90/90 |
| Pruebas servidor | No ejecutadas: el backend no cambió |
| Build | Correcto. Mantiene el aviso de tamaño del paquete |
| ESLint `src` | 46 errores, igual que en `dev`; ningún archivo suma errores por regla |
| `git diff --check` | Sin observaciones |
| Anchos C11 | 25 pantallas × (320, 360, 375, 390, 414, 768 y 1280 px, más 320 y 390 px con texto al 150 % y 200 %): 275 mediciones sin desbordamiento, texto recortado, controles de menos de 44 px ni texto de menos de 16 px. Se excluye el interior de AG Grid |
| Recorrido simulado | Ingreso, alta, recarga y cierre sin errores |

La medición usó Edge sin interfaz y la aplicación real con API simulada en el navegador, sin backend ni base de datos. El texto ampliado se simuló cambiando el tamaño de letra raíz.

### Capturas

| Apertura | Recarga | Cierre |
|---|---|---|
| ![Apertura](../design/b11/legibilidad/apertura-390.png) | ![Recarga](../design/b11/legibilidad/recarga-390.png) | ![Cierre](../design/b11/legibilidad/cierre-390.png) |

| Nota activa | Historial | Detalle finalizada |
|---|---|---|
| ![Nota](../design/b11/legibilidad/nota-activa-390.png) | ![Historial](../design/b11/legibilidad/historial-390.png) | ![Detalle](../design/b11/legibilidad/detalle-finalizada-390.png) |

| Factura PNG | Nota activa PNG | 320 px, texto al 200 % |
|---|---|---|
| ![Factura](../design/b11/legibilidad/png-factura-320.png) | ![Nota](../design/b11/legibilidad/png-nota-activa-320.png) | ![Ampliado](../design/b11/legibilidad/recarga-320-texto-200.png) |

### Límites y pendientes

- Entran menos productos por pantalla: hay más desplazamiento vertical.
- Falta probar en el teléfono del usuario, con su ajuste de letra y zoom, incluido el teclado en pantalla y el envío del PNG.
- Siguen abiertas las verificaciones pendientes de B11. El contraste se reforzó, pero no se midió formalmente.
- Próximo paso: integración en `dev` y la validación de B12.

### «No se pudo verificar la sesión» en la vista previa

**Causa:** defecto de la API simulada, no de la aplicación. La vista previa anterior había dejado un token en la misma dirección local. La simulación tomaba el rol de ese token y nunca respondía 401, así que la pantalla quedaba bloqueada. En InPrivate no había token.

**Corrección:** solo en la simulación, fuera del repositorio: un token ajeno, vencido o ilegible recibe 401, como en el servidor. No se borran otros datos del navegador.

**Aplicación real:** el servidor responde 401 a los tokens de V1 (sin `jti`), alterados o vencidos, y el cliente retira la sesión y muestra el login. Ante un 503 o un corte conserva sesión y borradores y permite reintentar. Sin cambios de código.

**Comprobado:** en el navegador con el cliente real y API simulada: token de la vista previa anterior, de V1, vencido, ilegible y cierre pendiente (todos al login), corte y recuperación con borrador, cierre e ingreso con otro rol. Pruebas de sesión, borradores y rutas del cliente: 46/46. Sesiones del servidor, sin base de datos: 11/11. Anchos: 275 mediciones sin hallazgos. La actualización de V1 a V2 contra el servidor y la base reales sigue pendiente para B12.

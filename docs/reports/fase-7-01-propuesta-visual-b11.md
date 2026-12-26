# B11 · Propuesta visual: apertura, recarga y cierre

**24/12/2026.** Rama `feature/ui-redesign` desde `dev` (`f28a208`). **Aprobada el 24/12/2026** con tema azul; la apertura valida al intentar enviar en lugar de deshabilitar el botón. [Implementación](fase-7-02-implementacion-rediseno.md).

## Propuesta

- **Base:** fondo claro, tarjetas con borde fino, sin sombras, fuente del sistema, un solo color de acción.
- **Cantidades:** botones − y + de 44 px y campo numérico. La tarjeta se resalta cuando tiene cantidad.
- **Acción principal:** fija abajo en celular, con un resumen de lo que se va a enviar. En escritorio queda a la izquierda junto a los datos.
- **Opciones cortas:** playa, tipo y turno como botones visibles, sin abrir listas.
- **Borrador:** línea con espacio reservado; el formulario no se desplaza al aparecer.

## Cambios de comportamiento que requieren aprobación

| Propuesta | Hoy |
|---|---|
| Recarga muestra «Entregadas 20 → 30» | Solo la cantidad total |
| Cierre muestra vendidas por producto y en total | No se muestran |
| Cierre marca el exceso y deshabilita el botón | Lo rechaza el servidor al enviar |
| Apertura deshabilita el botón hasta completar lo obligatorio | Muestra errores al enviar |

El historial de recargas sigue desplegable en los detalles de nota. No aparece en recarga ni en cierre (D14) y se prototipará con el detalle.

## Capturas en celular (390 px)

| Apertura | Recarga | Cierre |
|---|---|---|
| ![Apertura](../design/b11/apertura-celular.png) | ![Recarga](../design/b11/recarga-celular.png) | ![Cierre](../design/b11/cierre-celular.png) |

| Apertura vacía | Cierre con exceso | Recarga a 320 px | Color alternativo |
|---|---|---|---|
| ![Vacía](../design/b11/apertura-vacia.png) | ![Exceso](../design/b11/cierre-error.png) | ![320](../design/b11/recarga-320.png) | ![Ciruela](../design/b11/apertura-ciruela.png) |

## Capturas en escritorio (1280 px)

![Apertura](../design/b11/apertura-escritorio.png)

![Recarga](../design/b11/recarga-escritorio.png)

![Cierre](../design/b11/cierre-escritorio.png)

## Verificación y límites

- Sin desbordamiento horizontal ni botones o campos de menos de 44 px de alto en 320, 360, 375, 390, 414, 768 y 1280 px, en estados lleno, vacío y con exceso. Sin errores de consola.
- Capturado en Edge sin interfaz. Sin teléfono real, teclado en pantalla, lector de pantalla ni medición de contraste.
- Los productos, imágenes y vendedores son inventados. No hay conexión a API ni a base de datos.
- A 340 px o menos se ocultan las imágenes para dar lugar al nombre.
- En apertura a 390 px entran dos productos completos antes de desplazar.
- Los avisos de borrador incompatible, otra pestaña y envío sin confirmar no están prototipados.

## Archivos

- `docs/design/b11/`: capturas de los prototipos.
- Los prototipos (`cliente/prototipos/b11/`) se eliminaron al cerrar B11, sin haberse versionado.

## Resultado

Implementado según el [informe de B11](fase-7-02-implementacion-rediseno.md).

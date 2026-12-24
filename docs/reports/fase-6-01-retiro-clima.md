# B09 · Retiro del clima (fase 6b)

**24/12/2026.** Implementado en `refactor/remove-weather` desde `dev` (`b119592`) e integrado en `dev` mediante `merge --no-ff`.

## Objetivo

RF-01 con D07: quitar el clima del esquema, la API, las pantallas y el comprobante. Aceptación: [C09](../testing/estrategia-y-aceptacion.md).

## Cambios

- **Servidor:** se retiró el campo y su valor por defecto de `nota.models.js`; los controladores de escritura, lista finalizada, factura, detalle y supervisor ya no lo leen ni lo devuelven.
- **Cliente:** sin control ni columna en `CrearNota`, `EditarNota`, `NotaActiva`, `DetalleNota`, `Factura` y detalle de supervisor. El alta queda en dos columnas en pantallas medianas y mayores.
- **Contrato:** un `clima` recibido en una solicitud se ignora, sin error.
- **Pruebas:** se quitó de fixtures y expectativas, se ajustaron los índices de los selectores y se agregó la prueba C09 en `cantidades-liquidaciones.test.js`.

## Controles

| Control | Resultado |
|---|---|
| Servidor, `node --test "tests/**/*.test.js"` | 205 de 205 |
| Cliente, `node --test "tests/**/*.test.js"` | 81 de 81 |
| `npm run build` | Correcto, con el aviso de tamaño del paquete |
| ESLint en los seis componentes | Sin errores nuevos (quedan 3 anteriores) |
| `git diff --check` | Sin observaciones |

## Riesgos y compatibilidad

- **Notas ya guardadas:** un documento que conserve `clima` en la base lo sigue incluyendo en las respuestas que serializan el documento completo (por ejemplo, el detalle de nota activa). Ninguna pantalla lo muestra. D07 prevé una base nueva sin ese campo; no se hizo migración.
- **Borradores de B07:** la clave `clima` guardada en el dispositivo se ignora al recuperar.
- **Envío incierto anterior al cambio:** si el servidor ya lo había confirmado y se reintenta desde el formulario nuevo, se avisa que la operación anterior se confirmó y se pide revisar la nota.

## Pendiente

- Revisión visual en navegador y celular (B11).
- Ensayo con MongoDB, pendiente desde B04.

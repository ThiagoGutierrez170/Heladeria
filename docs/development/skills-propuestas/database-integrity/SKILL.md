---
name: database-integrity
description: Evalúa operaciones MongoDB que mueven stock, liquidan notas o afectan la lectura de documentos históricos.
---

# database-integrity

Evalúa operaciones MongoDB que mueven stock, liquidan notas o afectan la lectura de documentos históricos.

## Procedimiento

1. Dibujar el movimiento físico entre depósito y vendedor. Anotar documentos tocados, estado previo, identificadores, recargas y valores de costo, base y venta pertinentes.
2. Para la operación propuesta escribir una conciliación numérica antes/después. Examinar concurrencia, fallo entre escrituras y repetición tras respuesta perdida. La confirmación de topología precede a cualquier garantía transaccional.
3. Para cambios de esquema comprobar lector anterior/nuevo, ref Helado, colección efectiva y ausencia de campos. Una clasificación o precio desconocidos requieren resolución explícita. Preparar corte, restauración aislada y conciliación antes de proponer una migración.

## Criterio de finalización

Ficha con invariantes, ejemplo, discrepancias, medida de recuperación y evidencia pendiente. Una migración solo puede pasar a ejecución tras revisión separada de permisos, respaldo, ensayo y reversión.

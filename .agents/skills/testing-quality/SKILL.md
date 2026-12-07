---
name: testing-quality
description: Diseña o evalúa pruebas de caracterización y regresión en los flujos de inventario, notas, permisos e interfaz.
---

# testing-quality

Diseña o evalúa pruebas de caracterización y regresión en los flujos de inventario, notas, permisos e interfaz.

## Procedimiento

1. Identificar el contrato y el riesgo concreto en la matriz de testing. Escribir estado inicial, operación, resultado observable y evidencia requerida. Distinguir comportamiento observado de corrección propuesta.
2. Elegir el nivel mínimo que reproduzca el efecto. Para escrituras acopladas incluir saldo de depósito y estado de nota tras fallo parcial, repetición y dos solicitudes simultáneas.
3. Usar documentos sintéticos con y sin campos recientes. Comparar detalle general, supervisor y comprobante con los importes esperados por rol. La prueba HTTP debe recorrer el router real cuando se evalúan sus políticas.

## Criterio de finalización

Matriz caso/esperado/observado/resultado. Identificar comando, paquete y ambiente solo para controles ejecutados. Explicar bloqueos, discrepancias y criterio para volver a evaluar.

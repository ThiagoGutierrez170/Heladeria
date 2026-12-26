---
name: database-integrity
description: Revisa escrituras de notas, liquidaciones y compatibilidad de esquemas MongoDB.
---

# database-integrity

1. Conciliar cantidades e importes de costo, base y venta. Incluir el deposito mientras participe en la operacion. Examinar concurrencia, fallos parciales, idempotencia y reintentos. Verificar topologia antes de afirmar garantias transaccionales.
2. Contrastar lectores, referencias, campos ausentes e identificadores. Diferenciar compatibilidad dentro de cada version de la compatibilidad entre v1 y v2. No preservar dependencias heredadas cuya retirada este aprobada.
3. Para cambios de datos, definir respaldo, ensayo aislado, corte, conciliacion y reversion. Cerrar con invariantes, diferencias observadas y evidencia pendiente.

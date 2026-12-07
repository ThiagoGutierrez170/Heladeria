---
name: mern-development
description: Implementa cambios MERN autorizados que atraviesan una pantalla, un contrato Express o un modelo Mongoose de Heladeria.
---

# mern-development

Implementa cambios MERN autorizados que atraviesan una pantalla, un contrato Express o un modelo Mongoose de Heladeria.

## Procedimiento

1. Partir del caso aceptado y recorrer App.jsx, la pantalla, la instancia Axios, el router montado y el controlador. Anotar método, URL, claves, estados y consumidores por rol.
2. Ajustar solo la parte del recorrido necesaria. En el servidor consumir la entrada validada y proyectar los campos de respuesta. Conservar las claves que lee el cliente durante la transición.
3. Para notas y productos, contrastar referencias helado_id, variantes anteriores del documento y efectos sobre depósito y comprobante. Si cambia una regla de liquidación sin acuerdo, elevarla al responsable.

## Criterio de finalización

Diff acotado, contrato antes/después y evidencia para una entrada válida, una inválida y un consumidor anterior cuando corresponda. Identificar los controles pendientes.

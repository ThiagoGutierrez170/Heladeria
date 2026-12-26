---
name: security-review
description: Revisa defensivamente sesión, autorización por operación y exposición de datos en cambios de la API o la SPA de Heladeria.
---

# security-review

Revisa defensivamente sesión, autorización por operación y exposición de datos en cambios de la API o la SPA de Heladeria.

## Procedimiento

1. Trazar desde el montaje en server.js hasta el handler. Anotar actor, operación, objeto, ámbito de playa y campos consultables según la matriz aprobada. Registrar los permisos sin definición.
2. Revisar origen y vigencia del rol, expiración, cierre de sesión y tratamiento de fallos de red. Si se proponen cookies, documentar orígenes, CSRF y transición del transporte actual.
3. Comprobar proyecciones positivas en alta, detalle, edición y lista de usuarios, además de las vistas financieras. Revisar que logs y errores excluyan material de autenticación. Usar casos sintéticos en el entorno autorizado.

## Criterio de finalización

Tabla operación/control/evidencia con casos de sesión ausente, vencida, actor permitido y actor fuera de ámbito. Cada exposición tiene ubicación, efecto, medida defensiva y estado de verificación.

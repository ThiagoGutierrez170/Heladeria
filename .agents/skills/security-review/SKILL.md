---
name: security-review
description: Revisa sesiones, autorizacion por operacion y exposicion de datos en API y SPA.
---

# security-review

1. Desde el montaje hasta el handler, contrastar actor, objeto, playa y campos con la matriz aprobada. Verificar origen del rol, expiracion, cierre de sesion y fallos de red. Si cambia el transporte a cookies, evaluar origenes, CSRF y transicion.
2. Revisar proyecciones de usuarios y vistas financieras, logs y errores. Cubrir sesion ausente o vencida, actor permitido y actor fuera de ambito.
3. Cerrar con evidencia por operacion, ubicacion, severidad, impacto y correccion propuesta de cada hallazgo.

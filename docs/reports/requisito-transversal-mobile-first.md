# Requisito transversal Mobile First

7 de diciembre de 2026 · Registro documental en `fix/environment-isolation` · Revisión de referencia `9fafa67`

El responsable del producto confirma Mobile First como enfoque obligatorio para el frontend de Heladeria. Estima que aproximadamente el 99 % del uso se realiza desde dispositivos móviles. La prioridad es que las operaciones frecuentes se completen con facilidad y rapidez en celular y sigan siendo accesibles en tablets y computadoras.

| Documentos actualizados | Resultado |
|---|---|
| [Plan maestro](../roadmap/plan-maestro-modernizacion-heladeria.md), [backlog](../roadmap/backlog-tecnico.md) y [registro de decisiones](../roadmap/decisiones-pendientes.md) | RF-05 incorpora el requisito confirmado. B07 lo considera al refactorizar pantallas y B11 lo implementará integralmente en la Fase 7. D10 conserva las decisiones sobre recorridos e identidad visual. |
| [Arquitectura objetivo](../architecture/arquitectura-objetivo.md) y [estándares](../development/estandares.md) | Priorizar controles táctiles, formularios con etiquetas visibles y navegación accesible. Adaptar tablas cuando corresponda, conservar las acciones de cada rol y evitar desbordamientos horizontales innecesarios. |
| [Estrategia de pruebas, C11](../testing/estrategia-y-aceptacion.md#aceptación-mobile-first-de-c11) | Aceptación en 320, 360, 375, 390, 414, 768 y 1280 px CSS. Incluye legibilidad, foco, operación táctil, tiempo hasta poder operar con conexión limitada y evidencia por ancho, rol y recorrido. |

**Verificación y seguimiento.** Se revisaron el diff documental, la correspondencia entre RF-05, B07, B11 y C11 y los siete anchos solicitados. `git diff --check` pasó para los seis documentos actualizados. La usabilidad en dispositivos y el rendimiento en red limitada quedan pendientes de evaluación sobre los recorridos afectados durante las refactorizaciones y sobre la interfaz completa en la Fase 7.

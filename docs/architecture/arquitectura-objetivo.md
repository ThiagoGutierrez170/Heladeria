# Arquitectura objetivo propuesta

**Estado: pendiente de revisión y aprobación.** Mantener los paquetes `cliente/` y `server/`, la SPA React, la API Express y los modelos Mongoose. Las fronteras siguientes permiten cambiar una operación por vez y conservar sus consumidores. El primer candidato es una lectura de nota activa, antes de extraer servicios que coordinan inventario.

```mermaid
flowchart LR
  P[Página React] --> H[Servicio HTTP de notas]
  H --> A[Instancia Axios]
  A --> R[Router Express]
  R --> M[Sesión, permisos y validación]
  M --> C[Controlador]
  C --> N[Operación de nota e inventario]
  N --> DB[(Modelos Nota y Helado)]
  C --> V[Respuesta por rol]
  V --> P
```

### Contratos entre responsabilidades

- **Presentación.** La página coordina carga, navegación, envío y estados. Los componentes compartidos resuelven presentación y accesibilidad. El servicio HTTP conoce método, ruta y forma de respuesta. El contexto de sesión, si se aprueba, expresa identidad, expiración y estado de carga.
- **Mobile First.** El requisito confirmado guía la composición de las pantallas desde el ancho de un celular. Al refactorizar, mantener una sola lógica de formulario, permisos y acciones para las vistas de celular, tablet y computadora. Un listado puede mostrar tarjetas o filas compactas con los mismos datos y acciones autorizados. Ampliar la presentación cuando haya espacio y evitar descargar datos duplicados al cambiar de vista. La Fase 7 aplica este diseño al conjunto de la interfaz.
- **Frontera HTTP.** El router declara la política de sesión y rol. El servidor comprueba el ámbito sobre el registro antes de exponerlo o modificarlo, valida parámetros, filtros y cuerpo, y pasa los valores validados al controlador. La respuesta usa una lista explícita de campos por finalidad. Un traductor de errores conserva las claves que requieren los clientes vigentes.
- **Negocio y datos.** Un servicio de notas coordina cambios que afectan nota y stock. El controlador conserva el contrato HTTP. Las lecturas sencillas pueden acudir al modelo directamente. La estrategia de consistencia depende de topología, fallos ensayados y reglas de negocio. Los tres importes se mantienen diferenciados.
- **Composición.** Una factoría de aplicación monta rutas y middlewares sin red ni inicialización de cuentas. Un punto de arranque valida configuración, conecta y abre el puerto. Mantener `server.js` y los scripts actuales como entradas compatibles durante la extracción.

### Organización propuesta y mapa de transición

Las rutas de destino son ejemplos para revisión. Crear cada carpeta al mover su primera responsabilidad. Conservar los imports públicos o delegar desde el archivo anterior mientras haya consumidores.

| Origen actual | Destino relativo al paquete | Primera unidad y condición de traslado |
|---|---|---|
| `server/server.js` y `server/config/` | `src/app.js`, `src/start.js`, `src/config/` | Separar composición y arranque cuando la caracterización requiera importar Express sin efectos. Coordinar cualquier intervención futura sobre la configuración local del desarrollador. |
| `server/src/routes/`, `controllers/`, `models/` bajo `server/src/` | `src/modules/{auth,usuarios,vendedores,productos,notas}/` | Por operación, reunir router, controlador y modelo de su dominio. Extraer servicio en notas al compartir reglas o coordinar escrituras. Mantener `ref: 'Helado'` y el registro del modelo en un lugar único. |
| `server/config/jwt.config.js` y controles dispersos | `src/middlewares/` | Reunir autenticación, autorización y manejo de errores según el contrato de sesión aprobado. |
| `cliente/src/App.jsx`, `main.jsx` y navegación en `components/utils/` | `src/app/` y `src/components/layout/` | Migrar una familia de rutas conservando las URL, el acceso directo y la vuelta al listado. |
| `cliente/src/components/{Helados,Notas,Usuarios,Vendedores,Auth,Home}/` | `src/pages/<dominio>/` y `src/components/` | Separar pantallas y piezas reutilizadas. Mantener vistas general y supervisor y la descarga PNG. |
| `cliente/src/utils/api.js` y peticiones en pantallas | `src/api/client.js` y `src/api/<dominio>.js` | Delegar una lectura en la instancia existente, conservar `baseURL` y traducción de errores durante el cambio. |
| Formularios, sesión y estilos de pantalla | `src/hooks/`, `src/context/`, `src/schemas/`, `src/styles/` | Extraer al demostrarse reutilización o una regla transversal. Aprovechar MUI y el stack existente. |
| Casos de caracterización futuros | `server/tests/` y `cliente/tests/` | Agrupar por contrato o recorrido. Elegir herramienta al diseñar la primera prueba autorizada. |

### Límites para aprobar el diseño

Conservar rutas `/api/helado`, `/api/nota`, `/api/vendedor`, `/api/usuario` y `/api/sesiones`, métodos y contratos históricos hasta acordar su transición. La generalización visible a «productos» puede convivir con el nombre interno `Helado`. Una nueva dependencia, un cambio de framework o una separación en servicios desplegables requeriría un problema demostrado, coste de operación, alternativa con el stack actual y plan de reversión. Esta propuesta usa las dependencias existentes.

Antes del primer traslado, comparar la lectura real `GET /api/nota/activas/:id` y su pantalla con una nota antigua y otra nueva sintéticas bajo la política aprobada. Registrar las diferencias permitidas y poder retirar la extracción sin tocar datos. [Ruta actual](../../server/src/routes/nota.routes.js) · [Modelo](../../server/src/models/nota.models.js) · [Secuencia de refactorización](../roadmap/refactorizacion-incremental.md) · [Decisiones abiertas](../roadmap/decisiones-pendientes.md)

# Arquitectura objetivo propuesta

**Estado: pendiente de revisión y aprobación.** Mantener los paquetes `cliente/` y `server/`, la SPA React, la API Express y los modelos Mongoose. Las fronteras siguientes permiten cambiar una operación por vez y conservar sus consumidores. El primer candidato es una lectura de nota activa, antes de extraer reglas de cantidades y liquidación de notas.

```mermaid
flowchart LR
  P[Página React] --> H[Servicio HTTP de notas]
  P <--> B[Borrador local por cuenta y operación]
  H --> A[Instancia Axios]
  A --> R[Router Express]
  R --> M[Sesión, permisos y validación]
  M --> C[Controlador]
  C --> N[Operación de nota y liquidación]
  N --> DB[(Modelos Nota y Helado)]
  C --> V[Respuesta por rol]
  V --> P
```

### Contratos entre responsabilidades

- **Presentación.** La página coordina carga, navegación, envío y estados. Los componentes compartidos resuelven presentación y accesibilidad. El servicio HTTP conoce método, ruta y forma de respuesta. El contexto de sesión, si se aprueba, expresa identidad, expiración y estado de carga.
- **Mobile First.** El requisito confirmado guía la composición de las pantallas desde el ancho de un celular. Al refactorizar, mantener una sola lógica de formulario, permisos y acciones para las vistas de celular, tablet y computadora. Un listado puede mostrar tarjetas o filas compactas con los mismos datos y acciones autorizados. Ampliar la presentación cuando haya espacio y evitar descargar datos duplicados al cambiar de vista. La Fase 7 aplica este diseño al conjunto de la interfaz.
- **Borradores (diseño propuesto).** Guardar solo campos editables, titular autenticado, operación y nota o ID local de creación, revisión de partida y estado del envío. Tras reautenticar, comprobar titular, permisos y versión antes de recuperar. Confirmar una sola vez con identidad de operación reconocida por la API. Durante la edición el borrador permanece en el dispositivo. El medio se decidirá en D12. [Opciones y contrato](../reports/revision-requisitos-stock-y-borradores.md)
- **Frontera HTTP.** El router declara la política de sesión y rol. El servidor comprueba el ámbito sobre el registro antes de exponerlo o modificarlo, valida parámetros, filtros y cuerpo, y pasa los valores validados al controlador. La respuesta usa una lista explícita de campos por finalidad. Un traductor de errores conserva las claves que requieren los clientes vigentes.
- **Negocio y datos.** La nota registra inicial, recargas, devolución y vendidas por producto. Al confirmar, validar estado y cantidades y persistir una liquidación coherente con costo, base y venta diferenciados. Las escrituras de notas prescinden del saldo del producto. La nueva base admite modelos propios de producto con categoría y nota con turno, sin clima. Las referencias y el historial se conservan dentro de v2.
- **Composición.** Una factoría de aplicación monta rutas y middlewares sin red ni inicialización de cuentas. Un punto de arranque valida configuración, conecta y abre el puerto. Mantener `server.js` y los scripts actuales como entradas compatibles durante la extracción.

### Organización propuesta y mapa de transición

Las rutas de destino son ejemplos para revisión. Crear cada carpeta al mover su primera responsabilidad. Conservar los imports públicos o delegar desde el archivo anterior mientras haya consumidores.

| Origen actual | Destino relativo al paquete | Primera unidad y condición de traslado |
|---|---|---|
| `server/server.js` y `server/config/` | `src/app.js`, `src/start.js`, `src/config/` | Separar composición y arranque cuando la caracterización requiera importar Express sin efectos. Coordinar cualquier intervención futura sobre la configuración local del desarrollador. |
| `server/src/routes/`, `controllers/`, `models/` bajo `server/src/` | `src/modules/{auth,usuarios,vendedores,productos,notas}/` | Por operación, reunir router, controlador y modelo de su dominio. Extraer servicio en notas al compartir reglas o coordinar escrituras. Mantener `ref: 'Helado'` durante la extracción actual. En v2, probar la resolución de cada referencia con el modelo y colección elegidos. |
| `server/config/jwt.config.js` y controles dispersos | `src/middlewares/` | Reunir autenticación, autorización y manejo de errores según el contrato de sesión aprobado. |
| `cliente/src/App.jsx`, `main.jsx` y navegación en `components/utils/` | `src/app/` y `src/components/layout/` | Migrar una familia de rutas conservando las URL, el acceso directo y la vuelta al listado. |
| `cliente/src/components/{Helados,Notas,Usuarios,Vendedores,Auth,Home}/` | `src/pages/<dominio>/` y `src/components/` | Separar pantallas y piezas reutilizadas. Mantener vistas general y supervisor y la descarga PNG. |
| `cliente/src/utils/api.js` y peticiones en pantallas | `src/api/client.js` y `src/api/<dominio>.js` | Delegar una lectura en la instancia existente, conservar `baseURL` y traducción de errores durante el cambio. |
| Formularios, sesión y estilos de pantalla | `src/hooks/`, `src/context/`, `src/schemas/`, `src/styles/` | Extraer al demostrarse reutilización o una regla transversal. Aprovechar MUI y el stack existente. |
| Casos de caracterización futuros | `server/tests/` y `cliente/tests/` | Agrupar por contrato o recorrido. Elegir herramienta al diseñar la primera prueba autorizada. |

### Límites para aprobar el diseño

**RF-09 · propuesta para B04/B06.** Hoy cada renglón contiene un arreglo numérico `recargas`. Conserva cantidades por producto pero carece de identidad, instante y agrupación entre productos. T12 verificó que una incorporación durante la recarga puede quedar como `cantidad_inicial`. Es imposible reconstruir con certeza cuándo llegó ese producto a partir de ese campo. [RecargarCatalogo](../../server/src/controllers/notas.controller.js#L93) · [Evidencia T12](../reports/fase-2a-03-caracterizacion-cantidades-y-liquidaciones.md)

Para v2 se propone registrar la entrega inicial por separado y, por operación confirmada, un identificador único, instante y líneas con referencia de producto y cantidad adicional. Un producto nuevo tendría cero en la apertura y su primera entrega en la operación correspondiente. Los acumulados y la liquidación deben conciliar con ambas fuentes una sola vez. El identificador debe sobrevivir a un reintento desde un borrador y ser distinto en una entrega intencional nueva. El registro vive dentro de la nueva base y prescinde del stock general.

Evaluar un arreglo de operaciones dentro de la nota (confirmación de un documento, crecimiento por recarga) frente a registros separados (consulta paginable, coordinación con cantidades, versión y cierre). D09/D14 resolverán persistencia, orden y tratamiento de correcciones. B07/B11 evaluarán la sección cronológica desplegable y el resumen en los detalles. Las pantallas operativas solo precisan acumulados. La factura queda fuera de la propuesta. [Decisiones abiertas](../roadmap/decisiones-pendientes.md)

Conservar rutas `/api/helado`, `/api/nota`, `/api/vendedor`, `/api/usuario` y `/api/sesiones`, métodos y contratos de catálogo y notas durante su transición. RF-06 retira `PUT /api/helado/recargar/:id` y sus consumidores al habilitar v2. La generalización visible a «productos» puede convivir con el nombre interno `Helado`. Una nueva dependencia, un cambio de framework o una separación en servicios desplegables requeriría un problema demostrado, coste de operación, alternativa con el stack actual y plan de reversión. Esta propuesta usa las dependencias existentes.

Antes del primer traslado, comparar la lectura real `GET /api/nota/activas/:id` y su pantalla con una nota antigua y otra nueva sintéticas bajo la política aprobada. Registrar las diferencias permitidas y poder retirar la extracción sin tocar datos. [Ruta actual](../../server/src/routes/nota.routes.js) · [Modelo](../../server/src/models/nota.models.js) · [Secuencia de refactorización](../roadmap/refactorizacion-incremental.md) · [Decisiones abiertas](../roadmap/decisiones-pendientes.md)

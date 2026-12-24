# Arquitectura objetivo propuesta

**Estado: aprobada el 24/12/2026 como destino de la fase 4. Cada incremento requiere su propia autorización.** Mantener los paquetes `cliente/` y `server/`, la SPA React, la API Express y los modelos Mongoose. Las fronteras siguientes permiten cambiar una operación por vez y conservar sus consumidores. El primer candidato es una lectura de nota activa, antes de extraer reglas de cantidades y liquidación de notas.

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
- **Borradores (implementado en B07).** Ver el contrato de recuperación vigente, más abajo.
- **Frontera HTTP.** El router declara la política de sesión y rol. El servidor comprueba el ámbito sobre el registro antes de exponerlo o modificarlo, valida parámetros, filtros y cuerpo, y pasa los valores validados al controlador. La respuesta usa una lista explícita de campos por finalidad. Un traductor de errores conserva las claves que requieren los clientes vigentes.
- **Negocio y datos.** La nota registra inicial, recargas, devolución y vendidas por producto. Al confirmar, validar estado y cantidades y persistir una liquidación coherente con costo, base y venta diferenciados. Las escrituras de notas prescinden del saldo del producto. La nueva base admite modelos propios de producto con categoría y nota con turno, sin clima. Las referencias y el historial se conservan dentro de v2.
- **Composición.** Una factoría de aplicación monta rutas y middlewares sin red ni inicialización de cuentas. Un punto de arranque valida configuración, conecta y abre el puerto. Mantener `server.js` y los scripts actuales como entradas compatibles durante la extracción.

### Contrato de recuperación vigente (B07)

| Tema | Regla |
|---|---|
| Medio y ámbito | `localStorage`. Una clave por usuario, operación (crear, editar, recargar, cerrar) y nota. Solo campos editables, revisión de partida y fecha; nunca el token. |
| Guardado | En cada cambio respecto de lo cargado. Volver al valor cargado elimina el borrador. No envía nada. |
| Recuperación | Automática tras cargar el servidor, solo para el titular y con la misma revisión. Nota modificada, finalizada o eliminada: se avisa, no se aplica y se bloquea el envío hasta descartar. |
| Caducidad | 7 días desde la última modificación; se depura al abrir un formulario. Exceptúa envíos sin resolver. |
| Fin | Confirmación o descarte explícito. «Cancelar» y los errores lo conservan. |
| Envío incierto | Clave y cuerpo guardados aparte. Al reabrir solo se consulta la confirmación. No hay reenvío automático; el reintento reutiliza la clave y un alta sin confirmación exige que el operador la verifique. |
| Pestañas | Un sello por escritura. Ante un cambio ajeno se deja de guardar y enviar hasta que el operador elija. |
| Sin almacenamiento | Aviso visible; lo escrito permanece mientras siga la pantalla. |

Código: [`useBorrador`](../../cliente/src/hooks/useBorrador.jsx) · [almacén](../../cliente/src/utils/borradores.js) · [`useOperacionNota`](../../cliente/src/utils/useOperacionNota.js) · [lecturas](../../cliente/src/api/notas.js).

### Organización propuesta y mapa de transición

Las rutas de destino son ejemplos para revisión. Crear cada carpeta al mover su primera responsabilidad. Conservar los imports públicos o delegar desde el archivo anterior mientras haya consumidores.

| Origen actual | Destino relativo al paquete | Primera unidad y condición de traslado |
|---|---|---|
| `server/server.js` y `server/config/` | `src/app.js`, `src/start.js` | **Hecho en B06.** `app.js` compone Express sin efectos y `start.js` arranca. `server.js` y los scripts siguen siendo la entrada. `server/config/` se conserva para no mover la configuración de ambientes. |
| Antiguas `routes/`, `controllers/` y `models/` bajo `server/src/` | `src/modules/{auth,usuarios,vendedores,productos,notas}/` | **Hecho en B06.** Cada dominio reúne router, controladores y modelo. Notas separa reglas, operación confirmada y controladores por caso de uso. Se conservan `ref: 'Helado'` y los nombres de modelo. |
| Antiguos autenticación, roles y límite de login | `src/middlewares/` | **Hecho en B06.** Sin manejador global de errores: cada operación conserva sus respuestas. |
| `cliente/src/App.jsx`, `main.jsx` y navegación en `components/utils/` | `src/app/` y `src/components/layout/` | Migrar una familia de rutas conservando las URL, el acceso directo y la vuelta al listado. |
| `cliente/src/components/{Helados,Notas,Usuarios,Vendedores,Auth,Home}/` | `src/pages/<dominio>/` y `src/components/` | Separar pantallas y piezas reutilizadas. Mantener vistas general y supervisor y la descarga PNG. |
| `cliente/src/utils/api.js` y peticiones en pantallas | `src/api/client.js` y `src/api/<dominio>.js` | **Parcial en B07:** `src/api/notas.js` reúne las lecturas de los cuatro formularios sobre la instancia existente, que no se movió. |
| Formularios, sesión y estilos de pantalla | `src/hooks/`, `src/context/`, `src/schemas/`, `src/styles/` | **Parcial en B07:** `src/hooks/useBorrador.jsx`. El resto se extrae al demostrarse reutilización. |
| Casos de caracterización futuros | `server/tests/` y `cliente/tests/` | Agrupar por contrato o recorrido. Elegir herramienta al diseñar la primera prueba autorizada. |

### Límites para aprobar el diseño

**RF-09 · implementado en B04.** Cada recarga confirmada se guarda dentro de la nota con identidad, fecha de servidor y líneas por producto (D09/D14). La extracción de B06 conserva ese contrato y la agrupación. La factura queda fuera del historial. [Contratos](../reports/fase-3-02-contratos-y-decisiones-comerciales.md)

Conservar rutas `/api/helado`, `/api/nota`, `/api/vendedor`, `/api/usuario` y `/api/sesiones`, métodos y contratos de catálogo y notas durante su transición. RF-06 retira `PUT /api/helado/recargar/:id` y sus consumidores al habilitar v2. La generalización visible a «productos» puede convivir con el nombre interno `Helado`. Una nueva dependencia, un cambio de framework o una separación en servicios desplegables requeriría un problema demostrado, coste de operación, alternativa con el stack actual y plan de reversión. Esta propuesta usa las dependencias existentes.

Antes de cada traslado, fijar el contrato de la operación con datos sintéticos de v2, comparar la salida antes y después y poder retirar la extracción sin tocar datos. No se compara con notas de la versión anterior. El primer traslado, `GET /api/nota/activas/:id`, consta en el [informe 4.1](../reports/fase-4-01-extraccion-lectura-nota-activa.md). La fase 4 se completó según el [informe de cierre](../reports/fase-4-02-cierre-backend-modular.md). [Rutas de notas](../../server/src/modules/notas/nota.routes.js) · [Modelo](../../server/src/modules/notas/nota.models.js) · [Secuencia de refactorización](../roadmap/refactorizacion-incremental.md) · [Decisiones abiertas](../roadmap/decisiones-pendientes.md)

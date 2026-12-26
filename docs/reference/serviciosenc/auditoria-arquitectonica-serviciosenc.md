# Auditoría arquitectónica de ServiciosEnc

**Fecha de elaboración:** 7 de diciembre de 2026 (America/Asuncion)  
**Rama:** `main` · **Commit:** `4d659ccdad553e40bb71228a15bb83fe09e469eb`  
**Modalidad:** análisis estático del árbol de trabajo. **Destino:** modernización incremental de un sistema MERN en producción.

## 1. Resumen ejecutivo

ServiciosEnc es una SPA React y una API Express desplegables por separado. La frontera más fácil de trasladar a otro sistema es la que conecta un formulario, un servicio HTTP del cliente, una ruta con controles explícitos y un controlador que opera sobre modelos Mongoose. Hay 43 operaciones de API en siete routers. En el detalle de un servicio se comprueba en el servidor la relación entre la identidad autenticada y el registro pedido. Ese control de propiedad merece conservarse junto con la comprobación de rol. Véanse [client/src/utils/Services/servicios.service.js:10](../../client/src/utils/Services/servicios.service.js#L10) y [server/src/controllers/servicios.controller.js:332](../../server/src/controllers/servicios.controller.js#L332).

La prioridad para Heladeria es **demostrar el aislamiento de datos antes de reutilizar el arranque**. El proxy de Vite facilita desarrollar con la misma ruta lógica que en producción. Cambiar `NODE_ENV` modifica DNS y cookies, pero la conexión lee una única variable y fuerza un nombre de base. Un entorno de ensayo con acceso al clúster productivo podría escribir datos o crear un administrador en él. Véanse [server/server.js:22](../../server/server.js#L22), [server/config/Db.config.js:7](../../server/config/Db.config.js#L7) y [server/config/initAdmin.config.js:17](../../server/config/initAdmin.config.js#L17).

Tres correcciones deben preceder a cualquier traslado del subsistema de identidad o auditoría. El generador de códigos de verificación y recuperación escribe el código en consola. La autorización administrativa usa un rol firmado que puede quedar desactualizado. El proceso automático de sanción guarda cambios y después invoca una función que no importó. El efecto externo real, el acceso a logs y el estado de las bases desplegadas quedan pendientes de comprobación operativa. Véanse [server/src/utils/verificacionCode.js:12](../../server/src/utils/verificacionCode.js#L12), [server/src/middlewares/auth.middleware.js:74](../../server/src/middlewares/auth.middleware.js#L74) y [server/src/utils/reportesLogic.js:132](../../server/src/utils/reportesLogic.js#L132).

El repositorio aporta bloqueos de versiones, validaciones y una guía manual. Faltan un contrato de API ejecutable, pruebas versionadas, políticas uniformes de error y evidencia de despliegue reproducible. Para un sistema con historial, conviene comenzar con una operación de lectura y pruebas de caracterización, después incorporar permisos y validación a una escritura. Cambiar autenticación, modelo de datos y despliegue al mismo tiempo dificultaría atribuir y revertir una regresión.

## 2. Alcance y metodología

El alcance comprende el repositorio accesible de ServiciosEnc. Al inicio, `git status --short --untracked-files=all` no informó entradas de cambio. Git sí informó acceso denegado al directorio protegido `.env/`. La rama y el hash se obtuvieron con Git. Se inventariaron 114 archivos versionados previos al informe, con 71 en el cliente, 42 en el servidor y el README en la raíz. Se examinaron 55 JS, 42 JSX, ambos manifiestos y lockfiles, configuración, HTML, CSS y documentación. De los seis recursos gráficos se inventariaron solo los nombres.

Se siguieron las importaciones desde cada punto de entrada, los siete montajes Express, los middlewares por operación, los accesos a modelos y las llamadas HTTP del cliente. Se contrastaron nombres de variables, predeterminados, scripts y dependencias con README y lockfiles. Las referencias indican ruta desde la raíz y línea en el commit identificado. En las tablas de inventario, una carpeta agrupa sus archivos inmediatos. Las ausencias se refieren a material versionado en este árbol.

- **Hecho estático** significa que una declaración, llamada o diferencia se puede localizar en el código. Una secuencia de escrituras puede comprobarse sin saber si falló alguna vez.
- **Inferencia condicionada** identifica la condición necesaria para un efecto, como credenciales compartidas, concurrencia o política de cookies del navegador.
- **Recomendación** designa un cambio propuesto. Las medidas para Heladeria son decisiones de diseño que su equipo deberá contrastar con sus clientes e históricos. No se examinó ese repositorio.

## 3. Inventario tecnológico

Hay dos proyectos npm independientes, ambos con módulos ES. El servidor declara versión 1.0.0 y el cliente privado 0.0.0. No hay manifiesto raíz de workspaces. Cada lockfile es de formato 3 y fija versiones del árbol de su paquete. Se contaron 243 entradas de paquetes en el lock del cliente y 371 en el del servidor, excluida la entrada raíz. Incluyen nodos transitivos y opcionales. La tabla distingue grupo declarado y resolución directa, sin inferir instalación efectiva.

El README pide Node 20.19.0 o superior. El Vite fijado declara la expresión `^20.19.0 || >=22.12.0`, que excluye, por ejemplo, Node 22.0. Express fijado declara Node ≥18. No hay `engines` propio ni versión de npm fijada en los manifiestos. Las versiones del motor MongoDB, de la plataforma Node en Railway y de los servicios remotos no se deducen de la versión de sus clientes. Véanse [README.md:92](../../README.md#L92), [client/package-lock.json:3336](../../client/package-lock.json#L3336) y [server/package-lock.json:1398](../../server/package-lock.json#L1398).

### Cliente

| Paquete | Grupo npm | Declarada | Resuelta | Entrada del lock |
|---|---|---|---|---|
| `@hookform/resolvers` | Principal | `^5.2.2` | 5.2.2 | [client/package-lock.json:610](../../client/package-lock.json#L610) |
| `@tailwindcss/vite` | Principal | `^4.1.18` | 4.1.18 | [client/package-lock.json:1498](../../client/package-lock.json#L1498) |
| `axios` | Principal | `^1.13.2` | 1.13.2 | [client/package-lock.json:1631](../../client/package-lock.json#L1631) |
| `leaflet` | Principal | `^1.9.4` | 1.9.4 | [client/package-lock.json:2518](../../client/package-lock.json#L2518) |
| `lucide-react` | Principal | `^0.562.0` | 0.562.0 | [client/package-lock.json:2810](../../client/package-lock.json#L2810) |
| `react` | Principal | `^19.2.1` | 19.2.1 | [client/package-lock.json:3058](../../client/package-lock.json#L3058) |
| `react-dom` | Principal | `^19.2.1` | 19.2.1 | [client/package-lock.json:3067](../../client/package-lock.json#L3067) |
| `react-hook-form` | Principal | `^7.71.1` | 7.71.1 | [client/package-lock.json:3079](../../client/package-lock.json#L3079) |
| `react-leaflet` | Principal | `^5.0.0` | 5.0.0 | [client/package-lock.json:3095](../../client/package-lock.json#L3095) |
| `react-router-dom` | Principal | `^7.12.0` | 7.12.0 | [client/package-lock.json:3131](../../client/package-lock.json#L3131) |
| `sweetalert2` | Principal | `^11.26.17` | 11.26.17 | [client/package-lock.json:3268](../../client/package-lock.json#L3268) |
| `tailwindcss` | Principal | `^4.1.18` | 4.1.18 | [client/package-lock.json:3278](../../client/package-lock.json#L3278) |
| `zod` | Principal | `^4.3.5` | 4.3.5 | [client/package-lock.json:3449](../../client/package-lock.json#L3449) |
| `@eslint/js` | Desarrollo | `^9.36.0` | 9.38.0 | [client/package-lock.json:573](../../client/package-lock.json#L573) |
| `@types/react` | Desarrollo | `^19.1.16` | 19.2.2 | [client/package-lock.json:1525](../../client/package-lock.json#L1525) |
| `@types/react-dom` | Desarrollo | `^19.1.9` | 19.2.2 | [client/package-lock.json:1535](../../client/package-lock.json#L1535) |
| `@vitejs/plugin-react-swc` | Desarrollo | `^4.1.0` | 4.1.0 | [client/package-lock.json:1545](../../client/package-lock.json#L1545) |
| `eslint` | Desarrollo | `^9.36.0` | 9.38.0 | [client/package-lock.json:1943](../../client/package-lock.json#L1943) |
| `eslint-plugin-react-hooks` | Desarrollo | `^5.2.0` | 5.2.0 | [client/package-lock.json:2003](../../client/package-lock.json#L2003) |
| `eslint-plugin-react-refresh` | Desarrollo | `^0.4.22` | 0.4.24 | [client/package-lock.json:2016](../../client/package-lock.json#L2016) |
| `globals` | Desarrollo | `^16.4.0` | 16.4.0 | [client/package-lock.json:2318](../../client/package-lock.json#L2318) |
| `vite` | Desarrollo | `^7.1.7` | 7.1.11 | [client/package-lock.json:3336](../../client/package-lock.json#L3336) |

### Servidor

| Paquete | Grupo npm | Declarada | Resuelta | Entrada del lock |
|---|---|---|---|---|
| `@getbrevo/brevo` | Principal | `^3.0.1` | 3.0.1 | [server/package-lock.json:141](../../server/package-lock.json#L141) |
| `bcrypt` | Principal | `^6.0.0` | 6.0.0 | [server/package-lock.json:475](../../server/package-lock.json#L475) |
| `bcryptjs` | Principal | `^3.0.2` | 3.0.2 | [server/package-lock.json:489](../../server/package-lock.json#L489) |
| `cloudinary` | Principal | `^2.9.0` | 2.9.0 | [server/package-lock.json:815](../../server/package-lock.json#L815) |
| `cookie-parser` | Principal | `^1.4.7` | 1.4.7 | [server/package-lock.json:927](../../server/package-lock.json#L927) |
| `cors` | Principal | `^2.8.5` | 2.8.5 | [server/package-lock.json:962](../../server/package-lock.json#L962) |
| `dotenv` | Principal | `^17.2.3` | 17.2.3 | [server/package-lock.json:1076](../../server/package-lock.json#L1076) |
| `express` | Principal | `^5.1.0` | 5.1.0 | [server/package-lock.json:1398](../../server/package-lock.json#L1398) |
| `express-validator` | Principal | `^7.3.0` | 7.3.0 | [server/package-lock.json:1440](../../server/package-lock.json#L1440) |
| `fs-extra` | Principal | `^11.3.3` | 11.3.3 | [server/package-lock.json:1685](../../server/package-lock.json#L1685) |
| `jsonwebtoken` | Principal | `^9.0.2` | 9.0.2 | [server/package-lock.json:2194](../../server/package-lock.json#L2194) |
| `mongoose` | Principal | `^8.19.2` | 8.19.2 | [server/package-lock.json:2679](../../server/package-lock.json#L2679) |
| `morgan` | Principal | `^1.10.1` | 1.10.1 | [server/package-lock.json:2701](../../server/package-lock.json#L2701) |
| `multer` | Principal | `^2.0.2` | 2.0.2 | [server/package-lock.json:2771](../../server/package-lock.json#L2771) |
| `nodemailer` | Principal | `^8.0.0` | 8.0.0 | [server/package-lock.json:2867](../../server/package-lock.json#L2867) |
| `swagger-jsdoc` | Principal | `^6.2.8` | 6.2.8 | [server/package-lock.json:3807](../../server/package-lock.json#L3807) |
| `swagger-ui-express` | Principal | `^5.0.1` | 5.0.1 | [server/package-lock.json:3869](../../server/package-lock.json#L3869) |
| `zod` | Principal | `^4.1.12` | 4.1.12 | [server/package-lock.json:4350](../../server/package-lock.json#L4350) |
| `chai` | Desarrollo | `^6.2.0` | 6.2.0 | [server/package-lock.json:665](../../server/package-lock.json#L665) |
| `mocha` | Desarrollo | `^11.7.4` | 11.7.4 | [server/package-lock.json:2504](../../server/package-lock.json#L2504) |
| `nodemon` | Desarrollo | `^3.1.10` | 3.1.10 | [server/package-lock.json:2876](../../server/package-lock.json#L2876) |
| `supertest` | Desarrollo | `^7.1.4` | 7.1.4 | [server/package-lock.json:3780](../../server/package-lock.json#L3780) |

### Scripts, configuración y herramientas

| Paquete | Comando declarado | Función observable |
|---|---|---|
| Servidor | `npm run dev` / `npm start` | Nodemon reinicia el mismo `server.js` que ejecuta Node en el arranque normal. Ninguno fija el ambiente. [server/package.json:6](../../server/package.json#L6) |
| Cliente | `npm run dev` / `npm run build` | Servidor de Vite y compilación de la SPA. La base pública de API se resuelve durante la compilación. [client/package.json:6](../../client/package.json#L6) |
| Cliente | `npm run lint` / `npm run preview` | ESLint sobre el paquete y previsualización de la compilación. No se declara `start` para servir la SPA en producción. [client/package.json:9](../../client/package.json#L9) |

React DOM monta React, React Router resuelve navegación, React Hook Form y su adaptador Zod gestionan formularios. Axios transporta las llamadas. Tailwind y su plugin Vite generan estilos, Lucide provee iconos, SweetAlert2 presenta avisos y Leaflet con React Leaflet dibuja mapas. SWC está configurado por el plugin React de Vite. Los tipos de React declarados para desarrollo coexisten con fuentes JS/JSX. [client/vite.config.js:5](../../client/vite.config.js#L5) y [client/src/pages/Auth/Registro.jsx:1](../../client/src/pages/Auth/Registro.jsx#L1).

En el servidor se usa bcryptjs en el modelo y en comparaciones. bcrypt nativo, express-validator, fs-extra y los dos paquetes Swagger carecen de importación de aplicación identificada. Nodemailer sí tiene configuración, pero su transporte no forma parte del grafo de arranque observado. Mocha, Chai y Supertest están declarados para desarrollo. La declaración en npm no demuestra un control o una capacidad desplegada. [server/package.json:14](../../server/package.json#L14), [server/config/mailer.js:6](../../server/config/mailer.js#L6) y [server/src/models/Usuario.model.js:126](../../server/src/models/Usuario.model.js#L126).

## 4. Estructura del repositorio

Inventario completo del árbol versionado anterior al informe. Cada fila contiene todos los archivos inmediatos de su directorio. Las carpetas padre se deducen de las rutas. Los lockfiles son fuentes de resolución de dependencias. Git interno, contenido protegido y productos de instalación o compilación quedan fuera del inventario de aplicación.

| Directorio | Archivos |
|---|---|
| `.` | `README.md` |
| `client` | `.gitignore`, `README.md`, `eslint.config.js`, `index.html`, `package-lock.json`, `package.json`, `vite.config.js` |
| `client/public` | `vite.svg` |
| `client/src` | `App.jsx`, `index.css`, `main.jsx` |
| `client/src/assets` | `agendaImg.png`, `busquedaImg.jpeg`, `icons-job-seeker.png`, `react.svg`, `valoracionImg.jpeg` |
| `client/src/components` | `AdminRoute.jsx`, `MainLayout.jsx`, `Navbar.jsx`, `ProfesionalRoute.jsx`, `ProtectedRoute.jsx` |
| `client/src/context` | `AuthContext.js`, `AuthProvider.jsx`, `useAuth.js` |
| `client/src/pages/Auditoria` | `Apelaciones.jsx`, `Dashboar.jsx`, `DetalleReporte.jsx`, `DetalleUsuario.jsx`, `Reportes.jsx` |
| `client/src/pages/Auditoria/components` | `AuditDataViewer.jsx`, `DetalleLog.jsx`, `ResponderApelacion.jsx` |
| `client/src/pages/Auth` | `CambiarCorreo.jsx`, `Login.jsx`, `Registro.jsx`, `VerificarCodigo.jsx`, `VerificarCuenta.jsx` |
| `client/src/pages/Auth/components` | `CrearNuevaPassword.jsx`, `RecuperarPassword.jsx` |
| `client/src/pages` | `Home.jsx`, `Presentacion.css`, `Presentacion.jsx` |
| `client/src/pages/Profesionales` | `BuscarProfesionales.jsx`, `CrearPerfilProfesional.jsx`, `PerfilProfesional.jsx`, `VisualizarProfesional.jsx` |
| `client/src/pages/Profesionales/components` | `AdministrarHorario.jsx`, `EditarPerfilProfesional.jsx` |
| `client/src/pages/Servicios` | `CrearServicio.jsx`, `DetalleSolicitud.jsx`, `SolicitudesRealizadas.jsx`, `SolicitudesRecibidas.jsx` |
| `client/src/pages/Servicios/components` | `ReportarUsuario.jsx`, `Valorar.jsx` |
| `client/src/pages/Usuarios` | `CambiarContraseña.jsx`, `CrearApelacion.jsx`, `EditarPerfil.jsx`, `PerfilPersonal.jsx`, `SubirFotoPerfil.jsx` |
| `client/src/schemas` | `auth.schema.js`, `profesional.schema.js`, `reporte.schema.js`, `servicios.schema.js`, `usuario.schema.js`, `valoraciones.schema.js` |
| `client/src/utils/Services` | `audit.service.js`, `auth.service.js`, `profesionales.service.js`, `servicios.service.js`, `usuarios.service.js` |
| `client/src/utils` | `api.js` |
| `server` | `.gitignore`, `package-lock.json`, `package.json`, `server.js` |
| `server/config` | `Db.config.js`, `initAdmin.config.js`, `mailer.js` |
| `server/src/controllers` | `audit.controller.js`, `auth.controller.js`, `profesional.controller.js`, `reportes.controller.js`, `servicios.controller.js`, `usuarios.controller.js`, `valoracion.controller.js` |
| `server/src/middlewares` | `auth.middleware.js`, `validator.middleware.js` |
| `server/src/models` | `AuditLog.model.js`, `Profesional.model.js`, `Reporte.model.js`, `Servicio.model.js`, `Usuario.model.js`, `Valoracion.model.js` |
| `server/src/routes` | `audit.routes.js`, `auth.routes.js`, `profresional.routes.js`, `reportes.routes.js`, `servicios.routes.js`, `usuarios.routes.js`, `valoraciones.routes.js` |
| `server/src/schemas` | `auth.schema.js`, `profesional.schema.js`, `reporte.schema.js`, `servicios.schema.js`, `usuario.schema.js`, `valoraciones.schema.js` |
| `server/src/utils` | `auditLooger.js`, `cloudinary.js`, `dateValidacion.js`, `emailService.js`, `jwt.js`, `reportesLogic.js`, `verificacionCode.js` |

La raíz contiene la guía académica, instalación, variables, despliegue y pruebas manuales. El README del cliente conserva la plantilla React/Vite. Las reglas Git son locales a cada paquete. Los nombres de modelo usan PascalCase y sufijo `.model.js`, los componentes usan PascalCase, los módulos HTTP sufijos `.routes.js`, `.controller.js` y `.service.js`. Hay mezcla de inglés y español, plurales dispares y errores literales como `profresional.routes.js`, `auditLooger.js` y `Dashboar.jsx`. Los imports coinciden con estos nombres. Un cambio de nombre debe comprobar el casing en sistemas Linux. [server/server.js:14](../../server/server.js#L14), [client/src/App.jsx:13](../../client/src/App.jsx#L13) y [client/README.md:3](../../client/README.md#L3).

## 5. Arquitectura general

El navegador carga una aplicación estática y conserva el estado visual. Express concentra la identidad, las reglas de acceso, las operaciones de negocio y las consultas. MongoDB es la fuente persistente. Correo y almacenamiento de imágenes tienen adaptadores en el servidor. Los mapas se cargan en el navegador. Esta topología corresponde a una SPA con un backend modular en un proceso. La separación por carpeta no implica servicios de red independientes para cada dominio.

```mermaid
flowchart LR
  U[Persona] --> SPA[React y React Router]
  SPA --> AC[Servicios de cliente y Axios]
  AC --> API[Express y routers]
  API --> MW[Controles por operación]
  MW --> CT[Controladores]
  CT --> MD[Modelos Mongoose]
  MD --> DB[(MongoDB)]
  CT --> LOG[Eventos de auditoría]
  LOG --> MD
  CT --> EM[Correo por API Brevo]
  CT --> IMG[Imágenes en Cloudinary]
  SPA --> MAP[Teselas de OpenStreetMap]
```

El contrato entre capas hoy está en los verbos y rutas del cliente, el registro de rutas del servidor y la forma JSON que produce cada controlador. Un cambio de nombre de campo puede romper la SPA aun cuando el modelo siga admitiendo el documento. Por ejemplo, el perfil profesional devuelve `perfil`, el detalle de servicio devuelve `data` y la sesión devuelve `user`. [server/src/controllers/profesional.controller.js:284](../../server/src/controllers/profesional.controller.js#L284), [server/src/controllers/servicios.controller.js:383](../../server/src/controllers/servicios.controller.js#L383) y [server/src/controllers/auth.controller.js:687](../../server/src/controllers/auth.controller.js#L687).

## 6. Arquitectura del backend

### Arranque y límites de responsabilidad

[server/server.js:19](../../server/server.js#L19) carga dotenv, configura DNS condicional, crea Express, confía en un salto de proxy (declarado dos veces), agrega Morgan en formato `dev`, parsers JSON y URL-encoded, cookie-parser y CORS. Monta los siete routers y abre el socket solo después de conectar Mongo y esperar el intento de crear el administrador. El error de conexión se relanza en [server/config/Db.config.js:15](../../server/config/Db.config.js#L15) y el catch del arranque lo describe como un problema al inicializar el administrador. El inicializador administrativo captura sus propios errores. Por ello una conexión fallida impide escuchar, mientras que un fallo del alta administrativa puede dejar la API escuchando. No se declara un cierre ordenado ni una ruta de disponibilidad.

Los routers seleccionan políticas antes de llamar al controlador. Los controladores reciben directamente `req` y `res`, consultan modelos y coordinan los efectos. No se identificó una capa de repositorios ni una capa general de servicios de aplicación en el backend. `reportesLogic` agrupa reglas de moderación y persistencia. `emailService`, JWT, imágenes y creación de eventos encapsulan tareas concretas. Varias constantes de ámbito local expresan reglas (horarios, estados, edades, límites geográficos y número de intentos). No existe un módulo único para esas políticas. [server/src/controllers/servicios.controller.js:12](../../server/src/controllers/servicios.controller.js#L12), [server/src/schemas/profesional.schema.js:13](../../server/src/schemas/profesional.schema.js#L13) y [server/src/utils/reportesLogic.js:35](../../server/src/utils/reportesLogic.js#L35).

### Inventario de operaciones y controles declarados

La columna de acceso describe la cadena del router. **Simple** lee la cookie, verifica la firma del JWT que contiene y expone sus claims. **Verificada** también carga el usuario y comprueba su verificación de correo. **Admin** agrega el rol del token. Una celda vacía de validación Zod se marca con un guion y puede haber comprobaciones manuales dentro del controlador. El prefijo real incluye `/api`.

| Método y ruta | Identidad exigida | Validación de entrada en router | Controlador | Evidencia |
|---|---|---|---|---|
| `GET /api/audit` | Verificada + admin | — | `getAuditLogs` | [server/src/routes/audit.routes.js:7](../../server/src/routes/audit.routes.js#L7) |
| `GET /api/audit/logs/:id` | Verificada + admin | — | `getLogById` | [server/src/routes/audit.routes.js:8](../../server/src/routes/audit.routes.js#L8) |
| `GET /api/audit/usuario/:id` | Verificada + admin | — | `traerDatosUsuario` | [server/src/routes/audit.routes.js:9](../../server/src/routes/audit.routes.js#L9) |
| `PUT /api/audit/usuario/:id/bloquear-desbloquear` | Verificada + admin | — | `bloquearDesbloquearUsuario` | [server/src/routes/audit.routes.js:10](../../server/src/routes/audit.routes.js#L10) |
| `GET /api/audit/apelaciones` | Verificada + admin | — | `getApelaciones` | [server/src/routes/audit.routes.js:11](../../server/src/routes/audit.routes.js#L11) |
| `PUT /api/audit/usuarios/:userId/apelaciones/:apelacionId` | Verificada + admin | — | `responderApelacion` | [server/src/routes/audit.routes.js:12](../../server/src/routes/audit.routes.js#L12) |
| `POST /api/auth` | Pública | registerSchema | `register` | [server/src/routes/auth.routes.js:9](../../server/src/routes/auth.routes.js#L9) |
| `POST /api/auth/login` | Pública | loginSchema | `login` | [server/src/routes/auth.routes.js:10](../../server/src/routes/auth.routes.js#L10) |
| `POST /api/auth/logout` | Simple | — | `logout` | [server/src/routes/auth.routes.js:11](../../server/src/routes/auth.routes.js#L11) |
| `POST /api/auth/reenviar-codigo` | Simple | — | `reenviarCodigo` | [server/src/routes/auth.routes.js:12](../../server/src/routes/auth.routes.js#L12) |
| `PATCH /api/auth/actualizar-email` | Simple | actualizarEmailSchema | `actualizarEmail` | [server/src/routes/auth.routes.js:13](../../server/src/routes/auth.routes.js#L13) |
| `POST /api/auth/verificar-cuenta` | Simple | verificarCuentaSchema | `verificarCuenta` | [server/src/routes/auth.routes.js:14](../../server/src/routes/auth.routes.js#L14) |
| `POST /api/auth/recuperar-password` | Pública | recuperarPasswordSchema | `recuperarPassword` | [server/src/routes/auth.routes.js:15](../../server/src/routes/auth.routes.js#L15) |
| `POST /api/auth/crear-nueva-password` | Pública | crearNuevaPasswordSchema | `crearNuevaPassword` | [server/src/routes/auth.routes.js:16](../../server/src/routes/auth.routes.js#L16) |
| `GET /api/auth/me` | Simple | — | `getMe` | [server/src/routes/auth.routes.js:17](../../server/src/routes/auth.routes.js#L17) |
| `POST /api/profesionales` | Verificada | crearProfesionalSchema | `crearProfesional` | [server/src/routes/profresional.routes.js:10](../../server/src/routes/profresional.routes.js#L10) |
| `PATCH /api/profesionales/horarios` | Verificada | administrarHorariosSchema | `administrarHorarios` | [server/src/routes/profresional.routes.js:11](../../server/src/routes/profresional.routes.js#L11) |
| `GET /api/profesionales/horarios` | Verificada | — | `obtenerHorarios` | [server/src/routes/profresional.routes.js:12](../../server/src/routes/profresional.routes.js#L12) |
| `PATCH /api/profesionales/estado` | Verificada | — | `cambioEstadoProfesional` | [server/src/routes/profresional.routes.js:13](../../server/src/routes/profresional.routes.js#L13) |
| `GET /api/profesionales/perfil` | Verificada | — | `getPerfilProfesional` | [server/src/routes/profresional.routes.js:14](../../server/src/routes/profresional.routes.js#L14) |
| `PATCH /api/profesionales` | Verificada | actualizarPerfilProfesionalSchema | `actualizarPerfilProfesional` | [server/src/routes/profresional.routes.js:15](../../server/src/routes/profresional.routes.js#L15) |
| `GET /api/profesionales` | Verificada | — | `listarProfesionales` | [server/src/routes/profresional.routes.js:16](../../server/src/routes/profresional.routes.js#L16) |
| `GET /api/profesionales/:id` | Verificada | — | `visualizarProfesional` | [server/src/routes/profresional.routes.js:17](../../server/src/routes/profresional.routes.js#L17) |
| `POST /api/reportes` | Verificada | reporteSchema | `crearReporte` | [server/src/routes/reportes.routes.js:9](../../server/src/routes/reportes.routes.js#L9) |
| `GET /api/reportes` | Verificada + admin | — | `obtenerReportes` | [server/src/routes/reportes.routes.js:10](../../server/src/routes/reportes.routes.js#L10) |
| `GET /api/reportes/:idReporte` | Verificada + admin | — | `obtenerReportePorId` | [server/src/routes/reportes.routes.js:11](../../server/src/routes/reportes.routes.js#L11) |
| `PUT /api/reportes/:idReporte/procesar` | Verificada + admin | — | `procesarReporte` | [server/src/routes/reportes.routes.js:12](../../server/src/routes/reportes.routes.js#L12) |
| `POST /api/servicios` | Verificada | crearServicioSchema | `crearServicio` | [server/src/routes/servicios.routes.js:17](../../server/src/routes/servicios.routes.js#L17) |
| `GET /api/servicios/profesional` | Verificada | — | `obtenerServiciosProfesional` | [server/src/routes/servicios.routes.js:18](../../server/src/routes/servicios.routes.js#L18) |
| `GET /api/servicios/usuario` | Verificada | — | `obtenerServiciosUsuario` | [server/src/routes/servicios.routes.js:19](../../server/src/routes/servicios.routes.js#L19) |
| `GET /api/servicios/:idServicio` | Verificada | — | `getDetalleServicio` | [server/src/routes/servicios.routes.js:20](../../server/src/routes/servicios.routes.js#L20) |
| `PATCH /api/servicios/cancelar/:idServicio` | Verificada | cancelarServicioSchema | `cancelarServicio` | [server/src/routes/servicios.routes.js:21](../../server/src/routes/servicios.routes.js#L21) |
| `PATCH /api/servicios/finalizar/:idServicio` | Verificada | — | `finalizarServicio` | [server/src/routes/servicios.routes.js:22](../../server/src/routes/servicios.routes.js#L22) |
| `PATCH /api/servicios/:idServicio` | Verificada | responderServicioSchema | `responderServicio` | [server/src/routes/servicios.routes.js:23](../../server/src/routes/servicios.routes.js#L23) |
| `GET /api/usuarios/perfil` | Verificada | — | `getUsuarioPerfil` | [server/src/routes/usuarios.routes.js:10](../../server/src/routes/usuarios.routes.js#L10) |
| `PUT /api/usuarios/perfil` | Verificada | editarUsuarioSchema | `editarUsuario` | [server/src/routes/usuarios.routes.js:11](../../server/src/routes/usuarios.routes.js#L11) |
| `PUT /api/usuarios/cambiar-password` | Verificada | cambiarPasswordSchema | `cambiarPassword` | [server/src/routes/usuarios.routes.js:12](../../server/src/routes/usuarios.routes.js#L12) |
| `DELETE /api/usuarios/perfil` | Simple | — | `eliminarUsuario` | [server/src/routes/usuarios.routes.js:13](../../server/src/routes/usuarios.routes.js#L13) |
| `POST /api/usuarios/apelacion` | Verificada | crearApelacionSchema | `crearApelacion` | [server/src/routes/usuarios.routes.js:14](../../server/src/routes/usuarios.routes.js#L14) |
| `POST /api/usuarios/subir-foto` | Verificada | Multer, una foto | `subirFotoPerfil` | [server/src/routes/usuarios.routes.js:15](../../server/src/routes/usuarios.routes.js#L15) |
| `DELETE /api/usuarios/foto` | Simple | — | `eliminarFotoPerfil` | [server/src/routes/usuarios.routes.js:16](../../server/src/routes/usuarios.routes.js#L16) |
| `POST /api/valoraciones` | Verificada | crearValoracionSchema | `crearValoracion` | [server/src/routes/valoraciones.routes.js:9](../../server/src/routes/valoraciones.routes.js#L9) |
| `GET /api/valoraciones/:id` | Verificada | — | `obtenerValoraciones` | [server/src/routes/valoraciones.routes.js:10](../../server/src/routes/valoraciones.routes.js#L10) |

### Recorrido de una solicitud HTTP

Ejemplo de lectura de detalle. El `idServicio` selecciona un candidato. La identidad para la comprobación procede de la cookie y la relación con el documento se comprueba en el backend. La denegación se produce antes de construir los datos de la contraparte. [server/src/routes/servicios.routes.js:20](../../server/src/routes/servicios.routes.js#L20) y [server/src/controllers/servicios.controller.js:314](../../server/src/controllers/servicios.controller.js#L314).

```mermaid
sequenceDiagram
  participant UI as Página de detalle
  participant AX as Servicio y Axios
  participant EX as Express
  participant MW as authMiddleware
  participant CT as getDetalleServicio
  participant DB as MongoDB vía Mongoose
  UI->>AX: Pedir detalle por identificador
  AX->>EX: GET con cookie
  EX->>MW: Parsear cookie y verificar JWT
  MW->>DB: Buscar identidad si la firma es válida
  alt Identidad ausente, inválida o sin verificar
    MW-->>AX: 401
  else Identidad verificada
    MW->>CT: Pasar identidad y solicitud
    CT->>DB: Cargar servicio y relaciones
    alt Servicio inexistente
      CT-->>AX: 404
    else Usuario ajeno al registro
      CT-->>AX: 403
    else Cliente o profesional asignado
      CT-->>AX: 200 con detalle proyectado
    end
  end
  AX-->>UI: Datos o tratamiento del error
```

### Persistencia e invariantes

| Modelo | Relaciones y restricciones declaradas | Consecuencia operativa |
|---|---|---|
| Usuario | Rol, estado y verificación independientes. Email único, historial embebido de banderas y apelaciones, contadores y vencimientos. Hook de contraseña. [server/src/models/Usuario.model.js:38](../../server/src/models/Usuario.model.js#L38) y [server/src/models/Usuario.model.js:104](../../server/src/models/Usuario.model.js#L104) | Un único documento concentra identidad y moderación. Faltan límites de crecimiento y reglas generales de proyección de campos privados. |
| Profesional | Referencia única a usuario, enum de rubro y estado, intervalos por día y coordenadas tipo Point. Un hook limpia intervalos de días cerrados. [server/src/models/Profesional.model.js:36](../../server/src/models/Profesional.model.js#L36) y [server/src/models/Profesional.model.js:81](../../server/src/models/Profesional.model.js#L81) | Relación de a lo sumo un perfil por cuenta a nivel de índice declarado. Las coordenadas por sí solas no demuestran búsquedas geoespaciales ni índice 2dsphere. |
| Servicios | Cliente y profesional referenciados, fecha, estado, indicador de valoración y datos de cancelación. [server/src/models/Servicio.model.js:3](../../server/src/models/Servicio.model.js#L3) y [server/src/models/Servicio.model.js:49](../../server/src/models/Servicio.model.js#L49) | El enum limita valores. Las transiciones autorizadas y su actor se deciden en el controlador. |
| Valoraciones | Referencias a usuario, profesional y servicio, puntuación entre 1 y 5 e índice único por servicio. [server/src/models/Valoracion.model.js:14](../../server/src/models/Valoracion.model.js#L14) y [server/src/models/Valoracion.model.js:32](../../server/src/models/Valoracion.model.js#L32) | La declaración de unicidad protege frente a duplicados si se aplica el índice. El promedio materializado y la bandera del servicio requieren consistencia adicional. |
| Reporte | Reportante, reportado y servicio con estado pendiente o procesado. [server/src/models/Reporte.model.js:3](../../server/src/models/Reporte.model.js#L3) | La prevención de repetición consulta antes de guardar. No aparece un índice único compuesto que cierre la carrera. [server/src/utils/reportesLogic.js:7](../../server/src/utils/reportesLogic.js#L7) |
| AuditLog | Actor opcional, acción enumerada, entidad, identificador, texto y metadatos Mixed. [server/src/models/AuditLog.model.js:3](../../server/src/models/AuditLog.model.js#L3) | Permite reconstruir acciones de distintos módulos. Un campo abierto necesita una lista permitida de datos y una política de retención. |

Los seis esquemas principales usan timestamps. `populate` resuelve relaciones para cada caso y algunas lecturas aplican proyecciones explícitas. Los listados combinan filtros, `skip`, `limit` y recuento, a veces mediante `Promise.all`. Las referencias Mongoose no garantizan integridad referencial al borrar. El borrado de usuario consulta historial en ambos roles y borra físicamente perfil y usuario en pasos distintos. [server/src/controllers/usuarios.controller.js:228](../../server/src/controllers/usuarios.controller.js#L228). La existencia real de índices y su rendimiento necesitan inspección autorizada de otro entorno.

### Errores, asincronía, documentación y trazabilidad

Las funciones `async` esperan la mayoría de lecturas y escrituras. Se observan 201 al crear, 200 al consultar o actualizar, 400 por validación, 401 por autenticación, 403 por autorización o estado, 404 por ausencia, 429 por intentos y 500 por errores internos. `validateSchema` centraliza errores de cuerpo con `ok`, `message` y una lista `error`. La mayoría de los controladores capturan excepciones localmente. No hay middleware final propio para errores ni 404 JSON uniforme. Errores de parsers o Multer pueden seguir el manejo predeterminado de Express. Un fallo de la base durante autenticación se traduce en 401 y puede provocar una redirección en el cliente. [server/src/middlewares/validator.middleware.js:7](../../server/src/middlewares/validator.middleware.js#L7), [server/src/middlewares/auth.middleware.js:66](../../server/src/middlewares/auth.middleware.js#L66), [server/server.js:42](../../server/server.js#L42) y [client/src/utils/api.js:21](../../client/src/utils/api.js#L21).

Morgan registra peticiones en consola. La auditoría funcional guarda eventos asociados al actor. El helper captura el error de escritura y permite continuar, por lo que una operación exitosa puede carecer de rastro. No se observa identificador común de petición, política local de retención, métrica ni correlación entre respuesta, correo y evento. El correo de registro se inicia en segundo plano, y las notificaciones de negocio suelen capturar errores y devolver `false`. La entrega y el éxito HTTP representan estados distintos. [server/src/utils/auditLooger.js:3](../../server/src/utils/auditLooger.js#L3), [server/src/controllers/auth.controller.js:96](../../server/src/controllers/auth.controller.js#L96) y [server/src/utils/emailService.js:60](../../server/src/utils/emailService.js#L60).

Swagger figura en README y en dependencias. No se encontró documento OpenAPI versionado, anotaciones de operaciones ni montaje de Swagger UI o generador en Express. El inventario de rutas precedente se obtuvo del código. Para publicar un contrato habrá que especificar el esquema de autenticación por cookie, estados HTTP y respuestas efectivamente usadas por la SPA. [README.md:55](../../README.md#L55), [server/package.json:30](../../server/package.json#L30) y [server/server.js:49](../../server/server.js#L49).

## 7. Arquitectura del frontend

### Composición y navegación

[client/index.html:10](../../client/index.html#L10) aporta el nodo raíz y el módulo de entrada. [client/src/main.jsx:6](../../client/src/main.jsx#L6) monta la aplicación en StrictMode. [client/src/App.jsx:35](../../client/src/App.jsx#L35) compone AuthProvider, BrowserRouter y Routes. La pantalla de presentación, login y registro son públicas. La verificación está bajo ProtectedRoute, fuera del layout compartido. Dentro de MainLayout se encuentran inicio, perfil personal, búsqueda, alta profesional y solicitudes. El subárbol profesional exige perfil asociado y el administrativo exige rol admin. No se declara ruta comodín para una URL desconocida. Un servidor estático de producción debe devolver la entrada SPA al refrescar una ruta profunda.

[client/src/components/ProtectedRoute.jsx:18](../../client/src/components/ProtectedRoute.jsx#L18) dirige la cuenta pendiente a verificación y evita que una cuenta verificada vuelva a ese paso. [client/src/components/ProfesionalRoute.jsx:14](../../client/src/components/ProfesionalRoute.jsx#L14) evalúa `profesionalId`, de modo que un admin con perfil profesional también puede acceder a esas vistas. [client/src/components/AdminRoute.jsx:14](../../client/src/components/AdminRoute.jsx#L14) evalúa el rol. [client/src/components/MainLayout.jsx:6](../../client/src/components/MainLayout.jsx#L6) mantiene Navbar y reemplaza solo el contenido de Outlet. [client/src/components/Navbar.jsx:48](../../client/src/components/Navbar.jsx#L48) usa indicadores devueltos por el backend para destacar actividad. La seguridad de los recursos está en los routers y en los filtros de propiedad del servidor.

### Estado, sesión y comunicación

AuthContext expone usuario, autenticación, carga, refresco llamado `login` y cierre de sesión. `useAuth` es el hook personalizado común y detecta uso fuera del proveedor. Al montar, el proveedor consulta `/auth/me` y oculta a sus hijos hasta completar la consulta. La pantalla de login hace primero el POST de credenciales y después el GET de sesión. Al cerrar, el proveedor espera el POST antes de limpiar el estado. No se identificó copia del JWT en localStorage ni sessionStorage. Una recarga reconstruye el contexto mediante la cookie. La SPA mezcla errores de red y falta de sesión en el mismo estado local. [client/src/context/AuthContext.js:3](../../client/src/context/AuthContext.js#L3), [client/src/context/useAuth.js:4](../../client/src/context/useAuth.js#L4), [client/src/context/AuthProvider.jsx:10](../../client/src/context/AuthProvider.jsx#L10) y [client/src/pages/Auth/Login.jsx:32](../../client/src/pages/Auth/Login.jsx#L32).

Los cinco módulos de `utils/Services` expresan operaciones por dominio sobre una sola instancia de Axios. Los parámetros de consulta viajan en `params`. Fotos usan FormData. Auditoría agrupa también reportes y el servicio de profesionales incluye reseñas. AuthProvider acude directamente a Axios para `me` y logout. No se observa interceptor de solicitud para inyectar Authorization ni ciclo de renovación de tokens. El interceptor de respuesta deja pasar 401 de `/auth/me` al proveedor, redirige al inicio en otras pantallas salvo excepciones y vuelve a rechazar el error. No hay tiempo de espera configurado en la instancia. [client/src/utils/api.js:13](../../client/src/utils/api.js#L13), [client/src/utils/Services/audit.service.js:18](../../client/src/utils/Services/audit.service.js#L18), [client/src/utils/Services/usuarios.service.js:19](../../client/src/utils/Services/usuarios.service.js#L19) y [client/src/context/AuthProvider.jsx:41](../../client/src/context/AuthProvider.jsx#L41).

### Formularios, presentación y reutilización

| Pieza | Implementación observable | Implicación |
|---|---|---|
| Registro y recuperación | `useForm` integra `zodResolver`, campos registrados, errores, estado de envío y pasos de verificación. El login compone modales para recuperar y redefinir contraseña. [client/src/pages/Auth/Registro.jsx:13](../../client/src/pages/Auth/Registro.jsx#L13) y [client/src/pages/Auth/Login.jsx:80](../../client/src/pages/Auth/Login.jsx#L80) | La validación inmediata mejora la corrección en origen. La validez para persistir la decide la API. |
| Edición como componente | `EditarPerfil` recibe usuario y callbacks, precarga datos, envía mediante el servicio y notifica al padre. [client/src/pages/Usuarios/EditarPerfil.jsx:9](../../client/src/pages/Usuarios/EditarPerfil.jsx#L9) | Buen ejemplo para trasladar el ciclo de un formulario. El modal sigue acoplado a SweetAlert y al contrato de perfil. |
| Datos de página | Los filtros, paginación, selección y carga permanecen en estado local. La búsqueda obtiene resultados al cambiar dependencias y captura errores en consola. [client/src/pages/Profesionales/BuscarProfesionales.jsx:32](../../client/src/pages/Profesionales/BuscarProfesionales.jsx#L32) | Sencillo para una pantalla. Sin cancelación o control de orden de respuestas puede aparecer un listado anterior bajo filtros nuevos. Efecto potencial. |
| Visualización de auditoría | Muestra pares clave/valor o diferencia antes/después con elementos React. [client/src/pages/Auditoria/components/AuditDataViewer.jsx:3](../../client/src/pages/Auditoria/components/AuditDataViewer.jsx#L3) | Separación presentación/datos reutilizable si el servidor ya proyecta campos visibles para el rol. |
| Agenda y mapa | La página calcula fecha en el navegador, administra permisos de geolocalización, convierte a longitud/latitud y arma el payload. [client/src/pages/Servicios/CrearServicio.jsx:95](../../client/src/pages/Servicios/CrearServicio.jsx#L95) y [client/src/pages/Servicios/CrearServicio.jsx:184](../../client/src/pages/Servicios/CrearServicio.jsx#L184) | Un componente de 457 líneas concentra UI, adaptación de datos y reglas. La hora local del navegador podría diferir de la hora de negocio de Paraguay. |
| Alertas y estilos | SweetAlert2 centraliza la biblioteca, cada pantalla configura mensajes y toasts. Tailwind se importa globalmente. Navbar cambia en `md` y la presentación tiene CSS propio con media query. [client/src/index.css:1](../../client/src/index.css#L1), [client/src/components/Navbar.jsx:33](../../client/src/components/Navbar.jsx#L33) y [client/src/pages/Presentacion.css:299](../../client/src/pages/Presentacion.css#L299) | Hay diseño responsivo explícito. Accesibilidad, foco, contraste y comportamiento en dispositivos requieren pruebas. [client/index.html:2](../../client/index.html#L2) declara inglés para una interfaz en español. |

La organización por área permite localizar modales junto a sus pantallas. Hay repetición de mensajes de error, configuración de alertas y lógica de mapas entre alta y edición. Un patrón de formulario común puede conservar etiqueta, error y estado de envío sin intentar representar todos los flujos mediante una sola pantalla configurable. El contrato de la petición debe revisarse en ambos extremos. Por ejemplo, la UI valida la modalidad a domicilio pero omite `esDomicilio` al crear el payload, mientras el esquema del servidor condiciona controles a ese campo. [client/src/pages/Servicios/CrearServicio.jsx:187](../../client/src/pages/Servicios/CrearServicio.jsx#L187) y [server/src/schemas/servicios.schema.js:46](../../server/src/schemas/servicios.schema.js#L46).

## 8. Gestión de ambientes de desarrollo y producción

### Matriz de configuración observada

El backend consume `process.env`. La guía indica un archivo local bajo el paquete servidor, y dotenv se invoca sin ruta explícita (depende del directorio de trabajo). El módulo de conexión carga dotenv antes de capturar la URI. Otros módulos leen claves al evaluarse, entre ellos correo y Cloudinary. El orden de evaluación de imports ES importa. Conviene una única entrada de configuración anterior a los consumidores y un objeto inmutable validado. No se encontró selección automática de ficheros por ambiente ni esquema de entorno Zod. En el cliente, Vite expone las variables públicas en `import.meta.env`. [server/config/Db.config.js:5](../../server/config/Db.config.js#L5), [server/server.js:20](../../server/server.js#L20), [server/src/utils/emailService.js:3](../../server/src/utils/emailService.js#L3) y [client/src/utils/api.js:3](../../client/src/utils/api.js#L3).

| Variable o grupo | Consumidor, valor predeterminado y necesidad | Diferencia o riesgo |
|---|---|---|
| `NODE_ENV` | Comparación literal con `production` en [server/server.js:22](../../server/server.js#L22) y [server/src/controllers/auth.controller.js:16](../../server/src/controllers/auth.controller.js#L16) | Ausente, `development`, pruebas o cualquier otra cadena activa el comportamiento no productivo. Los scripts no lo fijan. El cliente decide la URL por presencia de su propia variable. |
| `MONGODB_URI` | Entrada indispensable para conectar. [server/config/Db.config.js:7](../../server/config/Db.config.js#L7) | `dbName` explícito selecciona `ServiciosEnc` con cualquier ambiente e incluso si el path de una URI sugiere otra base. No hay selector de base por ambiente. |
| `PORT` | Puerto de escucha Express, predeterminado 5000, enlazado a todas las interfaces. [server/server.js:65](../../server/server.js#L65) | El desarrollo documentado necesita backend en 8000. El proxy tiene destino fijo y Vite también pide 5000. Sin coordinación puede haber conflicto o API inaccesible. En Railway debe coincidir con el puerto asignado/enrutado. |
| `CLIENTE_URL` | Un origen exacto de navegador en CORS, predeterminado HTTP local en puerto 5000. [server/server.js:35](../../server/server.js#L35) | Incluir esquema, host y puerto correctos sin camino ni barra final. Los nombres públicos del frontend y backend cumplen funciones distintas. |
| `VITE_API_URL` | Opcional para el proxy. Si está vacía usa `/api`. Si existe, Axios agrega `/api` y antepone HTTPS cuando el texto no empieza con `http`. [client/src/utils/api.js:3](../../client/src/utils/api.js#L3) | En dos orígenes debe configurarse **antes del build**. No se normalizan barras finales ni duplicación de `/api`. Cambiarla en el proceso que sirve archivos ya construidos no reescribe el bundle. |
| `JWT_SECRET` | Firma y verificación del mismo JWT, indispensable para flujos autenticados. [server/src/utils/jwt.js:5](../../server/src/utils/jwt.js#L5) y [server/src/middlewares/auth.middleware.js:17](../../server/src/middlewares/auth.middleware.js#L17) | Clave por ambiente y común a réplicas del mismo entorno. Un cambio de clave afecta las sesiones existentes. No hay validación inicial ni estrategia de rotación visible. |
| `MAX_LOGIN_ATTEMPTS`, `MAX_VERIFICATION_ATTEMPTS`, `LOCK_TIME_MS` | Enteros leídos al cargar el controlador. Predeterminados 5, 5 y 15 minutos respectivamente. [server/src/controllers/auth.controller.js:11](../../server/src/controllers/auth.controller.js#L11) | README indica `LOCK_TIME`. Ese nombre no controla el temporizador. La coincidencia del predeterminado con el ejemplo oculta el error. `parseInt` con fallback carece de validación de signo/rango. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Ambos habilitan el alta inicial. Su ausencia produce aviso y retorno. La dirección sirve además para avisos de apelación. [server/config/initAdmin.config.js:5](../../server/config/initAdmin.config.js#L5) y [server/src/utils/emailService.js:188](../../server/src/utils/emailService.js#L188) | La búsqueda usa el email, sin contar administradores ni comprobar el rol de la cuenta existente. Con otro email se puede crear un admin adicional. No se actualizan contraseñas existentes en el arranque. |
| `ADMIN_NOMBRE`, `ADMIN_APELLIDO`, `ADMIN_TELEFONO` | Opcionales, con valores de respaldo en [server/config/initAdmin.config.js:8](../../server/config/initAdmin.config.js#L8) | El teléfono no figura en la tabla del README. Se graban también fecha fija, estado activo y verificación verdadera. Debe documentarse quién custodia y deshabilita el alta después de aprovisionar. |
| `BREVO_API_KEY`, `SMTP_USER` | Clave del cliente API de Brevo y dirección remitente. [server/src/utils/emailService.js:3](../../server/src/utils/emailService.js#L3) | Necesarios para entrega real por la integración activa. El nombre SMTP del remitente no implica que el flujo activo use el protocolo SMTP. |
| `SMTP_PASS` | Solo la lee el transporte Nodemailer aislado en [server/config/mailer.js:6](../../server/config/mailer.js#L6), junto con `SMTP_USER` | No exigirla como requisito del camino activo. Ese módulo configura TLS permisivo y depuración y verifica el transporte al importarse. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Configuración del SDK para operaciones de imágenes. [server/src/utils/cloudinary.js:4](../../server/src/utils/cloudinary.js#L4) | Necesarias para esa funcionalidad. La carpeta remota está fijada en código y es común entre entornos si se comparte cuenta. Separar activos, permisos y cuotas. |

### Desarrollo local y resolución DNS SRV

```mermaid
flowchart LR
  B[Navegador local] -->|HTTP al puerto 5000| V[Vite]
  V -->|Proxy de /api al puerto 8000| E[Express local]
  E -->|Consulta SRV si la URI usa SRV| R[Resolutores DNS configurados en Node]
  R -.->|Registros de descubrimiento| E
  E -->|Conexión del driver| M[(Destino de MONGODB_URI)]
  E -->|Si se configuran credenciales| S[Brevo y Cloudinary]
```

Con `VITE_API_URL` vacía, el navegador pide `/api` al mismo origen que la SPA. Vite reenvía conservando el prefijo, con `changeOrigin: true` y `secure: false`. El destino es HTTP local, por lo que esa última opción del proxy no constituye una política TLS para MongoDB ni para producción. El navegador recibe la cookie en el flujo del proxy. En el camino local la cookie es HttpOnly, SameSite=Lax y sin Secure. Si se define una base absoluta, Axios deja de pasar por el proxy. [client/vite.config.js:10](../../client/vite.config.js#L10) y [server/src/controllers/auth.controller.js:15](../../server/src/controllers/auth.controller.js#L15).

El commit de referencia incorpora `dns.setServers(['8.8.8.8', '1.1.1.1'])` antes de invocar la conexión. Ante una URI SRV, el driver necesita descubrir los servidores publicados por el dominio mediante DNS SRV y, cuando corresponde, consultar TXT para opciones. Un resolutor local incapaz de responder correctamente puede impedir la conexión antes de autenticar en MongoDB. El cambio dirige las consultas de resolución de Node que usan ese mecanismo a dos resolutores públicos. Así se evita depender del resolutor local para ese descubrimiento. Su alcance es el proceso Node, no todos los programas de la máquina ni, en particular, toda llamada basada en `dns.lookup` del sistema operativo. El tráfico MongoDB posterior va a los servidores descubiertos. Los resolutores no son un proxy de datos. [server/server.js:8](../../server/server.js#L8), [server/server.js:22](../../server/server.js#L22) y [server/config/Db.config.js:11](../../server/config/Db.config.js#L11).

La rama se activa en cualquier ambiente cuyo valor no sea exactamente `production`. En producción el proceso conserva la configuración DNS de la plataforma. La modificación no resuelve por sí sola permisos de Atlas, TLS, credenciales ni rutas de red. Un entorno con DNS privado o sin salida a resolutores públicos puede necesitar su resolución original. Para reutilizarla, registrar el síntoma, distinguir errores de descubrimiento de errores de autenticación y activar una lista configurable de resolutores solo donde se necesite. La inspección confirma la implementación y su posición previa a la conexión. La causa histórica específica, una respuesta SRV válida y el éxito de la corrección en esa red no se verificaron mediante consultas.

### Producción en Railway

```mermaid
flowchart LR
  CF[Compilación Vite con VITE_API_URL] --> F[Servicio frontend estático]
  B[Navegador] -->|HTTPS para la SPA| F
  B -->|HTTPS con cookie al origen de API| P[Entrada pública de Railway]
  P -->|Puerto del servicio| E[Express con NODE_ENV production]
  E -->|Resolución predeterminada| D[DNS de la plataforma]
  E -->|URI inyectada| M[(MongoDB)]
  E --> S[Brevo y Cloudinary]
```

Topología descrita en [README.md:351](../../README.md#L351). El repositorio no acredita un despliegue activo. Se requieren dos raíces de servicio, compilación del cliente con dependencias de build, hosting del resultado y fallback de navegación, arranque del backend y variables privadas en tiempo de ejecución. El proxy `server.proxy` pertenece al servidor de desarrollo. En el esquema documentado de dos servicios, una base de API vacía en producción dirige las peticiones hacia el frontend salvo que la infraestructura implemente su propio proxy. No hay manifiesto Railway, Dockerfile, configuración del servidor estático ni pipeline versionado para comprobar esos ajustes.

CORS permite credenciales para un solo origen configurado, con métodos y cabeceras enumerados. Axios solicita envío de credenciales. La cookie productiva es HttpOnly, Secure y SameSite=None, con vida de siete días. Para URLs en sitios distintos hay que verificar HTTPS, política del navegador para cookies de terceros, emisión y envío de la cookie, y preflight del origen real. El servidor configura `trust proxy` a un salto en ambos ambientes. La confianza debe corresponder a la topología y al acceso directo real del servicio. [server/server.js:29](../../server/server.js#L29), [server/server.js:43](../../server/server.js#L43), [client/src/utils/api.js:13](../../client/src/utils/api.js#L13) y [server/src/controllers/auth.controller.js:18](../../server/src/controllers/auth.controller.js#L18).

**Condición de portabilidad.** Los mismos fuentes sirven para ambos recorridos porque el navegador elige base en el build y el backend lee configuración al arrancar. Sigue habiendo aprovisionamiento manual de orígenes, puerto, servicios y credenciales. **La separación de datos queda sin demostrar.** Dos clústeres independientes con el mismo nombre lógico podrían estar aislados. Dos URI hacia el mismo clúster con permisos sobre `ServiciosEnc` podrían alcanzar los mismos documentos. Cambiar solo el nombre de base escrito en el path de la URI es insuficiente por la opción `dbName`. Antes de introducir una semilla o una migración, asignar credenciales de mínimo privilegio por entorno y validar el destino esperado sin registrar la URI.

## 9. Seguridad

Se usan como referencia conceptual las prácticas OWASP de control de acceso por operación y objeto, autenticación, gestión de sesiones, protección CSRF, validación contextual y registro seguro. La evaluación describe controles observables y exposición potencial. No se ha realizado una certificación, un escaneo de vulnerabilidades conocidas ni una prueba de intrusión.

| Control | Hecho verificado | Riesgo o comprobación pendiente |
|---|---|---|
| Hash de contraseña | El hook `pre('save')` comprueba `isModified` y ejecuta bcryptjs con sal de coste 10. Login y cambio contrastan con `compare`. [server/src/models/Usuario.model.js:126](../../server/src/models/Usuario.model.js#L126) y [server/src/controllers/usuarios.controller.js:164](../../server/src/controllers/usuarios.controller.js#L164) | El hook protege las escrituras que pasan por `save`. Una actualización directa de contraseña necesitaría equivalente explícito. El modelo aplica trim a contraseña y el login también, por lo que se modifica el significado de espacios exteriores. |
| Emisión y duración | El registro emite cookie antes de verificar el correo para tramitar esa verificación. Login firma id y rol por siete días. No se devuelve el JWT en el JSON de éxito. [server/src/controllers/auth.controller.js:100](../../server/src/controllers/auth.controller.js#L100), [server/src/controllers/auth.controller.js:255](../../server/src/controllers/auth.controller.js#L255) y [server/src/utils/jwt.js:5](../../server/src/utils/jwt.js#L5) | No se identificó verificación de versión de sesión, lista de revocación, renovación, issuer o audience explícitos. La API acepta el rol firmado hasta vencimiento. |
| Transporte y cierre | Cookie HttpOnly con atributos por ambiente. Logout limpia la cookie. Cambio de contraseña comprueba la contraseña actual y limpia la cookie de esa respuesta. [server/src/controllers/auth.controller.js:273](../../server/src/controllers/auth.controller.js#L273) y [server/src/controllers/usuarios.controller.js:181](../../server/src/controllers/usuarios.controller.js#L181) | Eliminar la cookie del navegador no invalida copias de un JWT ya emitido. La recuperación tampoco rota un indicador de sesión. Los navegadores y el proxy determinan el transporte efectivo. |
| Correo y recuperación | Código numérico aleatorio criptográfico de seis dígitos con vencimiento de diez minutos. Verificación y restablecimiento comparan el valor y limpian los campos tras éxito. [server/src/utils/verificacionCode.js:3](../../server/src/utils/verificacionCode.js#L3), [server/src/controllers/auth.controller.js:466](../../server/src/controllers/auth.controller.js#L466) y [server/src/controllers/auth.controller.js:597](../../server/src/controllers/auth.controller.js#L597) | Código almacenado en claro, impreso en consola y compartido por varias finalidades. La notificación dice 15 minutos. La recuperación revela si existe el email y reinicia el contador al emitir otro código. |
| Intentos y sanciones | La cuenta persiste `loginAttempts`, `verificationAttempts` y `lockUntil`. Un fallo puede generar bloqueo temporal y HTTP 429. Moderación usa `estado` y `fechaDesbloqueo`, independientes del bloqueo de intentos. [server/src/models/Usuario.model.js:111](../../server/src/models/Usuario.model.js#L111) y [server/src/controllers/auth.controller.js:160](../../server/src/controllers/auth.controller.js#L160) | Incrementos lectura/modificación/guardado sin actualización condicional. Sin cuota global o por origen observable en login, recuperación o reenvío. Faltan datos sobre límites externos. |
| Autorización funcional | Auditoría y administración de reportes agregan `isAdmin`. El middleware completo verifica existencia y correo, pero conserva el rol del token y no impone estado activo. El login todavía emite cookie con una sanción vigente. [server/src/routes/audit.routes.js:7](../../server/src/routes/audit.routes.js#L7), [server/src/middlewares/auth.middleware.js:42](../../server/src/middlewares/auth.middleware.js#L42) y [server/src/controllers/auth.controller.js:204](../../server/src/controllers/auth.controller.js#L204) | Mantener acceso limitado para apelar tiene sentido. Se necesita una matriz explícita de operaciones durante sanción y control de rol actual para acciones privilegiadas. Crear un servicio sí exige cuenta activa. [server/src/controllers/servicios.controller.js:81](../../server/src/controllers/servicios.controller.js#L81) |
| Acceso a objetos | Consultas de perfil propio usan `req.userId`. Para responder, cancelar, finalizar y valorar se comprueba actor implicado y estado. [server/src/controllers/servicios.controller.js:524](../../server/src/controllers/servicios.controller.js#L524), [server/src/controllers/servicios.controller.js:604](../../server/src/controllers/servicios.controller.js#L604) y [server/src/controllers/valoracion.controller.js:43](../../server/src/controllers/valoracion.controller.js#L43) | No extrapolar el control de una operación a todas las demás. La eliminación de cuenta y de foto está bajo auth simple. El borrado de cuenta comprueba historial, pero carece de reautenticación reciente. |
| Entradas y salidas | Zod aplica tipos, enums, longitudes, refinamientos y listas de caracteres por campo. En varios controladores se extraen campos individualmente. Existen proyecciones explícitas en perfil y sesión. [server/src/schemas/reporte.schema.js:8](../../server/src/schemas/reporte.schema.js#L8), [server/src/controllers/usuarios.controller.js:14](../../server/src/controllers/usuarios.controller.js#L14) y [server/src/controllers/auth.controller.js:640](../../server/src/controllers/auth.controller.js#L640) | Descartar el resultado del parse deja accesibles propiedades originales. Los cuerpos, queries, parámetros y HTML de salida requieren controles específicos. Una expresión regular de entrada no sustituye escape HTML ni protege toda consulta. |
| CORS y CSRF | Origen fijo con credenciales. Producción usa SameSite=None. Los parsers aceptan JSON y formularios URL-encoded. [server/server.js:35](../../server/server.js#L35) y [server/server.js:44](../../server/server.js#L44) | CORS administra el acceso del navegador a la respuesta. No se observa token CSRF ni rechazo general de operaciones mutantes por origen. Evaluar por ruta, tipo de cuerpo y topología. No se demostró una petición indebida exitosa. |
| Secretos y datos personales | Las claves de proveedores y JWT se toman del entorno. El detalle administrativo de usuario excluye solo contraseña y la auditoría puede incluir correo, nacimiento, dirección y coordenadas. [server/src/controllers/audit.controller.js:119](../../server/src/controllers/audit.controller.js#L119) y [server/src/controllers/servicios.controller.js:185](../../server/src/controllers/servicios.controller.js#L185) | Aplicar proyecciones positivas, mínimo acceso y retención. No se inspeccionaron secretos, configuración de plataformas ni logs reales. |
| Archivos y correo HTML | Multer limita una imagen en memoria a 5 MiB y comprueba el MIME declarado. Cloudinary transforma a 500×500. Plantillas interpolan datos en HTML. [server/src/utils/cloudinary.js:14](../../server/src/utils/cloudinary.js#L14) y [server/src/utils/emailService.js:47](../../server/src/utils/emailService.js#L47) | Validar contenido real y cuotas de carga. Escapar valores para su contexto. Las implicaciones de privacidad, render y recursos dependen de proveedores, contenido y tráfico. |
| Borde y errores | Hay respuestas genéricas y también detalles técnicos en un 500 de login. Morgan usa el mismo formato en ambos entornos. [server/src/controllers/auth.controller.js:264](../../server/src/controllers/auth.controller.js#L264) y [server/server.js:32](../../server/server.js#L32) | No se observan cabeceras de endurecimiento configuradas en Express ni evidencia sobre las del hosting. Mantener códigos internos correlacionables y respuestas públicas con datos mínimos. |

No se encontraron tokens de sesión gestionados por JavaScript del cliente. HttpOnly reduce la lectura directa del token por scripts. Una acción autenticada todavía necesita verificación de permisos, protección de peticiones y codificación de salidas. La pantalla de perfil inserta un motivo en HTML de SweetAlert. Confirmar origen y tratamiento de los datos existentes antes de evaluar impacto real. [client/src/pages/Usuarios/PerfilPersonal.jsx:123](../../client/src/pages/Usuarios/PerfilPersonal.jsx#L123).

## 10. Calidad y mantenibilidad

| Criterio | Evidencia y evaluación |
|---|---|
| Cohesión y separación | Directorios por tipo en backend y pantallas por dominio en frontend facilitan encontrar rutas, persistencia y presentación. Handlers largos coordinan validación, permisos, escritura, notificación y respuesta. [server/src/controllers/servicios.controller.js:63](../../server/src/controllers/servicios.controller.js#L63) y [server/src/controllers/valoracion.controller.js:64](../../server/src/controllers/valoracion.controller.js#L64). Una extracción valiosa sería aislar una operación con varias escrituras, con una sola política de confirmación. |
| Clean Code y consistencia | Servicios HTTP con métodos reconocibles y composición de middlewares facilitan lectura. Nombres como `auditLooger` y distintas formas de devolver datos imponen traducciones. En auditoría se usan valores `Usuario` y `USUARIO` para la entidad, relevante al filtrar por igualdad. [server/src/controllers/auth.controller.js:84](../../server/src/controllers/auth.controller.js#L84) y [server/src/controllers/audit.controller.js:441](../../server/src/controllers/audit.controller.js#L441). |
| SOLID y acoplamiento | Hay responsabilidad acotada en `useAuth`, validación y adaptador de carga. Los controladores importan modelos y adaptadores concretos y la entrada de Express también escucha. No hay evidencia de inversión sistemática de dependencias, interfaces de repositorio ni aplicación general de SOLID. Una factoría de app y separación del arranque mejorarían testabilidad con cambios pequeños. [server/server.js:59](../../server/server.js#L59) y [server/src/controllers/usuarios.controller.js:1](../../server/src/controllers/usuarios.controller.js#L1). |
| DRY | La instancia Axios elimina repetición en base URL y credenciales. Los esquemas de autenticación de cliente y servidor tienen el mismo texto, con versiones distintas de Zod. Otros divergen: edición de fecha existe en UI y falta en el esquema de edición del servidor. [client/src/schemas/usuario.schema.js:45](../../client/src/schemas/usuario.schema.js#L45) y [server/src/schemas/usuario.schema.js:8](../../server/src/schemas/usuario.schema.js#L8). Compartir reglas de transporte o ejemplos de contrato, conservando refinamientos visuales. |
| KISS y YAGNI | El uso de estado local, un contexto y módulos HTTP resulta suficiente para los flujos observados. Las dependencias con uso no evidenciado y el transporte de correo alternativo aumentan la superficie de mantenimiento. Antes de crear nuevas capas, justificar cada una con acoplamiento o duplicación observados. [client/src/context/AuthProvider.jsx:5](../../client/src/context/AuthProvider.jsx#L5) y [server/package.json:14](../../server/package.json#L14). |
| Excepciones y contratos | Los controladores repiten conversiones de identificadores, validación y catches. Algunas decisiones dependen de buscar texto de una excepción. [server/src/controllers/reportes.controller.js:81](../../server/src/controllers/reportes.controller.js#L81). Un error de dominio con código estable preservaría el mensaje traducible y el contrato del cliente. |
| Escalabilidad | Paginación y proyecciones reducen transferencias en algunos recursos. Búsquedas con regex, límites abiertos, arrays embebidos, agregación de apelaciones sin recorte y varias consultas al arrancar cada sesión condicionan coste. [server/src/controllers/profesional.controller.js:419](../../server/src/controllers/profesional.controller.js#L419), [server/src/controllers/audit.controller.js:311](../../server/src/controllers/audit.controller.js#L311) y [server/src/controllers/auth.controller.js:650](../../server/src/controllers/auth.controller.js#L650). Verificar índices y cardinalidad con datos representativos antes de optimizar. |
| Documentación y entrega | README explica dos servicios, proxy e instalaciones. Faltan contrato de API, matriz de permisos, runbook de restauración y receta versionada del host estático. Dos lockfiles permiten instalaciones reproducibles dentro de versiones de Node compatibles. No se identificó CI/CD versionado. |

### Contraste entre documentación e implementación

| Referencia documental | Resultado del contraste |
|---|---|
| [README.md:199](../../README.md#L199) | La guía describe crear al primer administrador si no existe otro. El código busca el email configurado y retorna ante cualquier cuenta coincidente, independientemente del rol. [server/config/initAdmin.config.js:17](../../server/config/initAdmin.config.js#L17) |
| [README.md:181](../../README.md#L181) y [README.md:251](../../README.md#L251) | Los puertos documentados funcionan bajo la configuración indicada. El servidor por omisión escucha en 5000 y el proxy apunta a 8000. [server/server.js:65](../../server/server.js#L65) y [client/vite.config.js:14](../../client/vite.config.js#L14) |
| [README.md:186](../../README.md#L186) | `LOCK_TIME` documentado, `LOCK_TIME_MS` consumido. [server/src/controllers/auth.controller.js:12](../../server/src/controllers/auth.controller.js#L12) |
| [README.md:53](../../README.md#L53) y [README.md:191](../../README.md#L191) | Nodemailer y Brevo existen en el árbol. En el flujo activo se usa la API de Brevo, con `SMTP_USER` como remitente. [server/src/utils/emailService.js:3](../../server/src/utils/emailService.js#L3) |
| [README.md:55](../../README.md#L55) y [README.md:345](../../README.md#L345) | Swagger está declarado, falta integración visible. La lista de comandos frontend de la guía omite build, lint y preview que sí se declaran. [server/server.js:49](../../server/server.js#L49) y [client/package.json:6](../../client/package.json#L6) |
| [README.md:406](../../README.md#L406) | El ignore del servidor cubre `.env`. El del cliente cubre `*.local` pero carece de regla general para `.env`, y no hay ignore raíz versionado. No se deduce que se haya publicado un secreto. [server/.gitignore:1](../../server/.gitignore#L1) y [client/.gitignore:10](../../client/.gitignore#L10) |
| [README.md:477](../../README.md#L477) | Describe credenciales y acceso de red de Atlas, sin explicar el override DNS del commit analizado ni el nombre fijo de base. [server/server.js:22](../../server/server.js#L22) y [server/config/Db.config.js:12](../../server/config/Db.config.js#L12) |
| [README.md:490](../../README.md#L490) | La guía habla de cifrado. La implementación usa un hash salado unidireccional con bcryptjs. [server/src/models/Usuario.model.js:133](../../server/src/models/Usuario.model.js#L133) |
| [README.md:351](../../README.md#L351) y [client/README.md:3](../../client/README.md#L3) | Hay una topología de Railway documentada y una plantilla genérica en el cliente. El estado y las opciones del servicio hospedado quedan fuera de las fuentes. |

## 11. Testing y aseguramiento de calidad

| Área | Evidencia disponible | Alcance verificable |
|---|---|---|
| Unidad | Se declaran Mocha y Chai. [server/package.json:34](../../server/package.json#L34) | Ninguna suite o configuración de ejecución identificada en el árbol versionado. La función de horarios y las reglas de validación son candidatas para casos de borde. |
| Integración HTTP/DB | Se declara Supertest. [server/package.json:38](../../server/package.json#L38) | No hay fixtures, base de prueba, pruebas de rutas ni script test. Separar `app` de `listen` permitiría probar middleware y respuestas sin el bootstrap de administrador. |
| E2E | Los manifiestos y el inventario carecen de suite y runner E2E. [client/package.json:27](../../client/package.json#L27) | Flujos entre navegador, cookie, proxy y API quedan sin una comprobación automatizada visible. |
| Manual | Diez comprobaciones propuestas en [README.md:417](../../README.md#L417): carga, registro, login, correo, perfil, foto, búsqueda, solicitudes, alta y panel de administración. | Son instrucciones manuales. No incluyen evidencia de ejecución, casos de denegación, recuperación ante fallo parcial o simultaneidad. |
| Análisis estático | ESLint plano sobre JS/JSX del cliente, dist excluido, JS recomendado, plugins de hooks y refresh, globals del navegador y excepción a variables sin uso. [client/eslint.config.js:7](../../client/eslint.config.js#L7) | No hay configuración equivalente del servidor. Un control de identificadores sin declarar en backend habría ayudado a detectar el fallo de sanciones. |
| Compilación y automatización | Vite build y preview declarados. [client/package.json:8](../../client/package.json#L8). El backend ejecuta JS directamente. | Sin pipeline, artefacto de CI, umbral de cobertura ni reporte de cobertura versionados. No corresponde asignar un porcentaje. |

No se ejecutaron pruebas, lint, build, scripts npm ni la aplicación. La existencia de una herramienta de testing se registró por separado de una suite y de un resultado de ejecución.

## 12. Catálogo de patrones reutilizables

La clasificación se aplica a la pieza descrita. **D** = reutilizable directamente. **A** = reutilizable con adaptaciones. **E** = específico del dominio de ServiciosEnc. **N** = no recomendado para reutilización. La complejidad expresa el coste de adaptar la idea en un sistema que ya tiene usuarios y datos. Las fichas N documentan implementaciones que conviene sustituir.

### P01 · Instancia Axios y servicios de dominio

- **Clase A. Problema.** Evitar que cada pantalla conozca host, prefijo y transporte de sesión.
- **Implementación y dependencias.** Una instancia fija baseURL y withCredentials. Cinco módulos expresan operaciones por nombre. Depende de Axios, Vite. [client/src/utils/api.js:3](../../client/src/utils/api.js#L3) y [client/src/utils/Services/usuarios.service.js:3](../../client/src/utils/Services/usuarios.service.js#L3).
- **Beneficio, limitaciones y riesgo.** Permite cambiar el destino en un punto. El interceptor redirige globalmente y el timeout no está fijado.
- **Complejidad y adaptación propuesta.** Baja. Conservar contratos de respuesta existentes, validar el origen en build y distinguir 401 de fallo de red.

### P02 · Proxy local bajo el prefijo de la API

- **Clase A. Problema.** Desarrollar frontend y backend en puertos independientes.
- **Implementación y dependencias.** Vite reenvía /api sin reescribir el path, con destino fijo en 8000. Depende de Vite. [client/vite.config.js:10](../../client/vite.config.js#L10) y [server/server.js:50](../../server/server.js#L50).
- **Beneficio, limitaciones y riesgo.** Simplifica cookies y URL relativas en local. Puede ocultar problemas CORS y SameSite propios de los dos orígenes productivos.
- **Complejidad y adaptación propuesta.** Baja. Alinear puertos con configuración documentada y comprobar además la topología real en un ambiente aislado.

### P03 · Conectar Mongo antes de escuchar

- **Clase A. Problema.** Evitar aceptar tráfico sin almacén disponible.
- **Implementación y dependencias.** El arranque espera a Mongoose y al intento de inicialización. El conector vuelve a lanzar errores. Depende de Mongoose, Node, dotenv. [server/config/Db.config.js:9](../../server/config/Db.config.js#L9) y [server/server.js:59](../../server/server.js#L59).
- **Beneficio, limitaciones y riesgo.** Orden visible de dependencias. El nombre fijo y la captura no fatal de errores complican el aislamiento y diagnóstico.
- **Complejidad y adaptación propuesta.** Media. Validar base y permisos esperados por entorno, fijar política de salida y separar app de bootstrap.

### P04 · Resolutores DNS alternativos para SRV

- **Clase A. Problema.** Permitir descubrimiento de Atlas en redes de desarrollo con resolutor defectuoso.
- **Implementación y dependencias.** Se llama a setServers en todo entorno no productivo antes de conectar. Depende de Módulo estándar node:dns, driver vía Mongoose. [server/server.js:8](../../server/server.js#L8) y [server/server.js:22](../../server/server.js#L22).
- **Beneficio, limitaciones y riesgo.** Elimina edición manual entre local y producción. Cambia globalmente el resolver del proceso y depende de salida a DNS público.
- **Complejidad y adaptación propuesta.** Baja. Hacerlo optativo, documentar diagnóstico y conservar DNS privado donde corresponda.

### P05 · Semilla de administrador en cada arranque

- **Clase N. Problema.** Aprovisionar una primera cuenta operativa.
- **Implementación y dependencias.** Consulta por email y, si falta, guarda usuario admin activo y verificado. Depende de Mongoose, hook bcryptjs, variables de bootstrap. [server/config/initAdmin.config.js:12](../../server/config/initAdmin.config.js#L12) y [server/server.js:63](../../server/server.js#L63).
- **Beneficio, limitaciones y riesgo.** Facilita el primer arranque académico. Un cambio de email o destino puede crear otro privilegio, y errores de alta se ocultan al proceso.
- **Complejidad y adaptación propuesta.** Media. Sustituir por aprovisionamiento explícito e idempotente con trazabilidad, sin recrear ni sobrescribir identidades históricas.

### P06 · Router compuesto por política y controlador

- **Clase D. Problema.** Saber qué control precede a cada operación.
- **Implementación y dependencias.** El router administrativo encadena autenticación, autorización y handler. La composición admite validación de cuerpo. Depende de Express Router. [server/src/routes/audit.routes.js:7](../../server/src/routes/audit.routes.js#L7) y [server/src/routes/reportes.routes.js:9](../../server/src/routes/reportes.routes.js#L9).
- **Beneficio, limitaciones y riesgo.** Se revisa el perímetro al leer la ruta. La garantía depende de la implementación de cada middleware.
- **Complejidad y adaptación propuesta.** Baja. Trasladar el orden y el estilo declarativo. Definir roles de Heladeria y verificar cada operación de su inventario.

### P07 · JWT en cookie HttpOnly

- **Clase A. Problema.** Reconstruir identidad sin almacenar tokens en el estado persistente del navegador.
- **Implementación y dependencias.** Firma id y rol, emite cookie, verifica en middleware y ofrece /me. Depende de jsonwebtoken, cookie-parser, Express, Axios. [server/src/utils/jwt.js:5](../../server/src/utils/jwt.js#L5), [server/src/controllers/auth.controller.js:15](../../server/src/controllers/auth.controller.js#L15) y [server/src/middlewares/auth.middleware.js:29](../../server/src/middlewares/auth.middleware.js#L29).
- **Beneficio, limitaciones y riesgo.** Simplifica el cliente. Duración de siete días, rol obsoleto, falta de revocación y CSRF condicionado por topología.
- **Complejidad y adaptación propuesta.** Alta. Migrar sesiones compatible y gradualmente, definir versión de sesión y política CSRF antes de cambiar cookies.

### P08 · Comprobación de acceso por objeto

- **Clase A. Problema.** Evitar que un usuario autenticado consulte o cambie registros ajenos.
- **Implementación y dependencias.** Detalle de servicio identifica cliente o profesional asignado antes de proyectar información. Depende de Express, modelos Mongoose. [server/src/controllers/servicios.controller.js:332](../../server/src/controllers/servicios.controller.js#L332) y [server/src/controllers/valoracion.controller.js:43](../../server/src/controllers/valoracion.controller.js#L43).
- **Beneficio, limitaciones y riesgo.** Protege registros individuales. Repetición manual entre handlers facilita omisiones.
- **Complejidad y adaptación propuesta.** Media. Traducir la relación a sucursal, empleado u otro ámbito solo si existe en el dominio destinatario. Cubrir propietario, tercero y rol privilegiado.

### P09 · Hook de hash en persistencia

- **Clase A. Problema.** Evitar guardar la contraseña en claro o recalcularla en cada edición.
- **Implementación y dependencias.** Pre-save condiciona hash a una contraseña cambiada y el controlador usa compare. Depende de Mongoose, bcryptjs. [server/src/models/Usuario.model.js:126](../../server/src/models/Usuario.model.js#L126) y [server/src/controllers/usuarios.controller.js:165](../../server/src/controllers/usuarios.controller.js#L165).
- **Beneficio, limitaciones y riesgo.** Centraliza una invariante de escritura. Actualizaciones por query pueden saltarse hooks de documento.
- **Complejidad y adaptación propuesta.** Media. Inventariar formatos históricos y caminos de escritura, nunca aplicar hash masivo sobre hashes existentes, medir coste con infraestructura de prueba.

### P10 · Esquema Zod en la frontera HTTP

- **Clase A. Problema.** Rechazar tipos o combinaciones inválidas antes del handler.
- **Implementación y dependencias.** Una factoría recibe un esquema y devuelve middleware. Los refinamientos comprueban campos dependientes. Depende de Zod, Express. [server/src/middlewares/validator.middleware.js:2](../../server/src/middlewares/validator.middleware.js#L2) y [server/src/schemas/servicios.schema.js:46](../../server/src/schemas/servicios.schema.js#L46).
- **Beneficio, limitaciones y riesgo.** Reglas declarativas y mensajes consistentes. Se descartan coerciones, defaults y proyección del objeto parseado.
- **Complejidad y adaptación propuesta.** Media. Entregar el resultado parseado al handler, validar query y params, registrar primero qué aceptarían los clientes existentes.

### P11 · Formulario con resolver y callbacks

- **Clase A. Problema.** Coordinar errores por campo, envío y actualización de la pantalla padre.
- **Implementación y dependencias.** Hook Form registra inputs, resolver aplica el esquema, la mutación usa un servicio y el padre recibe onSuccess. Depende de React, react-hook-form, @hookform/resolvers, Zod. [client/src/pages/Usuarios/EditarPerfil.jsx:9](../../client/src/pages/Usuarios/EditarPerfil.jsx#L9) y [client/src/pages/Auth/Registro.jsx:13](../../client/src/pages/Auth/Registro.jsx#L13).
- **Beneficio, limitaciones y riesgo.** Ciclo reutilizable. Depende de forma de datos, reglas visuales y respuesta del servicio.
- **Complejidad y adaptación propuesta.** Baja. Extraer presentación de campo/error solo al repetirse y mantener el servidor como autoridad del contrato.

### P12 · Layout con Outlet y páginas agrupadas

- **Clase D. Problema.** Compartir navegación y localizar piezas de cada pantalla.
- **Implementación y dependencias.** MainLayout contiene Navbar y Outlet. Las páginas y componentes internos se agrupan por ámbito. Depende de React, React Router. [client/src/components/MainLayout.jsx:4](../../client/src/components/MainLayout.jsx#L4) y [client/src/App.jsx:44](../../client/src/App.jsx#L44).
- **Beneficio, limitaciones y riesgo.** Reduce duplicación visual. Los guards de UI solo guían navegación.
- **Complejidad y adaptación propuesta.** Baja. Aplicar primero a un conjunto de rutas manteniendo sus URL y el comportamiento al recargar.

### P13 · Contexto de sesión y recuperación mediante /me

- **Clase A. Problema.** Rehidratar sesión al abrir o recargar una SPA.
- **Implementación y dependencias.** Proveedor agrupa user, loading y métodos. El hook verifica que existe proveedor. Depende de React Context, Axios. [client/src/context/AuthProvider.jsx:10](../../client/src/context/AuthProvider.jsx#L10) y [client/src/context/useAuth.js:4](../../client/src/context/useAuth.js#L4).
- **Beneficio, limitaciones y riesgo.** Evita sincronizar JWT en varias pantallas. Las consultas de negocio dentro de /me elevan coste y una caída se trata como logout.
- **Complejidad y adaptación propuesta.** Media. Mantener /me mínimo y diferenciar anonimato, expiración y error transitorio. Separar indicadores de negocio cuando tengan otro ciclo de actualización.

### P14 · Listados paginados y proyecciones

- **Clase A. Problema.** Acotar respuestas REST y no enviar documentos completos.
- **Implementación y dependencias.** El listado profesional selecciona campos, carga usuario mínimo y devuelve conteo. El detalle de servicio construye DTO por actor. Depende de Mongoose, Express. [server/src/controllers/profesional.controller.js:441](../../server/src/controllers/profesional.controller.js#L441) y [server/src/controllers/servicios.controller.js:349](../../server/src/controllers/servicios.controller.js#L349).
- **Beneficio, limitaciones y riesgo.** Reduce datos transferidos. El límite está bajo control del cliente y la paginación no es uniforme.
- **Complejidad y adaptación propuesta.** Media. Adoptar contrato estable, límites del servidor, orden determinista e índices según consultas y volumen.

### P15 · Auditoría funcional por evento

- **Clase A. Problema.** Responder quién hizo qué sobre qué registro.
- **Implementación y dependencias.** Helper persiste actor, acción, entidad, objeto, detalles y metadatos. La lista administrativa omite datos extensos. Depende de Mongoose, middleware admin. [server/src/utils/auditLooger.js:3](../../server/src/utils/auditLooger.js#L3) y [server/src/controllers/audit.controller.js:60](../../server/src/controllers/audit.controller.js#L60).
- **Beneficio, limitaciones y riesgo.** Consulta por actor y actividad. Fallos capturados, categorías inconsistentes y datos libres pueden debilitar evidencia y privacidad.
- **Complejidad y adaptación propuesta.** Media. Definir eventos mínimos, lista de campos, retención, correlación y qué mutaciones exigen entrega duradera.

### P16 · Catches por controlador y mensajes como contrato

- **Clase N. Problema.** Transformar fallos en respuestas HTTP.
- **Implementación y dependencias.** Cada handler decide el status. Un controlador clasifica errores por subcadena de su mensaje. Depende de Express. [server/src/controllers/reportes.controller.js:81](../../server/src/controllers/reportes.controller.js#L81) y [server/src/controllers/auth.controller.js:264](../../server/src/controllers/auth.controller.js#L264).
- **Beneficio, limitaciones y riesgo.** Ofrece mensajes locales pero deriva en formatos inconsistentes y exposición de detalles internos.
- **Complejidad y adaptación propuesta.** Media. Introducir errores tipados y middleware al final de la cadena, manteniendo temporalmente las claves consumidas por la SPA.

### P17 · Documentación OpenAPI solo en dependencias

- **Clase N. Problema.** Ofrecer un contrato consumible por equipos y herramientas.
- **Implementación y dependencias.** El manifiesto incluye swagger-jsdoc y swagger-ui-express. El arranque no genera ni monta la especificación. Depende de Dependencias Swagger declaradas. [server/package.json:30](../../server/package.json#L30) y [server/server.js:49](../../server/server.js#L49).
- **Beneficio, limitaciones y riesgo.** No hay contrato reutilizable en este estado. Confundir paquetes instalables con documentación vigente crea falsas expectativas.
- **Complejidad y adaptación propuesta.** Media. Empezar por una ruta real, modelar respuestas y cookie, comprobar el contrato en CI y decidir quién puede ver la UI.

### P18 · Despliegue de cliente y API independientes

- **Clase A. Problema.** Construir la interfaz y configurar el servidor con ciclos distintos.
- **Implementación y dependencias.** README describe dos servicios Railway. Cliente tiene build y servidor tiene start. Depende de Vite, Node, plataforma con hosting estático y HTTPS. [README.md:351](../../README.md#L351), [client/package.json:8](../../client/package.json#L8) y [server/package.json:7](../../server/package.json#L7).
- **Beneficio, limitaciones y riesgo.** Permite versionar despliegues por paquete. Sin configuración versionada del hosting y con URL incrustada existe riesgo de desalineación.
- **Complejidad y adaptación propuesta.** Media. Documentar raíces, build/start, fallback SPA, healthcheck y compatibilidad de dos versiones consecutivas.

### P19 · Sanciones por reportes y banderas

- **Clase E. Problema.** Aplicar reglas del mercado de profesionales.
- **Implementación y dependencias.** Evalúa ventanas temporales y modifica reportes, usuario y perfil. Depende de Mongoose, auditoría, correo. [server/src/utils/reportesLogic.js:35](../../server/src/utils/reportesLogic.js#L35) y [server/src/utils/reportesLogic.js:132](../../server/src/utils/reportesLogic.js#L132).
- **Beneficio, limitaciones y riesgo.** Ejemplifica una regla temporal. Sus umbrales y actores son propios, y hay escrituras parciales y una llamada sin importación.
- **Complejidad y adaptación propuesta.** Alta. Conservar la lección sobre probar transiciones y fallos. Diseñar cualquier política del destinatario con sus propios requisitos.

### P20 · Adaptador de carga de imágenes

- **Clase A. Problema.** Aislar multipart y el proveedor remoto de los componentes React.
- **Implementación y dependencias.** Servicio construye FormData, router limita a un campo y helper envía un buffer por stream. Depende de Multer, Cloudinary, Axios. [client/src/utils/Services/usuarios.service.js:19](../../client/src/utils/Services/usuarios.service.js#L19), [server/src/routes/usuarios.routes.js:15](../../server/src/routes/usuarios.routes.js#L15) y [server/src/utils/cloudinary.js:28](../../server/src/utils/cloudinary.js#L28).
- **Beneficio, limitaciones y riesgo.** Separa HTTP del SDK. En reemplazo se borra la imagen vigente antes de confirmar la nueva y se deduce el id desde una URL.
- **Complejidad y adaptación propuesta.** Media. Persistir identificador del proveedor, validar contenido y diferir limpieza hasta confirmar la nueva referencia.

### P21 · Transporte de correo separado

- **Clase A. Problema.** Evitar distribuir el SDK entre routers y frontend.
- **Implementación y dependencias.** emailService configura remitente, construye mensajes y encapsula el envío transaccional por API. Depende de SDK de Brevo. [server/src/utils/emailService.js:3](../../server/src/utils/emailService.js#L3) y [server/src/utils/emailService.js:41](../../server/src/utils/emailService.js#L41).
- **Beneficio, limitaciones y riesgo.** Un punto de integración. Las plantillas, el contenido y el manejo de fallos siguen acoplados, sin reintento durable.
- **Complejidad y adaptación propuesta.** Media. Definir interfaz mínima comprobable, escapar texto y distinguir notificaciones opcionales de entregas indispensables.

**Fragmento representativo de P06.** La declaración del router permite revisar la secuencia de controles de la operación en una sola línea. [server/src/routes/audit.routes.js:7](../../server/src/routes/audit.routes.js#L7).

```js
router.get('/', authMiddleware, isAdmin, getAuditLogs);
```

**Mejora propuesta de P10.** El fragmento ilustra el cambio semántico importante para un nuevo handler. Debe incorporarse después de verificar sus consumidores y manteniendo el tratamiento de errores del middleware.

```js
const entrada = schema.parse(req.body);
req.body = entrada;
next();
```

## 13. Hallazgos y oportunidades de mejora

La severidad pondera el alcance potencial sobre identidad, datos, integridad y operación. **Crítico** se reserva para un efecto de máximo impacto respaldado por el alcance observado. No se asignó a ningún hallazgo. **Alto** requiere atención previa a trasladar ese control a producción. **Medio** afecta fiabilidad o requiere condiciones adicionales. **Bajo** agrupa defectos de menor alcance y deuda localizada. **Informativo** señala límites de evidencia. El esfuerzo es relativo al cambio en ServiciosEnc, sin estimación de calendario.

### H01 · Alto · Códigos de verificación y recuperación expuestos

- **Evidencia y archivos.** El generador escribe email y código en consola. El modelo conserva el código en claro y se reutiliza para recuperación. [server/src/utils/verificacionCode.js:10](../../server/src/utils/verificacionCode.js#L10), [server/src/models/Usuario.model.js:104](../../server/src/models/Usuario.model.js#L104) y [server/src/controllers/auth.controller.js:529](../../server/src/controllers/auth.controller.js#L529).
- **Impacto potencial.** Un lector de logs o de campos excesivamente expuestos podría obtener una prueba de posesión vigente.
- **Recomendación.** Eliminar los logs de códigos en origen, restringir acceso/retención, guardar verificador protegido por clave con propósito y caducidad. Revisar exposición histórica bajo autorización.
- **Esfuerzo y dependencias.** Bajo para el log, medio para persistencia. Coordinar con H04.
- **Estado de verificación.** Hecho estático. Acceso a logs e incidentes desconocidos.

### H02 · Alto · Autorización con privilegio y estado desactualizables

- **Evidencia y archivos.** Se carga el usuario, pero se mantiene el rol del JWT. El middleware general solo exige verificación. Login emite sesión también al sancionado. [server/src/middlewares/auth.middleware.js:42](../../server/src/middlewares/auth.middleware.js#L42), [server/src/middlewares/auth.middleware.js:74](../../server/src/middlewares/auth.middleware.js#L74) y [server/src/controllers/auth.controller.js:255](../../server/src/controllers/auth.controller.js#L255).
- **Impacto potencial.** Una sesión puede conservar privilegios tras una modificación y una sanción no cubre uniformemente todas las operaciones.
- **Recomendación.** Resolver rol/estado actuales, autorizar por capacidad y preservar explícitamente acceso a apelación y consulta propia.
- **Esfuerzo y dependencias.** Medio. Requiere matriz de permisos y H05.
- **Estado de verificación.** Reglas verificadas. Impacto concreto sujeto al cambio de estado y operación.

### H03 · Alto · Transiciones de verificación, cambio de correo y sanción mezcladas

- **Evidencia y archivos.** Cambio de email bajo auth simple escribe estado pendiente sin reautenticación reciente. Verificar establece activo. Recuperación y verificación comparten almacenamiento. [server/src/routes/auth.routes.js:13](../../server/src/routes/auth.routes.js#L13), [server/src/controllers/auth.controller.js:387](../../server/src/controllers/auth.controller.js#L387) y [server/src/controllers/auth.controller.js:486](../../server/src/controllers/auth.controller.js#L486).
- **Impacto potencial.** La identidad de recuperación y la vigencia de una sanción pueden cambiar fuera del flujo administrativo previsto.
- **Recomendación.** Separar verificación de email del estado de moderación, exigir autenticación reciente al cambiar identidad y vincular cada desafío a finalidad y destino.
- **Esfuerzo y dependencias.** Medio/alto. Depende de modelo de estados y política H02.
- **Estado de verificación.** Asignaciones verificadas. No se ejercitaron secuencias.

### H04 · Alto · Respuestas administrativas pueden incluir el desafío activo

- **Evidencia y archivos.** El detalle de usuario excluye solo password y devuelve el documento restante. [server/src/controllers/audit.controller.js:119](../../server/src/controllers/audit.controller.js#L119) y [server/src/controllers/audit.controller.js:129](../../server/src/controllers/audit.controller.js#L129).
- **Impacto potencial.** Un privilegiado autorizado a consultar el perfil podría recibir información de recuperación innecesaria. La vista puede ocultarla mientras el JSON ya la contiene.
- **Recomendación.** Usar proyección positiva y DTO por finalidad, marcar campos internos de exclusión por defecto y probar el cuerpo serializado.
- **Esfuerzo y dependencias.** Bajo. Coordinar con H01 y vistas administrativas.
- **Estado de verificación.** Exposición estructural verificada, condicionada a que existan esos campos.

### H05 · Alto · JWT vigentes tras recuperación o cambio de contraseña

- **Evidencia y archivos.** Firma con vigencia de siete días. El middleware valida firma sin versión. Cambiar contraseña limpia una cookie y recuperar actualiza documento. [server/src/utils/jwt.js:8](../../server/src/utils/jwt.js#L8), [server/src/controllers/usuarios.controller.js:194](../../server/src/controllers/usuarios.controller.js#L194) y [server/src/controllers/auth.controller.js:608](../../server/src/controllers/auth.controller.js#L608).
- **Impacto potencial.** Una sesión anterior puede seguir siendo aceptada tras un evento de seguridad.
- **Recomendación.** Versionar sesiones o guardar revocación. Definir explícitamente si logout revoca una o todas. Migrar sin bloquear a usuarios legítimos por sorpresa.
- **Esfuerzo y dependencias.** Medio. Afecta compatibilidad del token y H02.
- **Estado de verificación.** Ausencia de invalidación verificada en código. Sin prueba con sesiones reales.

### H06 · Alto · Nombre de base forzado y semilla en arranque

- **Evidencia y archivos.** Mongoose fija dbName y el arranque busca y puede crear un administrador en el destino conectado. [server/config/Db.config.js:11](../../server/config/Db.config.js#L11) y [server/server.js:59](../../server/server.js#L59).
- **Impacto potencial.** Si las credenciales alcanzan el mismo clúster/base, una operación local podría tocar datos o roles productivos.
- **Recomendación.** Separar permisos y destinos en infraestructura, validar nombre esperado y habilitar semilla solo mediante acción explícita. No experimentar con producción.
- **Esfuerzo y dependencias.** Medio. Requiere responsable de datos e infraestructura.
- **Estado de verificación.** Nombre fijo y secuencia verificados. Colisión efectiva no comprobada.

### H07 · Alto · Sanción automática incompleta tras persistir cambios

- **Evidencia y archivos.** La utilidad importa otra función de correo. Tras procesar reportes y guardar al usuario, invoca un identificador sin definir antes de desactivar el perfil. El controlador ya guardó el reporte. [server/src/utils/reportesLogic.js:5](../../server/src/utils/reportesLogic.js#L5), [server/src/utils/reportesLogic.js:77](../../server/src/utils/reportesLogic.js#L77), [server/src/utils/reportesLogic.js:136](../../server/src/utils/reportesLogic.js#L136) y [server/src/controllers/reportes.controller.js:61](../../server/src/controllers/reportes.controller.js#L61).
- **Impacto potencial.** La rama de sanción puede dar 500 después de modificar registros. El perfil puede quedar activo y un reintento encontrará estado distinto.
- **Recomendación.** Corregir el import, hacer atómica la mutación del dominio cuando sea viable, enviar correo después de confirmar y conciliar estados históricos con revisión previa.
- **Esfuerzo y dependencias.** Medio. Integridad antes de reintentos y notificaciones.
- **Estado de verificación.** Referencia sin definición y orden verificados. Cantidad de registros afectados desconocida.

### H08 · Medio · Abuso de recuperación y enumeración de cuentas

- **Evidencia y archivos.** La recuperación revela inexistencia, reinicia contador y dispara correo. El reenvío también reinicia intentos. [server/src/controllers/auth.controller.js:314](../../server/src/controllers/auth.controller.js#L314) y [server/src/controllers/auth.controller.js:523](../../server/src/controllers/auth.controller.js#L523).
- **Impacto potencial.** Puede exponer existencia de identidades y consumir cuota de correo. El límite por desafío no fija el ritmo de emisión.
- **Recomendación.** Responder uniformemente, limitar emisión y comparación por cuenta y origen, usar contadores atómicos y expiración inequívoca.
- **Esfuerzo y dependencias.** Medio. Definir límites y métricas evitando bloqueo abusivo de usuarios.
- **Estado de verificación.** Código verificado. Capacidad de abuso y límites del proveedor pendientes.

### H09 · Medio · CSRF y topología de cookie por validar

- **Evidencia y archivos.** Cookie SameSite=None productiva, parsers JSON y URL-encoded, CORS con credenciales. [server/src/controllers/auth.controller.js:18](../../server/src/controllers/auth.controller.js#L18) y [server/server.js:35](../../server/server.js#L35).
- **Impacto potencial.** Una operación que acepte cookie y contenido de formulario podría recibir una acción no consentida. Restricciones de cookies de terceros también pueden impedir el login legítimo.
- **Recomendación.** Según topología, preferir mismo sitio o validar origen y token CSRF de mutaciones. Confirmar cookies y preflight en staging.
- **Esfuerzo y dependencias.** Medio. Depende de dominios, proxy y clientes.
- **Estado de verificación.** Riesgo condicionado al navegador, método y formato aceptado.

### H10 · Medio · Cuerpos parseados se descartan y contratos divergen

- **Evidencia y archivos.** parse valida pero no sustituye req.body. La UI edita fecha y aplica mínimo de 18 años. El esquema de edición servidor omite fecha y su utilidad acepta desde 10. Para registro Zod admite vacío y el handler exige fecha. [server/src/middlewares/validator.middleware.js:4](../../server/src/middlewares/validator.middleware.js#L4), [server/src/utils/dateValidacion.js:3](../../server/src/utils/dateValidacion.js#L3), [server/src/controllers/usuarios.controller.js:53](../../server/src/controllers/usuarios.controller.js#L53) y [server/src/schemas/auth.schema.js:59](../../server/src/schemas/auth.schema.js#L59).
- **Impacto potencial.** Diferentes caminos pueden aplicar límites distintos o admitir propiedades fuera del esquema. No hay evidencia de asignación masiva indiscriminada.
- **Recomendación.** Decidir contrato autoritativo, incluir todos los campos admitidos, usar datos parseados y pruebas con registros preexistentes.
- **Esfuerzo y dependencias.** Medio. Requiere decisión funcional de edades y compatibilidad del cliente.
- **Estado de verificación.** Divergencias verificadas.

### H11 · Medio · Validaciones incompatibles de la solicitud y valoración

- **Evidencia y archivos.** El payload de domicilio omite la bandera que activa la comprobación condicional. Zod admite comentario de valoración de 500 caracteres y el modelo limita a 300. [client/src/pages/Servicios/CrearServicio.jsx:187](../../client/src/pages/Servicios/CrearServicio.jsx#L187), [server/src/schemas/servicios.schema.js:48](../../server/src/schemas/servicios.schema.js#L48), [server/src/schemas/valoraciones.schema.js:21](../../server/src/schemas/valoraciones.schema.js#L21) y [server/src/models/Valoracion.model.js:28](../../server/src/models/Valoracion.model.js#L28).
- **Impacto potencial.** La restricción de domicilio no se activa en el flujo ordinario y un texto válido en la frontera puede fallar al persistir.
- **Recomendación.** Alinear payload, esquema, modelo y mensajes, definiendo una fuente por invariante y ejemplos límite.
- **Esfuerzo y dependencias.** Bajo/medio. Coordinar cliente y API según H10.
- **Estado de verificación.** Contratos verificados estáticamente.

### H12 · Medio · Operaciones de varios documentos sin atomicidad

- **Evidencia y archivos.** La valoración guarda reseña, servicio y promedio por separado, calculando el promedio desde una lectura previa. Existe índice único por servicio. [server/src/controllers/valoracion.controller.js:72](../../server/src/controllers/valoracion.controller.js#L72) y [server/src/models/Valoracion.model.js:32](../../server/src/models/Valoracion.model.js#L32).
- **Impacto potencial.** Un fallo deja una reseña sin reflejarse en el agregado. Valoraciones simultáneas de servicios distintos pueden perder actualizaciones del mismo profesional.
- **Recomendación.** Conservar la fuente primaria, derivar o actualizar agregados atómicamente y asegurar idempotencia. Reconciliar duplicados antes de imponer índices.
- **Esfuerzo y dependencias.** Medio/alto. Depende de topología Mongo e históricos.
- **Estado de verificación.** Secuencia verificada. Impacto bajo fallos/concurrencia pendiente.

### H13 · Medio · Paginación aparente en apelaciones y búsquedas sin tope

- **Evidencia y archivos.** El agregado de apelaciones ordena y devuelve el conjunto completo pero calcula páginas. La UI envía page y limit. Búsqueda profesional construye regex del usuario y aplica limit sin máximo. [server/src/controllers/audit.controller.js:311](../../server/src/controllers/audit.controller.js#L311), [client/src/pages/Auditoria/Apelaciones.jsx:25](../../client/src/pages/Auditoria/Apelaciones.jsx#L25) y [server/src/controllers/profesional.controller.js:407](../../server/src/controllers/profesional.controller.js#L407).
- **Impacto potencial.** Las páginas pueden repetirse y el coste de CPU, transferencia o consulta puede crecer con datos y búsquedas.
- **Recomendación.** Aplicar límite y desplazamiento en el pipeline, validar límites y patrones, ordenar establemente. Medir antes de crear índices.
- **Esfuerzo y dependencias.** Bajo/medio. Requiere ejemplos de contrato y volumen de referencia.
- **Estado de verificación.** Defecto de paginación verificado. Coste potencial sin medir.

### H14 · Medio · Errores y logs de seguridad inconsistentes

- **Evidencia y archivos.** Un 500 de login incluye error.message. Las consultas de autenticación capturan errores de Mongo como 401. Auditoría acepta Mixed y descarta fallos de escritura. [server/src/controllers/auth.controller.js:265](../../server/src/controllers/auth.controller.js#L265), [server/src/middlewares/auth.middleware.js:66](../../server/src/middlewares/auth.middleware.js#L66) y [server/src/utils/auditLooger.js:14](../../server/src/utils/auditLooger.js#L14).
- **Impacto potencial.** Diagnóstico engañoso, detalles internos hacia clientes y rastro incompleto. Datos identificativos o geográficos pueden quedar retenidos sin necesidad.
- **Recomendación.** Mapear errores con códigos estables, generar id de petición, minimizar campos y establecer política de fallo y retención.
- **Esfuerzo y dependencias.** Medio. Alinear clientes y política de privacidad.
- **Estado de verificación.** Hechos estáticos. Logs de plataforma sin inspeccionar.

### H15 · Medio · Reemplazo de fotos puede perder el archivo anterior

- **Evidencia y archivos.** El controlador elimina en Cloudinary antes de subir el nuevo archivo y guardar la URL. El filtro confía en MIME y almacena en memoria. [server/src/controllers/usuarios.controller.js:385](../../server/src/controllers/usuarios.controller.js#L385) y [server/src/utils/cloudinary.js:10](../../server/src/utils/cloudinary.js#L10).
- **Impacto potencial.** Ante fallo puede quedar una URL inválida, un archivo huérfano o presión de memoria por cargas concurrentes.
- **Recomendación.** Validar formato real y cuota, subir primero, guardar identificador y limpiar el anterior después de confirmar, con reintento acotado.
- **Esfuerzo y dependencias.** Medio. Requiere diseño de compensación y aislamiento del proveedor.
- **Estado de verificación.** Orden y límites verificados. Sin medir carga ni provocar fallos.

### H16 · Medio · Arranque y despliegue dependen de configuración implícita

- **Evidencia y archivos.** Variables sin esquema de arranque, fallback de puerto incompatible con proxy, override DNS amplio y etiqueta engañosa en catch de conexión. [server/server.js:22](../../server/server.js#L22), [server/server.js:65](../../server/server.js#L65) y [client/vite.config.js:14](../../client/vite.config.js#L14).
- **Impacto potencial.** Una configuración parcial puede servir una API degradada, impedir el login o enviar el cliente al origen incorrecto.
- **Recomendación.** Validar por capacidad y ambiente, acordar puertos, publicar requisitos de build frente a runtime y prueba de disponibilidad segura.
- **Esfuerzo y dependencias.** Medio. Depende del inventario de entorno y H06.
- **Estado de verificación.** Predeterminados verificados. Ajustes Railway desconocidos.

### H17 · Medio · Falta de controles repetibles de calidad

- **Evidencia y archivos.** Existen herramientas de pruebas declaradas pero faltan suites, script test y pipeline. Solo se configura ESLint para el cliente. [server/package.json:6](../../server/package.json#L6), [server/package.json:34](../../server/package.json#L34) y [client/eslint.config.js:7](../../client/eslint.config.js#L7).
- **Impacto potencial.** Regresiones de permisos, nombres no definidos y cambios de contrato pueden llegar a despliegue sin detección en este repositorio.
- **Recomendación.** Empezar con lint servidor y casos mínimos de autorización, contrato e integridad. Añadirlos al proceso de entrega.
- **Esfuerzo y dependencias.** Medio. Separar app, proveedores y arranque para integración.
- **Estado de verificación.** Ausencia en árbol versionado. Automatización externa desconocida.

### H18 · Medio · Correo y ventanas HTML interpolan datos

- **Evidencia y archivos.** Plantillas incorporan nombre, descripción y motivo en HTML. La UI interpola el motivo de bandera en una ventana HTML. [server/src/utils/emailService.js:52](../../server/src/utils/emailService.js#L52), [server/src/utils/emailService.js:172](../../server/src/utils/emailService.js#L172) y [client/src/pages/Usuarios/PerfilPersonal.jsx:126](../../client/src/pages/Usuarios/PerfilPersonal.jsx#L126).
- **Impacto potencial.** Un valor no escapado, incluso histórico, podría alterar presentación o enlaces. No se concluye ejecución de script.
- **Recomendación.** Usar texto o componentes con escape contextual, validar datos administrativos y probar plantillas con contenido sintético.
- **Esfuerzo y dependencias.** Bajo/medio. Identificar la procedencia de cada campo.
- **Estado de verificación.** Puntos de salida verificados. Explotabilidad no determinada.

### H19 · Bajo · Configuración insegura latente en SMTP alternativo

- **Evidencia y archivos.** Nodemailer configura rejectUnauthorized falso, depuración y verificación en importación. No se identificó importador activo. [server/config/mailer.js:14](../../server/config/mailer.js#L14) y [server/config/mailer.js:25](../../server/config/mailer.js#L25).
- **Impacto potencial.** Al activar ese transporte se debilitaría la validación del certificado y crecería el detalle del log.
- **Recomendación.** Eliminar el módulo si está obsoleto o exigir validación TLS y diagnóstico acotado antes de habilitarlo.
- **Esfuerzo y dependencias.** Bajo. Verificar consumidores externos antes de retirarlo.
- **Estado de verificación.** Configuración verificada. Sin evidencia de uso en runtime.

### H20 · Bajo · Deriva de documentación, contratos y nombres

- **Evidencia y archivos.** LOCK_TIME no coincide con el código. El vencimiento comunicado es de 15 minutos frente a 10 efectivos. Swagger no está montado y varios nombres contienen errores tipográficos. [README.md:186](../../README.md#L186), [server/src/utils/emailService.js:28](../../server/src/utils/emailService.js#L28) y [server/src/utils/verificacionCode.js:8](../../server/src/utils/verificacionCode.js#L8).
- **Impacto potencial.** Tiempo perdido en soporte, configuraciones ignoradas, expectativas erróneas de API documentada.
- **Recomendación.** Vincular documentación a configuración verificable, usar el mismo TTL para mensajes y conservar compatibilidad al renombrar.
- **Esfuerzo y dependencias.** Bajo. Coordinar con H08 y H16.
- **Estado de verificación.** Contradicciones verificadas.

### H21 · Bajo · Sesión del cliente silencia fallos no autorizativos

- **Evidencia y archivos.** AuthProvider captura cualquier excepción de /me como sesión ausente y login del contexto no vuelve a lanzar el error. La vista muestra bienvenida antes de decidir navegación. [client/src/context/AuthProvider.jsx:28](../../client/src/context/AuthProvider.jsx#L28) y [client/src/pages/Auth/Login.jsx:35](../../client/src/pages/Auth/Login.jsx#L35).
- **Impacto potencial.** Un fallo transitorio puede dar una confirmación de ingreso y devolver después al inicio sin explicación.
- **Recomendación.** Representar carga, sesión anónima y fallo de conexión por separado. Propagar errores y unificar refresco de usuario.
- **Esfuerzo y dependencias.** Bajo. Coordinar con el contrato de errores H14.
- **Estado de verificación.** Comportamiento de código verificado, experiencia real no probada.

### H22 · Bajo · Reglas de exclusión Git parciales

- **Evidencia y archivos.** Ignore del servidor cubre el nombre exacto del archivo de entorno. El cliente ignora *.local. El inventario no contiene regla raíz. [server/.gitignore:1](../../server/.gitignore#L1) y [client/.gitignore:10](../../client/.gitignore#L10).
- **Impacto potencial.** Algunas variantes de ficheros locales podrían añadirse por descuido.
- **Recomendación.** Adoptar exclusiones coherentes y plantillas de nombres sin valores reales. Revisar nuevas adiciones antes de publicarlas.
- **Esfuerzo y dependencias.** Bajo. Independiente.
- **Estado de verificación.** Reglas versionadas verificadas, sin lectura de material protegido.

### H23 · Informativo · Límites de la evidencia del despliegue

- **Evidencia y archivos.** La guía propone Railway y una lista manual. No hay manifiesto del alojamiento, informes de cobertura ni evidencia operativa en el árbol. [README.md:351](../../README.md#L351) y [README.md:417](../../README.md#L417).
- **Impacto potencial.** Una auditoría de fuente no permite inferir restaurabilidad, cobertura o disponibilidad real.
- **Recomendación.** Mantener un registro de despliegue, versiones y simulacros en el entorno del equipo, sin guardar secretos.
- **Esfuerzo y dependencias.** Bajo para documentación. Depende de responsables operativos.
- **Estado de verificación.** Límite del alcance, sin incidente atribuido.

## 14. Recomendaciones de adaptación a otros proyectos MERN

### Arquitectura objetivo y transición

Mantener la topología que ya sirve a los usuarios de Heladeria mientras se identifica un primer flujo pequeño. Para una API Express, un punto de entrada que valida configuración y conecta infraestructura puede componer una función que construye la app con sus routers. Cada módulo reúne su contrato, control de acceso, handler y acceso a modelos existentes. Un servicio de aplicación se justifica cuando una operación coordina varias escrituras, proveedores o reglas reutilizadas. Los modelos actuales pueden seguir siendo la única abstracción de persistencia en operaciones simples.

Una organización orientativa para **código nuevo**, aplicable sin mover en bloque los módulos existentes, es la siguiente.

```text
server/
  src/app.js                  composición de Express
  src/start.js                entorno, conexión y escucha
  src/config/                 configuración tipada y validada al inicio
  src/middlewares/            sesión, autorización y errores HTTP
  src/modules/<area>/         router, esquema, controlador y casos de uso necesarios
  src/integrations/           proveedores externos realmente utilizados
client/
  src/pages/<area>/           pantallas y componentes específicos
  src/components/             presentación común y layouts
  src/api/                    instancia HTTP y servicios por dominio
  src/context/                estado que deba cruzar pantallas
```

| Orden | Cambio incremental | Condición para avanzar y forma de volver atrás |
|---|---|---|
| 1. Línea de base | Inventariar clientes, endpoints y scripts existentes, permisos, trabajos de fondo, nombres de colecciones, tipos de fecha, claves y contratos de error. Documentar el estado actual de despliegue. | Seleccionar una lectura con baja criticidad, disponer de casos de caracterización y una versión previa desplegable. Mantener intactas las escrituras históricas. |
| 2. Aislar ambientes | Crear cuentas de mínimo privilegio y bases realmente separadas. Validar destino esperado, puerto, orígenes y capacidades requeridas al arranque. Preparar datos sintéticos o una copia desidentificada autorizada. | Una identidad de ensayo debe carecer de permisos sobre producción. Registrar solo ambiente y resultado de verificación. Ensayar restauración en destino aislado antes de cualquier cambio de esquema. |
| 3. Estabilizar HTTP | Introducir una instancia Axios y un primer módulo Express detrás de las rutas existentes. Incorporar proyección de respuesta y middleware de errores que preserve claves usadas por consumidores. | Comparar método, status, forma del cuerpo, autorización y paginación antes/después. Conservar la versión anterior de handler o despliegue para revertir una ruta. |
| 4. Seguridad y validación | Formalizar matriz rol/acción/alcance/estado, validación de body/query/params y sesión revocable. Incluir usuarios autenticados con permiso insuficiente y registros ajenos en las pruebas. | Aplicar progresivamente al endpoint piloto. Separar la rotación de secretos y el cambio de algoritmo de los cambios de dominio. Definir experiencia de sesiones vigentes y recuperación. |
| 5. Escrituras históricas | Agregar campos opcionales y lectores que toleren documentos antiguos. Si hace falta migrar, diseñar lotes reanudables e idempotentes y comparar conteos, importes y referencias antes/después. | En sistemas de ventas, conciliar totales con su fuente histórica **si ese concepto existe en el sistema real**. Revisar duplicados antes de índices únicos. Aprobar respaldo y restauración ensayada. Mantener lectura de ambas formas hasta cerrar la conciliación. |
| 6. Entrega y observación | Incorporar lint, pruebas, build y contrato OpenAPI mínimo en CI. Usar configuración del hosting documentada, healthcheck y trazabilidad por petición con datos minimizados. Desplegar primero en staging. | Registrar versión de artefacto y configuración pública, validar navegación profunda, cookies y operaciones autorizadas. Para rollback, volver al artefacto compatible anterior. Toda modificación irreversible de datos exige estrategia de restauración propia. |

### Decisiones técnicas que conviene tomar explícitamente

- **Datos y concurrencia.** Definir para cada escritura cuál es el registro primario y qué agregados se pueden reconstruir. En operaciones con inventario o importes, si existen, medir consistencia y definir atomicidad antes de elegir transacción o actualización condicional. Empezar con el mecanismo más pequeño que mantenga la invariante.
- **Sesiones y permisos.** Elegir mismo sitio cuando la infraestructura lo permita. Documentar Secure, HttpOnly, SameSite, expiración, cambio de rol, recuperación y revocación. Un selector de rol en React debe reflejar decisiones que el servidor pueda sostener sin la UI. Probar actor autorizado, tercero, cuenta deshabilitada y registro histórico.
- **Reglas, contrato y documentación.** Validar y consumir la entrada parseada en un lugar conocido. Modelar el resultado público con campos permitidos. Documentar en OpenAPI las operaciones migradas, cuerpos, cookies, errores y paginación con ejemplos sintéticos. Las reglas del frontend pueden anticipar errores de UX y deben ser compatibles con las reglas del backend.
- **Errores y logging.** Introducir códigos estables, estado HTTP y mensaje para el usuario. Registrar id de correlación, acción y duración. Mantener auditoría funcional separada de diagnóstico operativo. Establecer acceso, retención y qué sucede cuando no se puede registrar un evento de negocio.
- **Dependencias y estándares.** Fijar versión de Node compatible con el lockfile y el hosting. Usar instalación reproducible en CI. Acordar nombres por tipo, casing, estructura de imports, regla de no indefinidos y revisión de dependencias sin consumidores. Actualizar en cambios acotados con validación de compatibilidad.
- **Pruebas por coste.** Comenzar con pruebas de caracterización de respuestas y permisos. Añadir unitarias en validación y límites de fechas, integración de la API con una base descartable y dobles de proveedores, y unas pocas E2E de tareas esenciales. Incluir reintento de escritura, migración parcial, sesión expirada y recuperación ante fallo de proveedor.
- **Operación.** Validar build y runtime por separado. Un cambio de URL pública del cliente Vite requiere recompilar. Ensayar recuperación del servicio con la versión anterior y conservar compatibilidad de esquema durante el período de transición. Copiar el override DNS solo tras identificar un problema local de descubrimiento SRV.

## 15. Recomendaciones para instrucciones y skills de agentes de IA

Estas propuestas describen contenido futuro. Cada procedimiento debe nombrar las entradas que necesita, los cambios permitidos y la evidencia de salida. El equipo puede empezar con pocas reglas que pueda comprobar en una revisión.

| Instrumento | Instrucción que conviene incorporar | Evidencia para revisar el trabajo |
|---|---|---|
| AGENTS.md | Identificar raíz, rama, modificaciones locales, puntos de entrada y convenciones por paquete antes de editar. Declarar límites de acceso a producción, secretos, migraciones y comunicaciones externas. | Estado inicial/final, archivos cambiados, motivo y validación efectuada. No dar por limpio un directorio inaccesible. |
| Skill de ambientes MERN | Derivar variables por nombre desde consumidores, clasificar build/runtime, documentar destino de datos permitido y comprobar cómo interactúan puertos, CORS, cookies y proxy. | Matriz de variables y diagramas local/productivo sin valores reales. Evidencia separada para configuración de código y configuración externa. |
| Skill de revisión de API | Trazar método → ruta → middleware → controlador → consulta/proyección. Separar identidad, rol, estado y pertenencia al registro. | Matriz de accesos y contrato con ejemplos sintéticos, status esperados y límites de paginación. |
| Skill de refactorización incremental | Delimitar un flujo, caracterizar su contrato, conservar identificación de registros y proponer reversión. Separar cambios de estructura, semántica y datos. | Lista de consumidores, compatibilidad de lectura de datos antiguos y verificación de reintentos/fallos parciales. |
| Checklist de revisión | Revisar uso del cuerpo parseado, autorización por objeto, selección de campos, fuga de información en logs, transición de sesión y operación del proveedor. | Referencia a línea y caso positivo/negativo aplicable. Aceptar «no aplica» con razón específica. |
| Definition of Done | Describir comportamiento visible y compatibilidad, verificar los controles pertinentes y comunicar qué no pudo ejecutarse en el entorno autorizado. | Resultados reproducibles de los controles realmente realizados, contrato actualizado cuando cambie y plan de recuperación para cambios productivos. |
| Procedimiento de auditoría | Distinguir declaración de paquete, importación, montaje, flujo invocado y servicio desplegado. Registrar hipótesis, severidad, esfuerzo y condiciones faltantes. | Inventario, referencias a commit y líneas, estado de verificación por hallazgo y limitaciones de lectura. |
| Estándar documental | Mantener README de arranque, matriz de configuración, contrato HTTP y decisiones arquitectónicas breves con fecha y contexto. | Coherencia entre guía y código, rutas relativas y ejemplos ficticios. Toda afirmación de despliegue o prueba debe identificar su evidencia. |

## 16. Limitaciones

Auditoría de fuente y metadatos Git. No se inspeccionaron el contenido de archivos de entorno, secretos de plataforma, la instalación local de dependencias, artefactos compilados, logs operativos ni repositorios externos. Git notificó permiso denegado para `.env/` al obtener estado. Las afirmaciones sobre cambios locales se limitan al árbol accesible y a archivos rastreados. El informe se incorporó únicamente como archivo de trabajo sin commit.

No se ejecutaron la aplicación, pruebas, lint, builds o migraciones. No hubo consultas DNS, HTTP, SMTP ni MongoDB. Por ello siguen pendientes verificación de DNS SRV, conectividad y aislamiento real de Atlas, índices efectivos, versiones desplegadas, permisos de Railway, revocación observada, TLS, cookies en navegadores, límites del proveedor, rendimiento y restauración. La revisión de dependencias refleja versiones fijadas, sin dictamen sobre CVE ni inspección de paquetes de terceros. Las recomendaciones OWASP se aplican como criterios de diseño, sin declaración de cumplimiento.

La validación del entregable comprende existencia del Markdown, estructura, destinos y líneas de referencias, y revisión del propio texto para detectar formatos comunes de credenciales. Una comprobación por patrones no certifica ausencia universal de datos sensibles. Se emplean nombres de variables, constantes públicas y valores por defecto no sensibles. No es necesario comparar el documento con ningún valor secreto real.

Resultado del cotejo local: 17 secciones principales, 4 diagramas Mermaid y 383 referencias de archivo y línea a 75 archivos. El estado Git accesible identifica únicamente este informe como archivo nuevo sin seguimiento. La revisión de formatos habituales de secreto en el Markdown no encontró coincidencias.

## 17. Conclusiones

ServiciosEnc ofrece un punto de partida concreto para modularizar una SPA y una API existentes. La composición de routers, la proyección por actor, los servicios HTTP del cliente y la separación entre layout y páginas pueden adoptarse por flujo. Los esquemas duplicados, el arranque con privilegios, la emisión de desafíos y la consistencia de varias escrituras requieren correcciones antes de trasladarlos.

Para Heladeria, el primer hito verificable sería una operación de lectura existente atendida por una ruta con contrato documentado, permisos comprobables y una base de ensayo aislada, conservando sus clientes y datos históricos. El siguiente hito sería una escritura con verificación de propiedad, validación efectiva y recuperación documentada ante fallos. Este orden permite medir qué se gana en cada cambio y conservar una ruta de retorno durante la modernización.

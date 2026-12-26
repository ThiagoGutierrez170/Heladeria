# Fase 1 — Análisis exploratorio y relevamiento técnico AS-IS

**Fecha de elaboración:** 6 de diciembre de 2026 (America/Asuncion).  
**Commit de referencia del código analizado:** `9be39603654c41017eb39c5887123ab87a150da1`. La Fase 1 examinó la copia de trabajo. Al documentarla se verificó el identificador de HEAD y que Git no informaba cambios antes de crear este informe.  
**Alcance:** repositorio `Heladeria`, relevado mediante análisis estático. **Verificado** significa que el comportamiento está expresado en el código. **Riesgo** identifica una consecuencia posible. **Pendiente** identifica lo que requiere evidencia operativa o una decisión del negocio.

## 1. Resumen ejecutivo

El repositorio contiene una aplicación MERN con dos paquetes npm independientes. La unidad operativa central es la **nota de un vendedor**. Al abrirla se descuenta mercadería del inventario central, durante la jornada se registran recargas y al cierre se ingresan devoluciones. La cantidad vendida se deduce de esos movimientos. El repositorio incluye pantallas y endpoints para ese ciclo, historial, factura y consulta por supervisor. [Creación de notas](../../server/src/controllers/notas.controller.js#L6) · [Cierre](../../server/src/controllers/notas.controller.js#L532) · [Rutas de la interfaz](../../cliente/src/App.jsx#L104)

Tres hallazgos condicionan la continuidad del proyecto.

| Prioridad | Hecho verificado | Consecuencia posible |
|---|---|---|
| Crítica | Express monta los routers de negocio sin autenticación ni autorización. El cliente decide qué mostrar a partir del rol almacenado en el navegador. | Si la API es alcanzable, sus propias rutas no hacen cumplir las restricciones documentadas sobre usuarios, inventario, notas y eliminaciones. [Montaje de routers](../../server/server.js#L24) · [Router de usuarios](../../server/src/routes/usuario.routes.js#L6) |
| Alta | Crear, recargar y finalizar una nota implica varias escrituras independientes. El cierre busca la nota por ID y admite volver a procesar una ya finalizada. | Un fallo parcial puede dejar stock y nota desalineados. Un segundo cierre puede volver a acreditar las devoluciones. [Creación](../../server/src/controllers/notas.controller.js#L15) · [Recarga](../../server/src/controllers/notas.controller.js#L121) · [Finalización](../../server/src/controllers/notas.controller.js#L540) |
| Alta | El cierre conserva el precio base por renglón y tres totales. Algunas vistas y correcciones posteriores usan precios actuales o presentan el subtotal base como subtotal de venta. | Dos consultas sobre la misma operación pueden representar importes distintos. Una modificación posterior del maestro de helados puede afectar la interpretación del historial. [Cálculo al cierre](../../server/src/controllers/notas.controller.js#L574) · [Detalle del supervisor](../../server/src/controllers/notas.controller.js#L491) · [Recálculo](../../server/src/controllers/notas.controller.js#L648) |

La primera decisión para una siguiente fase es acordar **quién puede ejecutar cada operación y qué debe ocurrir con el stock y los importes ante correcciones, reintentos o anulaciones**. Esas definiciones afectan datos existentes y permiten diseñar pruebas con resultados esperados verificables.

## 2. Inventario tecnológico

Ambos paquetes usan JavaScript con módulos ES y tienen `package-lock.json` de formato 3. La tabla recoge las **dependencias directas**. Salvo donde se indica una diferencia, cada versión numérica `v` figura como `^v` en el manifiesto y como `v` en el lockfile. Una resolución en el lockfile acredita la versión registrada para instalación. La versión instalada en cualquier entorno concreto queda pendiente de verificación. [Manifiesto cliente](../../cliente/package.json#L12) · [Lock cliente](../../cliente/package-lock.json) · [Manifiesto servidor](../../server/package.json#L14) · [Lock servidor](../../server/package-lock.json)

| Paquete y función | Dependencias y versiones |
|---|---|
| Servidor · HTTP y persistencia | `express` 4.21.1, `mongoose` 8.7.3, `cors` 2.8.5, `dotenv` 16.4.5 |
| Servidor · sesión y contraseñas | `jsonwebtoken` 9.0.2, `bcryptjs` 2.4.3, `bcrypt` 5.1.1, `cookie-parser` 1.4.7, `cookieparser` 0.1.0. Los controladores revisados importan `bcryptjs` y el arranque importa `cookie-parser`. |
| Servidor · desarrollo | `nodemon` 3.1.7 |
| Cliente · aplicación y datos | `react` y `react-dom` 18.3.1, `react-router-dom` 6.27.0, `axios` 1.7.7, `react-hook-form` 7.53.1, `react-document-title` 2.0.3, `date-fns` 4.1.0, `html-to-image` 1.11.13 |
| Cliente · interfaz | `@mui/material` y `@mui/icons-material` 6.1.6, `@mui/x-data-grid` 7.22.0, `@emotion/react` 11.13.3, `@emotion/styled` 11.13.0, `@toolpad/core` 0.8.1, `@heroicons/react` 2.1.5, `react-icons` 5.3.0, `react-material-ui-carousel` 3.4.2, `reactstrap` 9.2.3 |
| Cliente · grillas, estilos y auxiliares | `ag-grid-react`, `@ag-grid-community/core`, `@ag-grid-community/react` y `@ag-grid-community/csv-export` 32.3.2, `sass` y `sass-embedded` 1.80.5, `@faker-js/faker` 9.1.0, `sweetalert2` **^11.6.13 → 11.14.5** |
| Cliente · desarrollo | `vite` 5.4.10, `@vitejs/plugin-react-swc` 3.7.1, `eslint` y `@eslint/js` 9.13.0, `eslint-plugin-react` **^7.37.1 → 7.37.2**, `eslint-plugin-react-hooks` 5.0.0, `eslint-plugin-react-refresh` **^0.4.13 → 0.4.14**, `globals` 15.11.0, `@types/react` **^18.3.11 → 18.3.12**, `@types/react-dom` 18.3.1 |
| Cliente · enlace local | El paquete se llama `client` y declara `client: "file:"`. El lockfile lo representa mediante un enlace local. Su propósito queda pendiente. |

El frontend declara versión de proyecto `0.0.0` y el backend `1.0.0`. No se identificó una versión de proyecto fijada para Node.js, npm ni el servidor MongoDB. Mongoose 8.7.3 es la versión del ODM. Las bibliotecas declaradas tampoco demuestran por sí solas uso efectivo en pantalla.

## 3. Estructura del repositorio

```text
README.md
cliente/
  index.html                  Entrada HTML de Vite
  package.json, package-lock.json, .gitignore, README.md
  vite.config.js, eslint.config.js
  src/
    main.jsx, App.jsx         Montaje de React, navegación y sesión local
    App.css, index.css
    utils/api.js              Instancia Axios
    assets/images/
    components/
      Auth/  Home/  Helados/  Vendedores/  Usuarios/
      Notas/                  Operación, historial, factura y Supervisores/
      utils/                  Navbar, título, ruta privada y error de ruta
server/
  server.js                   Composición y arranque de Express
  package.json, package-lock.json, .gitignore
  config/                     Db.config.js, initAdmin.js, jwt.config.js
  src/
    routes/                   Cinco routers
    controllers/              Cinco módulos de controladores
    models/                   Helado, Vendedor, Usuario y Nota
```

No se identificaron manifiesto npm raíz, workspace npm, directorio de pruebas del proyecto, configuración de CI, contenedores, manifiestos de despliegue ni `AGENTS.md`. Cada subproyecto tiene sus propios scripts y resolución de dependencias. [Cliente](../../cliente/package.json#L6) · [Servidor](../../server/package.json#L6)

## 4. Arquitectura actual

**Frontend.** `index.html` carga `main.jsx`, que monta `App` bajo `StrictMode` y `BrowserRouter`. `App` registra las páginas y agrupa rutas según el rol local. Los componentes están organizados por función de negocio. Las pantallas suelen combinar estado con hooks, carga de datos, validación, llamadas HTTP, navegación y presentación. Por ejemplo, `CrearNota` carga los maestros de productos y vendedores, construye el catálogo y envía la operación. Material UI aporta controles, AG Grid aparece en listados y SweetAlert2 presenta confirmaciones o errores. [Entrada](../../cliente/src/main.jsx#L7) · [Rutas](../../cliente/src/App.jsx#L104) · [Crear nota](../../cliente/src/components/Notas/CrearNota.jsx#L24) · [Lista de vendedores](../../cliente/src/components/Vendedores/VendedoresList.jsx#L4)

**Comunicación.** La instancia Axios usa `${VITE_API_URL}/api` cuando existe la variable y `/api` en su ausencia. La pantalla suministra el método, la ruta y el cuerpo. No hay interceptor de autenticación en esa instancia. El listado de usuarios añade `Authorization` expresamente. El cliente obtiene listados mediante peticiones HTTP. No se identificó un mecanismo de actualización por eventos del servidor. [Cliente HTTP](../../cliente/src/utils/api.js#L5) · [Consulta de usuarios](../../cliente/src/components/Usuarios/ListaUsuario.jsx#L37) · [Consulta de inventario](../../cliente/src/components/Helados/ListaHelados.jsx#L102)

**Backend.** Express configura JSON, formularios URL-encoded, cookies y CORS. Los routers delegan directamente en controladores que validan, acceden a Mongoose, aplican las reglas de negocio y forman la respuesta HTTP. No se identificó una capa separada de servicios o repositorios. El controlador de notas reúne movimientos de stock, cambios de estado, cálculo de importes y construcción de vistas. La secuencia de arranque espera a MongoDB, invoca la inicialización del administrador y luego abre el puerto HTTP. [Composición de Express](../../server/server.js#L10) · [Arranque](../../server/server.js#L30) · [Router de notas](../../server/src/routes/nota.routes.js#L6)

**Persistencia.** Los cuatro esquemas activan `timestamps`. Sus relaciones y restricciones declaradas son las siguientes.

| Modelo | Datos y relaciones verificadas |
|---|---|
| `Helado` | Nombre, imagen opcional, costo, precio base, precio de venta, unidades por caja, stock y estado booleano. Los campos numéricos requeridos carecen de mínimos o restricciones de integridad entera en el esquema. [Modelo](../../server/src/models/helado.models.js#L3) |
| `Vendedor` | Nombre, apellido, edad, CI con unicidad declarada, contacto opcional y estado activo por defecto. Es una entidad distinta de la cuenta que inicia sesión. [Modelo](../../server/src/models/vendedor.models.js#L3) |
| `Usuario` | Nombre de usuario, correo con unicidad declarada, campo de contraseña y rol enumerado entre `administrador`, `usuario` y `supervisor`. El hash se genera en los controladores y en el alta inicial. [Modelo](../../server/src/models/usuario.models.js#L3) · [Alta de cuenta](../../server/src/controllers/usuario.controller.js#L20) |
| `Nota` | Referencia a vendedor, catálogo embebido con referencia a helado, cantidad inicial, recargas, cantidad vendida, precio y subtotal. Guarda estado `activo` o `finalizado`, playa, clima, creador opcional y totales de costo, base y venta. Admite San José, Mboi ka´e, San Isidro y Evento. El turno figura comentado. [Catálogo](../../server/src/models/nota.models.js#L4) · [Cabecera y totales](../../server/src/models/nota.models.js#L33) |

El stock reside en cada helado. La playa reside en la nota. No se identificó un saldo independiente por playa ni una colección de movimientos de inventario. La nota conserva referencias a los maestros, por lo que solo parte del historial queda congelado. La unicidad declarada en los esquemas no permite acreditar los índices existentes en una base desplegada.

**Convenciones.** Predominan ESM, `async/await`, componentes funcionales y nombres de dominio en español. Se mezclan `snake_case` en referencias y cantidades con `camelCase` en precios y totales. Los controladores de usuarios y sesiones exportan funciones nombradas, mientras notas y otros módulos se consumen como objetos. La validación y el manejo de errores se repiten por operación. Estas convenciones importan al mantener compatibilidad con documentos guardados y con los nombres que consume React. [Esquema de nota](../../server/src/models/nota.models.js#L5) · [Router de usuarios](../../server/src/routes/usuario.routes.js#L2) · [Router de notas](../../server/src/routes/nota.routes.js#L2)

## 5. Inventario funcional y contrato HTTP

Los siguientes métodos y rutas están registrados en Express. Los sufijos se leen a partir de la base en la primera columna. Su registro no acredita ejecución exitosa ni accesibilidad desde el exterior.

| Base | Métodos y sufijos | Función |
|---|---|---|
| `/api/sesiones` | `POST /login`, `POST /logout`, `GET /verificar-sesion` | Ingreso, respuesta de cierre y comprobación explícita de JWT. [Router](../../server/src/routes/sesiones.routes.js#L6) |
| `/api/usuario` | `POST /`, `GET /lista`, `GET /:id`, `PUT /:id`, `DELETE /:id` | Administración de cuentas. Hay pantallas enrutadas de lista, creación y edición. [Router](../../server/src/routes/usuario.routes.js#L6) · [Rutas React](../../cliente/src/App.jsx#L128) |
| `/api/vendedor` | `GET /`, `POST /`, `GET /:id`, `PUT /:id`, `DELETE /:id` | Alta, ficha, listado, edición y baja. La lista incluye activos e inactivos y ordena por estado. Se consulta si hay notas asociadas antes del borrado. [Router](../../server/src/routes/vendedor.routes.js#L6) · [Listado](../../server/src/controllers/vendedores.controller.js#L19) · [Baja](../../server/src/controllers/vendedores.controller.js#L101) |
| `/api/helado` | `GET /`, `POST /`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `PUT /recargar/:id` | Maestro de productos y entrada de cajas. El listado selecciona activos y ordena por precio de venta. Antes de eliminar se buscan referencias en notas. [Router](../../server/src/routes/helado.routes.js#L6) · [Listado](../../server/src/controllers/helados.controller.js#L26) · [Baja](../../server/src/controllers/helados.controller.js#L109) |
| `/api/nota` · operación | `POST /`, `GET /activas`, `GET /activas/:id`, `PUT /activas/:id`, `PUT /recargar/:id`, `PUT /activas/:id/finalizar`, `DELETE /:id` | Apertura, consulta, edición, entrega adicional, liquidación y eliminación. [Router](../../server/src/routes/nota.routes.js#L6) |
| `/api/nota` · historial | `GET /finalizadas`, `GET /finalizadas/supervisor`, `GET /finalizadas/:id/factura`, `GET /finalizadas/:id/detalle`, `GET /finalizadas/:id/detalle-supervisor`, `PUT /finalizadas/:id` | Historial paginado, vistas financieras diferenciadas, datos de factura y corrección posterior. Las dos rutas de migración visibles en el archivo están comentadas. [Router](../../server/src/routes/nota.routes.js#L19) |

## 6. Flujos principales

1. **Inicio y cierre de sesión.** El servidor busca por correo, compara la contraseña con `bcryptjs` y firma un JWT con ID, rol y vencimiento de **un minuto**. El login devuelve el token en JSON. React guarda token y rol en `localStorage`. `RutaPrivada` comprueba la presencia del token. El endpoint de verificación lee Bearer, mientras que `jwt.config.js` espera la cookie `userToken`. Ese middleware no aparece montado. El logout HTTP devuelve un mensaje y la interfaz contempla el borrado local. [Login y verificación](../../server/src/controllers/sesiones.controller.js#L5) · [Middleware](../../server/config/jwt.config.js#L3) · [Login React](../../cliente/src/components/Auth/Login.jsx#L19) · [Ruta privada](../../cliente/src/components/utils/RutaPrivada.jsx#L4) · [Logout en navegación](../../cliente/src/components/utils/Navbar.jsx#L57)
2. **Ingreso al depósito.** La recarga de un helado recibe `cantidadCajas`, exige un número positivo y escribe `stock anterior + cantidadCajas × cantidadCaja`. La recarga del catálogo de una nota representa el movimiento inverso, desde el depósito al vendedor. Son operaciones diferentes bajo nombres similares. [Ingreso por cajas](../../server/src/controllers/helados.controller.js#L136) · [Salida a vendedor](../../server/src/controllers/notas.controller.js#L93)
3. **Apertura de nota.** La pantalla consulta vendedores y helados. Envía vendedor, playa, clima y catálogo. El backend procesa renglones con cantidad inicial positiva, busca cada helado, descuenta unidades y después crea la nota. El estado inicial proviene del esquema. El campo `creador` existe, pero su asignación en el alta está comentada. [Formulario](../../cliente/src/components/Notas/CrearNota.jsx#L24) · [Controlador](../../server/src/controllers/notas.controller.js#L6) · [Estado inicial](../../server/src/models/nota.models.js#L43)
4. **Recarga y edición activa.** Recargar exige una nota activa, descuenta unidades y agrega una recarga al renglón. Si el producto es nuevo o tiene cantidad inicial cero, la entrega pasa a la cantidad inicial. Editar compara la asignación anterior y la nueva, mueve la diferencia y devuelve al depósito lo asignado a renglones eliminados. [Recarga](../../server/src/controllers/notas.controller.js#L102) · [Edición](../../server/src/controllers/notas.controller.js#L184) · [Renglones eliminados](../../server/src/controllers/notas.controller.js#L234)
5. **Liquidación.** Por helado, `vendidas = inicial + suma(recargas) − devueltas`. Una devolución omitida se interpreta como cero. El controlador suma las devoluciones al stock, guarda precio base y subtotal base por renglón y acumula por separado `vendidas × costo`, `vendidas × precioBase` y `vendidas × precioVenta`. Finalmente guarda la nota como finalizada. La pantalla navega a la factura tras la respuesta satisfactoria prevista. [Fórmula](../../server/src/controllers/notas.controller.js#L550) · [Importes y estado](../../server/src/controllers/notas.controller.js#L572) · [Navegación](../../cliente/src/components/Notas/FinalizarNota.jsx#L77)
6. **Consulta y corrección.** El historial filtra por playa y rango sobre `createdAt`, ordena por creación descendente y pagina con 20 registros por defecto. El listado general devuelve total base y el de supervisor devuelve total de venta. La factura usa total base con cálculo alternativo para datos sin total positivo y la pantalla permite descargar un PNG. La edición de una finalizada modifica unidades vendidas y recalcula importes. [Historial](../../server/src/controllers/notas.controller.js#L262) · [Supervisor](../../server/src/controllers/notas.controller.js#L321) · [Factura](../../server/src/controllers/notas.controller.js#L388) · [Descarga](../../cliente/src/components/Notas/Factura.jsx#L67) · [Corrección](../../server/src/controllers/notas.controller.js#L602)

## 7. Hallazgos técnicos preliminares

| Área | Evidencia estática | Riesgo o implicación |
|---|---|---|
| Autorización | Los routers invocan controladores directamente. Los comentarios «solo administrador» carecen de comprobación equivalente en la ruta o el controlador. React agrupa administrador y usuario en varias rutas y algunas pantallas vuelven a comprobar el rol local. [Usuarios](../../server/src/routes/usuario.routes.js#L6) · [Borrado de nota](../../server/src/controllers/notas.controller.js#L513) · [Control en pantalla](../../cliente/src/components/Usuarios/ListaUsuario.jsx#L26) | La matriz de permisos documentada solo se refleja parcialmente en la interfaz. CORS está habilitado con su configuración por defecto y tampoco aporta autorización. |
| Datos de cuentas | La lista proyecta nombre, correo y rol. Alta, edición y consulta individual serializan el documento, cuyo esquema incluye el hash sin exclusión de salida. [Alta](../../server/src/controllers/usuario.controller.js#L30) · [Edición y detalle](../../server/src/controllers/usuario.controller.js#L62) · [Lista](../../server/src/controllers/usuario.controller.js#L107) | Las respuestas de esas tres operaciones incluyen material de autenticación derivado de la contraseña. |
| Sesiones y errores | El verificador llama a `.replace()` sobre `Authorization` antes del `try` y antes de comprobar su presencia. El login distingue correo inexistente y contraseña incorrecta. La guarda de React no consulta la caducidad. [Verificador](../../server/src/controllers/sesiones.controller.js#L48) · [Login](../../server/src/controllers/sesiones.controller.js#L10) · [Guarda](../../cliente/src/components/utils/RutaPrivada.jsx#L6) | Una petición sin cabecera puede escapar al manejo previsto de 401. La interfaz puede seguir mostrando sesión iniciada con un JWT vencido. Las respuestas del login distinguen cuentas existentes. |
| Disponibilidad de stock | La creación aplica `max(stock − solicitado, 0)` y registra toda la cantidad solicitada. La recarga y la edición activa restan sin comprobar saldo suficiente. [Creación](../../server/src/controllers/notas.controller.js#L13) · [Recarga](../../server/src/controllers/notas.controller.js#L126) · [Edición](../../server/src/controllers/notas.controller.js#L207) | Con 3 unidades disponibles y 5 solicitadas, la apertura puede registrar 5 entregadas dejando el depósito en 0. Otra operación puede dejar stock negativo. |
| Atomicidad y concurrencia | Las operaciones leen y escriben documentos de helado antes de guardar la nota. El ingreso por cajas también calcula un saldo a partir de una lectura previa. No se observa transacción ni actualización condicional de saldo en estos flujos. [Alta](../../server/src/controllers/notas.controller.js#L19) · [Recarga de nota](../../server/src/controllers/notas.controller.js#L127) · [Ingreso de cajas](../../server/src/controllers/helados.controller.js#L156) | Un error en un renglón posterior puede dejar movimientos parciales. Dos operaciones simultáneas sobre el mismo producto pueden perder un ajuste. |
| Estado y devoluciones | Finalizar comprueba que exista la nota y que la devolución no supere lo entregado. No exige estado activo ni valida explícitamente que la devolución sea un entero no negativo. El detalle de supervisor también busca por ID sin exigir estado finalizado. [Cierre](../../server/src/controllers/notas.controller.js#L540) · [Detalle supervisor](../../server/src/controllers/notas.controller.js#L481) | Repetir un cierre puede duplicar devoluciones. Valores negativos alteran vendidas y stock en sentido contrario. El nombre de una ruta de historial no garantiza el estado consultado. |
| Anulaciones y correcciones | Eliminar una nota borra el documento por ID sin compensar stock. Corregir una finalizada limita las vendidas a `cantidad_inicial`, omite las recargas en ese límite y guarda los nuevos totales sin ajustar inventario. [Eliminación](../../server/src/controllers/notas.controller.js#L513) · [Límite de edición](../../server/src/controllers/notas.controller.js#L627) · [Guardado](../../server/src/controllers/notas.controller.js#L669) | Eliminar una activa puede dejar mercadería descontada sin nota que la explique. Una corrección válida para una jornada con recargas puede rechazarse. El efecto contable esperado de una corrección sigue pendiente. |
| Historial e importes | El cierre guarda `item.subtotal` a precio base. El detalle del supervisor lo devuelve como `subtotalVenta` junto a `totalVenta`. El detalle general y la edición de finalizadas también consultan precios actuales para ciertos cálculos. [Cierre](../../server/src/controllers/notas.controller.js#L574) · [Detalle general](../../server/src/controllers/notas.controller.js#L440) · [Supervisor](../../server/src/controllers/notas.controller.js#L491) · [Recálculo](../../server/src/controllers/notas.controller.js#L648) | Si precio base y precio de venta difieren, la suma de los renglones del supervisor puede diferir del total exhibido. Un cambio de precios puede repercutir en una corrección de fecha anterior. |
| Validaciones y contrato de error | En alta de vendedor el controlador exige contacto y estado verdadero, aunque el esquema admite contacto ausente y estado `false`. Edición de vendedor y helado usan `runValidators`, edición de usuario lo omite. El servidor de notas devuelve `error` y `detalle`, mientras `CrearNota` busca `message`. [Vendedor](../../server/src/controllers/vendedores.controller.js#L8) · [Esquema](../../server/src/models/vendedor.models.js#L17) · [Usuario](../../server/src/controllers/usuario.controller.js#L62) · [Pantalla](../../cliente/src/components/Notas/CrearNota.jsx#L97) | Alta y edición pueden aceptar conjuntos de datos diferentes. La interfaz puede sustituir un error específico por un mensaje genérico. |
| Integración de usuarios | `DetalleUsuario` solicita el borrado en `/usuario/eliminar/:id`. Express registra `/usuario/:id`. El componente de detalle tampoco aparece en las rutas de `App`. [Componente](../../cliente/src/components/Usuarios/DetalleUsuario.jsx#L39) · [Router](../../server/src/routes/usuario.routes.js#L13) · [Rutas React](../../cliente/src/App.jsx#L128) | Existe borrado en la API. El componente encontrado no acredita un recorrido de borrado utilizable desde la navegación actual. |

## 8. Documentación, entornos y pruebas

| Tema | Contraste entre documentación e implementación |
|---|---|
| Instalación y base | El README indica colocar `.env` en `backend` y documenta `MONGO_URI`. El directorio es `server`, el código requiere `MONGODB_URI` y fija `dbName: 'Heladeria'`. Seguir literalmente la guía deja sin configurar la variable que consume Mongoose. [README](../../README.md#L51) · [Conexión](../../server/config/Db.config.js#L7) |
| Puertos y API | El README propone `PORT=5000`. Express también usa 5000 por defecto. Vite intenta escuchar en 5000 y su proxy `/api` apunta a `localhost:8000`. Si se usa ese proxy, el backend debe estar en el destino configurado. La alternativa `VITE_API_URL` está en el código cliente. [README](../../README.md#L55) · [Express](../../server/server.js#L37) · [Vite](../../cliente/vite.config.js#L8) · [Axios](../../cliente/src/utils/api.js#L5) |
| Configuración restante | El código referencia `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` y `ADMIN_USERNAME`. La inicialización busca la cuenta por correo y contempla tanto datos faltantes como creación con contraseña hasheada. El proxy de desarrollo trata los 401 mediante una respuesta 401 con `Location`. Ese código por sí solo no acredita una redirección de navegador ni configuración de producción. [Inicialización](../../server/config/initAdmin.js#L4) · [Proxy](../../cliente/vite.config.js#L16) |
| Funciones anunciadas | Se identificaron historial, consultas filtradas, totales y exportación de factura a PNG. No se identificó un módulo independiente de reportes automáticos ni difusión de inventario en tiempo real. El README presenta tres playas y el esquema admite además `Evento`. [README](../../README.md#L3) · [Historial](../../server/src/controllers/notas.controller.js#L262) · [Factura](../../cliente/src/components/Notas/Factura.jsx#L88) · [Playa](../../server/src/models/nota.models.js#L48) |
| Roles y herramientas | El README atribuye al administrador la gestión de usuarios y el borrado, y limita al supervisor al historial. Hay vistas diferenciadas, pero faltan controles equivalentes en la API. React Hook Form está declarado y mencionado en la guía. En los JSX examinados no se identificaron importaciones activas de esa biblioteca. [README](../../README.md#L15) · [Rutas de interfaz](../../cliente/src/App.jsx#L107) · [Formulario con estado local](../../cliente/src/components/Notas/CrearNota.jsx#L16) |
| Documentación de mantenimiento | El README del cliente conserva texto de plantilla React/Vite. No se identificaron contrato API, diccionario de datos, matriz de permisos efectiva ni procedimiento de despliegue o recuperación. [README cliente](../../cliente/README.md#L1) |
| Calidad y pruebas | El cliente define `dev`, `build`, `lint` y `preview`. ESLint configura reglas de JavaScript, React, hooks y React Refresh. El servidor define `start` y `dev`. No se identificaron scripts `test`, suites propias, lint del servidor ni pipeline que ejecute estos controles. Su resultado actual queda sin verificar. [Scripts cliente](../../cliente/package.json#L6) · [ESLint](../../cliente/eslint.config.js#L26) · [Scripts servidor](../../server/package.json#L6) |

## 9. Limitaciones del análisis

- El relevamiento original fue exclusivamente de lectura. Durante el análisis no se crearon ni modificaron archivos, no se instalaron paquetes y no se ejecutaron la aplicación, build, lint, pruebas ni migraciones. No se hicieron operaciones Git de escritura.
- No se consultaron bases, servicios externos, archivos de credenciales ni configuraciones secretas. Se revisaron los **nombres** de las variables utilizadas por el código. Quedan pendientes la topología real, los orígenes autorizados, cualquier protección externa de la API, las versiones desplegadas y los procedimientos de respaldo.
- No se verificaron contenido ni volumen de colecciones, índices efectivos, distribución de documentos antiguos, saldos físicos o discrepancias en producción. El código de migración comentado y los cálculos alternativos sugieren convivencia prevista con notas históricas, pero no prueban qué datos existen. [Compatibilidad en factura](../../server/src/controllers/notas.controller.js#L396) · [Migración comentada](../../server/src/controllers/notas.controller.js#L681)
- Se excluyeron dependencias instaladas y artefactos de compilación. Se usaron los lockfiles para inventariar resoluciones. No se evaluaron vulnerabilidades publicadas, comportamiento visual, rendimiento ni disponibilidad de imágenes remotas.

## 10. Preguntas pendientes

1. **Permisos.** ¿Quién puede crear o editar cuentas, borrar una nota activa, corregir una finalizada y consultar costo, base o venta? ¿El supervisor ve todas las playas?
2. **Existencias.** ¿Se permite entregar más unidades que el saldo disponible? ¿Las cajas y unidades deben ser siempre enteras? ¿El inventario pertenece a un depósito común o hay saldos por playa?
3. **Liquidación.** ¿Qué representa cada importe para el negocio y cuánto debe rendir el vendedor? ¿«Ganancia» significa ingreso bruto, importe base a cobrar o margen después de costo?
4. **Precios históricos.** ¿Rige el precio de apertura, entrega, recarga o cierre? ¿Una corrección debe conservar los valores vigentes en la jornada original?
5. **Ciclo de vida.** ¿Puede un vendedor tener varias notas activas? ¿Qué movimiento físico debe acompañar la eliminación de una activa o la corrección de vendidas después del cierre? ¿Quién debe quedar identificado como autor?
6. **Calendario y comprobantes.** ¿El historial se consulta por apertura o por cierre y con qué zona horaria? ¿La imagen denominada «factura» es una liquidación interna o tiene otro uso confirmado?
7. **Operación existente.** ¿Qué versiones y configuración se despliegan, qué controles externos hay y qué variantes de documentos históricos deben seguir siendo legibles? ¿Existen respaldos o pruebas mantenidos fuera de este repositorio?

## 11. Propuesta de estructura documental

La documentación puede mantenerse breve si cada dato tiene una ubicación principal. Esta es una propuesta para una fase posterior.

| Ubicación propuesta | Contenido específico |
|---|---|
| `README.md` | Descripción operativa, estructura real, requisitos confirmados, arranque de ambos paquetes, relación de puertos, nombres de variables y enlaces a los documentos siguientes. |
| `docs/arquitectura.md` | Recorrido pantalla → Axios → router → controlador → modelo. Cuatro modelos, relaciones, campos históricos y convenciones de nombres. |
| `docs/operacion-de-notas.md` | Un ejemplo numérico completo de ingreso por cajas, entrega, recarga, devolución y liquidación. Añadir las reglas de corrección y anulación cuando el negocio las confirme. |
| `docs/api-y-permisos.md` | Tabla de método, ruta, cuerpo, respuesta, errores, rol previsto y control efectivamente implementado. Distinguir contrato actual y decisiones aprobadas para cambios. |
| `docs/entornos-y-verificacion.md` | Configuración local y desplegada confirmada, versiones, base seleccionada, verificaciones disponibles y procedimiento autorizado de respaldo o recuperación cuando se conozca. |

## 12. Recomendaciones para un `AGENTS.md` específico

- **Ubicarlo en la raíz** para cubrir los dos paquetes. Identificar `cliente/src/App.jsx`, `cliente/src/utils/api.js`, `server/server.js` y las carpetas de routers, controladores y modelos como puntos de entrada.
- **Documentar comandos por directorio y por efecto.** Indicar que `cliente` dispone de `lint` y `build`, que el servidor carece de suite propia identificada y que arrancarlo intenta conectar a MongoDB e inicializar una cuenta administradora. La restricción de solo lectura correspondió a esta fase.
- **Definir el recorrido mínimo para cambios de inventario.** Revisar conjuntamente ingreso por cajas, apertura, edición activa, recarga, cierre, borrado y corrección histórica. Para cada cambio, expresar el saldo inicial, el movimiento físico y el saldo esperado.
- **Vincular cambios de API con sus consumidores.** Revisar el par pantalla–endpoint y las variantes general y supervisor. Registrar nombres de campos, precios de referencia y documentos antiguos afectados antes de alterar un contrato.
- **Precisar el límite de seguridad.** Verificar por separado la visibilidad en React y la autorización en Express. Tratar hashes, JWT y valores de entorno como sensibles y utilizar ejemplos ficticios en documentación y pruebas.
- **Exigir evidencia proporcionada al cambio.** Indicar qué se verificó estáticamente, qué controles se ejecutaron y qué permanece pendiente. En modificaciones de notas, priorizar ejemplos de saldo insuficiente, fallo parcial, doble cierre, recarga y cambio posterior de precios.

Las propuestas documentales y el `AGENTS.md` quedaron pendientes de una fase posterior.

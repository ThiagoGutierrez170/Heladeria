# Fase 1 · Gestión y aislamiento de ambientes

7 de diciembre de 2026 · B01 · Revisión final para integración en `dev`

**APTO PARA INTEGRAR EN DEV.** Las dos observaciones técnicas quedaron corregidas en `fix/environment-isolation`. Pasaron las 33 pruebas de B01. El responsable confirmó el funcionamiento local con Atlas. Sigue pendiente acreditar los permisos exclusivos de la identidad de desarrollo. Antes de un despliegue, operación deberá confirmar el destino productivo y la configuración efectiva de Railway.

**Resultado.** Heladeria selecciona su base a partir de configuración validada, con una combinación admitida por ambiente. Las pruebas comprobaron que las configuraciones inválidas detienen el arranque antes de DNS, conexión, inicialización de cuentas y escucha. El aislamiento efectivo de los usuarios de Atlas y la configuración productiva siguen pendientes de verificación operativa. [Plan aprobado](fase-1-plan-ambientes.md) · [Aceptación C01](../testing/estrategia-y-aceptacion.md)

## Alcance y archivos afectados

Directorio `C:\Pagina Helados\Heladeria`, rama `fix/environment-isolation`, revisión de partida `9fafa6751ee1db21ccff6e1189be992a05ee637e`. Al comenzar la implementación, Git solo mostraba el plan documental como archivo nuevo. El plan se conservó.

| Archivos | Cambio |
|---|---|
| [server.js](../../server/server.js), [environment.js](../../server/config/environment.js), [startup.js](../../server/config/startup.js), [Db.config.js](../../server/config/Db.config.js) | Carga única de dotenv al inicio de la entrada ESM. El coordinador recibe el entorno y las operaciones de arranque. La validación por ambiente usa el analizador del driver incluido en Mongoose, comprueba las semillas y la base y valida puerto, CORS, DNS y presencia de firma. El conector recibe los valores ya comprobados. Los errores de validación identifican el campo y los fallos de arranque terminan el proceso con estado de error. |
| [vite.config.js](../../cliente/vite.config.js), [api.js](../../cliente/src/utils/api.js), [apiBaseUrl.js](../../cliente/src/utils/apiBaseUrl.js) | Vite exige puerto 5000 y conserva proxy a 8000 y tratamiento previo del 401. La configuración de Vite y Axios usan el mismo validador de origen. Una base relativa, absoluta o terminada en `/api` genera un solo prefijo. |
| [Pruebas del servidor](../../server/tests/environment.test.js), [pruebas del cliente](../../cliente/tests/apiBaseUrl.test.js) | Casos sintéticos con `node:test`. El servidor registra las llamadas mediante dobles y el cliente comprueba las URL que compone Axios con `getUri`. |
| [README](../../README.md), [ambientes](../development/ambientes.md), [plantilla servidor](../development/plantillas/servidor.md), [plantilla cliente](../development/plantillas/cliente.md), [.gitignore del servidor](../../server/.gitignore), [.gitignore del cliente](../../cliente/.gitignore) | Instalación por paquete, configuración manual local y en Railway, instrucciones de pruebas y recuperación. Las plantillas documentales contienen bloques ficticios copiables. Git ignora las variantes locales por modo. |
| Este informe | Evidencia de implementación, controles y condiciones pendientes para operación. |

**Decisiones de implementación.** Desarrollo admite exclusivamente `Heladeria-dev`, pruebas `Heladeria-test` y producción la referencia `Heladeria`. Para cumplir la precisión de sincronización, el puerto local se fija en 8000. Un `PORT` local diferente falla antes de conectar, incluso si se personalizara el proxy. Producción y pruebas permiten puertos 1–65535. El DNS del sistema es el predeterminado. Solo una lista de IP explícita en desarrollo con SRV cambia el resolver de promesas usado por el driver. No se instalaron paquetes ni cambiaron manifiestos o lockfiles.

**Continuidad.** Después de conectar se llama al mismo `initAdmin` y después se abre el puerto. El inicializador conserva sus tres variables opcionales, su búsqueda por correo, la creación condicional y su manejo interno de errores. El diff conserva los montajes Express, los controladores y modelos, el mecanismo de sesión y las pantallas. La revisión estática incluyó las rutas de login, detalle general, supervisor y factura. B01 no introduce escrituras sobre stock o notas, migraciones, cambios de colección, identificadores ni importes de liquidación.

## Configuración manual

| Destino | Acción manual del responsable |
|---|---|
| **Local · servidor** | En `server/.env` agregar `NODE_ENV=development`, `MONGODB_DB_NAME=Heladeria-dev` y `MONGODB_ALLOWED_HOSTS` con las semillas autorizadas. Usar `MONGODB_URI` (corregir el antiguo nombre documental `MONGO_URI`) con identidad exclusiva de desarrollo. Ajustar `PORT=8000` y `CORS_ORIGINS=http://localhost:5000` o aceptar esos dos valores predeterminados. Conservar o definir la firma local privada `JWT_SECRET`. Omitir `DEV_DNS_SERVERS` salvo necesidad confirmada con SRV. Conservar el conjunto actual de `ADMIN_EMAIL`, `ADMIN_PASSWORD` y `ADMIN_USERNAME` según el aprovisionamiento existente. |
| **Local · cliente** | En `cliente/.env` dejar `VITE_API_URL` vacía o ausente para usar el proxy. Reiniciar Vite al cambiar su configuración. |
| **Railway · servicio API** | Establecer `NODE_ENV=production`. Confirmar el nombre productivo antes de establecer `MONGODB_DB_NAME=Heladeria`. Agregar la lista productiva `MONGODB_ALLOWED_HOSTS` y los orígenes HTTPS exactos en `CORS_ORIGINS`. Usar el `PORT` de la plataforma, mantener la URI privada bajo `MONGODB_URI` y la firma productiva bajo `JWT_SECRET`. Mantener la configuración vigente de las tres claves `ADMIN_*`. Omitir `DEV_DNS_SERVERS`. |
| **Railway o alojamiento de la SPA · build** | Para orígenes separados, establecer `VITE_API_URL` con el origen HTTPS público de la API. Para mismo origen, dejarla vacía y verificar que el servidor público reenvíe `/api` a Express. Recompilar para cambiar el valor distribuido. |
| **Pruebas** | Ejecutar los dos archivos de prueba desde sus respectivos paquetes. Los fixtures proporcionan toda la configuración sintética, incluida la base de referencia `Heladeria-test`. |

Los valores existentes de cada instalación se desconocen. La tabla indica las claves a revisar manualmente. Los ejemplos y la explicación de cada variable se encuentran en las [instrucciones por ambiente](../development/ambientes.md).

## Validaciones ejecutadas

Windows, PowerShell, Node `v24.18.0`, dependencias disponibles en el workspace.

| Control | Resultado observado |
|---|---|
| `server/` · `node --test tests/environment.test.js` | **28 pasaron**. Casos positivos para los tres modos, URI simple/SRV y multisemilla con puertos y `authSource`, DNS optativo y orden de llamadas. Fallos por configuración ausente, modo, base, host, URI, puertos, DNS y orígenes. En entradas inválidas hubo cero llamadas a DNS, MongoDB, administrador y escucha. Una conexión simulada fallida impidió los dos pasos siguientes. CORS respondió a preflight permitido y conservó las solicitudes sin Origin. |
| `cliente/` · `node --test tests/apiBaseUrl.test.js` | **5 pasaron**. Configuración 5000/8000, rutas de login, detalle general, supervisor y factura, prefijo único, normalización de orígenes equivalentes, HTTPS en producción y rechazo de entradas inválidas. |
| `node --check` sobre los nueve archivos JS de implementación y pruebas afectados | Sintaxis correcta. Comprobar `server.js` de esta forma no ejecuta su entrada. |
| ESLint del cliente sobre `vite.config.js`, `src/utils/api.js`, `src/utils/apiBaseUrl.js` y `tests/apiBaseUrl.test.js` | **Pasó tras las correcciones**, con `--max-warnings 0`. |
| `cliente/` · `npm.cmd run lint` | **Falló con 88 errores y 3 avisos** fuera de los archivos del cliente tocados por B01. Entre los diagnósticos hay imports sin usar y validación de props en componentes existentes. |
| Build de producción por API de Vite | **Pasó tras las correcciones** con `VITE_API_URL=https://API.example.invalid:443/api/`, un directorio de entorno temporal vacío, `NODE_ENV=production` y `build.write=false`. Generó siete salidas en memoria. Se retiró el directorio temporal. |
| Bloques documentales | Se comprobaron las dos plantillas de servidor con `dotenv.parse` y el validador real, y los dos valores de cliente con el normalizador de Axios. Desarrollo y producción ficticia coincidieron con los destinos previstos. |
| Git y alcance | Revisión de estado, diff y archivos nuevos. `git diff --check` pasó. Se comprobó el patrón de exclusión de archivos locales por nombre. No hubo operaciones Git de escritura. |

## Riesgos, límites y pasos pendientes

1. **Destino e identidad.** El responsable confirmó conexión por Atlas y creación de `Heladeria-dev` en su ambiente local. La lista SRV del código verifica la semilla configurada. Antes de otros ensayos conectados se requiere evidencia redactada de los permisos efectivos de la identidad de desarrollo y de su falta de acceso a producción. Operación debe confirmar también base, semillas, identidad y restricciones de red productivas. Si el nombre efectivo difiere de `Heladeria`, detener la promoción y revisar el contrato.
2. **Despliegue.** Confirmar D01, raíces de los servicios, puerto provisto por Railway, orígenes de todos los clientes web y enrutamiento público de `/api` y rutas de la SPA. Preparar las variables antes del despliegue. Conservar la firma JWT vigente para evitar invalidar sesiones. [Decisión operativa D01](../roadmap/decisiones-pendientes.md)
3. **Administrador y DNS.** El responsable confirmó la inicialización local del administrador y la resolución del problema DNS mediante `DEV_DNS_SERVERS` en su red. El inicializador puede crear una cuenta y captura internamente errores de alta. El acceso administrativo y la recuperación en producción siguen pendientes de confirmación. Para retirar el ajuste DNS local, vaciar la opción y reiniciar.
4. **Reversión.** Ante fallo, detener promoción o arranque, restaurar las variables y el artefacto previamente verificados para ese ambiente y, para el frontend, su encaminamiento compatible. El backend de la revisión de partida fija `Heladeria-dev`; comprobar el destino del artefacto anterior elegido para producción. Una reversión de código no deshace cuentas creadas.
5. **Calidad del cliente.** En la implementación, el lint de los archivos afectados pasó y el global registró 88 errores y 3 avisos fuera de esos archivos. El build sintético en memoria también pasó en aquella etapa. La revisión final volvió a ejecutar las dos suites B01.

## Prueba funcional comunicada por el responsable

| Área | Resultado comunicado |
|---|---|
| Configuración y servicios | Completó la configuración manual de variables y confirmó backend en el puerto 8000 y frontend en el 5000. |
| MongoDB y DNS | Conectó a MongoDB Atlas, resolvió el problema DNS local mediante `DEV_DNS_SERVERS` y confirmó la creación de la base `Heladeria-dev`. |
| Acceso y operación | Confirmó la inicialización del administrador y un resultado satisfactorio de las operaciones existentes. El reporte recibido es global, sin desglose de flujos, roles o reintentos. |
| Mobile First | Confirmó que el requisito transversal quedó registrado en la documentación. |

Codex no repitió el ensayo conectado. La comunicación acredita esos resultados en el entorno local del responsable. No aporta el inventario de roles de Atlas, pruebas de denegación sobre otras bases ni evidencias de Railway o producción.

## Verificación directa de Codex contra dev

| Control | Evidencia y resultado |
|---|---|
| Rama y alcance completo | En `fix/environment-isolation`, `HEAD` y la referencia **local** `dev` apuntan a `9fafa6751ee1db21ccff6e1189be992a05ee637e`, con divergencia 0/0 e índice vacío. La comparación del árbol de trabajo contra `dev` identificó 14 archivos seguidos modificados. `git ls-files --others --exclude-standard` añadió 11 nuevos a la revisión. Los 25 se distribuyen en la propuesta de commits de abajo. |
| Alcance autorizado | El diff comprende configuración B01, sus pruebas y documentación, más los siete Markdown del requisito transversal autorizado. No se encontraron cambios ajenos. El último ajuste abarca el `.gitignore` raíz, el normalizador de URL, su archivo de pruebas y este informe. |
| Secretos y exclusiones | Se revisaron las líneas añadidas de los 14 archivos seguidos y el contenido de los 11 nuevos buscando asignaciones sensibles, URI con credenciales, hosts reales de Atlas, claves privadas, hashes y formatos comunes de tokens. Solo se identificaron ejemplos sintéticos y nombres de variables. Ningún archivo de entorno está versionado ni figura entre los candidatos. La comprobación usó el material candidato y nombres de ruta, sin abrir archivos de entorno. |
| Rutas, contratos y datos | Los cinco montajes siguen bajo `/api`. Se contrastaron login, detalle general, detalle supervisor y factura desde Axios hasta sus routers. Los modelos, controladores, rutas de negocio, pantallas, `initAdmin`, manifiestos y lockfiles coinciden con `dev`. Se conservan la colección de `Helado`, `helado_id` y los tres importes de liquidación. La prueba unitaria de Axios verificó la composición de las URL. |
| Código y documentación | Se analizaron en memoria los **cuatro bloques** de las plantillas Markdown con los validadores reales. Se aceptaron desarrollo y producción ficticios, API relativa por proxy y origen HTTPS separado. La política por ambiente, puertos y DNS coincide con la guía. El cliente normaliza los hosts en mayúsculas y los puertos estándar explícitos con `URL.origin`. Las regresiones cubren las restricciones de entrada. |
| Mobile First | RF-05 y el registro de decisiones lo establecen como obligatorio y confirmado por producto. B07 lo incorpora a las refactorizaciones y B11 a la implementación integral en Fase 7. C11 incluye 320, 360, 375, 390, 414, 768 y 1280 px CSS. Se comprobó el registro documental. La aceptación visual permanece para las fases previstas. |
| Controles ejecutados en la revisión final | Desde `server/`, `node --test tests/environment.test.js` dio **28/28**. Desde `cliente/`, `node --test tests/apiBaseUrl.test.js` dio **5/5**. Cero fallos y cero omisiones. Pasaron `git diff --check`, `git diff --check dev` y la comprobación individual de espacios con `git diff --no-index --check` de los once archivos nuevos contra el archivo vacío. Git emitió avisos de conversión LF/CRLF en Windows. |

### Correcciones autorizadas y verificadas

- **Archivos de entorno.** Se añadió el [.gitignore raíz](../../.gitignore) con reglas recursivas para archivos privados y una excepción para el nombre exacto `.env.example`. Las reglas de ambos paquetes se conservaron. `git check-ignore -q --no-index` verificó por nombre 42 exclusiones y seis excepciones en raíz, servidor, cliente y subdirectorios. `git ls-files --cached` confirmó cero archivos de entorno privados en el índice. Una plantilla pública debe revisarse por contenido y contener exclusivamente valores ficticios.
- **URL pública.** El cliente valida la forma original y utiliza `URL.origin` para normalizar el host y el puerto. Por ejemplo, `https://API.example.invalid:443/api/` produce `https://api.example.invalid/api`. Las pruebas cubren también HTTP con puerto 80 en desarrollo, puertos no estándar, credenciales, rutas ajenas, query y fragmentos incluso vacíos. La API de otro origen requiere HTTPS en producción. [Validador del cliente](../../cliente/src/utils/apiBaseUrl.js) · [Pruebas de regresión](../../cliente/tests/apiBaseUrl.test.js)

El dictamen corresponde al conjunto inspeccionado para `dev`. Las verificaciones conectadas siguen bajo responsabilidad de operación. El criterio de permisos exclusivos de Atlas permanece abierto hasta recibir evidencia de los roles efectivos. [Backlog B01](../roadmap/backlog-tecnico.md)

### Commits propuestos para una integración autorizada

| Mensaje Conventional Commits | Archivos a agrupar |
|---|---|
| `fix(server): validar el ambiente antes de conectar a MongoDB` | `server/server.js`, `server/config/{environment,startup,Db.config}.js`, `server/tests/environment.test.js`. |
| `fix(cliente): alinear el proxy local y normalizar el origen de la API` | `cliente/vite.config.js`, `cliente/src/utils/{api,apiBaseUrl}.js`, `cliente/tests/apiBaseUrl.test.js`, incluidas las regresiones de normalización. |
| `chore(git): excluir archivos de entorno privados en todo el repositorio` | `.gitignore`, `server/.gitignore` y `cliente/.gitignore`, con excepción para `.env.example`. |
| `docs(ambientes): documentar la configuración local y de Railway` | README, guía de ambientes, las dos plantillas documentales y el plan B01. |
| `docs(frontend): registrar Mobile First como requisito transversal` | Plan maestro, backlog, registro de decisiones, arquitectura objetivo, estándares, estrategia de testing e informe Mobile First. |
| `docs(revision): registrar las pruebas y el dictamen final de B01` | Este informe, incluida la distinción entre prueba funcional comunicada y verificación directa. |

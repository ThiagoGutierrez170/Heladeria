# Ambientes de Heladeria

B01 configura el destino y valida el arranque en `server/`. El backend carga dotenv al entrar por `server.js`. Ejecutar los comandos desde la raíz de cada paquete. El ambiente inyectado por la plataforma prevalece sobre el archivo local. La SPA incorpora su URL de API al compilar.

## Configuración manual por ambiente

| Clave | Desarrollo local · archivo del paquete | Producción · contrato actual de B01 |
|---|---|---|
| `NODE_ENV` | Agregar `development` en `server/.env`. | API: establecer `production`. |
| `PORT` | Cambiar el antiguo 5000 a **8000** en el servidor. Si se omite en desarrollo usa 8000. Vite escucha exclusivamente en 5000 y reenvía `/api` a 8000. | API: usar el puerto válido inyectado por la plataforma y alinear el enrutamiento del servicio. Producción y pruebas requieren puerto explícito entre 1 y 65535. |
| `MONGODB_URI` | Usar el nombre exacto en servidor. Si existe el antiguo `MONGO_URI`, trasladar manualmente la URI local autorizada a esta clave. | API: mantener la URI privada de la identidad productiva verificada. |
| `MONGODB_DB_NAME` | Indicar la base a usar, normalmente `Heladeria-dev`. Obligatoria. | API: indicar la base productiva, `Gestion-Heladeros`. Obligatoria. |
| `MONGODB_ALLOWED_HOSTS` | Agregar exclusivamente las semillas aprobadas de desarrollo. | API: agregar las semillas del inventario productivo validado. Un valor vacío impide el arranque. |
| `JWT_SECRET` | Conservar o configurar la firma privada local, independiente de producción. | API: conservar la firma privada vigente. Rotarla invalida los JWT existentes. La transición a D03 requiere nuevo login para tokens antiguos incluso conservando la firma. Obligatoria en todos los modos. |
| `CORS_ORIGINS` | Usar `http://localhost:5000` (predeterminado local). Si se usa otro origen como `http://127.0.0.1:5000`, incluirlo explícitamente. | API: listar orígenes HTTPS canónicos exactos de las SPA autorizadas, separados por coma, sin ruta ni barra final. |
| `DEV_DNS_SERVERS` | Omitir o dejar vacío. Ante una necesidad confirmada con SRV, indicar IP de resolutores autorizados separadas por coma. | API: omitir. Un valor activo impide arrancar en producción o pruebas. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_USERNAME` | Conservar los valores locales si ya se usa el bootstrap. Un alta inicial requiere los tres. | API: conservar la configuración existente. Confirmar el acceso y la recuperación con operación. |
| `VITE_API_URL` | En `cliente/.env` dejar vacía o ausente para usar el proxy. | Build de la SPA: especificar el origen HTTPS de la API o dejar vacío si hay reenvío de `/api` bajo el mismo origen. Recompilar cuando cambie. |

El desarrollador puede copiar los bloques ficticios de las plantillas a sus archivos locales y reemplazar los marcadores en privado. Los archivos de entorno están excluidos de Git en ambos paquetes. [Plantilla servidor](plantillas/servidor.md) · [Plantilla cliente](plantillas/cliente.md)

## MongoDB y DNS

El analizador del driver acepta URI `mongodb://` y `mongodb+srv://`. Puede omitirse la base en la URI o incluir exactamente la declarada para el ambiente. El nombre se selecciona mediante `MONGODB_DB_NAME`. Especificarlo como opción de query genera un error. Mantener opciones válidas como `authSource`, `replicaSet` y `retryWrites` según el destino. En la lista de hosts indicar nombres o IP sin puerto (IPv6 sin corchetes). En la URI directa, indicar las semillas con los puertos necesarios y usar corchetes para IPv6. Para SRV se valida solo el nombre semilla antes de que el driver descubra los nodos.

Operación debe validar la correspondencia entre usuario, clúster y base. Desarrollo requiere usuario Atlas independiente con los permisos necesarios exclusivamente en `Heladeria-dev`, sin permisos heredados sobre producción. Producción usa otra identidad y secretos propios. Antes de una futura prueba conectada se requiere autorización, evidencia redactada de roles efectivos y destino validado. Las pruebas unitarias solo acreditan el comportamiento de la aplicación.

Para el antecedente Windows `querySrv ECONNREFUSED`, B01 conserva el resolver del sistema. Solo `development` con URI SRV admite una lista de IP alternativa. Se aplica al resolver de promesas de Node utilizado por el driver para SRV/TXT, tras validar toda la configuración. Afecta ese proceso. Para revertir, retirar la lista y reiniciar el backend. [Patrón P04](../reference/serviciosenc/auditoria-arquitectonica-serviciosenc.md#p04--resolutores-dns-alternativos-para-srv)

## Pruebas, operación y reversión

Decisión aprobada el 08/12/2026. Heladeria-dev es el destino para desarrollo y pruebas controladas con datos sintéticos descartables. Se pospone Heladeria-test. Las suites aisladas siguen siendo la base de regresión y producción queda excluida.

Antes del primer ensayo conectado, el responsable y operación deberán verificar permisos efectivos de la identidad de pruebas y aislamiento entre bases, verificar la configuración de desarrollo de B01 para Heladeria-dev, acordar la preparación y limpieza limitada a fixtures identificados por ejecución, sin vaciar colecciones compartidas y revisar los permisos de red de Codex. Se requiere autorización específica del responsable para ejecutar contra el destino validado. [Estrategia de pruebas](../testing/estrategia-y-aceptacion.md)

Las pruebas unitarias usan objetos en memoria y dobles para DNS, conexión, alta y escucha. El modo `test` requiere `Heladeria-test`. Ejecutar `node --test tests/environment.test.js` desde `server/` y `node --test tests/apiBaseUrl.test.js` desde `cliente/`. Ninguna prueba necesita un servicio levantado.

Para un arranque local autorizado se usa `npm.cmd run dev` en cada paquete. Express conecta y luego invoca el inicializador actual antes de escuchar. Este busca por correo y puede crear una cuenta con rol administrador. Si falta un campo retorna y si encuentra ese correo conserva la cuenta. Captura errores de alta, por lo que el hecho de que el servidor escuche no acredita acceso administrativo. [Inicializador](../../server/config/initAdmin.js)

Antes de promover, operación confirma D01, las raíces `server/` y `cliente/`, puertos, orígenes, acceso y usuarios Atlas. API usa `npm start` desde su paquete. El cliente se construye con `npm run build` y sirve `cliente/dist/` con reenvío de rutas apropiado. Validar primero la compatibilidad del artefacto y de las variables para cada ambiente. Ante fallo, detener la promoción y recuperar la pareja anterior de artefacto y configuración verificados para ese mismo ambiente. El conector de la revisión de partida fija `Heladeria-dev`: verificar el destino efectivo del artefacto productivo antes de cualquier reversión. Investigar por separado una cuenta ya creada. [D01](../roadmap/decisiones-pendientes.md) · [Plan B01](../reports/fase-1-plan-ambientes.md)

## Nueva base de producción (RF-08)

Decisión del responsable, 25/12/2026: `MONGODB_DB_NAME` determina la base con cualquier `NODE_ENV`. El validador ya no tiene nombres fijos; exige el valor y que coincida con la base de la URI si esta la incluye. Organización prevista:

| Base | Uso |
|---|---|
| `Heladeria` | Producción anterior (V1) |
| `Heladeria-dev` | Desarrollo |
| `Gestion-Heladeros` | Producción V2 |

**La aplicación no impide apuntar a una base equivocada.** Arrancar escribe en la base indicada (puede crear la cuenta administradora). El aislamiento depende de los permisos de cada usuario de Atlas y de comprobar la variable antes de arrancar.

El responsable crea `Gestion-Heladeros` en Atlas y [carga los maestros](carga-catalogo.md). La cuenta administradora y los índices se crean en el primer arranque de producción, sin scripts adicionales. No usar `NODE_ENV=production` en el equipo de desarrollo.

Antes del despliegue, usar para la API publicada una identidad de Atlas con acceso solo a `Gestion-Heladeros`, y para desarrollo otra con acceso solo a `Heladeria-dev`. Mantener el archivo anterior con acceso restringido. La configuración efectiva de Railway/producción y los privilegios de cada identidad siguen pendientes de acreditación por operación. [Corte y reversión](continuidad-y-datos.md)

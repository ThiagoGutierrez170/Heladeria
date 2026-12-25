# B12 · Preparación: verificaciones y carga del catálogo

Fecha: 25/12/2026. Aprobado por el responsable tras sus pruebas en desarrollo y consolidado en `dev`. Sin despliegue.

## Objetivo y alcance

La base de producción actual se llama `Heladeria`, así que la nueva necesita otro nombre y un ajuste de la restricción B01.

Hacer las verificaciones de B12 posibles sin base ni red y preparar la carga del catálogo. Sin importación, despliegue ni cambios en `main`, producción, credenciales o configuraciones.

## Cambios

- `server/scripts/preparar-catalogo.js`: convierte un export al modelo vigente, sin conexión.
- `server/tests/preparar-catalogo.test.js`: 6 pruebas con datos sintéticos.
- [Procedimiento de carga](../development/carga-catalogo.md).

## Verificaciones

| Control | Resultado |
|---|---|
| Conversor | 6/6 con datos sintéticos. Sin conexión a MongoDB |
| Catálogo real | 15 de 15 convertidos, 0 errores, ids únicos, sin diferencias en nombre, imagen, precios ni estado. Original sin cambios. Tres avisos por imágenes incrustadas (`data:image/jpeg`), que se conservan |
| Mayúsculas en imports (despliegue en Linux) | 168 imports relativos sin diferencias |
| CI en el repositorio | No hay `.github` |
| Configuración de despliegue versionada | No hay archivos de Railway, Vercel o Netlify ni `Procfile` |

No se repitieron, por no haber cambios funcionales:

- Servidor 205/205 y diagnósticos 22/22 ([B11](fase-7-02-implementacion-rediseno.md)); `server/` no tiene commits desde B09. El conversor es nuevo y no lo usa la aplicación.
- Cliente 90/90, build correcto y lint con 46 errores (ajuste de legibilidad).

## Pendiente para B12

| Verificación | Necesita |
|---|---|
| Importación y pruebas en `Heladeria-dev`, luego en producción V2 | Autorización del responsable |
| Vendedores y usuarios iniciales (D13) | Decisión |
| Puertos, orígenes, reenvío de rutas y variables reales (D01) | Inventario de la plataforma |
| Permisos de las identidades de Atlas | Operación |
| Ensayo en MongoDB: carga, índices, concurrencia, respaldo restaurado y reversión (C12) | Destino autorizado |
| Paso de sesiones de V1 a V2 contra servidor y base reales | Ensayo conectado |
| Prueba en el teléfono del usuario principal y contraste | Dispositivo |
| CI y monitoreo | Decidir si entran en esta entrega |

## Simplificación del modelo de vendedores

Pedida y aprobada por el responsable el 25/12/2026.

- Modelo y API: `edad` y `contacto` se eliminan; se agrega `anioNacimiento` opcional (entero entre 1900 y el año actual). Un año inválido responde 400. En la edición, vacío borra el dato. Los demás campos, permisos y la relación con las notas no cambian.
- Pantallas: alta y edición piden «Año de nacimiento (opcional)»; el detalle muestra «Sin dato» si falta. El listado y las tarjetas no mostraban edad ni contacto.
- Conversor `server/scripts/preparar-vendedores.js` con 3 pruebas. [Carga de maestros](../development/carga-catalogo.md#vendedores).
- Controles: servidor 221/221, diagnósticos 22/22, cliente 90/90, build correcto, ESLint `src` 46 errores (sin cambios). Conversor probado por consola con datos sintéticos. Sin conexión a MongoDB.
- Export real convertido: 20 de 20 (18 activos, 2 inactivos), original sin cambios. Formulario aprobado por el responsable.
- Importado en `Heladeria-dev` y confirmado por el responsable. Pendiente: revisar dos cédulas dudosas antes de producción.

## Colores de acciones y selectores

Pedidos y aprobados por el responsable el 25/12/2026.

- Acciones de nota, con los colores de V1: Editar azul, Recargar morado, Imagen naranja (`#c2410c`, oscurecido para el texto blanco), Eliminar rojo y Finalizar verde. Se aplican en nota activa, detalle finalizada, factura y en los botones de guardar recargas y finalizar.
- Selectores seleccionados: Helados `#1976D2`, Golosinas `#2E7D32`, Día `#FBC02D` con texto oscuro y Noche `#374151`. Playa conserva el azul del tema. Sin seleccionar, fondo blanco.
- Foco de teclado visible en botones y selectores; opciones deshabilitadas atenuadas.
- Controles: cliente 90/90, build correcto, ESLint 46 (sin cambios). Colores y alto de los botones leídos en Edge con API simulada a 390 px, sin errores. Foco, hover y deshabilitado no se revisaron visualmente. Falta la revisión del responsable.

## Base de producción V2

Aprobado por el responsable el 25/12/2026 y consolidado en `dev` (`881acdf`).

- `server/config/environment.js`: producción admite solo `Gestion-Heladeros`. Desarrollo y pruebas no cambian.
- Pruebas: producción rechaza `Heladeria`, las bases de otros ambientes y variantes de mayúsculas, también en la URI; desarrollo y pruebas rechazan `Gestion-Heladeros`. Servidor 235/235, sin conexión a MongoDB.
- El responsable crea la base y carga `helados` y `vendedors`. Administrador e índices en el primer arranque, sin scripts adicionales.

## Nombre de la base sin restricción

Pedido por el responsable el 25/12/2026, posterior al cambio anterior, confirmado y aprobado por el responsable. Reemplaza su regla de nombre fijo: `MONGODB_DB_NAME` determina la base con cualquier `NODE_ENV`. Se conservan su obligatoriedad, la coincidencia con la URI y las demás validaciones. Servidor: 233/233, sin conexión a MongoDB.

## Riesgos

- La aplicación ya no impide arrancar contra una base equivocada, incluida `Heladeria`. Dependen de los permisos de Atlas y de revisar la variable.

- Arrancar la API contra una base nueva puede crear la cuenta administradora (`initAdmin`).
- Las notas usan los precios vigentes hasta finalizar: confirmarlos antes de abrir la primera.

## Próximo paso

Los controles aprobados y los pendientes de producción están en el [backlog](../roadmap/backlog-tecnico.md). La extracción automática se descartó por decisión del responsable el 25/12/2026.

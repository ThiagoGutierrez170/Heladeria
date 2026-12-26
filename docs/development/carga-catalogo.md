# Carga de maestros: productos y vendedores (B12)

**Estado: importado en `Heladeria-dev` y confirmado por el responsable el 25/12/2026; pendiente en producción V2.** 15 productos `helados` (12 activos, 3 inactivos). Tres imágenes están incrustadas como `data:image/jpeg` y se conservan así. Los vendedores se describen [más abajo](#vendedores); los usuarios siguen en [D13](../roadmap/decisiones-pendientes.md). La base `Heladeria` no se modifica.

## Archivos

En `C:\Pagina Helados\catalogo`, fuera del repositorio porque contienen costos y precios:

| Archivo | Contenido |
|---|---|
| `catalogo-original.json` | Export de Compass, sin editar |
| `catalogo-v2.json` | Catálogo adaptado y validado. Se importa en desarrollo y después en producción V2 |

## Adaptación

Se conservan `_id`, `nombre`, `imagen`, `estado`, `costo`, `precioBase`, `precioVenta`, `createdAt` y `updatedAt`. Se agrega `tipo: "helados"`. Se descartan `cantidadCaja`, `stock` y cualquier campo no previsto, este último con aviso.

## Pasos

1. En Compass, abrir `Heladeria` → `helados`, exportar la colección completa como JSON y guardarla como `catalogo-original.json`.
2. Desde la raíz del repositorio:
   ```
   node server/scripts/preparar-catalogo.js convertir "C:\Pagina Helados\catalogo\catalogo-original.json" helados "C:\Pagina Helados\catalogo\catalogo-v2.json"
   ```
   Con un solo error no se genera la salida. Los precios no se ajustan: los decide el responsable, y las correcciones van en una copia, nunca en el original. Los avisos (imagen ausente, nombre repetido, campo descartado) se revisan y no bloquean.
3. **Desarrollo:** importar `catalogo-v2.json` en `Heladeria-dev` → `helados`, con la opción de detener ante errores. La colección debe estar vacía; si tiene documentos, revisarlos antes y no borrarlos sin autorización. Probar lista, imágenes, precios, estados y notas.
4. **Producción V2:** tras aprobar las pruebas y crear la base nueva, importar el mismo archivo en `Gestion-Heladeros` → `helados`.

En cada importación, verificar que el total coincida con el que informó el conversor.

## Antes de la importación en producción

- Si en `Heladeria` cambiaron productos o precios después del export, repetir los pasos 1 y 2 con nombres nuevos.
- La base de producción V2 es `Gestion-Heladeros` ([ambientes](ambientes.md)). El responsable la crea en Atlas con las colecciones `helados` y `vendedors`, vacías, e importa los JSON.
- La cuenta administradora y los índices se crean en el primer arranque de producción.

## Vendedores

**Estado: importado en `Heladeria-dev` y confirmado por el responsable el 25/12/2026; pendiente en producción V2.** 20 vendedores (18 activos, 2 inactivos), sin año de nacimiento. Antes de producción, revisar dos cédulas dudosas y dos nombres con espacios sobrantes.

| Campo anterior | En el modelo vigente |
|---|---|
| `_id`, `nombre`, `apellido`, `ci`, `estado`, fechas | Sin cambios |
| `edad`, `contacto` | Se eliminan |
| no existe | `anioNacimiento`, opcional. No se calcula desde la edad; se completa después en la aplicación |

Mismos archivos y carpeta que el catálogo: `vendedores-original.json` (export de Compass de `Heladeria` → `vendedors`, sin editar) y `vendedores-v2.json`.

```
node server/scripts/preparar-vendedores.js "C:\Pagina Helados\catalogo\vendedores-original.json" "C:\Pagina Helados\catalogo\vendedores-v2.json"
```

Con un solo error (dato obligatorio ausente, `_id` o cédula repetidos) no se genera la salida. Las cédulas que difieren solo en puntos o espacios y los nombres repetidos generan un aviso para revisar.

La colección se llama **`vendedors`** (así la nombra el modelo); en `vendedores` la aplicación no los vería. Importar primero en `Heladeria-dev` → `vendedors`, desplegada ya esta versión de la aplicación, y después en `Gestion-Heladeros` → `vendedors`. La colección debe estar vacía; si tiene vendedores, revisarlos antes y no borrarlos sin autorización. Los `_id` conservados mantienen la relación con las notas que se creen en cada base.

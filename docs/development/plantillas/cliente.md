# Plantilla pública del cliente

Abrir manualmente `cliente/.env` para desarrollo. Esta es la única variable del cliente que necesita B01. Toda variable con prefijo `VITE_` puede incorporarse al JavaScript que descarga el navegador.

```dotenv
# Vacío usa /api bajo el origen de la SPA. En desarrollo Vite lo reenvía al backend local.
VITE_API_URL=
```

Con Vite en `http://localhost:5000` y Express en `http://localhost:8000`, el valor vacío permite usar el proxy. Para probar acceso directo desde el navegador se admite `VITE_API_URL=http://localhost:8000`. Tras cambiar el archivo, reiniciar Vite.

## Build de producción

En el servicio que **compila la SPA** (Railway si aloja ese build) configurar el origen HTTPS público cuando se sirva la API en otro dominio. Ejemplo ficticio:

```dotenv
VITE_API_URL=https://api.example.invalid
```

También se admite el sufijo `/api`. Axios añade el recurso de cada pantalla sobre un único prefijo. Para mismo origen, dejar la variable vacía y configurar el servidor público para reenviar `/api` a Express. Los recursos de la SPA y la recarga de sus rutas siguen correspondiendo al servidor estático. Un nuevo origen requiere otra compilación. Las variables MongoDB, JWT y administrador pertenecen íntegramente al servicio API.

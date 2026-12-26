# Plantilla privada del servidor

Para una instalación local autorizada, abrir manualmente `server/.env` desde el directorio del proyecto y agregar o ajustar las claves del bloque. Conservar las claves operativas del ambiente que ya sean correctas. Los hosts `.invalid`, las contraseñas y las firmas de esta página son ficticios. Sustituirlos antes de un arranque real. Las variables inyectadas en el proceso tienen prioridad.

```dotenv
# Modo. Local usa development, las pruebas usan test y Railway usa production.
NODE_ENV=development

# Puerto del backend local, también utilizado por el proxy de Vite.
PORT=8000

# URI privada. Reemplazar MONGO_URI por MONGODB_URI si se siguió el README anterior.
# Usar una identidad exclusiva del ambiente. authSource designa la base de autenticación.
MONGODB_URI=mongodb+srv://usuario_ficticio:clave_ficticia@dev.example.invalid/?authSource=admin

# Nombre exacto y sensible a mayúsculas. Requerido aunque la URI incluya la base.
MONGODB_DB_NAME=Heladeria-dev

# Inventario aprobado de hosts, separado por comas, sin esquema, puerto ni ruta.
# Para SRV indicar la semilla. Para mongodb:// con varias semillas, enumerar todas.
MONGODB_ALLOWED_HOSTS=dev.example.invalid

# Firma privada exclusiva del ambiente. Conservar la firma vigente al actualizar.
JWT_SECRET=firma_ficticia_de_desarrollo_sustituir

# Orígenes web exactos y canónicos, separados por comas, sin barra final.
CORS_ORIGINS=http://localhost:5000

# Vacío o ausente conserva el DNS del sistema. Solo development + mongodb+srv.
# Ejemplo documental de formato si se autoriza un resolver local: 192.0.2.53,2001:db8::53
DEV_DNS_SERVERS=

# Opcionales. Los tres juntos habilitan la búsqueda/alta por correo del initAdmin actual.
# Para un alta inicial autorizada, definir los tres con valores privados de desarrollo.
# ADMIN_EMAIL=admin-ficticio@example.invalid
# ADMIN_PASSWORD=clave_ficticia_sustituir
# ADMIN_USERNAME=administrador_ficticio
```

## Railway y pruebas

En el servicio **API** de Railway configurar las variables privadas directamente. Conservar las credenciales y la firma productivas vigentes bajo control de operación. Este ejemplo sirve para revisar nombres y forma. El puerto mostrado representa el que inyectaría la plataforma.

```dotenv
NODE_ENV=production
PORT=18080
MONGODB_URI=mongodb+srv://usuario_prod_ficticio:clave_ficticia@prod.example.invalid/?authSource=admin
MONGODB_DB_NAME=Gestion-Heladeros
MONGODB_ALLOWED_HOSTS=prod.example.invalid
JWT_SECRET=firma_productiva_ficticia_sustituir
CORS_ORIGINS=https://spa.example.invalid
```

La base la determina `MONGODB_DB_NAME` y la aplicación no restringe el nombre: comprobar **antes del despliegue** que sea `Gestion-Heladeros` y no `Heladeria`, que pertenece a la versión anterior. Omitir `DEV_DNS_SERVERS` en Railway. Mantener exactamente la configuración actual de `ADMIN_EMAIL`, `ADMIN_PASSWORD` y `ADMIN_USERNAME` hasta acordar con el responsable cómo preservar el acceso.

En pruebas, los objetos de fixture usan `NODE_ENV=test`, `MONGODB_DB_NAME=Heladeria-test`, un `PORT` válido, `MONGODB_URI`, `MONGODB_ALLOWED_HOSTS`, `JWT_SECRET` y `CORS_ORIGINS` sintéticos. DNS alternativo se omite. El comando unitario no requiere archivo de configuración. [Pruebas de configuración](../../../server/tests/environment.test.js)

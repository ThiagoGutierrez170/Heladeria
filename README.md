## Proyecto MERN - Sistema de Gestión de Inventario y Ventas  

Este proyecto es una solución digital diseñada para gestionar la venta de helados y resolver el problema del administrador de heladeros de las tres playas de Encarnación, quien anteriormente utilizaba notas físicas para registrar las transacciones.  

## Características  

- **Centralización del Inventario:** Control digital en tiempo real del inventario de helados.  
- **Automatización del Registro de Ventas:** Elimina el uso de notas físicas y reduce errores humanos.  
- **Gestión de Notas:**  
  - Crear notas con un catálogo de productos.  
  - Recargar el catálogo de una nota activa.  
  - Finalizar notas, mostrando el monto a cobrar por vendedor/heladero.  
  - Registro detallado de notas finalizadas, incluyendo acceso a su historial y facturas.  
- **Generación Automática de Reportes y Facturas:** Simplifica el cálculo de ganancias y costos.  
- **Sistema de Roles:**  
  - **Administrador:** Acceso total, incluida la gestión de usuarios y eliminación de datos.  
  - **Usuario:** Acceso general, sin permisos de eliminación permanente ni gestión de usuarios.  
  - **Supervisor:** Acceso limitado para visualizar notas finalizadas y sus detalles.  
- **Seguridad:**  
  - Autenticación mediante JSON Web Tokens (JWT).  
  - Contraseñas encriptadas con bcryptjs.  

## Tecnologías y Bibliotecas Utilizadas  

### **Backend**  
- **Node.js:** Entorno de ejecución del servidor.  
- **Express.js:** Framework para crear la API RESTful.  
- **MongoDB:** Base de datos NoSQL para gestionar datos de usuarios, inventarios y transacciones.  

### **Frontend**  
- **React:** Biblioteca para construir una interfaz interactiva y dinámica.  
- **Material UI:** Componentes estilizados y consistentes para el diseño.  
- **React Hook Form:** Biblioteca para la gestión de formularios.  

### **Herramientas Adicionales**  
- **AgGrid:** Visualización y manipulación de datos en tablas interactivas.  
- **SweetAlert2:** Alertas y notificaciones estilizadas.  
- **JWT:** Autenticación y autorización seguras.  
- **bcryptjs:** Encriptación de contraseñas.  
- **GitHub:** Gestión de versiones y colaboración.  
- **Trello:** Organización y planificación del desarrollo.  
- **Zoom:** Coordinación del equipo mediante reuniones.  

## Instalación y ejecución

Instalar Node.js con npm. La comprobación local de B01 se realizó con Node 24. Para una instalación autorizada, ejecutar `npm.cmd ci` una vez desde `server/` y otra desde `cliente/`. Cada paquete utiliza su propio lockfile.

### Desarrollo local

1. Completar manualmente `server/.env` y `cliente/.env` siguiendo las plantillas. El servidor requiere `NODE_ENV=development`, la URI y los hosts autorizados, `MONGODB_DB_NAME=Heladeria-dev` y la firma JWT local. Usar `PORT=8000`. En el cliente, dejar `VITE_API_URL` vacía para usar el proxy. [Plantilla del servidor](docs/development/plantillas/servidor.md) · [Plantilla del cliente](docs/development/plantillas/cliente.md)
2. Antes de conectar, el responsable valida que la identidad de desarrollo solo tenga permisos sobre `Heladeria-dev`. Con ese destino y el arranque autorizados, ejecutar `npm.cmd run dev` en una terminal desde `server/` y en otra desde `cliente/`. El backend puede crear un administrador durante el arranque.
3. Abrir `http://localhost:5000`. Vite dirige `/api` a `http://localhost:8000`. La guía de ambientes describe el DNS opcional para SRV en Windows. [Configuración por ambiente](docs/development/ambientes.md)

### Pruebas sin red

Desde `server/`, ejecutar `node --test tests/environment.test.js`. Desde `cliente/`, ejecutar `node --test tests/apiBaseUrl.test.js`. Usan configuraciones ficticias, sin archivos de entorno, backend en ejecución ni base de datos.

### Producción

Configurar por separado las variables privadas del servicio API y la URL pública para el build de la SPA. La guía enumera qué establecer en Railway. Confirmar nombre productivo, identidad de Atlas, orígenes y puerto antes de desplegar. Para una entrega autorizada, los comandos son `npm start` desde `server/` y `npm run build` desde `cliente/`. El artefacto estático se genera en `cliente/dist/`. [Variables, instrucciones para Railway y reversión](docs/development/ambientes.md)

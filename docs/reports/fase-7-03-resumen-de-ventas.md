# Vista «Resumen de ventas»

Fecha: 25/12/2026. Aprobado por el responsable tras sus pruebas en desarrollo y consolidado en `dev`. Sin despliegue.

## Objetivo y alcance

Estadísticas globales de los últimos 7 días calendario, incluido hoy, en `America/Asuncion`, para `administrador` y `usuario`. Único cambio de modelo: `fechaFinalizacion`. Sin cambios de reglas comerciales, sin migraciones ni dependencias nuevas.

## Cambios

| Parte | Archivos |
|---|---|
| Cálculo y API `GET /api/ventas/resumen` | `server/src/modules/ventas/` (`resumen.js`, `ventas.controller.js`, `ventas.routes.js`), `server/src/app.js` |
| Pantalla `/resumen-ventas` y menú | `cliente/src/components/Ventas/ResumenVentas.jsx`, `App.jsx`, `Navbar.jsx`, `Titulo.jsx` |
| Fecha de finalización | `nota.models.js`, `cierre.controller.js` |
| Pruebas | `server/tests/characterization/precios-historicos.test.js`, `server/tests/characterization/resumen-ventas.test.js`, `cliente/tests/characterization/resumen-ventas-dom.test.js` |

## Reglas aplicadas

- Solo notas finalizadas. Cada renglón usa `cantidad_vendida` (entregadas con recargas, menos devueltas, con sus correcciones) y los precios guardados en la nota.
- Ventas = cantidad × venta. Ingreso bruto = cantidad × base. Costo = cantidad × costo. Ganancia del negocio = ingreso bruto − costo. Ganancia de vendedores = ventas − ingreso bruto. Coinciden con los totales de `liquidar`.
- Selector del gráfico: **Venta total** (azul), **Ganancia base** (morado, cantidad × precio base) y **Ganancia real** (verde, ganancia base − costo; predeterminado). Cambia el gráfico, el acumulado, el promedio diario y el mejor día, que ahora están juntos sobre las barras.
- Promedio diario: acumulado del indicador dividido por 7, redondeado al guaraní.
- Mejor día: mayor importe del indicador; en empate, el más reciente.
- Un renglón sin precios guardados suma unidades, no importes, y la pantalla lo avisa.
- El supervisor recibe 403 en la API y «Acceso prohibido» por URL; el menú no muestra el acceso.

## Fecha de finalización

- El servidor la fija al finalizar; el cliente no puede enviarla. Las correcciones posteriores no la cambian y no se usa `updatedAt`.
- El día se calcula en `America/Asuncion`.
- **Notas finalizadas antes de este cambio:** no tienen el dato y no se completa. No entran en ningún día ni total, y la pantalla informa cuántas son. Siguen visibles en listados, detalles y facturas. La base nueva de producción no tendrá ninguna.
- Antes de probar en desarrollo hay que reiniciar el servidor: una nota finalizada con la versión anterior queda sin fecha.
- Los listados y filtros de finalizadas siguen usando la fecha de apertura.

## Controles

| Control | Resultado |
|---|---|
| Servidor | 234/234 y diagnósticos 22/22 |
| Cliente | 96/96 |
| Build | Correcto |
| ESLint `src` | 46 errores, sin cambios; ninguno en la pantalla nueva |
| Anchos | 22 mediciones (320–1280 px, texto hasta 200 %, con datos y vacía) sin hallazgos en Edge |
| Colores | Helados/Golosinas pasan el validador. Día/Noche (los pedidos para los selectores) no pasan luminosidad ni croma, y el amarillo tiene contraste 1,66:1; cada barra lleva nombre e importe escritos |

## Riesgos y pendientes

- No se probó contra MongoDB ni en un teléfono.
- La consulta lee las notas finalizadas de la ventana y suma en el servidor, sin índice propio. Adecuado para el volumen actual.

## Vista previa

La revisión previa usó datos inventados y API simulada, con el mismo módulo de cálculo del servidor; la vista previa ya está detenida.

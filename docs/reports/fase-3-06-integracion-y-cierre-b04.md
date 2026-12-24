# B04 · Fase 3.6 · Paridad, permisos, baja y cierre

**24/12/2026 · Rama `refactor/note-integrity`, referencia `93d1d7e` · Lista para revisión.** Sin escrituras Git, cambios de dependencias, conexiones a MongoDB, migraciones ni lectura de archivos `.env`.

## Objetivo y alcance

El plan maestro no define una fase 3.6 (su §3.6 es la regla de devoluciones e historial). Se tomó el **incremento 4 del [contrato 3.2](fase-3-02-contratos-y-decisiones-comerciales.md), «Paridad, permisos y baja»**, que sigue a 3.3, 3.4 y 3.5, junto con la pasada integral que [3.3](fase-3-03-eliminacion-deposito-tipos-y-turnos.md) dejó para el cierre de B04.

Decisiones aplicadas: v2 parte de una base nueva, sin migración ni compatibilidad con formatos anteriores (RF-08). El supervisor no accede al historial ni a cantidades iniciales o entregadas (D14).

## Cambios

| Área | Cambio |
|---|---|
| Aplicación | Solo limpieza de lint en los componentes de 3.5: importaciones de `React` sin uso, una variable `error` sin uso y `formatearFecha` movida a `cliente/src/utils/formatearFecha.js`. Sin cambios de comportamiento ni de servidor. |
| Pruebas | `paridad-permisos-baja.test.js` (5 casos), baja de finalizada en `sesion-dom.test.js` (1 caso) y comprobación de D14 en `historial-recargas.test.js`. El doble de `persistencia-notas.js` admite la proyección exacta de la factura. |
| Documentación | D14, plan maestro §3.6, criterio C14 y estado de B04 en el backlog. |

La revisión de integración no encontró defectos funcionales que corregir. Se cotejaron las pantallas de recargar, finalizar, editar y corregir finalizada con las respuestas de la API, y la búsqueda de stock, `cantidadCaja` y recarga de cajas en las fuentes no dio resultados (salvo la ruta vigente de recarga de notas).

## Verificaciones

| Control | Código de salida | Resultado |
|---|---|---|
| Servidor: `environment.test.js` y `characterization/*.test.js` | 0 | 104/104 |
| Cliente: `apiBaseUrl.test.js` y `characterization/*.test.js` | 0 | 51/51 |
| Diagnósticos (cantidades, historial, remontaje) | 0 | 26/26 |
| `npm --prefix cliente run build` (salida fuera del repositorio) | 0 | Correcto, con aviso de paquete mayor de 500 kB |
| `npm --prefix cliente run lint` | **1** | **76 errores**, 0 avisos |
| `git diff --check` | 0 | Sin errores, solo avisos LF/CRLF |

El servidor no tiene script de lint.

### Lint comparado con la línea base

| Revisión | Errores | Avisos |
|---|---|---|
| `d550c02` (antes de B04) | 88 | 0 |
| `93d1d7e` (3.3 y 3.4) | 74 | 0 |
| Al cerrar 3.5 | 81 | 1 |
| Ahora | 76 | 0 |

- De los 12 errores y el aviso informados en 3.5, se corrigieron los 5 de importaciones y variables sin uso y el aviso.
- Los 76 errores actuales son 39 `react/prop-types`, 36 `no-unused-vars` y 1 `no-undef`.
- De `react/prop-types`, **7 los introdujo B04** en `HistorialRecargas.jsx` y 32 están en otros 8 archivos. **Decisión aprobada el 24/12/2026: no incorporar `prop-types` por ahora.** Ver «Deuda técnica».
- Los 69 errores restantes, sin contar esos 7, están en archivos donde B04 no aumentó el conteo. No se revisaron uno por uno.
- No se desactivaron reglas.

### Pruebas modificadas durante B04 (3.5 y 3.6)

| Cambio | Efecto en la cobertura |
|---|---|
| T11: quitar un renglón con recargas devolvía 200, ahora 400 | Cambia el contrato. Sigue probando el retiro de un renglón sin recargas y agrega el rechazo sin efectos. |
| T23 y ciclo de cantidades: dejaron de sobrescribir `recargas` antes de comparar | Más estricta: exige la ausencia del campo y comprueba aparte lo guardado. |
| Remontaje: corrige una recarga existente en vez de agregar un campo | Equivalente. Agregar campos desde Editar ya no existe. |
| Ayudante `linea()`: sus recargas pasan a `nota.recargas` | Mismas cantidades verificadas por producto. |
| Doble de proyecciones: admite la de factura | Sigue exigiendo la proyección exacta. |

## Criterios de aceptación

| Criterio | Estado |
|---|---|
| Incremento 4: ciclo 8 → 7 → +3 → devolver 2, 16/24/40, factura 24, supervisor 40; límites con 10 y 0 vendidas | Cumplido |
| Incremento 4: rutas directas, sesión vencida, cambio de rol, intención ajena, baja cancelada y confirmada de activa y finalizada, T22 | Cumplido |
| C03, C08, C10 (tipos, turnos, sin depósito) | Cumplido en router y DOM |
| C05 (límites, corrección, baja) | Cumplido en router y DOM |
| C04 (consistencia, reintentos, concurrencia) | Cumplido con dobles. **Pendiente en MongoDB** |
| C14 · T34, T36 | Cumplido |
| C14 · T35 | Parcial: idempotencia cumplida, recuperación desde borrador en B07 |
| C14 · T37 | Cumplido en contenido y acceso. Validación del diseño desplegable en B11 |
| C13 (borradores) | No corresponde a B04 (B07) |
| C11 (móvil) | **Pendiente.** Sin comprobación visual ni en dispositivo |
| C06 (precios conservados) | No corresponde a B04 (B05) |

## Riesgos y limitaciones

- **Motor sin ensayar.** La atomicidad, el índice único de alta y la concurrencia se probaron con persistencia simulada. Requiere autorización, destino aislado y permisos verificados.
- **Datos anteriores.** No son compatibles, por decisión. Las notas de prueba antiguas de `Heladeria-dev` calcularían mal sus entregadas: descartarlas antes de cualquier prueba manual.
- **Despliegue conjunto** de API y cliente: un cliente anterior que edite recibe 400.
- **Precios (B05).** La corrección de una finalizada todavía calcula costo y venta con los precios vigentes del maestro, y base con el precio guardado. Un cambio de precios entre el cierre y la corrección altera importes.
- **Recuperación (B07).** Una recarga de la pantalla pierde las entradas sin guardar, como registra el diagnóstico de remontaje.

## Deuda técnica

- **Validación de propiedades.** Definir una estrategia unificada en la refactorización del frontend, considerando React 19 y la arquitectura prevista. Hay 39 errores `react/prop-types` en 9 archivos: `HistorialRecargas.jsx` (7, de B04), `Login.jsx`, `HeladoDetalle.jsx`, `ListaHelados.jsx`, `BeachDateFilter.jsx`, `Navbar.jsx`, `RutaPrivada.jsx`, `VendedorDetalles.jsx` y `VendedoresList.jsx` (32 en total). El proyecto usa React 18.3.1, que solo comprueba `propTypes` en desarrollo con un aviso de consola; React 19 los ignora. No se modificaron reglas ni dependencias.
- Otros 37 errores de lint anteriores (`no-unused-vars` y `no-undef`).
- `notas.controller.js` concentra lecturas y escrituras (B06), con bloques de migración comentados.
- Paquete del cliente mayor de 500 kB.

## Estado consolidado de B04

| Fase | Entrega | Estado |
|---|---|---|
| 3.1 y 3.2 | Plan y contratos | Confirmadas |
| 3.3 | Retiro del depósito, tipos y turnos | En `93d1d7e` |
| 3.4 | Revisión, recibos e idempotencia | En `93d1d7e` |
| 3.5 | Historial y corrección de recargas | Sin commit |
| 3.6 | Paridad, permisos, baja y pasada integral | Sin commit |

## Recomendación

**B04 está listo para revisión y commit.** El alcance funcional está implementado, las 155 pruebas y los 26 diagnósticos pasan y la compilación es correcta. No equivale a listo para producción: faltan el ensayo en MongoDB, la prueba móvil y el corte RF-08 (B12). El lint sigue fallando, como antes de B04. Los 7 errores nuevos de `prop-types` quedan aceptados como deuda técnica por decisión del 24/12/2026.

## Próximos pasos

1. Revisar el diff.
2. Commit de 3.5 y 3.6. `CLAUDE.md` figura sin seguimiento: decidir si se incluye.
3. Prueba manual móvil y ensayo autorizado con MongoDB sobre base nueva.
4. B05, solo con autorización.

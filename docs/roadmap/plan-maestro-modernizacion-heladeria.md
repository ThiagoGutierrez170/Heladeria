# Plan maestro de modernización — Heladeria

**Fecha:** 7 de diciembre de 2026  
**Estado:** propuesta de trabajo; pendiente de aprobación por fase  
**Proyecto:** `C:\Pagina Helados\Heladeria`  
**Stack:** MERN (MongoDB, Express, React, Node.js)  
**Preparación inicial:** `docs/project-foundation`. Revisión previa a B02 en `test/characterization` sobre `211b5bb`.

## 1. Propósito e instrucciones de ejecución

Actúa como arquitecto de software y desarrollador full stack senior especializado en MERN, seguridad, calidad, diseño UI/UX y modernización incremental de sistemas en producción. Trabaja en español, con precisión y evidencia verificable.

El objetivo es mejorar integralmente Heladeria: calidad del código, arquitectura, organización de archivos y carpetas, seguridad, integridad de datos, documentación, pruebas, interfaz y funcionalidades nuevas. Mantener los procesos existentes salvo cambios expresamente aprobados. No realizar una reescritura total ni una actualización masiva de dependencias por defecto.

La Fase 0 y B01 tienen informes propios. La revisión final de B02 recoge la evidencia de los cinco bloques aprobados. Cada implementación requiere aprobación explícita de alcance, archivos, pruebas y reversión.

## 2. Contexto y fuentes de verdad

- Heladeria está en funcionamiento en producción. El repositorio tiene `cliente/` y `server/`, con paquetes npm independientes.
- `main` representa la línea estable de referencia; `dev` integra cambios de desarrollo y `docs/project-foundation` es la rama de preparación. Confirmar el estado real mediante Git antes de actuar.
- El responsable indicó que cambió la base de desarrollo a `Heladeria-dev`. Verificar el nombre exacto y el código actual sin leer secretos ni conectarse a producción. No asumir que el cambio de nombre limita permisos de acceso.
- Auditoría AS-IS de Heladeria: `docs/audit/analisis-inicial-as-is.md`, commit de referencia `9be39603654c41017eb39c5887123ab87a150da1`.
- Auditoría arquitectónica de ServiciosEnc: `docs/reference/serviciosenc/auditoria-arquitectonica-serviciosenc.md`, commit de referencia de aquel repositorio `4d659ccdad553e40bb71228a15bb83fe09e469eb`. Esta ruta es propuesta para una copia del informe; verificar que el responsable la haya incorporado. No acceder automáticamente a `C:\Tesis\ServiciosEnc`.
- Contrastar los informes con el código actual; pueden existir cambios posteriores. El informe de referencia no acredita que los patrones de ServiciosEnc sean perfectos, ni que se hayan probado en ejecución. Sus referencias relativas pertenecen al repositorio original, no al de Heladeria.
- Si falta una fuente, indicarlo; no inventar su contenido. Las reglas de negocio confirmadas por el responsable prevalecen sobre las inferencias y propuestas de las auditorías. Las discrepancias deben documentarse.

## 3. Alcance funcional confirmado

| ID | Solicitud | Alcance |
|---|---|---|
| RF-01 | Retirar clima | Omitir el campo del esquema, API, pantallas y comprobantes nuevos. Conservar la base anterior como archivo propuesto. |
| RF-02 | Incorporar turnos | B04 incorpora Día por defecto y Noche, seleccionables al crear y modificables desde Editar nota. C08. |
| RF-03 | Incorporar tipos de producto y nota | Helados por defecto y Golosinas como alternativa. Un tipo inmutable por nota creada. Validación de productos compatibles en cliente y API. B04, C10. |
| RF-04 | Preservar la operación | Catálogo con nombres, imágenes, costo, precio base y venta, vendedores, unidades de notas, liquidaciones, historial v2 y comprobantes. |
| RF-05 | Mejorar interfaz | Mobile First obligatorio en los recorridos de cada rol. |
| RF-06 | Eliminar el stock general | Retirar saldo por producto, cajas, controles de disponibilidad, movimientos del depósito en notas y presentación del inventario. C03–C05. |
| RF-07 | Recuperar borradores automáticamente | Creación, edición, recarga y finalización, en ese orden. B07 y B11, con soporte de B03/B04. C13. |
| RF-08 | Estrenar base productiva | Corte coordinado sin notas activas. Esquemas propios, relaciones e historia consistentes dentro de v2. C12. |
| RF-09 | Registrar y consultar cada recarga | Operaciones embebidas con identidad, hora del servidor y cantidades corregibles desde Editar nota. Historia en detalles autorizados de activas y finalizadas. C14. |

### 3.1 Retiro del clima

El esquema nuevo omite clima, incluido su valor por defecto. Crear, editar, cerrar y emitir el comprobante conserva cantidades e importes. La base productiva anterior conserva sus propios documentos.

### 3.2 Turnos Día y Noche

D06 adelanta ambos turnos a B04. Día es el valor inicial al crear. Editar nota permite cambiarlo. Los dos valores son válidos para ambos tipos de nota y conservan las mismas reglas de liquidación.

### 3.3 Helados y Golosinas

D08 adelanta Helados y Golosinas a B04. El catálogo mantiene nombre, imagen y tres precios. Crear permite elegir el tipo antes de confirmar. Después la nota conserva su tipo. Crear, editar y recargar filtran productos y la API valida cada referencia. Listados unificados y vendedores compartidos. Se eliminan stock y cantidadCaja sin sustitutos. Marcas y proveedores quedan fuera. D13 cubre la clasificación de maestros si se aprueba reutilizarlos.

### 3.4 Mobile First como requisito transversal del frontend

El responsable del producto confirma que aproximadamente el 99 % del uso de Heladeria se realiza desde dispositivos móviles. Diseñar primero para celulares, dando prioridad a completar con rapidez las operaciones frecuentes, y adaptar la experiencia a tablets y computadoras. Considerar este requisito en cada refactorización del frontend e implementarlo integralmente en la Fase 7. La aceptación de RF-05 se rige por [C11 y su matriz de anchos](../testing/estrategia-y-aceptacion.md#aceptación-mobile-first-de-c11).

### 3.5 Notas, borradores y corte productivo

Producto confirma que el depósito dejó de utilizarse y que históricamente permitió negativos para continuar vendiendo. En v2 crear, editar y recargar una nota es independiente de las existencias. La devolución se registra dentro de la nota. Siguen vigentes sus límites de cantidad y las tres bases de liquidación.

En móvil, el cambio de aplicación, el bloqueo y la recarga del navegador motivan el guardado automático. B07 propone empezar por creación al iniciar el trabajo sobre formularios, seguido de edición, recarga y cierre. B11 valida en dispositivos. El contrato de recuperación y el análisis de alternativas figuran en la [revisión de requisitos](../reports/revision-requisitos-stock-y-borradores.md).

El único operador productivo es el padre del responsable. Se coordinará la pausa cuando no queden notas activas para estrenar una base. No se migrarán notas antiguas ni se exigirán IDs comunes entre versiones. El tratamiento por tipo de maestro sigue abierto. [Continuidad y corte](../development/continuidad-y-datos.md)

### 3.6 Devoluciones e historial individual de recargas

El 08/12/2026 producto confirmó que la devolución al cierre son las unidades sin vender. Entregadas = inicial + suma de todas las recargas. Vendidas = entregadas − devueltas. Se admite desde cero hasta la totalidad entregada, inclusive. Con 10 iniciales, 5 adicionales y 3 devueltas se venden 12. D04 exige cantidades enteras no negativas, corrección directa y eliminación física confirmada de activas y finalizadas.

RF-09 conserva las recargas y su agrupación hasta la baja física de la nota. Editar nota permite corregir cantidades y recalcula entregadas conservando identidad, agrupación y fecha original. Detalles autorizados (administrador y usuario) muestran las entregas individuales. El supervisor no accede al historial ni a cantidades iniciales o entregadas (D14). Recarga y cierre muestran acumulados. Listas y factura excluyen la cronología. [Contratos B04](../reports/fase-3-02-contratos-y-decisiones-comerciales.md) · [Aceptación C14](../testing/estrategia-y-aceptacion.md)

## 4. Reglas no negociables de operación y seguridad

- No leer, imprimir, copiar o incluir valores de `.env`, secretos, tokens, hashes ni credenciales. Utilizar nombres de variables y ejemplos ficticios; respetar sandbox y política de permisos. La protección por patrón no es garantía absoluta.
- No conectar a producción ni ejecutar su código, scripts de inicialización, migraciones, semillas, consultas o pruebas contra sus datos. No usar credenciales productivas en desarrollo. No modificar Railway, Atlas ni servicios externos sin autorización específica.
- Antes de ejecutar backend o pruebas con DB, demostrar aislamiento: usuario de desarrollo con permisos exclusivos sobre la base de desarrollo, destino esperado validado y datos sintéticos. Si no se puede comprobar, limitarse a análisis y pruebas sin conexión. No obtener esa evidencia leyendo el `.env` real; solicitar confirmación de la configuración externa al responsable.
- No hacer commits, pushes, merges, cambios de rama, resets, stashes, borrados de ramas ni despliegues sin autorización expresa. Preservar modificaciones preexistentes, incluyendo cambios de configuración de DB. No trabajar directamente sobre `main` o `dev` para implementar tareas.
- Evitar renombrados masivos, cambios de contratos, borrados de datos, upgrades mayores y cambios simultáneos de interfaz, persistencia y autenticación. Presentar alternativas y dependencias.
- No arrancar el backend solo para comprobar sintaxis: el arranque puede conectar a MongoDB e inicializar un administrador. No ejecutar scripts desconocidos ni instalar paquetes sin revisar sus efectos y obtener autorización. Los procesos ya abiertos por el responsable pueden reiniciarse al editar código; coordinar antes de cambiar configuraciones o ejecutar operaciones con efectos.
- No eludir restricciones de red, archivos o sandbox. No publicar contenido de informes internos sin revisión de secretos y autorización. Las tareas documentales no modifican código fuente.
- No declarar funcionalidad verificada sin pruebas ejecutadas; distinguir análisis estático, evidencia operativa y pendientes.

## 5. Arquitectura objetivo (propuesta, no estructura obligatoria)

Mantener una SPA React y una API Express modular. Preferir cambios pequeños con responsabilidad definida. No introducir microservicios, TypeScript, otro framework, una biblioteca visual nueva o capas adicionales sin justificar coste, beneficio y compatibilidad.

```text
Heladeria/
  AGENTS.md
  CONTRIBUTING.md
  README.md
  .agents/skills/<skill>/SKILL.md
  docs/
    audit/
    reference/serviciosenc/
    architecture/
    business/
    api/
    development/
    adr/
    roadmap/
    testing/
  server/
    src/
      app.js                    # composición Express sin escuchar
      start.js                  # configuración, conexión y escucha
      config/                   # entorno validado e infraestructura
      middlewares/              # autenticación, roles, validación y errores
      modules/                  # agrupación progresiva por dominio
        auth/
        usuarios/
        vendedores/
        productos/
        notas/
      utils/                    # utilidades compartidas justificadas
    tests/
  cliente/
    src/
      app/                      # composición, rutas y proveedores
      pages/                    # pantallas por dominio
      components/               # presentación reutilizable y layouts
      api/                      # instancia HTTP y servicios por dominio
      hooks/                    # lógica React reutilizable
      context/                  # estado transversal cuando se justifique
      schemas/                  # validaciones de formularios
      styles/                   # estilos y tema
    tests/
```

No crear carpetas vacías ni trasladar todo el árbol de una vez. Ajustar la estructura tras el inventario actual; mantener rutas de entrada, scripts, nombres de colecciones, métodos HTTP y navegación existentes durante la transición. Extraer servicios de aplicación cuando exista lógica de negocio compleja, coordinación de escrituras o reutilización; no crear repositorios que solo envuelvan Mongoose sin aportar valor.

Patrones de ServiciosEnc que merecen evaluación: P01/P02 (Axios y proxy), P03/P04 (arranque y DNS), P06/P08 (políticas en routers y acceso a objetos), P07/P09/P13 (sesión y contraseñas), P10/P11 (validación y formularios), P12/P14 (layout y proyecciones), P15 (auditoría), P18 (despliegue). Corregir sus limitaciones antes de trasladarlos. P05, P16 y P17 no se deben copiar como están: bootstrap privilegiado automático, errores inconsistentes y Swagger solo declarado en dependencias. No copiar código de moderación, mapas, correos o imágenes que no responda a requisitos de Heladeria.

## 6. Roadmap por fases y ramas propuestas

Las ramas son nombres sugeridos; crear una por tarea aprobada desde `dev` actualizado, después de integrar las dependencias previas. No crearlas todas ahora. Cada fase puede dividirse en varias PR pequeñas. Las fases no son fechas ni estimaciones de duración.

| Fase | Rama(s) propuesta(s) | Resultado esperado |
|---|---|---|
| 0 | `docs/project-foundation` (existente) | Instrucciones, skills esenciales, documentación de decisiones, comparativa y backlog. |
| 1 | `fix/environment-isolation` | Entornos reproducibles, configuración validada, aislamiento de DB y DNS local configurable. |
| 2a | `test/characterization` | Línea de base de contratos y flujos críticos sin datos reales. |
| 2b | `fix/backend-authorization` y ramas de seguridad acotadas | Seguridad efectiva en backend, sesiones compatibles, proyecciones de usuarios y pruebas negativas. |
| 3 | B04/B05, por operación | B04 entrega integridad, retiro del depósito, tipos y turnos. B05 aplica D05 (modificada el 24/12/2026): nombre y precios vigentes mientras la nota está activa; nombre y tres precios fijos por renglón desde la finalización, en guaraníes enteros. [Informe](../reports/fase-3-07-integridad-precios-historicos.md) |
| 4 | `refactor/backend-architecture` (por módulo) | Backend organizado, manejo de errores y validación, separación de arranque, contratos documentados. **B06 integrado en `dev`**; arranque real pendiente. |
| 5 | `refactor/frontend-architecture` | Servicios HTTP, sesión, formularios y recuperación automática de borradores por recorrido. **B07 integrada en `dev`** según D12; prueba en dispositivos pendiente. [Informe](../reports/fase-5-01-recuperacion-formularios.md) |
| 6a | B08 absorbido | Turnos y C08 se entregan en B04. |
| 6b | `refactor/remove-weather` | Esquema y consumidores v2 sin clima. |
| 6c | B10 absorbido | Tipos y C10 se entregan en B04. |
| 7 | `feature/ui-redesign` (dividir por módulo) | Implementación integral de Mobile First, con interfaz responsiva y accesible en celulares, tablets y computadoras. **B11 aprobada según D10** (24/12/2026); pruebas en dispositivo pendientes. [Informe](../reports/fase-7-02-implementacion-rediseno.md) |
| 8 | `chore/ci-quality` (iniciar controles mínimos antes, consolidar aquí) | CI, pruebas completas, operación, respaldos y preparación de release. |

### Fase 0 — Fundamentos (única fase autorizada por este documento inicialmente)

1. Confirmar directorio, rama, estado Git, cambios existentes y presencia de las dos auditorías. No mover ni sobrescribir documentos preexistentes. Registrar fuentes faltantes y limitaciones.
2. Elaborar `docs/architecture/analisis-comparativo.md` (GAP) y `docs/architecture/arquitectura-objetivo.md` (TO-BE). Contrastar los hallazgos con el código accesible; separar hechos, propuestas y decisiones pendientes.
3. Crear o proponer `AGENTS.md` en la raíz, conciso, con reglas permanentes, comandos por paquete, límites de seguridad, instrucciones de validación y referencias a documentación pertinente. No copiar todo el plan en AGENTS.md.
4. Crear skills esenciales en `.agents/skills/`, si el sandbox lo permite; si la escritura está bloqueada, no cambiar permisos ni buscar un bypass: entregar las propuestas Markdown e indicar la acción manual necesaria. No instalar skills externas ni scripts automáticos sin autorización.
5. Crear `CONTRIBUTING.md` con flujo de ramas, PR, Conventional Commits y Definition of Done. Crear `docs/roadmap/backlog-tecnico.md` con prioridades, dependencias, criterios de aceptación y estado pendiente. Registrar decisiones en `docs/adr/` cuando haya una decisión real, no inventar aprobaciones.
6. Generar `docs/roadmap/decisiones-pendientes.md` y un informe `docs/roadmap/informe-fase-00.md`. Presentar archivos creados, limitaciones, estado Git y propuesta de primera tarea. Detenerse antes de fase 1. No modificar código, package manifests, lockfiles, archivos de entorno o datos. Reiniciar Codex o abrir nueva sesión tras validar AGENTS.md si es necesario para cargar instrucciones.

### Fases 1–3 — Seguridad y operación antes de cambios estructurales amplios

- Entornos: validar configuración antes de conectar; evitar nombre de DB fijo; separar secretos y usuarios de desarrollo/producción; establecer puerto y orígenes coherentes con Vite; distinguir configuración build/runtime y documentar despliegue real. Desde el 25/12/2026 `MONGODB_DB_NAME` determina la base, sin nombres fijos. Revisar esa restricción para el corte a la base nueva con autorización propia. El error SRV observado en Node.js requiere diagnóstico; considerar la solución optativa de ServiciosEnc (`node:dns`) solo tras probarla y limitarla a desarrollo. Documentar comportamiento y rollback. Revisar inicialización de administrador y preferir aprovisionamiento explícito.
- Pruebas: caracterizar contratos y comportamiento vigente, sin convertir defectos conocidos en requisitos permanentes. Incorporar pruebas positivas y negativas de autorización, validaciones, reintentos, concurrencia e integridad. Separar app de listen cuando resulte necesario para probar sin bootstrap. Introducir controles mínimos de lint/build/test en CI desde temprano, conforme se autoricen las tareas.
- Seguridad: los routers de negocio de Heladeria fueron observados sin autorización efectiva. Definir matriz de roles `administrador`, `usuario`, `supervisor` y alcance por operación. No inferir permisos definitivos. Revisar tokens, expiración, manejo de sesión, proyecciones de usuarios (sin hashes), CORS y CSRF si se adoptan cookies. Planificar compatibilidad y pruebas del cliente y API; no cambiar contratos de sesión sin aprobación.
- Integridad de notas (B04/B05). Retirar cajas y movimientos de depósito. Validar todos los renglones antes de confirmar, incluida la devolución. Aplicar control de revisión, guarda de estado y reconocimiento de solicitudes repetidas mientras exista la nota. Conciliar costo, base y venta con D05. Ensayar fallos y concurrencia antes de atribuir garantías al motor.

### Fases 4–5 — Refactorizaciones

Migrar módulo por módulo manteniendo contrato y comportamiento. Revisar imports, casing para Linux, nombres, duplicación, errores, responsabilidades y dependencias no utilizadas. Aplicar SOLID, DRY, KISS y YAGNI según necesidad concreta. Definir validación de entradas (considerar Zod), consumir datos validados, proyectar salidas y mantener códigos HTTP y mensajes compatibles. Documentar API/OpenAPI verificable, no solo dependencias. En frontend, aprovechar MUI existente salvo decisión distinta; separar servicios Axios, sesión, layout y lógica de formularios, manteniendo rutas y flujos. Priorizar RF-07 al comenzar B07 una vez disponibles identidad y confirmación de operaciones. Evaluar un piloto anticipado en creación según D12. Actualizaciones mayores de React, Express, Vite u otras bibliotecas se planifican por separado.

### Fases 6–7 — Funcionalidades y diseño

B09 retira clima del esquema nuevo y sus consumidores. B04 ya cubre la entrega funcional de RF-02/RF-03. Validar RF-04–RF-07 en la experiencia móvil. Cada funcionalidad incluye contratos, validaciones e historia generada en v2. Para UI, inventariar pantallas y problemas actuales; presentar propuesta visual y flujo de navegación antes de rediseñar. Crear un tema consistente (tipografía, espaciado, colores, estados, formularios, tablas), mejorar carga/vacío/error y feedback, accesibilidad de teclado y foco, contraste y adaptación desde celulares a tablets y computadoras. No asumir identidad visual nueva ni quitar funciones. Validar con el responsable mediante capturas o prototipos y casos de uso reales. Verificar impresión/descarga de comprobantes y vistas por rol.

### Fase 8 — Entrega controlada

B12 consolida CI por paquete, lint, build, pruebas autorizadas, monitoreo y gestión de errores sin secretos. Coordina artefactos, pausa y corte a una base independiente. Verificar respaldo mediante restauración aislada, nombre configurado, credenciales por ambiente y decisión sobre maestros. Contemplar operaciones ya registradas en v2 antes de revertir. El responsable autoriza PR, integración y despliegue. [Procedimiento propuesto](../development/continuidad-y-datos.md)

## 7. Skills iniciales y reglas permanentes

Cada skill debe tener un `SKILL.md` con front matter YAML (`name`, `description`), alcance, pasos concretos, restricciones y evidencia de salida. La descripción debe indicar cuándo utilizarla. Evitar duplicar AGENTS.md o generar scripts innecesarios. Estas seis son propuestas iniciales, no skills ya instaladas:

| Skill | Activación y salida esperada |
|---|---|
| `technical-documentation` | Auditorías, informes, planes o cambios de contrato. Generar Markdown en docs/, referencias y limitaciones. |
| `mern-development` | Implementación de una tarea MERN aprobada. Revisar consumidor/API/modelo; aplicar convenciones y validación; reportar cambios. |
| `security-review` | Cambios de sesión, permisos, entradas, secretos y datos sensibles. Matriz de controles y pruebas positivas/negativas. |
| `incremental-refactoring` | Cambios de estructura y responsabilidades. Caracterizar contrato, conservar comportamiento, revisar diff y reversión. |
| `testing-quality` | Nuevas funcionalidades, defectos y regresiones. Elegir pruebas proporcionales, registrar resultados reales y bloqueos. |
| `database-integrity` | Stock, notas, importes, MongoDB o migraciones. Invariantes, compatibilidad histórica, pruebas de reintento y recuperación. |

Agregar `ui-ux-design` cuando se apruebe el rediseño y una skill de entornos si el procedimiento empieza a repetirse. Documentar las convenciones de Git en CONTRIBUTING.md; no requiere una skill separada inicialmente. Mantener AGENTS.md breve y dirigir al documento específico de cada tarea.

## 8. Decisiones pendientes del responsable

Registrar estas preguntas como bloqueos para la fase correspondiente, no para la preparación documental. No decidir unilateralmente reglas que cambien el negocio:

- D06 y D08 están resueltas. Turno y tipo se implementan en B04. D13 conserva la decisión sobre los maestros del corte.
- D02/D03 fijan permisos y sesión. D04 fija unidades, corrección y baja física. D05 conserva las decisiones financieras. D07 queda resuelta para v2.
- D12 cubre tecnología y adelanto de borradores. D13 cubre maestros, D01/D11 el nombre productivo, archivo, respaldo y reversión con operaciones posteriores.

- Finanzas: significado de costo/base/venta, ganancia, presentación de los importes históricos acordados en D05, correcciones de datos históricos y naturaleza del comprobante. No asumir validez fiscal del documento llamado factura.
- Operación: topología real de producción, despliegues, credenciales de desarrollo limitadas, respaldo, restauración y clientes que consumen la API.
- UI: identidad visual, orden de los recorridos a prototipar en celular y preferencias de diseño. Confirmar si se mantiene MUI antes de cambiar biblioteca.

## 9. Flujo por tarea y Definition of Done

1. Confirmar rama correcta, estado de Git, alcance y documentos relevantes. No sobrecargar contexto con todos los informes para una tarea pequeña.
2. Proponer plan con objetivo, criterios de aceptación, archivos afectados, decisiones pendientes, riesgos, pruebas y rollback. Obtener aprobación para implementar; en cambios ya aprobados no reabrir decisiones sin motivo.
3. Implementar solo el alcance aprobado, preservando cambios del responsable. Revisar compatibilidad con API, UI, DB histórica y despliegue.
4. Ejecutar controles autorizados en ambiente aislado. Para Windows preferir `npm.cmd`; usar `npm.cmd ci` si se aprueba instalación y existe lockfile coherente. En `cliente/` existen scripts `lint` y `build` según auditoría; confirmar scripts actuales. No asumir suite del servidor ni ejecutar `npm run dev` desde Codex por defecto.
5. Revisar `git status`, diff y archivos nuevos (sin acceder a secretos). Verificar criterios, pruebas y documentación. Si la comprobación no puede completarse, marcar el estado como pendiente o bloqueado, no como éxito.
6. Generar automáticamente el informe Markdown de la tarea en la carpeta pertinente de `docs/`, con fecha, rama, commit de referencia, estado inicial/final, propósito, cambios, evidencias, pruebas realizadas/resultados, riesgos, limitaciones, decisiones y siguiente paso. Para cambios mínimos, actualizar el documento existente relevante en vez de duplicarlo; preservar informes históricos.
7. Mostrar en terminal un resumen y rutas de los archivos generados. No hacer commit/push/merge sin autorización. El responsable revisa y aprueba la integración.

Una tarea se considera lista para revisión cuando cumple criterios de aceptación, conserva compatibilidad acordada, no introduce secretos, tiene validaciones y pruebas proporcionales con evidencia, documentación actualizada, riesgos conocidos y una estrategia de reversión cuando corresponde. No equivale a desplegada ni aprobada.

## 10. Punto de revisión vigente

**25/12/2026.** `dev` reúne B01–B11 y la parte de desarrollo de B12. `main` y producción siguen sin cambios y no hay despliegue.

- **Aprobado por el responsable tras probar en desarrollo:** carga del catálogo y los vendedores en `Heladeria-dev`, modelo de vendedores simplificado, colores de acciones y selectores, resumen de ventas y fecha de finalización.
- **Controles automáticos:** servidor 234/234, cliente 96/96, diagnósticos 26/26 y build correcto. El lint mantiene 46 errores anteriores.
- **Pendiente de producción:** crear y cargar `Gestion-Heladeros` con permisos de Atlas propios, usuarios iniciales, inventario de despliegue, respaldo, corte y reversión ensayados, sesiones V1 a V2, prueba en dispositivo, CI y monitoreo. Detalle en el [backlog](backlog-tecnico.md).

Los párrafos siguientes son el registro de revisiones anteriores.

En `test/characterization` producto aprobó los cinco bloques de B02. La revisión final cubre 22 casos y 77 pruebas obligatorias. B02 quedó integrada en la base local de B03 (210a4a8). [Dictamen de entrega](../reports/fase-2a-revision-final-b02.md). [Matriz B02](../reports/fase-2a-plan-caracterizacion.md) · [Informe del quinto bloque](../reports/fase-2a-05-caracterizacion-recorridos-frontend.md)

Para las fases posteriores a 2A, producto aprobó Heladeria-dev para desarrollo y pruebas controladas con datos descartables. Heladeria-test queda pospuesta. Cada ensayo conectado requiere autorización específica y los controles B01. [Ambientes](../development/ambientes.md) · [Estrategia](../testing/estrategia-y-aceptacion.md)

B03 aplica D02/D03 en API y SPA. Producto aprobó la implementación hasta 2B.5. La entrega hacia `dev` queda pendiente de revisión y aprobación. Las pruebas físicas, visuales y de usabilidad móvil se posponen hasta B11 por el rediseño de la interfaz. El ensayo real con MongoDB requiere autorización específica. Véase la [revisión final de B03](../reports/fase-2b-06-revision-final-b03.md).

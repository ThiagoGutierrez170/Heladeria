# Plan maestro de modernización — Heladeria

**Fecha:** 7 de diciembre de 2026  
**Estado:** propuesta de trabajo; pendiente de aprobación por fase  
**Proyecto:** `C:\Pagina Helados\Heladeria`  
**Stack:** MERN (MongoDB, Express, React, Node.js)  
**Rama de preparación:** `docs/project-foundation`

## 1. Propósito e instrucciones de ejecución

Actúa como arquitecto de software y desarrollador full stack senior especializado en MERN, seguridad, calidad, diseño UI/UX y modernización incremental de sistemas en producción. Trabaja en español, con precisión y evidencia verificable.

El objetivo es mejorar integralmente Heladeria: calidad del código, arquitectura, organización de archivos y carpetas, seguridad, integridad de datos, documentación, pruebas, interfaz y funcionalidades nuevas. Mantener los procesos existentes salvo cambios expresamente aprobados. No realizar una reescritura total ni una actualización masiva de dependencias por defecto.

**Este documento es un plan maestro, no una autorización para ejecutar todas sus fases.** En la primera ejecución solo está autorizada la fase 0 de preparación documental, en la rama correspondiente. Antes de implementar cualquier otra fase, presentar su plan, archivos afectados, dependencias, riesgos, pruebas y estrategia de reversión; esperar la autorización explícita del responsable. No confundir los permisos técnicos de Codex con la autorización funcional del responsable.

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
| RF-01 | Retirar el atributo de clima | Dejar de solicitarlo y mostrarlo en los flujos activos. Retirar su obligatoriedad y actualizar contratos y documentación de forma compatible. No borrar datos históricos de manera automática. |
| RF-02 | Incorporar turnos | Añadir a las notas la clasificación Día y Noche. Permitir su selección y consulta de forma consistente. |
| RF-03 | Incorporar categorías de productos | Solo dos categorías de negocio: Helados y Golosinas. Adaptar el maestro de productos y los flujos existentes para ambos tipos. |
| RF-04 | Preservar la operación | Mantener inventario, ingreso por cajas, vendedores, apertura, edición, recarga, cierre, devoluciones, historial y comprobantes, con las reglas vigentes salvo correcciones o cambios aprobados. |
| RF-05 | Mejorar interfaz | Modernizar la interfaz con enfoque Mobile First obligatorio. Preservar funciones y contratos existentes. |

### 3.1 Retiro del clima

Identificar todas sus referencias: esquema de notas, validación, creación, edición, API, listados, filtros, historial, comprobante, pruebas y documentación. Eliminar la dependencia funcional del clima de los flujos nuevos. En una fase compatible, tolerar documentos antiguos y clientes anteriores donde corresponda. Conservar el dato histórico almacenado mientras no exista aprobación expresa para su eliminación. No sustituirlo por turno mediante una equivalencia inventada.

Criterios de aceptación: crear y editar una nota sin clima; consultar/cerrar notas antiguas; conservar cantidades y totales; ninguna pantalla nueva obliga a indicar clima; contrato y pruebas actualizados. Cualquier eliminación física del campo exige migración y aprobación separadas.

### 3.2 Turnos Día y Noche

Se propone el campo `turno` en la nota y valores técnicos estables `dia` y `noche` (etiquetas visibles Día y Noche); confirmar nombres y contrato antes de implementar. No asumir horarios, asignación automática ni exclusividad por vendedor. Para notas nuevas se propone selección explícita y validación en servidor y cliente. Para registros anteriores sin turno, no asignar uno arbitrariamente: definir representación histórica y tratamiento acordado; no agregar un tercer turno de negocio. Proponer si corresponde filtros por turno y su inclusión en detalle y comprobantes.

Criterios de aceptación: ambos turnos son seleccionables, los valores inválidos se rechazan, las notas históricas permanecen consultables, stock e importes no dependen del turno salvo regla futura aprobada, y los filtros aprobados conservan los filtros existentes.

### 3.3 Helados y Golosinas

Se propone `categoria` en el producto, con valores `helados` y `golosinas` y etiquetas Helados y Golosinas. Son exactamente dos categorías; no crear una colección de categorías administrables si no se justifica. Confirmar si todos los productos anteriores pueden clasificarse como helados; no asumirlo para una migración. Confirmar que golosinas usan unidades por caja y los mismos tres precios/costos que helados o documentar las excepciones antes de cambiar reglas.

Conservar identificadores, referencias de notas y colección MongoDB existente. No renombrar el modelo `Helado` o su colección de forma que Mongoose apunte inadvertidamente a otra colección. Si se generaliza el nombre a Producto, decidir explícitamente compatibilidad de colección, modelo y API (`/api/helado`). No crear dos inventarios ni duplicar reglas de venta. No convertir el nombre de la categoría en un sustituto de los precios históricos.

Criterios de aceptación: alta y edición de ambos tipos; rechazo de categorías inválidas; inventario, recarga, devolución, cierre y comprobante de notas con productos de ambas categorías; consulta de notas y productos anteriores sin pérdida de relaciones o importes. Proponer filtros por categoría y organización visual del catálogo para aprobación. Definir qué sucede con productos históricos sin categoría antes de exigir el campo a toda escritura.

### 3.4 Mobile First como requisito transversal del frontend

El responsable del producto confirma que aproximadamente el 99 % del uso de Heladeria se realiza desde dispositivos móviles. Diseñar primero para celulares, dando prioridad a completar con rapidez las operaciones frecuentes, y adaptar la experiencia a tablets y computadoras. Considerar este requisito en cada refactorización del frontend e implementarlo integralmente en la Fase 7. La aceptación de RF-05 se rige por [C11 y su matriz de anchos](../testing/estrategia-y-aceptacion.md#aceptación-mobile-first-de-c11).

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
| 3 | `fix/inventory-consistency` (dividir por flujo) | Stock consistente, reintentos seguros, precios históricos, reglas de corrección aprobadas. |
| 4 | `refactor/backend-architecture` (por módulo) | Backend organizado, manejo de errores y validación, separación de arranque, contratos documentados. |
| 5 | `refactor/frontend-architecture` (por pantalla/dominio) | Servicios HTTP, componentes, formularios y sesión organizados, sin rediseño masivo simultáneo. |
| 6a | `feature/note-shifts` | Turnos Día/Noche compatibles con historial. |
| 6b | `refactor/remove-weather` | Retiro funcional del clima sin pérdida histórica. |
| 6c | `feature/product-categories` | Helados/Golosinas en todo el recorrido operativo. |
| 7 | `feature/ui-redesign` (dividir por módulo) | Implementación integral de Mobile First, con interfaz responsiva y accesible en celulares, tablets y computadoras. |
| 8 | `chore/ci-quality` (iniciar controles mínimos antes, consolidar aquí) | CI, pruebas completas, operación, respaldos y preparación de release. |

### Fase 0 — Fundamentos (única fase autorizada por este documento inicialmente)

1. Confirmar directorio, rama, estado Git, cambios existentes y presencia de las dos auditorías. No mover ni sobrescribir documentos preexistentes. Registrar fuentes faltantes y limitaciones.
2. Elaborar `docs/architecture/analisis-comparativo.md` (GAP) y `docs/architecture/arquitectura-objetivo.md` (TO-BE). Contrastar los hallazgos con el código accesible; separar hechos, propuestas y decisiones pendientes.
3. Crear o proponer `AGENTS.md` en la raíz, conciso, con reglas permanentes, comandos por paquete, límites de seguridad, instrucciones de validación y referencias a documentación pertinente. No copiar todo el plan en AGENTS.md.
4. Crear skills esenciales en `.agents/skills/`, si el sandbox lo permite; si la escritura está bloqueada, no cambiar permisos ni buscar un bypass: entregar las propuestas Markdown e indicar la acción manual necesaria. No instalar skills externas ni scripts automáticos sin autorización.
5. Crear `CONTRIBUTING.md` con flujo de ramas, PR, Conventional Commits y Definition of Done. Crear `docs/roadmap/backlog-tecnico.md` con prioridades, dependencias, criterios de aceptación y estado pendiente. Registrar decisiones en `docs/adr/` cuando haya una decisión real, no inventar aprobaciones.
6. Generar `docs/roadmap/decisiones-pendientes.md` y un informe `docs/roadmap/informe-fase-00.md`. Presentar archivos creados, limitaciones, estado Git y propuesta de primera tarea. Detenerse antes de fase 1. No modificar código, package manifests, lockfiles, archivos de entorno o datos. Reiniciar Codex o abrir nueva sesión tras validar AGENTS.md si es necesario para cargar instrucciones.

### Fases 1–3 — Seguridad y operación antes de cambios estructurales amplios

- Entornos: validar configuración antes de conectar; evitar nombre de DB fijo; separar secretos y usuarios de desarrollo/producción; establecer puerto y orígenes coherentes con Vite; distinguir configuración build/runtime y documentar despliegue real. No cambiar nombre de DB productiva. El error SRV observado en Node.js requiere diagnóstico; considerar la solución optativa de ServiciosEnc (`node:dns`) solo tras probarla y limitarla a desarrollo. Documentar comportamiento y rollback. Revisar inicialización de administrador y preferir aprovisionamiento explícito.
- Pruebas: caracterizar contratos y comportamiento vigente, sin convertir defectos conocidos en requisitos permanentes. Incorporar pruebas positivas y negativas de autorización, validaciones, reintentos, concurrencia e integridad. Separar app de listen cuando resulte necesario para probar sin bootstrap. Introducir controles mínimos de lint/build/test en CI desde temprano, conforme se autoricen las tareas.
- Seguridad: los routers de negocio de Heladeria fueron observados sin autorización efectiva. Definir matriz de roles `administrador`, `usuario`, `supervisor` y alcance por operación. No inferir permisos definitivos. Revisar tokens, expiración, manejo de sesión, proyecciones de usuarios (sin hashes), CORS y CSRF si se adoptan cookies. Planificar compatibilidad y pruebas del cliente y API; no cambiar contratos de sesión sin aprobación.
- Integridad: tratar stock negativo, saldo insuficiente, escrituras parciales, concurrencia, doble cierre, devolución negativa, anulación y correcciones históricas como prioridades. Definir invariantes y conservar los tres importes existentes (costo, base, venta); no cambiar fórmulas ni reinterpretar ganancias sin validación del responsable. Evaluar transacciones MongoDB según topología real y actualizaciones condicionales, idempotencia y compensaciones. No prometer atomicidad sin pruebas.

### Fases 4–5 — Refactorizaciones

Migrar módulo por módulo manteniendo contrato y comportamiento. Revisar imports, casing para Linux, nombres, duplicación, errores, responsabilidades y dependencias no utilizadas. Aplicar SOLID, DRY, KISS y YAGNI según necesidad concreta. Definir validación de entradas (considerar Zod), consumir datos validados, proyectar salidas y mantener códigos HTTP y mensajes compatibles. Documentar API/OpenAPI verificable, no solo dependencias. En frontend, aprovechar MUI existente salvo decisión distinta; separar servicios Axios, sesión, layout y lógica de formularios, manteniendo rutas y flujos. Actualizaciones mayores de React, Express, Vite u otras bibliotecas se planifican por separado.

### Fases 6–7 — Funcionalidades y diseño

Implementar RF-01 a RF-05 según decisiones y criterios de la sección 3. Cada funcionalidad incluye contratos, datos históricos, validaciones y pruebas de regresión. Para UI, inventariar pantallas y problemas actuales; presentar propuesta visual y flujo de navegación antes de rediseñar. Crear un tema consistente (tipografía, espaciado, colores, estados, formularios, tablas), mejorar carga/vacío/error y feedback, accesibilidad de teclado y foco, contraste y adaptación desde celulares a tablets y computadoras. No asumir identidad visual nueva ni quitar funciones. Validar con el responsable mediante capturas o prototipos y casos de uso reales. Verificar impresión/descarga de comprobantes y vistas por rol.

### Fase 8 — Entrega controlada

CI con instalación reproducible, lint, build y pruebas autorizadas; configuración de despliegue documentada, monitoreo y gestión de errores sin secretos. Antes de release: copia de seguridad autorizada, restauración ensayada en entorno aislado, compatibilidad entre versiones, migraciones no destructivas/idempotentes si se requieren, reconciliación de cantidades e importes, plan de reversión de aplicación y de datos por separado. El responsable autoriza PR, merge y despliegue. No ejecutar producción desde Codex.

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

- Turnos: ¿selección manual o automática? ¿Existe horario límite, turno nocturno que cruza medianoche, posibilidad de cambiar turno después de abrir o finalizar y múltiples notas por vendedor? ¿Se requiere filtro, columna y comprobante? ¿Cómo representar notas antiguas sin turno?
- Productos: ¿todos los productos existentes son helados? ¿Golosinas usan cajas y unidades de igual forma, y costo, base y venta? ¿La categoría aparece en factura, filtros o totales separados? ¿Puede cambiarse la categoría después de vender un producto y cómo debe verse el historial?
- Clima: se propone retirarlo de la operación nueva sin borrar historial. ¿Hay que ocultarlo también en el detalle histórico/comprobante? ¿Se autorizará alguna eliminación física posterior?
- Permisos: operaciones autorizadas por rol; acceso a importes, notas, correcciones, usuarios y playas; actores responsables de cambios.
- Inventario: stock insuficiente, unidades enteras, depósito común o por playa, anulaciones, correcciones, reintentos, concurrencia y registro de autor.
- Finanzas: significado de costo/base/venta, ganancia, precios de apertura/recarga/cierre, correcciones de datos históricos y naturaleza del comprobante. No asumir validez fiscal del documento llamado factura.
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

## 10. Primera instrucción concreta

Ejecutar exclusivamente la fase 0. Antes de escribir, verificar que estás en `C:\Pagina Helados\Heladeria`, en `docs/project-foundation`, y que los informes indicados están disponibles. Si hay archivos faltantes o restricciones, registrarlos y continuar con la preparación que pueda sustentarse. Si la rama no corresponde, no cambiarla: informar al responsable. No tocar el código de la aplicación ni bases de datos. No modificar las reglas de permisos del sandbox. Preparar los documentos e instrucciones de la fase 0 y detenerse. La fase 1 y las siguientes requieren aprobación separada.

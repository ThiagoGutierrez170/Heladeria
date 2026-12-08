# Optimización de skills y metodología de Codex

8 de diciembre de 2026 · `test/characterization` · HEAD `211b5bb` con trabajo local.

## Resultado para revisión

Antes de continuar B02 se revisaron las dos guías y las seis skills del proyecto. Se actualizaron [AGENTS.md](../../AGENTS.md) y [CONTRIBUTING.md](../../CONTRIBUTING.md). La escritura de `.agents/skills/database-integrity/SKILL.md` recibió acceso denegado. Se detuvo la edición del directorio conforme al alcance. Siguen instaladas las seis versiones anteriores. La séptima y las seis revisiones se presentan abajo como borradores para aprobación.

| Hallazgo | Cambio o decisión |
|---|---|
| Ambas guías repetían estado Git, autorizaciones, límites del diff y cierre. | AGENTS concentra reglas permanentes y CONTRIBUTING conserva ramas, decisiones y evidencia de PR. |
| Las referencias a scripts de la revisión inicial y a la rama e informe de Fase 0 podían quedar obsoletas. | Se consulta el script vigente solo cuando se va a ejecutar. Se retiró la lectura histórica del flujo de contribución. |
| Recorrer siempre la pila MERN y conciliar siempre el depósito ampliaba incluso tareas documentales. | La guía general remite al criterio de fase. El recorrido técnico se mantiene en mern-development. Se propone condicionar la conciliación de depósito a las escrituras que lo afectan. |
| Las seis skills repiten la descripción tras el título y vuelven a explicar el cierre. | Los borradores eliminan la frase duplicada y conservan una condición de finalización propia. |
| Una skill code-review repetiría criterios de contratos, datos, seguridad, regresión y refactorización. | Usar la skill del riesgo observado. Para revisión de una entrega, release-preparation reúne hallazgos con severidad, ubicación, impacto y evidencia. |

## Tamaño de las instrucciones en disco

Líneas físicas y bytes del árbol de trabajo al abrir y cerrar la tarea, incluidos los saltos de línea. El informe y los borradores quedan fuera del cómputo de instrucciones instaladas. Estas medidas no estiman tokens consumidos.

| Archivo o conjunto | Líneas antes | Líneas después | Bytes antes | Bytes después |
|---|---:|---:|---:|---:|
| AGENTS.md | 11 | 9 | 2803 | 2415 |
| CONTRIBUTING.md | 23 | 9 | 2923 | 1064 |
| Seis SKILL.md instalados | 108 | 108 | 6976 | 6976 |
| **Total** | **142** | **126** | **12702** | **10455** |

## Evidencia y pendientes

- El cotejo SHA-256 de los 30 archivos con cambios locales al inicio, incluidos archivos nuevos, coincidió al cierre. Se inspeccionaron estado y diff. `git diff --check` pasó. Git avisó de normalización futura LF/CRLF en CONTRIBUTING.md.
- Se comprobaron delimitadores de frontmatter, nombre coincidente con el directorio, descripción y cuerpo de las seis skills instaladas, y destinos de enlaces de las guías. Las instrucciones vigentes de datos y pruebas aún piden conciliar el depósito. Esto corresponde a B02 y requiere actualizar las skills antes de aplicar RF-06 en una fase posterior.
- El [último informe de B02](fase-2a-05-caracterizacion-recorridos-frontend.md) registra 63 pruebas aprobadas. Se conservan 22 ensayos diagnósticos independientes y 19 de 22 casos completos. T19, T20 y T21 siguen pendientes. Las cifras corresponden a evidencia previa. Este cambio documental se validó sin ejecutar la aplicación ni las suites.
- El responsable informó posteriormente la instalación autorizada de jsdom 31.0.1 como dependencia de desarrollo del cliente, reflejada en su manifiesto y lockfile. Las 34 vulnerabilidades reportadas por npm esperan análisis separado. La integración con MongoDB real está planificada para después de B02 y requiere autorización específica.

## Método recomendado

Delimitar objetivo, archivos y criterio de aceptación. Abrir la skill que corresponda y consultar la sección documental o el resultado previo que resuelva la duda. Durante la implementación ejecutar pruebas afectadas y ampliar cobertura donde falte una observación exigida. Para entregar, ejecutar las suites completas aplicables y repetir diagnósticos afectados o exigidos por aceptación. Citar resultados reutilizados con su revisión y registrar bloqueos e impacto. Los comandos Git de lectura cubren la preparación repetitiva de entregas sin mantener un script adicional.

Ejemplo de prompt para una futura tarea autorizada:

> Revisa la cobertura documental de T19 en test/characterization. Limita la lectura al criterio de aceptación, su prueba y el resultado anterior. Entrega el esperado, la evidencia disponible y lo pendiente. Conserva el árbol local y detente para revisión.

## Texto propuesto para las skills

Cada bloque corresponde al SKILL.md del directorio indicado. Los enlaces de estos borradores son relativos al archivo de destino. Su instalación y validación en el directorio protegido quedan pendientes de revisión por el responsable.

### database-integrity

```markdown
---
name: database-integrity
description: Revisa escrituras de notas, liquidaciones y compatibilidad de esquemas MongoDB.
---

# database-integrity

1. Conciliar con un ejemplo las cantidades y los importes de costo, base y venta. Incluir el depósito mientras participe en la operación. Examinar concurrencia, fallos parciales y reintentos tras perder la respuesta. Verificar topología antes de afirmar garantías transaccionales.
2. Contrastar lectores y documentos con campos ausentes, identificadores, `helado_id` y colección efectiva de `Helado`. Para migraciones, describir respaldo, ensayo aislado, corte, conciliación y reversión.
3. Cerrar con invariantes, diferencias observadas, recuperación y evidencia pendiente.
```

### incremental-refactoring

```markdown
---
name: incremental-refactoring
description: Extrae una responsabilidad conservando el comportamiento observable.
---

# incremental-refactoring

1. Capturar un caso sintético en el punto de entrada vigente. Extraer detrás de ese contrato conservando método, claves, errores, casing de imports y nombres registrados en Mongoose.
2. Repetir el caso por el mismo punto de entrada. Registrar defectos heredados y decisiones de negocio por separado.
3. Cerrar con la comparación antes/después y una reversión que preserve documentos.
```

### mern-development

```markdown
---
name: mern-development
description: Implementa cambios de contrato entre React, Express y Mongoose.
---

# mern-development

1. Seguir el tramo afectado desde `cliente/src/App.jsx` y `cliente/src/utils/api.js` hasta el montaje en `server/server.js`, router, controlador y modelo. Identificar método, URL, claves, estados y consumidores por rol.
2. Consumir entradas validadas y proyectar campos de respuesta. En notas, contrastar vista general, supervisor y comprobante. Comprobar lectores anteriores cuando cambie un contrato.
3. Cerrar con contrato antes/después y evidencia de entrada válida, inválida y compatibilidad aplicable.
```

### security-review

```markdown
---
name: security-review
description: Revisa sesión, autorización por operación y exposición de datos en API y SPA.
---

# security-review

1. Desde el montaje hasta el handler, contrastar actor, objeto, playa y campos con la matriz aprobada. Verificar origen del rol, expiración, cierre de sesión y fallos de red. Si cambia el transporte a cookies, evaluar orígenes, CSRF y transición.
2. Revisar proyecciones de usuarios y vistas financieras, logs y errores. Cubrir sesión ausente o vencida, actor permitido y actor fuera de ámbito.
3. Cerrar con evidencia por operación y ubicación, severidad, impacto y corrección de cada hallazgo.
```

### technical-documentation

```markdown
---
name: technical-documentation
description: Documenta contratos, decisiones y auditorías con evidencia localizable.
---

# technical-documentation

1. Vincular el documento dueño del tema. Para código, citar archivo y símbolo de la revisión examinada. Documentar entradas, salidas y efectos que necesite el consumidor. Distinguir observación en fuente de ejecución comprobada.
2. Fechar la evidencia y distinguir hechos, propuestas y decisiones pendientes. Conservar informes históricos.
3. Cerrar cuando las referencias locales resuelvan y el lector pueda reproducir la comprobación.
```

### testing-quality

```markdown
---
name: testing-quality
description: Diseña y revisa cobertura de caracterización y regresión por flujo.
---

# testing-quality

1. Cruzar criterios con pruebas existentes. Cubrir vacíos con estado inicial, operación y efecto observable al nivel mínimo representativo. Para políticas HTTP recorrer el router real.
2. En escrituras acopladas evaluar fallo parcial, repetición y concurrencia. Incluir documentos antiguos y recientes e importes por rol en detalle y comprobante cuando corresponda.
3. Cerrar con esperado, observado y resultado por caso, comando y ambiente ejecutados, y cobertura pendiente.
```

### release-preparation

```markdown
---
name: release-preparation
description: Prepara la revisión de una entrega, sus commits propuestos y el borrador de PR.
---

# release-preparation

1. Comparar rama y estado inicial con `git status --short --branch`, `git diff`, `git diff --cached` y `git ls-files --others --exclude-standard`. Inspeccionar archivos nuevos pertinentes. Identificar cambios previos o fuera de alcance y excluirlos de los grupos propuestos.
2. Contrastar criterios con pruebas, suites y controles de calidad del cierre. Clasificar hallazgos por severidad e indicar ubicación, efecto y evidencia. Registrar riesgos, limitaciones y condiciones abiertas.
3. Proponer grupos de archivos o hunks por intención y un mensaje Conventional Commits por grupo. Redactar la PR según [CONTRIBUTING.md](../../../CONTRIBUTING.md). Cerrar con el borrador y el dictamen de preparación. Commit, push, merge, despliegue y cambio de rama requieren autorización explícita.
```


## Cierre de la instalación manual · 8 de diciembre de 2026

El responsable confirmó la instalación manual de las siete skills y la aprobación de AGENTS.md y CONTRIBUTING.md. En la rama `test/characterization`, el inventario local `rg --files .agents/skills -g SKILL.md` devolvió siete archivos, incluida `release-preparation`. En el complemento de B02 se leyeron y aplicaron `testing-quality` y `technical-documentation`. El bloqueo de escritura y los borradores descritos arriba corresponden a la revisión anterior. [Complemento de pruebas DOM](fase-2a-05-complemento-pruebas-dom.md)

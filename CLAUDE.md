@AGENTS.md

# Instrucciones adicionales para Claude Code

- Trabajar y responder en español.
- Priorizar soluciones simples, mantenibles y proporcionales al proyecto.
- Evitar sobreingeniería, abstracciones y dependencias innecesarias.
- Consultar únicamente las skills pertinentes de .claude/skills/.
- Evitar repetir auditorías, investigaciones y lecturas ya realizadas.
- Recuperar el contexto mediante los informes Markdown existentes.
- No cargar toda la documentación del proyecto de forma preventiva.
- Evitar respuestas extensas en terminal.
- No utilizar subagentes salvo autorización explícita.
- No modificar AGENTS.md, CLAUDE.md ni las skills sin autorización.
- Detenerse al completar el alcance autorizado.

## Contexto del proyecto

- Stack MERN con React, Vite, Express y MongoDB.
- Rama principal de desarrollo: dev.
- Rama de producción: main.
- Base de desarrollo: Heladeria-dev.
- El stock general y cantidadCaja fueron eliminados en B04.
- Mantener la compatibilidad con los permisos definidos en D02.
- Priorizar la experiencia móvil.

## Eficiencia y autonomía

- Priorizar Read, Grep, Glob, Edit y Write.
- Utilizar rutas relativas desde la raíz del proyecto.
- Evitar cambios de directorio innecesarios.
- Evitar comandos Bash complejos cuando existan herramientas nativas equivalentes.
- Priorizar Node.js para scripts auxiliares.
- Evitar scripts temporales para modificaciones simples.
- Reutilizar evidencia y contexto existentes.
- Ejecutar pruebas afectadas durante el desarrollo y las completas al finalizar una entrega.
- Resolver autónomamente problemas técnicos dentro del alcance autorizado.
- Consultar únicamente ante decisiones comerciales, contradicciones o acciones que requieran autorización.
- Mantener los controles de seguridad y calidad existentes.

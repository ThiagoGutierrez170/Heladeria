---
name: release-preparation
description: Prepara la revision de entregas, commits propuestos y borradores de Pull Requests.
---

# release-preparation

1. Comparar rama y estado inicial mediante git status --short --branch, git diff, git diff --cached y git ls-files --others --exclude-standard. Revisar archivos nuevos y separar cambios previos o fuera de alcance.
2. Contrastar criterios con pruebas y controles de calidad. Clasificar hallazgos por severidad, ubicacion, impacto y evidencia. Registrar riesgos, limitaciones y condiciones pendientes.
3. Proponer grupos de archivos o hunks por intencion y mensajes Conventional Commits. Preparar la PR segun [CONTRIBUTING.md](../../../CONTRIBUTING.md).
4. Cerrar con el dictamen de preparacion. Commit, push, merge, despliegue y cambio de rama requieren autorizacion explicita.

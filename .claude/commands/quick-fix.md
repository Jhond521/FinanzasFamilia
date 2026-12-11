---
description: Lleva un ticket chico de Todo/Ready a producción sin pausas (enriquecer → desarrollar → dev → QA automático → prod)
argument-hint: "<#ticket> [#ticket ...]"
---

Pipeline completo y sin pausas manuales para `$ARGUMENTS`. Solo para cambios **chicos y de bajo riesgo**.
Encadena los mismos pasos de los otros comandos (léelos: `.claude/commands/enriquecer-todo.md`,
`desarrollar.md`, `publicar-dev.md`, `desplegar-prod.md`) y `.claude/kanban.md`.

1. **Enriquecer** si el ticket no está enriquecido (→ Ready).
2. **Evaluar si califica**. Si el cambio no es chico/de bajo riesgo (toca muchos módulos, cambia
   `summary.ts`, flujo de cierre de mes, auth, o requiere migración no aditiva), detente y recomienda
   el flujo normal.
3. **Desarrollar** (→ In Progress) con el checklist completo: tests para la lógica nueva, lint,
   typecheck y test en verde, commit `##N` en `develop`.
4. **Publicar en dev** (→ In QA): push, CI en verde, deploy de Railway dev en `SUCCESS`, health OK.
5. **QA automático** en lugar de la prueba manual:
   - Tests nuevos cubren cada criterio de aceptación (lista criterio → test).
   - Smoke check de dev: `/api/health` OK y los endpoints tocados responden (sin sesión, un `401`
     es la respuesta esperada de una ruta protegida: confirma que la ruta existe y no da 500).
   - Revisa los logs del deploy de dev (`railway logs -s FinanzasFamilia-dev -e dev`) sin errores nuevos.
   Si todo pasa → **QA Done**.
6. **Desplegar a producción** (→ Done) con el flujo de `desplegar-prod`; título del PR `Quick fix: ##N`.

**Te detienes solo** ante: migraciones destructivas, tests o CI en rojo que no puedas arreglar,
commits en `develop` de otros tickets no aprobados (desplegarlos los arrastraría), o ambigüedad
real de alcance. En cualquier otro caso sigue hasta Done y al final reporta: ticket, commits, PR,
deploys (dev y prod) y qué validó el QA automático.

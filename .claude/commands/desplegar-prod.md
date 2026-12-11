---
description: Lleva a producción lo aprobado en QA Done (PR develop → main, CI, merge) y mueve a Done
---

Despliega a producción. IDs y snippets en `.claude/kanban.md`.

1. Lista las tarjetas en **QA Done**. Si no hay ninguna, dilo y detente.
2. `git fetch origin` y mira qué trae `develop` que no está en `main`:
   `git log --oneline --no-merges origin/main..origin/develop`.
   - Cada commit debería pertenecer a un ticket en QA Done (por su `##N`) o ser mantenimiento
     (`chore:`/`docs:` sin ticket).
   - Si hay commits de tickets que **no** están en QA Done (ej. siguen en In Progress / In QA),
     **detente y pregunta**: no hay ramas por ticket, así que desplegar arrastraría ese trabajo.
3. Revisa migraciones nuevas en el rango (`git diff --stat origin/main..origin/develop -- server/prisma/migrations`).
   Si alguna es destructiva, **confirma explícitamente** con el usuario antes de seguir.
4. Abre el PR: `gh pr create --base main --head develop`, título `Deploy: ##A, ##B` (o
   `Quick fix: ##N` si viene de `/quick-fix`), cuerpo con `Tickets: ##A, ##B`, una línea por ticket
   con lo que cambia, si hay migraciones (y si son aditivas), y cómo se validó en dev.
5. Espera el CI del PR (`gh pr checks <pr> --watch`). Si falla, arregla en `develop` y vuelve a esperar.
   Nunca merge con CI en rojo ni con `--admin`.
6. Merge: `gh pr merge <pr> --merge` (commit de merge, como el resto del historial).
7. Espera el deploy de producción: `railway deployment list -s FinanzasFamilia -e production --limit 3 --json`
   hasta `SUCCESS` del commit de merge (`git rev-parse origin/main` tras `git fetch`). Si falla,
   reporta con los logs y **no** muevas tarjetas.
8. Mueve las tarjetas del lote a **Done** y ciérralas: `gh issue close N --reason completed`.
9. Sincroniza local: `git switch develop && git pull --ff-only`.

Nunca corras el seed ni migraciones manuales contra producción sin autorización explícita.
Al final: PR, tickets desplegados y estado del deploy.

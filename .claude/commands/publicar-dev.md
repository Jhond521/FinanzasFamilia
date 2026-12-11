---
description: Push a develop (CI + deploy a Railway dev) y mueve el ticket a In QA
argument-hint: "<#ticket>"
---

Publica en el ambiente dev el trabajo del ticket `$ARGUMENTS`. IDs en `.claude/kanban.md`.

1. Confirma que estás en `develop`, con el árbol limpio y que los commits del ticket (`##N` en el
   mensaje) están en `git log origin/develop..HEAD`. Si no hay nada que publicar, dilo y detente.
2. `git pull --ff-only` por si alguien empujó (si no es fast-forward, haz `git pull --no-rebase`
   y resuelve; nunca rebase ni force-push de `develop`).
3. Corre `lint`, `typecheck` y `test` una vez más; si algo falla, no empujes.
4. `git push origin develop`.
5. Espera el CI del push (`gh run list --branch develop -L 1`, luego `gh run watch <id> --exit-status`).
   Si falla: lee el log (`gh run view <id> --log-failed`), arregla, commit `fix: ... (##N)` y repite.
   Nunca saltees CI.
6. Espera el deploy de Railway dev: `railway deployment list -s FinanzasFamilia-dev -e dev --limit 3 --json`
   hasta que el deployment con `meta.commitHash` igual a `git rev-parse HEAD` esté en `SUCCESS`
   (`FAILED`/`CRASHED` → `railway logs -s FinanzasFamilia-dev -e dev --deployment` y reportar).
   Si el ticket trae migración, revisa en los logs que `prisma migrate deploy` la aplicó.
7. Smoke check: `curl -s https://finanzasfamilia-dev-dev.up.railway.app/api/health` → `{"ok":true}`.
8. Mueve la tarjeta a **In QA**.

Al final dale al usuario: la URL de dev, el guion de prueba manual (criterios de aceptación como pasos),
y que al aprobar mueva la tarjeta a **QA Done** (o me lo pida).

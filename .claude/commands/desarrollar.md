---
description: Desarrolla un ticket sobre develop con checklist y lo deja corriendo en local para prueba manual
argument-hint: "<#ticket>"
---

Desarrolla el ticket `$ARGUMENTS`. IDs y snippets de `gh` en `.claude/kanban.md`.

1. **Preparar**
   - `git status` limpio (si hay cambios ajenos, detente y pregunta). `git switch develop && git pull --ff-only`.
   - Lee el issue completo. Si no tiene las secciones de un ticket enriquecido (Alcance, Criterios de
     aceptación, Notas técnicas), corre primero el flujo de `/enriquecer-todo` sobre ese ticket.
   - Si tiene preguntas abiertas **bloqueantes**, pregunta antes de seguir.
   - Mueve la tarjeta a **In Progress**.
   - Lee los `docs/` que el ticket referencia y el código que va a tocar.

2. **Implementar** (checklist, en este orden cuando aplique):
   - [ ] **Migración** Prisma si cambia el modelo: `docker compose exec server npx prisma migrate dev --name <nombre>`.
     Preferir migraciones aditivas. Nunca editar una migración ya aplicada. Si es destructiva
     (drop/rename de columna o tabla, cambio de tipo con pérdida), **detente y confirma** con el usuario.
   - [ ] **Lógica de negocio** como funciones puras en `server/src/services/` **con tests** (vitest)
     que cubran los criterios de aceptación. Montos con `Prisma.Decimal`, nunca float.
   - [ ] **API**: entradas validadas con zod, montos como strings decimales; respuesta compatible hacia atrás.
   - [ ] **UI** mobile-first, en español, siguiendo `design_specs/` y los componentes existentes.
   - [ ] **Docs**: actualizar `docs/03-api.md`, `docs/02-modelo-de-datos.md` y/o
     `docs/06-documentacion-funcional.md` según corresponda.
   - No cambies los cálculos de `summary.ts` ni sus tests de regresión sin entender por qué existen;
     si el ticket parece exigirlo, pregunta.

3. **Verificar**: `docker compose exec server npm run lint`, `... npm run typecheck`, `... npm test`
   — todo en verde. Si los contenedores no están arriba: `docker compose up -d` (con `--build` si
   cambiaron dependencias; tras cambiar dependencias también `docker compose exec server npm install`).

4. **Commit** en `develop` (sin push): mensaje `feat: <qué> (##N)` o `fix: <qué> (##N)`, en español,
   con cuerpo breve si aporta. Si el ticket es grande, commits lógicos separados.

5. **Dejarlo corriendo** para prueba manual: confirma que web (http://localhost:5173) y server
   (http://localhost:3000/api/health) responden. Dale al usuario un guion corto de prueba manual
   basado en los criterios de aceptación (pantalla, pasos, qué debe ver).

La tarjeta queda en **In Progress**. El siguiente paso es `/publicar-dev N`.

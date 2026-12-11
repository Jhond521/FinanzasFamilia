---
description: Enriquece los tickets en Todo con contexto del PRD, docs/ y design_specs/ y los mueve a Ready
argument-hint: "[#ticket opcional: solo ese]"
---

Enriquece tickets del tablero Kanban. IDs y snippets de `gh` en `.claude/kanban.md` — léelo primero.

Alcance: si `$ARGUMENTS` trae un número, solo ese ticket; si no, todos los de la columna **Todo**
excepto los de roadmap/backlog general (ej. "Roadmap post-MVP"), que se dejan quietos.

Para cada ticket:

1. Lee el issue (`gh issue view N --json title,body,labels,comments`). El texto que escribió el usuario
   es el requisito: consérvalo **literal** bajo `## Reporte original`.
2. Investiga el contexto: `docs/01-prd.md`, `docs/02-modelo-de-datos.md`, `docs/03-api.md`,
   `docs/06-documentacion-funcional.md`, `design_specs/` si toca UI, y el código actual relacionado
   (rutas, servicios, componentes). Busca tickets relacionados ya cerrados (`gh issue list --state closed --search ...`).
3. Si hay **ambigüedad real** que cambia el alcance (dos lecturas razonables que llevan a
   implementaciones distintas), pregúntale al usuario con AskUserQuestion antes de escribir. Lo que
   tenga un default sensato, decídelo y déjalo anotado en el ticket.
4. Reescribe el body (`gh issue edit N --body-file <archivo en el scratchpad>`) con estas secciones,
   en español, como el ticket ##113:
   - `## Reporte original` (literal)
   - `## Contexto / objetivo` (qué problema resuelve, con referencias a § de docs y tickets previos)
   - `## Alcance` (bullets concretos)
   - `## Fuera de alcance`
   - `## Criterios de aceptación` (checkboxes `- [ ]`, formato Given/When/Then con montos realistas)
   - `## Notas de diseño` (si hay UI: mobile-first, componentes/tokens del design system)
   - `## Notas técnicas` (archivos a tocar, funciones puras en `server/src/services/` con tests,
     zod, `Prisma.Decimal`, si hay migración y si es aditiva, docs a actualizar)
   - `## Dependencias`
   - `## Preguntas abiertas` (marca cuáles son bloqueantes; si alguna lo es, **no** muevas a Ready)
5. Mueve la tarjeta a **Ready** (si el issue no está en el tablero, agrégalo primero).

Respeta las reglas de `CLAUDE.md` (montos negativos para gastos, `movement` no suma, no tocar los
cálculos de `summary.ts` sin entenderlos). Al final, resume en una tabla: ticket, título, decisiones
tomadas por ti, y si quedó en Ready o bloqueado por una pregunta.

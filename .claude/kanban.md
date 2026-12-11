# Tablero Kanban (GitHub Projects) — referencia para los comandos

Lo usan todos los comandos de `.claude/commands/`. IDs descubiertos el 2026-12-11; si algo falla con
"not found", re-descubrirlos con los snippets de abajo y actualizar este archivo.

## IDs

- Owner: `Jhond521` (usuario, no org) · Repo: `Jhond521/FinanzasFamilia`
- Project: **Finanzas Familia Project** · número `2` · id `PVT_kwHODFNBpc4Be77j`
- Campo `Status` · id `PVTSSF_lAHODFNBpc4Be77jzhZSf9o`

| Columna | option id |
|---|---|
| Todo | `f75ad846` |
| Ready | `d0acb703` |
| In Progress | `47fc9ee4` |
| In QA | `3d7921e4` |
| QA Done | `403b9cd7` |
| Done | `98236657` |

`gh` necesita el scope `project` (`gh auth refresh -s project,read:project`).

## Snippets

Listar tarjetas que no están en Done (estado | número | título):
```bash
gh project item-list 2 --owner Jhond521 --format json -L 500 --jq '.items[] | select(.status!="Done") | "\(.status) | #\(.content.number) \(.content.title)"'
```

Tickets de una columna (ej. Todo), solo números:
```bash
gh project item-list 2 --owner Jhond521 --format json -L 500 --jq '.items[] | select(.status=="Todo") | .content.number'
```

Item id de la tarjeta del issue N (vacío = el issue no está en el tablero):
```bash
gh project item-list 2 --owner Jhond521 --format json -L 500 --jq '.items[] | select(.content.number==N) | .id'
```

Agregar un issue al tablero (devuelve el item id):
```bash
gh project item-add 2 --owner Jhond521 --url https://github.com/Jhond521/FinanzasFamilia/issues/N --format json --jq .id
```

Mover una tarjeta (ITEM_ID del snippet anterior, OPTION_ID de la tabla):
```bash
gh project item-edit --project-id PVT_kwHODFNBpc4Be77j --id ITEM_ID --field-id PVTSSF_lAHODFNBpc4Be77jzhZSf9o --single-select-option-id OPTION_ID
```

Re-descubrir IDs:
```bash
gh api graphql -f query='{ repository(owner:"Jhond521",name:"FinanzasFamilia"){ projectsV2(first:5){ nodes{ id number title } } } }'
gh api graphql -f query='{ node(id:"PVT_kwHODFNBpc4Be77j"){ ... on ProjectV2 { fields(first:30){ nodes{ ... on ProjectV2SingleSelectField{ id name options{ id name } } } } } } }'
```

## Convenciones del repo

- Commits referencian el ticket con **doble numeral**: `feat: ... (##NN)` / `fix: ... (##NN)`. Con `##`
  GitHub no autolinkea ni cierra el issue; los issues se cierran a mano (`gh issue close N`) al pasar a Done.
- Se trabaja **directo sobre `develop`** (sin ramas por ticket). `main` solo recibe PRs `develop → main`.
- Deploy: push a `develop` → Railway dev (servicio `FinanzasFamilia-dev`, ambiente `dev`,
  URL `https://finanzasfamilia-dev-dev.up.railway.app`). Merge a `main` → producción (servicio
  `FinanzasFamilia`, ambiente `production`).
- Verificar un deploy (status `SUCCESS` y `meta.commitHash` = el commit esperado):
  ```bash
  railway deployment list -s FinanzasFamilia-dev -e dev --limit 3 --json
  railway deployment list -s FinanzasFamilia -e production --limit 3 --json
  ```
  Smoke check: `curl -s <URL>/api/health` → `{"ok":true}`.

# Mythri Fashions

Online store for women's Indian ethnic wear — sarees, bridal silks, lehengas, suits and kurtis — with a staff-only admin console.

## Branches

| Branch | Contents |
|---|---|
| [`mythri_FE`](../../tree/mythri_FE) | Angular 22 storefront + admin console |
| [`mythri_BE`](../../tree/mythri_BE) | ASP.NET Core 8 API (`backend/MythriFashions.Api`) |
| `main` | Shared project tooling (Claude Code / MCP configuration) |

See each branch's README for setup and run instructions.

## Claude Code setup

- `.mcp.json` registers the MCP servers used on this project: Angular CLI, Chrome DevTools, Playwright, Context7, SQL Server (`mssql`) and Azure DevOps (`ado`).
  - `mssql` reads `MSSQL_CONNECTION_STRING`, and `ado` reads `ADO_ORG` from your environment. No secrets are stored in the file.
- `.claude/settings.json` holds the shared tool permissions. Put personal overrides in `.claude/settings.local.json`, which is git-ignored.

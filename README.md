# Mythri Fashions

Online store for women's Indian ethnic wear — sarees, bridal silks, lehengas, suits and kurtis — with a staff-only admin console.

## Project layout

| Folder | Contents |
|---|---|
| [`FrontEnd/`](FrontEnd) | Angular 22 storefront + staff admin console |
| [`BackEnd/`](BackEnd) | ASP.NET Core 8 API (`BackEnd/MythriFashions.Api`) |

The same code is also kept on the `mythri_FE` and `mythri_BE` branches.

## Quick start

```bash
# API → http://localhost:5080
cd BackEnd/MythriFashions.Api
cp appsettings.Development.example.json appsettings.Development.json   # then set Jwt:Key and Seed:AdminPassword
dotnet run --launch-profile http

# Website → http://localhost:4200 (in a second terminal)
cd FrontEnd
npm install
npm start
```

See [FrontEnd/README.md](FrontEnd/README.md) and [BackEnd/README.md](BackEnd/README.md) for details.

## Claude Code setup

- `.mcp.json` registers the MCP servers used on this project: Angular CLI, Chrome DevTools, Playwright, Context7, SQL Server (`mssql`) and Azure DevOps (`ado`).
  - `mssql` reads `MSSQL_CONNECTION_STRING`, and `ado` reads `ADO_ORG` from your environment. No secrets are stored in the file.
- `.claude/settings.json` holds the shared tool permissions. Put personal overrides in `.claude/settings.local.json`, which is git-ignored.

# Developer portfolio

This is my portfolio website. I use it to share the projects I’m building, a little about me, and ways to get in touch by email, phone, or social links. It also includes a private dashboard for managing the site.

## Setup

Requires Node.js 24.20.0 (24.x) and npm 11. In PowerShell:

```powershell
npm.cmd ci
Copy-Item .env.example .env
npm.cmd run dev
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env` to enable Supabase features. Keep service keys server-side.

## Commands

```powershell
npm.cmd run build
npm.cmd run typecheck
npm.cmd test
```

## Docs

[Product](docs/PRD.md) · [Flows](docs/APP_FLOW.md) · [Design](docs/DESIGN.md) · [Architecture](docs/ARCHITECTURE.md) · [Data](docs/SCHEMA.md)

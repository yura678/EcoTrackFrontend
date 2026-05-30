# EcoTrack — Frontend

Web client (SPA) for **EcoTrack**, an industrial emissions monitoring and compliance system covering
pollutant releases to **air and water**. Enterprises register their sites, installations and emission
sources (air or water), report pollutant measurements from monitoring devices, and the platform
tracks those readings against permit limits — surfacing exceedances, an emissions map, audits and
live compliance alerts.

This repository is the React frontend; it talks to the EcoTrack ASP.NET Core backend over a REST API
and a SignalR hub.

## Tech stack

- **React 19** + **TypeScript**, built with **Vite 8** (Rolldown) and the **React Compiler**
- **TanStack Query v5** (server state) and **Zustand** (client state)
- **React Router 7** with lazy-loaded routes
- **Tailwind CSS v4** + **shadcn/ui** (Radix primitives)
- **React Leaflet** + **leaflet.heat** for the emissions map, **Recharts** for charts
- **React Hook Form** + **Zod** for forms and validation
- **SignalR** (`@microsoft/signalr`) for live compliance events
- **Axios**, **date-fns**, **sonner**

## Architecture

Clean architecture, dependency-inverted from the UI inward:

- `domain/` — framework-free types and pure logic (entities, `Result`, branded `Id`s)
- `application/` — use-case ports (repository interfaces) and query builders
- `infrastructure/` — adapters: HTTP client, repositories, DTOs and mappers, SignalR
- `features/` — feature modules (pages, components, hooks)
- `shared/` — UI kit, layout, tables, feedback states, utilities
- `app/` — providers, routing and guards

Features depend on application ports, resolved to infrastructure adapters through a DI container
(`useUseCase(...)`), so the UI never imports `axios` or other adapters directly.

## Features

- **Auth** — password and email-code login, enterprise registration, invite-based join
- **Multi-tenant** — enterprises, active-enterprise switching, users, roles and permissions, admin audit log
- **Reference data** — sites, installations, emission sources; catalogs (pollutants, measure units, IED categories, sectors)
- **Permits** and emission limits
- **Monitoring devices** — calibration records and pollutant capabilities
- **Measurements** — list, KPI summary, time-series charts
- **Emissions map** — pollutant-intensity heatmap, per-source compliance markers and per-installation
  mass-flow, scoped by enterprise / site / installation
- **Compliance** — event inbox with bulk close, what-if audit simulation, and live updates over SignalR
- **Process parameters** and **notification subscriptions**

## Getting started

### Prerequisites

- Node.js 20.19+ (or 22+)
- A running EcoTrack backend (REST API + SignalR hub)

### Install

```bash
npm install
```

### Configure

Copy the example env file and point it at your backend:

```bash
cp .env.example .env
```

| Variable | Description |
| --- | --- |
| `VITE_API_BASE_URL` | Base URL of the EcoTrack REST API |
| `VITE_HUB_BASE_URL` | Base URL of the SignalR compliance hub |

### Run

```bash
npm run dev       # start the Vite dev server
npm run build     # type-check (tsc -b) and build for production
npm run preview   # preview the production build
npm run lint      # run ESLint
```

The dev server warms up route modules and pre-bundles the map/chart libraries on start, so page
navigation stays snappy after a cold start.

## Project structure

```
src/
├─ app/             # providers, router, guards, DI container
├─ domain/          # entities, value types, pure logic
├─ application/     # ports (repository interfaces) + query builders
├─ infrastructure/  # HTTP client, repositories, DTOs, mappers, SignalR
├─ features/        # feature modules (pages, components, hooks)
├─ shared/          # UI kit, layout, tables, feedback, utilities
└─ stores/          # Zustand stores (session, UI)
```

Path aliases: `@` → `src`, plus `@app`, `@domain`, `@application`, `@infrastructure`, `@features`,
`@shared`, `@stores` (configured in `vite.config.ts` and `tsconfig`).

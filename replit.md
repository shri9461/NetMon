# Overview

This is a **Network Monitoring Dashboard** application — a full-stack web app for tracking and managing network devices (servers, routers, PCs, IoT devices). Users can register/login, add devices, monitor their online/offline/warning status, view response times and uptime, and visualize network statistics. The dashboard auto-refreshes device status every 30 seconds.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend

- **Framework**: React (non-RSC) with Vite as the build tool and dev server
- **Language**: TypeScript (`.tsx` components) with some `.js` files containing TypeScript syntax (type annotations)
- **Styling**: Tailwind CSS with CSS variables for theming (light/dark mode support), using `tailwindcss-animate` and `@tailwindcss/typography` plugins
- **UI Components**: shadcn/ui (new-york style) built on Radix UI primitives — extensive component library already installed in `client/src/components/ui/`
- **State Management / Data Fetching**: TanStack React Query (`@tanstack/react-query`) for server state, with custom hooks in `client/src/hooks/`
- **Forms**: React Hook Form with Zod resolvers (`@hookform/resolvers`)
- **Charts**: Recharts for data visualization (network statistics, pie charts, uptime graphs)
- **Fonts**: Inter (UI text) and JetBrains Mono (technical data like IP addresses)
- **Path Aliases**: `@` maps to `client/src/`, `@shared` maps to `shared/`
- **Entry Point**: `client/src/main.tsx`

## Backend

- **Framework**: Express 5 running on Node.js with ES modules (`"type": "module"`)
- **HTTP Server**: Node `http.createServer` wrapping Express (supports WebSocket upgrades if needed)
- **API Pattern**: RESTful JSON API under `/api/` prefix, with a shared route contract in `shared/routes.js` that defines endpoints, input schemas, and response schemas using Zod
- **Authentication**: Session-based auth using `express-session` with cookie storage. Passwords are hashed using Node's built-in `scrypt` with random salts. Middleware `requireAuth` protects authenticated routes.
- **Dev Server**: Vite middleware mode for HMR during development (`server/vite.js`)
- **Production Serving**: Static file serving from `dist/public` with SPA fallback (`server/static.js`)
- **Request Logging**: Custom middleware logs API request method, path, status code, duration, and response body

## Shared Layer

- **Location**: `shared/` directory, imported by both client and server
- **Schema**: `shared/schema.js` defines database tables and Zod validation schemas using Drizzle ORM and `drizzle-zod`
- **Route Contract**: `shared/routes.js` defines the full API contract (paths, methods, input/output schemas) ensuring type-safe API communication

## Database

- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Driver**: `pg` (node-postgres) with connection pooling
- **Connection**: `DATABASE_URL` environment variable required
- **Schema Push**: `npm run db:push` uses `drizzle-kit push` to sync schema to database
- **Migrations**: Output to `./migrations` directory
- **Tables**:
  - `users` — id, username (unique), password (hashed), createdAt
  - `devices` — id, name, ip, mac, type, status (online/offline/warning), responseTime, uptime, lastSeen, ownerId (FK to users)
  - `scan_results` — id, scanTime, devicesFound, details (JSONB)

## Storage Layer

- `server/storage.js` contains `DatabaseStorage` class that wraps all database operations (CRUD for users and devices, with search/filter support)
- Uses Drizzle query builder with `eq`, `ilike`, `or` for filtering

## Build System

- **Dev**: `npm run dev` starts the Express server with Vite middleware for HMR
- **Build**: `npm run build` runs `script/build.js` which:
  1. Builds the client with Vite (output to `dist/public`)
  2. Bundles the server with esbuild (output to `dist/index.cjs`), externalizing most deps except an allowlist
- **Production**: `npm start` runs the bundled server from `dist/index.cjs`

# External Dependencies

## Database
- **PostgreSQL** — Primary data store, connected via `DATABASE_URL` environment variable
- **Drizzle ORM** — Schema definition and query building
- **drizzle-kit** — Schema push and migration generation

## Key NPM Packages
- **express** (v5) — HTTP server framework
- **express-session** — Session management for authentication
- **@tanstack/react-query** — Client-side server state management
- **recharts** — Data visualization charts
- **zod** — Schema validation (shared between client and server)
- **drizzle-zod** — Bridge between Drizzle schemas and Zod validation
- **Radix UI** — Full suite of accessible UI primitives (via shadcn/ui)
- **embla-carousel-react** — Carousel component
- **react-day-picker** — Calendar/date picker
- **vaul** — Drawer component
- **cmdk** — Command palette component
- **lucide-react** — Icon library
- **react-hook-form** — Form management

## Environment Variables
- `DATABASE_URL` — PostgreSQL connection string (required)
- `SESSION_SECRET` — Secret for session signing (defaults to "secret" if not set)
- `NODE_ENV` — Controls dev/production behavior (Vite HMR vs static serving, secure cookies)
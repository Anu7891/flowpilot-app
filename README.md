# FlowPilot

A multi-tenant project management app — workspaces, projects, a drag-and-drop task board, comments, invitations and notifications — built with **Next.js 14, TypeScript, Prisma and PostgreSQL**.

> 🚧 Live demo: _coming soon_

<!-- Add screenshots here: docs/screenshots/board.png, docs/screenshots/landing.png -->

## Features

- **Auth** — email + password signup/login (bcrypt hashing, signed JWT session cookies via `jose`), rate-limited endpoints
- **Workspaces** — create and switch between workspaces, each with its own URL (`/w/[slug]`), settings and members
- **Roles & permissions** — Owner / Admin / Member / Guest, enforced on the server by a central permission matrix
- **Invitations** — invite by email, accept / reject / resend / revoke
- **Projects & tasks** — kanban board with drag-and-drop ordering (or Alt + arrow keys), list and calendar views, status, priority, assignee, due date, estimates
- **Comments & activity** — threaded task comments and a per-workspace activity log
- **Notifications** — in-app inbox with unread badge, deep links to tasks, mark-as-read and per-workspace preferences
- **Accessibility** — the board works from the keyboard, dialogs trap and restore focus, moves are announced to screen readers
- **Onboarding** — 8-step guided setup after signup
- **Design system** — custom design tokens as CSS variables (no UI framework), documented at `/design-system`

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | Next.js 14 (App Router), React 18, TanStack Query, plain CSS with design tokens |
| Backend | Next.js route handlers (`/api/v1`), Zod validation |
| Database | PostgreSQL 16, Prisma ORM |
| Auth | bcryptjs, jose (JWT) |
| Language | TypeScript (strict mode) |

## Architecture

The backend is a **shared-schema multi-tenant** design: every tenant-owned row is scoped to a `workspaceId`, and every request is checked against the caller's workspace membership before touching data.

Each request flows through four layers in `src/server/`:

```
HTTP request
  → validators/    Zod schemas — is the input valid?
  → permissions/   role → permission matrix — is the user allowed?
  → services/      business rules and transactions
  → repositories/  Prisma queries, always scoped to a workspace
  → activity log + typed JSON response
```

See [`docs/backend-architecture.md`](docs/backend-architecture.md) for the full ER diagram and design decisions.

### Project structure

```
app/
  api/v1/          REST API (auth, workspaces, projects, tasks, comments, invitations, notifications)
  w/[slug]/        the signed-in app: home, projects, board, settings
  (auth pages)     welcome, signup, login, forgot-password, verify, onboarding
  globals.css      design tokens — the single source of truth for colors, type, spacing
components/
  ws/              workspace app UI (shell, sidebar, board, task panel, settings)
  auth/            auth forms
  ui/              shared primitives (Button, Field, Badge)
src/server/        backend layers (see above)
src/shared/        pure logic used by the UI (board moves, calendar dates)
prisma/            schema, migrations, seed data
docs/              architecture and setup guides
```

## Getting started

**Requirements:** Node.js 18+ and a PostgreSQL database — either [Neon](https://neon.tech) (free, nothing to install) or Docker.

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
#   - set DATABASE_URL and DIRECT_URL (keep the Docker defaults, or use Neon:
#     pooled string for DATABASE_URL, non-pooled for DIRECT_URL)
#   - set AUTH_SECRET to a long random string:  openssl rand -hex 32

# 3. (Docker only) start Postgres
npm run db:up

# 4. Create tables and load demo data
npm run db:migrate
npm run db:seed

# 5. Run the app
npm run dev
# open http://localhost:3000
```

**Demo login** (after seeding): `mara@acme.dev` / `demo1234`

On Windows you can instead double-click `SETUP.bat` the first time and `START.bat` after that. A step-by-step beginner guide (in Hinglish) is in [`docs/backend-setup.md`](docs/backend-setup.md).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run typecheck` | Type-check the whole project |
| `npm test` | Run unit tests (Vitest) once |
| `npm run test:watch` | Re-run tests on every file save |
| `npm run test:e2e` | Browser test of the core flow (Playwright; needs a migrated database and `npm run build` first) |
| `npm run db:up` | Start local Postgres in Docker |
| `npm run db:migrate` | Apply migrations (dev) |
| `npm run db:seed` | Load demo data |
| `npm run db:studio` | Browse the database in Prisma Studio |

## Roadmap

- [ ] Deploy a live demo (Vercel + Neon) with a one-click demo login (steps: [docs/deploy-vercel.md](docs/deploy-vercel.md))
- [x] Password reset backend (email delivery still needs a provider)
- [ ] File attachments on tasks (schema exists, API pending)
- [x] Search, calendar / due-date view
- [ ] Real-time board updates
- [x] Unit tests for permissions, utils and validators (Vitest, runs in CI)
- [x] Service tests with a fake repository layer (task, workspace, auth)
- [x] End-to-end test (Playwright) for the core flow, runs in CI with Postgres

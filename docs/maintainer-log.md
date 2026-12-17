# Maintainer log

Automated maintainer runs (morning + night, IST). Each run = one focused PR.
Newest entries at the top.

## Backlog status

1. [x] Vitest unit tests for pure server logic + `npm test` in CI — PR #15
2. [x] Service tests with a mocked/fake repository layer — PR #16 (task, workspace, auth)
3. [x] Password reset backend (token model, request/reset routes, `sendEmail()` abstraction that logs in dev)
4. [x] Search across tasks and projects in a workspace
5. [x] Calendar / due-date view
6. [x] Playwright E2E (signup → workspace → project → task) with Postgres in CI
7. [x] Accessibility & UX polish, README improvements — PR #21, #22

---

## 2026-12-17 — owner asked in chat

**Done:** Demo mode: `POST /api/v1/auth/demo` (only when `DEMO_MODE=1`, 5/hour/IP) gives each visitor a private workspace with a sample project; "Try the demo" button on login. Removed the dead Google/GitHub/SSO buttons. `docs/backend-interview-notes.md` for interviews.

**Help chahiye:** deploy on Vercel needs the owner's login (`docs/deploy-vercel.md`); set `DEMO_MODE=1` there. Demo accounts pile up in the DB; delete emails ending `@demo.flowpilot.invalid` now and then.

---

## 2026-12-10 — owner asked in chat

**Done:** Vercel readiness: `postinstall: prisma generate` (Vercel caches deps, so the client must be generated on install) + `docs/deploy-vercel.md`. The actual deploy needs Anubhav's Vercel login; I cannot do it.

**Help chahiye:** follow `docs/deploy-vercel.md` (about 10 minutes).

---

## 2026-12-08 — pm (owner asked in chat)

**Done:** A password reset now ends older sessions. The JWT carries `pv` (HMAC of the current password hash), checked on each request (one small user lookup). No migration. Everyone signed in before this deploy has to sign in once.

**PR:** #40

**Help chahiye:** Next/zod major upgrade decision (from 12-07) still open.

**Next:** own improvements.

---

## 2026-12-08 — am (PR 2)

**Done:** The UI had no way to sign out (only the API): added "Sign out" in the sidebar. "Remember me" was ignored: unchecked now means a browser-session cookie + 1-day token. e2e for both.

**PR:** #39

**Help chahiye:** none new.

**Next:** sessions stay valid after a password reset (stateless JWT; needs a `passwordChangedAt` column + migration the owner must run before deploying). Google/GitHub/SSO buttons and Terms/Privacy links on auth screens do nothing (needs provider keys / a product decision).

---

## 2026-12-08 — am (PR 1)

**Done:** Fixed lost invite links: `/login?next=/invite/...` was ignored (always went to /dashboard, or onboarding after signup). Login and signup now honor `next` through `src/shared/safeNext.ts` (same-site paths only, tests) + `e2e/auth-redirect.spec.ts`.

**PR:** #38

**Help chahiye:** none new.

**Next:** own improvements.

---

## 2026-12-07 — pm (PR 1)

**Done:** Service tests for the last two untested services: `notification.service` (own rows only, unread count, links only for still-openable tasks, skip lookup when no task ids, mark read ids vs all) and `settings.service` (everyone reads, only OWNER/ADMIN update + activity log, non-members 404). 13 new tests.

**PR:** #37

**Help chahiye:** none new (npm audit upgrades from the am entry still need a decision).

**Next:** own improvements (calendar heading / date input ignoring date format is minor — native input).

---

## 2026-12-07 — am (PR 1)

**Done:** Added `app/not-found.tsx` (custom 404) and `app/error.tsx` (render-error boundary with "Try again"); the app had neither, so unknown URLs and crashes showed Next's bare defaults. Verified: typecheck, build, 202 tests.

**PR:** #36

**Help chahiye:** `npm audit --omit=dev` reports next (critical), postcss, zod (high). Fixes need major upgrades (Next 14 -> newer, zod 4) — a product/upgrade decision, skipped.

**Next:** calendar month heading / task panel date input ignore the date format; own improvements.

---

## 2026-12-06 — pm (PR 1)

**Done:** Activity feed member rows now name the person ("added Priya as admin", "removed Priya", "changed Priya’s role to member"). Service resolves names for MEMBER rows in one batched query (`activityRepo.userNames`); `describeActivity` takes an optional `person`. Falls back to "a member" if the user is gone.

**PR:** #35

**Help chahiye:** none.

**Next:** calendar month heading / task panel date input ignore the date format (native input); own improvements.

---

## 2026-12-06 — am (PR 1)

**Done:** The workspace `dateFormat` / `timezone` settings now actually apply. `src/shared/dateFormat.ts` (pure, 8 tests) + `DateFormatProvider` in `AppShell`; used by due-date chips, activity feed, notifications, members/invitations tables. Due dates stay calendar days (no tz shift); createdAt-style moments show in the workspace timezone. 200 tests.

**PR:** #33

**Help chahiye:** none.

**Next:** member rows in the activity feed don't name the affected person; calendar month heading / task panel date input ignore the format (native input).

---

## 2026-12-05 — pm (PR 2)

**Done:** "Recent activity" card on the workspace home (the API existed, no screen showed it): readable sentences (`src/shared/activity.ts`), links to live tasks/projects resolved in two batched queries per page, "Show older". 193 tests + an e2e step. PR #31 merged.

**PR:** #32

**Help chahiye:** none new (password-reset migration on the real DB, if not run yet: `npx prisma migrate deploy`).

**Next:** `timezone` / `dateFormat` settings look unused by the UI; member rows in the feed don't name the affected person.

---

## 2026-12-05 — pm (PR 1)

**Done:** The workspace "Default view" setting now applies when a project opens (it was saved but ignored). Options are board/list/calendar; the never-built "timeline" maps to calendar (`src/shared/projectView.ts`). 186 tests + an e2e step.

**PR:** #31

**Next:** activity feed UI. The `timezone` / `dateFormat` settings also look unused by the UI.

---

## 2026-12-05 — am (PR 2)

**Done:** Notifications inbox (`/w/[slug]/notifications`): sidebar "Inbox" (was a link to /dashboard) with unread badge, mark one/all read, older pages, server-resolved links; `?task=<id>` opens a task on the board. Fixed `unreadOnly=false` being read as true.

**PR:** #30

**Help chahiye:** none new (password-reset migration on the real DB, if not run yet: `npx prisma migrate deploy`).

**Next:** activity feed UI (API exists, check whether any screen shows it); `defaultView` setting may not be applied on the board.

---

## 2026-12-05 — am (PR 1)

**Done:** Workspace notification preferences now actually work (`services/notify.ts` + `src/shared/notificationPrefs.ts`; opt-out, so unsaved = on). Mentions/digest toggles marked "coming soon". Notification sends are awaited and never throw. 175 tests.

**PR:** #29

**Next:** there is no notifications inbox UI yet although the API exists.

---

## 2026-12-04 — pm (PR 2)

**Done:** Task panel pages through comments (30 at a time, "Show older comments") instead of stopping at the latest 100; a failed load now shows "Try again" instead of "No comments yet". Cache helpers in `src/shared/commentPages.ts` (tests) + an e2e step. 169 unit tests.

**PR:** #28

**Help chahiye:** none new (password-reset migration on the real DB, if not run yet: `npx prisma migrate deploy`).

**Next:** notifications/activity UIs: check whether they page too; settings `notificationPrefs` are saved but notifications ignore them.

---

## 2026-12-04 — pm (PR 1)

**Done:** Archived workspaces can no longer be joined through a pending invite, and invites can't be sent/resent there; the invite page explains why. A cursor with a junk date is now ignored (was a 500 on notifications/activity/comments). Tests for settings/notification/activity services.

**PR:** #27

**Next:** comments UI only loads the latest 100.

---

## 2026-12-04 — am (PR 2)

**Done:** Fixed: projects/tasks/comments of a *deleted* workspace were still readable and writable by id (`requireMembership` now checks `workspace.deletedAt`). Comment notifications no longer go to people who left the workspace. Tests for comment, project and invitation services.

**PR:** #26

**Help chahiye:** none new (password-reset migration on the real DB, if not run yet: `npx prisma migrate deploy`).

**Next:** tests for settings/notification/activity services; comments UI only loads the latest 100; consider blocking invite accept into archived workspaces.

---

## 2026-12-04 — am (PR 1)

**Done:** Fixed task pagination: the cursor was only `position`, which repeats across status columns, so page 2 could silently skip tasks; a junk cursor also caused a 500. Now a (position, id) cursor, and the board fetches all pages (`getAll` + `src/shared/paginate.ts`), removing the 200-task cap. 142 tests.

**PR:** #25

**Next:** tests for project/comment/invitation services and fix what they expose.

## 2026-12-03 — pm (follow-up 2, owner asked in chat)

**Done:** Onboarding workspace step: team-size labels no longer wrap, preview card name no longer inherits the grey mono style, URL shows `flowpilot.app/`. Owner's local setup: Neon connected, signup failed on missing `AUTH_SECRET`, now fixed (reached onboarding).

---

## 2026-12-03 — pm (follow-up, owner asked in chat)

**Done:** `DIRECT_URL` was required by `schema.prisma` but missing from `.env.example`, README and the setup guide; added.

**Help chahiye:** owner is setting up Neon `.env`, then `npx prisma migrate status` / `migrate deploy`.

## 2026-12-03 — pm (PR 2)

**Done:** Dialog focus (`components/ws/useDialogFocus.ts`: focus in, Tab trap, Escape, focus restore) for Modal and TaskPanel; task fields labelled. Sidebar "+" opens the create-project dialog. `route()` rethrows Next's DYNAMIC_SERVER_USAGE (clean build log; 133 tests). README.

**PR:** #22. **Help chahiye:** password-reset migration on the real DB, if not done yet.

**Next:** backlog 1-7 done. Own improvements: tests for project/comment/invitation services; pagination beyond 200 tasks per project; file attachments API needs a storage decision (skip).

## 2026-12-03 — pm (PR 1)

**Done:** Board keyboard support: cards/list rows are focusable (Enter/Space opens, Alt+arrows move, focus follows, screen-reader announcement). Rules in `src/shared/board.ts` (5 tests, 131 total) + an e2e step. Visible focus rings, labelled view toggle/add buttons, "Try again" on board and projects error states.

**PR:** #21

**Next:** item 7 rest — Modal/TaskPanel focus management, sidebar "+ New project" opens dialog, `route()` dynamic-server error, README.

## 2026-12-03 — am (PR 2)

**Done:** Playwright e2e (`e2e/core-flow.spec.ts`: signup → onboarding → project → add + drag task) in a new CI `e2e` job with a Postgres 16 service. It runs only in CI here (the sandbox can't download Prisma query engines). Fixed a real bug: typing in the board's "add task" box came out reversed (component declared inside render remounted the textarea). Board columns got `role="group"` labels.

**PR:** #20 (CI green).

**Next:** item 7 — a11y/UX polish (board keyboard nav, focus states, empty/error states). Also: `route()` in `src/server/utils/http` logs Next's "Dynamic server usage" error during `npm run build`; it should rethrow it. Sidebar "+ New project" only navigates to the Projects page; it should open the create dialog.

## 2026-12-03 — am (PR 1)

**Done:** Calendar view on the project page (third view toggle): month grid, drag to reschedule or clear a date, overdue highlight, "No due date" tray. Date logic in `src/shared/calendar.ts` (9 tests, 126 total). Fixed `DueLabel` showing the previous day west of UTC. UI checked in Chromium with mocked API. Uses the board's task query (max 200 tasks per project).

**PR:** #19 (merged). **Help chahiye:** the 2026-12-02 password-reset migration still needs running on the real DB, if not done yet.

**Next:** item 6 — Playwright e2e with a Postgres service container.

## 2026-12-02 — night (run 2)

**Done:** Password reset backend + UI. `PasswordResetToken` model + migration `20261202160000_password_reset` (stores only a SHA-256 hash, 30 min expiry, single use). `POST /api/v1/auth/forgot-password` (same reply for unknown emails, rate limited) and `POST /api/v1/auth/reset-password`. `sendEmail()` in `src/server/email` logs the link in dev. `ForgotForm` now calls the API; new `/reset-password` page. 6 service tests (114 total).

**PR:** see below.

**Help chahiye:** run the new migration on the real DB (`npx prisma migrate deploy`, or paste `prisma/migrations/20261202160000_password_reset/migration.sql` into Neon). Optional: set `APP_URL` in prod. No emails are actually sent until a provider is added in `sendEmail.ts`.

**Next:** item 4 — search across tasks and projects.


## 2026-12-02 — night (run 2, PR 2)

**Done:** Workspace search. `GET /api/v1/workspaces/[slug]/search?q=` (projects + tasks, case-insensitive contains, workspace-scoped, skips soft-deleted), `/w/[slug]/search` page with debounced input, "Search" link in the sidebar. 3 new tests (117 total). Search is plain `ILIKE` — fine for now; add a Postgres trigram/full-text index if tables grow.

**Next:** item 5 — calendar / due-date view for a project's tasks.

## 2026-12-02 — night (manual run)

**Done:** Service tests running the real service + permission code against in-memory fakes (40 new tests, 108 total):
- `src/server/test/fakes.ts` — `vi.fn()` fakes for every repository the services use, plus a real in-memory membership map (`setMember(ws, user, role)`) behind the Prisma lookup in `permissions/guard`. `resetFakes()` in `beforeEach`.
- `task.service` — position-at-end-of-column, MEMBER can only delete own tasks, ADMIN can delete any, guests blocked, assignee must be in the workspace, notification only for a *new* assignee who isn't you, activity action (`status_changed` / `moved` / `updated`), cursor paging, deleted project → 404.
- `workspace.service` — slug conflicts, non-members get 404, archive/unarchive → `archivedAt`, archive notifies everyone except the actor, owner-only delete, invite/role-change/remove rules (owner untouchable, members can leave themselves), can't switch into an archived workspace.
- `auth.service` — bcrypt hash stored, duplicate email 409, login strips `passwordHash`, same error for wrong password vs unknown email.
- Sanity check: flipping the MEMBER delete rule made the suite fail.

**PR:** #16

**Not covered yet:** `project.service`, `comment.service`, `invitation.service`, `settings/notification/activity` services. Add them using the same fakes when touching those files.

**Help chahiye:** none.

**Next:** item 3 — password reset backend (PasswordResetToken model + migration, request/reset routes, `sendEmail()` that logs the link in dev, wire up the forgot-password UI).

## 2026-12-02 — night

**Done:** Added Vitest and 68 unit tests for the pure backend pieces:
- `permissions/roles` — full role × permission matrix, plus "higher roles never lose permissions"
- `utils/slug`, `utils/pagination` (cursor round-trip, bad cursors, `page()` slicing), `utils/errors`, `utils/ratelimit` (fake timers)
- validators: auth, common list query, task, workspace (slug rules, invites can't assign OWNER), project

Wiring: `vitest.config.mts` (mirrors the `@/` alias), `npm test` / `npm run test:watch`, and a `npm test` step in `.github/workflows/ci.yml`. Tests live next to the file they test (`foo.ts` → `foo.test.ts`).

**PR:** #15

**Notes for next run:** services import `prisma` / repositories directly. To test them with a fake repo layer, use `vi.mock('../repositories/x.repository')` (no refactor needed) — start with `task.service` (MEMBER can only delete own tasks) and `workspace.service`.

**Help chahiye:** none.

**Next:** item 2 — service tests with mocked repositories.

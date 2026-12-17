# Backend: what was built (interview notes)

Say it in your own words. Each point has a **why**, because interviewers ask "why", not "what".

## One-minute pitch
FlowPilot is a multi-tenant project-management app (workspaces, projects, tasks, comments, invites). Backend: Next.js 14 route handlers, TypeScript strict, PostgreSQL with Prisma, Zod validation. About 240 automated tests run in CI, plus a Playwright end-to-end test against a real Postgres.

## 1. Layered architecture
`route -> validator (Zod) -> permissions -> service -> repository (Prisma)`
- **Why:** business rules live in services, so they can be tested with fake repositories (no database) and the HTTP layer stays thin.
- Every error is an `AppError`; one `route()` wrapper turns it into a clean JSON `{ error: { code, message } }`.

## 2. Multi-tenancy and permissions
- Four roles (OWNER, ADMIN, MEMBER, GUEST) in one permission table. A test checks that higher roles never lose a permission.
- Every project/task/comment id is resolved to its workspace and the caller's membership is checked. Someone else's id looks like a 404, so ids can't be probed.
- Resource rules on top of roles: a MEMBER can delete only tasks they created.
- Bug found and fixed: content of a *deleted* workspace was still readable by id.

## 3. Auth and sessions
- bcrypt (12 rounds) password hashes, signed JWT in an httpOnly, SameSite cookie.
- Same error for wrong password and unknown email (no user enumeration). Rate limits on login, signup and reset.
- **Password reset:** random token, only its SHA-256 hash is stored, 30 min expiry, single use. The API answers the same whether the email exists or not.
- **Revoking sessions:** a JWT is valid until it expires, so the token carries an HMAC of the password hash; changing the password invalidates all older sessions with no extra table.
- "Remember me" controls cookie lifetime; sign out; `?next=` redirect that only accepts same-site paths (open-redirect protection).

## 4. Data and performance
- 12 Prisma models, 3 migrations, soft deletes, workspace-scoped indexes.
- **Cursor pagination bug:** the task cursor was only `position`, which repeats across columns, so page 2 could skip tasks. Fixed with a (position, id) cursor.
- Search is workspace-scoped `ILIKE` (note: would move to a trigram or full-text index at scale).

## 5. Features on top
Invitations with expiry/archived-workspace rules, notifications with per-workspace preferences, activity feed (batched lookups, no N+1), workspace settings (timezone and date format applied across the UI), optional demo mode (`DEMO_MODE=1`, rate limited, each visitor gets a private sample workspace).

## 6. Quality
- Unit tests for permissions, utils, validators; service tests with fake repositories; e2e for signup -> workspace -> project -> task.
- CI runs typecheck, tests, build and e2e on every PR; every change went through a PR.

## Honest limits (good to say yourself)
- The rate limiter is in memory (one instance); Redis would replace it when scaling out.
- Emails are logged, not sent, until a provider is added.
- Google/GitHub sign-in, file attachments and real-time updates are not built.

## Questions to practise
1. Why services and repositories instead of Prisma calls in routes?
2. How do you stop a user reading another workspace's task by guessing an id?
3. Why store a hash of the reset token?
4. How does a password change log out other devices without a sessions table?
5. What breaks if you paginate by `position` only?

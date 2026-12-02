# Maintainer log

Automated maintainer runs (morning + night, IST). Each run = one focused PR.
Newest entries at the top.

## Backlog status

1. [x] Vitest unit tests for pure server logic + `npm test` in CI — PR #15
2. [ ] Service tests with a mocked/fake repository layer
3. [ ] Password reset backend (token model, request/reset routes, `sendEmail()` abstraction that logs in dev)
4. [ ] Search across tasks and projects in a workspace
5. [ ] Calendar / due-date view
6. [ ] Playwright E2E (signup → workspace → project → task) with Postgres in CI
7. [ ] Accessibility & UX polish, README improvements

---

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

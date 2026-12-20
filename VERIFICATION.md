# Verification record

## Passed

- Node **24.24.0**: three unit tests covering invalid prices/skills, forbidden privilege
  fields, and exact origin requirements (`node --test tests/core/*.test.ts`).
- Node 24: unchanged kit `scripts/check.mjs` against unchanged `scripts/mock.mjs`,
  using `node scripts/test-mock.mjs`. Four sessions, skill retry, anonymous review,
  role checks, simulated 500-rupee payment and repeat approval passed.
- Node 24: production Next build, including TypeScript and all five B1 route folders.
- Node 24: `node tests/core/http-boundary.mjs` against the built real Next handlers.
  Anonymous me/gigs/profile/logout, malformed JSON, injected login role, absent/wrong
  origins and forged internal request headers were rejected with uncached JSON errors.
  This check uses fake configuration and performs no Supabase network operations.
- `npm run typecheck`: passed after fixing the catalog select's inferred literal type.
- `npm run lint`: zero errors; one existing unused `owner` warning in the supplied
  mock. The supplied file remains unchanged.
- `git diff --check`: passed. `.env.local`, `.next` and `node_modules` are ignored.
- npm installation reported zero dependency vulnerabilities at install time.

The default machine runtime is Node 26. Node 24 checks used an isolated `npx
--package=node@24` runtime; the system runtime was not replaced. `.nvmrc` and
package engines require Node 24 for teammates.

## Found and corrected

The first typecheck found that concatenating a Supabase select string widened its
type. A literal template preserves the field inference. The HTTP boundary check
also found Next's localhost normalization caused a valid 127.0.0.1 POST to fail
origin validation. The proxy now retains the actual request Host and overwrites
all internal context headers. The corrected build and HTTP test passed.

## Not run / externally blocked

No remote repository or Supabase connection was provided. No migrations were applied,
no demo users were created, and nothing was deployed or pushed.

- Real Supabase login/logout/refresh, revoked sessions and missing profiles.
- B1's `scripts/check-core.mjs`, including two real employer accounts and profile writes.
- PostgreSQL migration execution, constraints, grants/RLS and denied browser RPC calls.
- B2/B3 migrations and real full workflow, concurrency/idempotency tests.
- Two-context Playwright product demo (F1/F2 pages and B2/B3 modules are pending).

The mock smoke test does not validate the B1 database implementation. Run the above
gates after configuring an isolated project and integrating the other owners' work.

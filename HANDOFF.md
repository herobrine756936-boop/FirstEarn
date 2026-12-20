# Integration handoff

See [VERIFICATION.md](VERIFICATION.md) for checks actually run and their limits.
The repository includes a baseline commit followed by a verification/handoff commit.
All five local feature branches start from the final shared commit. A sibling
`firstearn.bundle` contains the Git history and branches for transport; it contains
no dependencies, build output, environment secrets or remote configuration.
Clone it with `git clone -b feat/core /path/to/firstearn.bundle firstearn`, then
configure the team's actual Git remote before collaborating. Use `npm ci` on Node 24.

## Ready for teammates

- Frozen `src/lib/gigs.ts` and supplied mock/check scripts copied unchanged from the kit.
- `src/lib/api.ts`, `@/*` alias, TypeScript, App Router, Tailwind, ESLint and Playwright baseline.
- Core helper signatures and `profiles`/`gigs` database names match the architecture.
- B1 routes: POST login/logout/profile/gigs and GET me/gigs. No workflow mutations.
- Company derives from the employer profile name; list filtering uses employer UUID.
- Strict input schemas reject role, owner, firstEligible, proof, company and status injection.

## Messages to owners (prepared, not sent)

**F1/F2:** Branch from the shared baseline. Import API from `@/lib/api`. The original
mock/check scripts are ready for concurrent UI work. F1 owns layout, home, styles,
login and shared shadcn components; coordinate UI component/package requests once
through B1. No shadcn component styles or extra packages have been chosen for you.

**B2:** Implement `002_proof.sql` against `profiles(id)` and your assigned routes.
Use `actor("student")`, `db()`, `listGigs(user)`, and wrap every handler in `route`.
Review privileges with B1: schema `public` is not accessible to anon/authenticated.
Grant service_role access explicitly. Send your migration for ordered integration.

**B3:** Implement `003_workflow.sql` after B2. `gigs_employer_id_fkey` joins profiles;
status is open/assigned/completed; money is `amount_inr`; first flag is `first_eligible`.
Only your transactions change gig status or clear the student flag. Recheck ownership
and role inside RPCs. Revoke EXECUTE from PUBLIC/anon/authenticated explicitly and grant
service_role. Use fixed search_path and review grants with B1/B2. Keep the API proxy.
The supplied `scripts/check.mjs` is unchanged and passes to your ownership after agreement.
Deploy variable names: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY;
optional GEMINI_API_KEY/GEMINI_MODEL. Transfer actual secrets privately, never in Git/chat.

## Pending integration gates

No shared remote URL or Supabase project credentials were supplied. This is a local
repository, not a pushed shared remote or deployed database. Publish this baseline to
the team's one repository, then have all teammates branch from the same commit.

Obtain and review B2/B3 migrations; apply 001 → 002 → 003 to the isolated test DB.
Seed demo accounts via private env. Run core HTTP checks with two employer accounts,
then full smoke, two-context Playwright demo and B3's real Postgres concurrency tests.
Verify anon/authenticated table and RPC access is denied against real Supabase.
Check session refresh, revoked sessions and missing-profile login against real Auth.
Do not interpret mock checks or a successful build as database policy verification.

The supplied mock differs in some edges: it uses company name for employer filtering,
requires nonempty profile skills, and invalidates logout sessions without clearing its cookie.
It remains unchanged to preserve the kit; the real B1 API uses UUID ownership, allows
clearing declared skills, and clears Supabase cookies. The mock is only a UI fixture.

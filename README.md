# FirstEarn shared repository — Member 3 / B1

One Next.js application, one npm lockfile and the unchanged team API contract.
Read [ARCHITECTURE.md](ARCHITECTURE.md) and your own assignment in `briefs/`.
B1 implements identity, profiles and the gig catalog. Other members' product modules are intentionally pending.

## Start together

Use Node 24 (`.nvmrc`). Run `npm ci`, then copy `.env.example` to `.env.local`.
For frontend work set only `NEXT_PUBLIC_GIGS_MOCK=1`, run `npm run mock` in one terminal,
and `npm run dev -- --hostname 127.0.0.1` in another. Open `http://127.0.0.1:3000`.
F1 owns the login page and replaces the minimal home/layout/styles baseline.
Use the same hostname in both browser profiles; never enter real credentials into the mock.

Import `api` from `@/lib/api`; import types and `ApiError` from `@/lib/gigs`.
The supplied mock starts with no gigs. Four mock emails are `student@demo.test`,
`peer@demo.test`, `employer@demo.test`, `other@demo.test`; the mock-only password is `demo`.
`npm run check:api` runs the supplied complete journey against the running mock.
Restart the mock afterwards to clear test data. Never deploy `scripts/mock.mjs`.

## Real API

Unset `NEXT_PUBLIC_GIGS_MOCK` and restart/rebuild. Set server-only `SUPABASE_URL`,
`SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` privately. B2 optionally uses
`GEMINI_API_KEY` and `GEMINI_MODEL`; these are not needed for B1 or mock mode.
No service credentials belong in NEXT_PUBLIC variables or Git.

Apply `supabase/migrations/001_core.sql` to an isolated project as its database owner.
Once reviewed, apply B2's `002_proof.sql`, then B3's `003_workflow.sql`. They are not
included yet. Do not mark those migrations applied or substitute empty migrations.
Review schema usage, table privileges, RLS and RPC execute privileges together before deployment.
The baseline revokes browser access to `public`; use a dedicated project, not one serving other apps.

Provision demo accounts only with `npm run seed`: set the private `.env.local` values
`SEED_DEMO_CONFIRM=isolated-demo-only`, `SEED_SUPABASE_URL` equal to `SUPABASE_URL`,
four distinct `*_EMAIL` addresses ending in `@demo.test`, and `TEST_PASSWORD` (12+ characters).
The seed refuses existing users, never changes their passwords/roles, and logs no credentials.
Auth email confirmation is a demo convenience, not external identity/company verification.
On a partial run, inspect the isolated project before retrying; earlier successful accounts remain.

Run `node --env-file=.env.local scripts/check-core.mjs` with `TEST_API` and
`TEST_ISOLATED_CONFIRM=isolated-demo-only` for B1's real HTTP checks. It creates one gig
and does not clean it up. Run the supplied full `scripts/check.mjs` only after B2/B3 integrate,
with all four fresh isolated accounts; it also writes persistent demo data.

## Server integration

`src/server/core/http.ts` exports the frozen `actor(role?)`, `db()`, `ok(data)`,
`fail(status, code, message)` and `route(fn)` signatures. Wrap every handler in `route`.
Call `actor()` on every route except login. `actor` verifies identity with Supabase
`getUser()` and reads role from the provisioned profile, never user metadata or client fields.
No profile is auto-created on login. Missing profiles return 403 with a useful message.

`src/proxy.ts` sets authoritative method/origin headers for all `/api/v1` requests;
do not remove or bypass it. It performs no auth redirects. `route()` requires exact
same-origin POSTs, catches exceptions and returns uncached JSON. Server-side SSR
clients refresh cookies in handlers, including GET /me; no UI Supabase client is needed.
Cookies are HttpOnly, SameSite=Lax, and Secure in production (use HTTPS there).

`catalog.ts` exports `listGigs(user): Promise<Gig[]>` and `getGig(id): Promise<Gig>`.
Pass only the result of `actor()` to list/create helpers. `getGig` authenticates itself
and rejects another employer's gig. B3 must still recheck ownership and state inside
each transaction. `db()` is privileged and server-only: use explicit selects and owner
filters, never return raw joined rows or pass browser objects directly into persistence.

## Ownership and handoff

Branch all five members from the same baseline commit: `feat/student`, `feat/employer`,
`feat/core`, `feat/skills`, `feat/workflow`. Only B1 changes dependency/config/contract files.
See [HANDOFF.md](HANDOFF.md) for concrete integration requests and remaining gates.

Checks: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.
Playwright is installed for B3's integrated browser tests; the baseline has no completed product UI.
Builds require no Supabase secrets. Real HTTP/database and browser journey tests do.

# My ChatGPT assignment • B3-Workflow

I am responsible for B3-Workflow in a five-person hackathon team. Help me implement only my part of the existing shared Next.js project. Follow the agreement below. Inspect available repo files first. If you only have this brief, give me the exact file paths and complete code in small steps, listing any dependencies I must get from teammates. If you have repo access, implement in my owned paths and run available checks. Do not start another repo, generate the other roles, change shared keys, create duplicate services, install packages unilaterally or put secrets in chat. Use temporary mocks only in local tests. If a dependency is missing, give me a concrete message to its owner and continue independent work. Explain the choices so I can discuss them with judges. End with changed files, tests actually run, remaining blockers and the next integration handoff.

## My assignment

Own src/server/workflow/**, supabase/migrations/003_workflow.sql, all applications routes and gigs/[id]/applicants under src/app/api/v1, tests/workflow/**, scripts/check.mjs after agreement with B1, and deployment coordination. Start with state machine tests and the anonymous Entry mapper while B1 and B2 build tables. Write migrations against their agreed names. Use stored roles, profile, gig amount and proof. Only the authenticated employer owning the gig can read applicants or decide. The selected student alone can submit. Return only the allowed fields. Do not expose nested database joins.

Implement transactions, unique constraints, idempotent approval and invalid-state errors. Test simultaneous hire attempts, concurrent approvals, wrong employer, duplicate apply, premature pay and rejected identity leakage. Review the shared HTTP script with both backend teammates. Add two-context browser coverage with F1 and F2. Coordinate test users with B1, verify mock mode is off on deployment, run build and real tests, then prepare a clean demo account set. Do not deploy publicly or change remote data without the team's authorization. Do not write payment gateway code.

---

# st. Gigs • FirstEarn | Team agreement v1

Give each person the matching brief in briefs/. Each brief contains this agreement, that person's prompt and the same typed API. Give the team the whole kit once for runnable files. Do not paste five different prompts into one coding chat.

## Product and boundaries

A beginner takes a reusable skill check, finds a ₹500 gig, applies without a resume, gets evaluated anonymously and tracks work through a simulated payment. A client sees relevant evidence before identity. Use a mobile landing-page fix as the first demo. Three quiz questions are a prototype signal only. Do not advertise them as professional certification. No real money, escrow, identity checks, real customer data or paid integrations. Defer file uploads, squad hiring, chat, reviews and extensive courses. Seed employer accounts for the demo. Never imply a seeded account went through real verification.

## One repository and one deployment

Browser → shared TypeScript client → Next.js App Router handlers under /api/v1 → server modules → Supabase Auth and Postgres. B2 alone may call Gemini server-side for optional coaching. No Python service, separate backend deployment or direct table calls from UI. Use TypeScript, npm, Tailwind and shared shadcn/ui components. Supabase JS for data access, Zod for server input validation, Playwright for browser testing, Vercel for the app. Node 24 for local kit scripts. Reuse existing compatible dependencies and pin the actual installed versions in one lockfile.

| Person | Owns | Branch |
|---|---|---|
| F1 | Student, shared layout, login and UI kit | feat/student |
| F2 | Employer, anonymous review and approval UI | feat/employer |
| B1 | Identity, accounts, gig catalog, repository setup and DB coordination | feat/core |
| B2 | Skill checks, proof, matching and optional coaching | feat/skills |
| B3 | Applications, blind review data, selection, submission, receipts, integration tests and deployment | feat/workflow |

Choose a confident database developer for B1. B3 needs transaction experience. B2 can start with plain TypeScript and no API key. F1 and F2 can exchange shared design duties if they agree before coding.

## Start together

1. B1 initializes or inspects ONE Next.js repo with src/app, TypeScript, @/* pointing to src/*, Tailwind and npm. Agree on dependencies with F1. Only B1 changes package files, lockfile, tsconfig, env template and shared client. Install the union of requested packages once. Copy the kit's src/lib/gigs.ts and scripts/ to matching paths without overwriting unrelated work. Commit a common baseline. F1 owns src/app/layout.tsx, globals.css and page.tsx after baseline. No global auth redirect in middleware during mock mode.
2. B1 adds src/lib/api.ts with the adapter below. Everyone imports api from @/lib/api, types and ApiError from @/lib/gigs. F1 supplies shared UI examples and route links. B1 supplies server helper signatures below immediately. All five branch from the same commit. Commit small changes and integrate in stages.
3. For local mock mode, run node scripts/mock.mjs in one terminal and run the frontend at http://127.0.0.1:3000 in another using npm run dev -- --hostname 127.0.0.1. Set NEXT_PUBLIC_GIGS_MOCK=1 in .env.local before starting Next. Use the identical hostname for cookies. Call the adapter only from client components. The local mock stores all users in one process, resets on restart, and starts with zero gigs. Sign in in separate browser profiles. Never enter real passwords in mock mode.
4. For real mode unset NEXT_PUBLIC_GIGS_MOCK and restart or rebuild. Run the same journey with isolated Supabase demo accounts. Do not deploy the mock or switch to fake successes if a real API fails.

~~~ts
// src/lib/api.ts
import { makeApi } from "./gigs"
export const api = makeApi(process.env.NEXT_PUBLIC_GIGS_MOCK === "1"
  ? "http://127.0.0.1:4310/api/v1" : "/api/v1")
~~~

## Shared rules

- Read src/lib/gigs.ts for all request keys and response types. All URLs below are relative to /api/v1. Brackets indicate path parameters. GET takes no body. POST takes the object shown by the client, including {} for actions. IDs are opaque strings. All money is positive integer rupees, never paise or floats. Use UTC ISO timestamps. Lowercase enums. Null is explicit. Return arrays directly inside data, including empty arrays.
- Success HTTP 200 JSON {"data":...}. Failures always JSON {"error":{"code":"BAD_STAGE","message":"Submit work before approval."}}. 400 INVALID, 401 AUTH, 403 FORBIDDEN, 404 NOT_FOUND, 409 DUPLICATE / INELIGIBLE / BAD_STAGE, 500 INTERNAL. Do not redirect API calls to HTML. No caching private responses. UI catches ApiError and network errors, disables duplicate actions and refreshes after mutations. Refresh on window focus plus visible Refresh button on both dashboards. Keep the last valid view on transient errors.
- Login with email/password via Supabase Auth and server cookies. POST /login is public. Every other call checks the session server-side. Use same-origin POSTs in real mode, validate Origin, and never trust role, student ID, score or payment supplied by a browser. B1 owns server-only Supabase session handling and privileged DB access. Deny browser table/RPC access via grants and RLS. Restrict privileged RPCs to the server role. Explicitly verify owners in every handler and critical transaction. No secret in NEXT_PUBLIC variables. Never send a student's identity to the model.
- Server environment held by B1 and deployment operator B3: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, optional GEMINI_API_KEY and GEMINI_MODEL. Supply placeholder .env.example. Keep .env.local out of Git. F1 and F2 only need the mock switch locally.
- B1 exports from src/server/core/http.ts: actor(role?:Role):Promise<Me> throws 401/403, db() returns server-only privileged Supabase client, ok<T>(data:T):Response, fail(status:number,code:string,message:string):never throws a typed exception, route(fn:()=>Promise<Response>):Promise<Response> catches and maps errors. Wrap each route handler in route. B1 enforces shared origin checks there via request headers. B1 publishes src/server/core/catalog.ts with listGigs(user:Me):Promise<Gig[]> and getGig(id:string):Promise<Gig>. No module imports another member's route handler. B3 uses stored proof directly inside transactions.
- No silent contract changes. For missing fields, give B1 the use case, example response and affected pages. B1 updates shared types, mock, check script and briefs as one change. All members pull before proceeding. Do not use independent frontend enums or guess API routes.

## Route ownership and page wiring

| Owner | Method and path | Caller and result |
|---|---|---|
| B1 | POST /login, POST /logout, GET /me | F1 /login, both shells. Me or logout acknowledgement |
| B1 | POST /profile | F1 /student/profile saves declared skills only |
| B1 | GET /gigs | Both dashboards. All gigs for students including past ones for history, own only for employer |
| B1 | POST /gigs | F2 /employer/new creates open Gig |
| B2 | GET /questions, POST /assess, GET /proof | F1 /student/skills. Questions, latest Proof or null before assessment |
| B2 | GET /matches | F1 /student joins Match to Gig by gigId |
| B3 | POST /applications, GET /applications | F1 /student/gigs/[id] applies, /student/applications lists own entries |
| B3 | GET /gigs/[id]/applicants | F2 /employer/gigs/[id] lists only owner's candidates |
| B3 | POST /applications/[id]/hire or /reject | F2 selects or rejects one application by entry ID |
| B3 | POST /applications/[id]/submit | F1 hired student submits HTTPS work link |
| B3 | POST /applications/[id]/approve | F2 owner approves. F1 sees receipt on refresh |

Use /student and /employer as dashboards. Look up gig details from gigs() by id. Join application history by gigId. No dedicated details, balance or AI endpoints. Compute simulated earnings from distinct receipt IDs on mine(). Show apply only when eligible, open and no existing entry. Never send arbitrary client fields through to persistence.

## Database plan and integration boundaries

One migration per owner in supabase/migrations. Use UUID primary keys, created_at timestamptz defaults, references, constraints and indexes on foreign keys. Keep DB columns snake_case and map to exact client fields at API boundary. B1 applies the migrations in order to shared test DB. No dashboard-only schema changes.

1. B1 001_core.sql • profiles(id references auth.users, name, role, skills text[] default '{}', first_eligible boolean default true for students and false for employers). gigs(id, employer_id → profiles, title, description, amount_inr int >0, skills text[], first_only boolean, status open/assigned/completed default open). company comes from employer profile name. Distinct nonempty required skills. B1 creates listings and reads statuses. B3 alone changes gig status and clears first_eligible after a payment.
2. B2 002_proof.sql • proofs(student_id primary key → profiles, passed text[], gaps text[], feedback text, updated_at). Replace latest result on retry. Questions and grading key live on server. Missing proof means no passed skills. Snapshot passed skills to each application at apply time.
3. B3 003_workflow.sql • applications(id, gig_id → gigs, student_id → profiles, alias, stage, proof text[], work_url nullable). Unique (gig_id,student_id) and (gig_id,alias). Partial unique index on gig_id for stages hired/submitted/paid. receipts(id, application_id unique → applications, amount_inr, paid_at). All receipts simulated. Use server-only transactional functions for applying, hiring, rejecting, submitting and approving. Lock relevant rows in consistent order, check role/ownership and current state before writes. Keep balances derived from receipts.

### Rules that affect multiple people

- Demo skills are html, css, javascript. B2 asks the same three sample questions as the mock, grades zero-based option indexes on server and stores per-skill passes. This is a demo quiz. Use a practical task later. Round 100 × count of passed required skills / required count. No random scores. An open gig is eligible when every required skill passed and firstOnly implies firstEligible. Declared skills help filter discovery only. Existing application blocks a second application even after rejection. Recheck eligibility server-side on apply. If firstOnly, recheck firstEligible at hire. Here firstOnly means zero completed paid gigs at selection time. It does not cap simultaneous hires.
- Applied → rejected or hired → submitted → paid. On hire, atomically mark gig assigned and reject other applied entries. Submitted leaves gig assigned. Approval marks gig completed, entry paid, clears firstEligible and creates one simulated receipt using the stored amount. Retried approval returns the same receipt. No payment on hiring. Reject all other invalid transitions with 409.
- Before hiring and for rejected entries, return studentName null, no email, IDs identifying students, links, raw answers or identifying free text. Use a per-gig alias and proof snapshot. Entry.id is the application UUID. After hire show the selected name only to the parties. Student submits a valid HTTPS URL only after hire. Never fetch submitted URLs on the server. Employer opens link manually with safe external-link attributes.

## Integration gates

1. Post one gig and display it in a different student session. Confirm a second employer cannot see it in their list.
2. Student misses CSS, sees 50%, retries and qualifies. Apply and verify employer receives only anonymous fields. Repeated application returns 409.
3. Two applicants compete. Select one, reject the other automatically. Submit, approve twice, reload both pages and verify exactly one ₹500 receipt. Try an unauthorized hire, early approval and wrong student submission. Check zero-gig, empty history, unavailable AI, invalid form, expired session and slow network states.
4. Run npm run build, project lint, the API smoke test and a two-context browser demo on the integrated branch. B3 tests concurrent hires and approvals separately against real Postgres. Keep the last known working deployment until the next build passes. Polish only after this journey works.

## Scripted check and demo

Start node scripts/mock.mjs and run node scripts/check.mjs from the kit root using Node 24. Restart the mock after testing for a clean demo. Mock emails student@demo.test, peer@demo.test, employer@demo.test and other@demo.test all use password demo. For the real smoke test set TEST_API to the full isolated test base ending /api/v1, STUDENT_EMAIL, PEER_EMAIL, EMPLOYER_EMAIL, OTHER_EMAIL and TEST_PASSWORD for four fresh test users. Never point this write test at production. The script creates rows, requires fresh first-time students, and does not clean up. It checks HTTP behavior, not browser rendering, concurrency or database policies.

Demo script • Campus Club posts “Fix a mobile landing page” for ₹500, firstOnly true, skills html and css. Riya takes the check, practices CSS, passes and applies. Show the employer Candidate 1. Hire, submit https://example.org/work as a placeholder, approve and show the student receipt. Explain why the employer sees evidence before identity. The quiz, demo company and payment are illustrative.


## Frozen shared file • src/lib/gigs.ts

B1 copies this once from the team kit. Everyone else imports it. Use the team's latest committed contract if an agreed update supersedes this snapshot.

```ts
// FirstEarn v1. Browser-safe. B1 maintains this file after team approval.
export type Role = "student" | "employer"
export type Skill = "html" | "css" | "javascript"
export type Me = { id:string; name:string; role:Role; skills:Skill[]; firstEligible:boolean }
export type NewGig = { title:string; description:string; amountInr:number; skills:Skill[]; firstOnly:boolean }
export type Gig = NewGig & { id:string; company:string; status:"open"|"assigned"|"completed" }
export type Question = { id:string; skill:Skill; prompt:string; options:string[] }
export type Proof = { passed:Skill[]; gaps:Skill[]; feedback:string }
export type Match = { gigId:string; percent:number; missing:Skill[]; eligible:boolean; reason:string }
export type Stage = "applied"|"rejected"|"hired"|"submitted"|"paid"
export type Receipt = { id:string; amountInr:number; simulated:true; paidAt:string }
export type Entry = {
 id:string; gigId:string; alias:string; stage:Stage; proof:Skill[];
 studentName:string|null; workUrl:string|null; receipt:Receipt|null
}
export type Failure = {error:{code:string; message:string}}
export class ApiError extends Error {
 status:number
 code:string
 constructor(status:number,code:string,message:string){
  super(message); this.status=status; this.code=code
 }
}
export function makeApi(base="/api/v1"){
 async function call<T>(path:string,body?:unknown):Promise<T>{
  const r=await fetch(base+path,{method:body===undefined?"GET":"POST",credentials:"include",
   cache:"no-store",...(body===undefined?{}:{headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})})
  const j=await r.json()
  if(!r.ok) throw new ApiError(r.status,j.error.code,j.error.message)
  return j.data as T
 }
 const key=encodeURIComponent
 return {
  login:(email:string,password:string)=>call<Me>("/login",{email,password}),
  logout:()=>call<{ok:true}>("/logout",{}),
  me:()=>call<Me>("/me"),
  profile:(skills:Skill[])=>call<Me>("/profile",{skills}),
  gigs:()=>call<Gig[]>("/gigs"),
  postGig:(input:NewGig)=>call<Gig>("/gigs",input),
  questions:()=>call<Question[]>("/questions"),
  assess:(answers:Record<string,number>)=>call<Proof>("/assess",{answers}),
  proof:()=>call<Proof|null>("/proof"),
  matches:()=>call<Match[]>("/matches"),
  apply:(gigId:string)=>call<Entry>("/applications",{gigId}),
  mine:()=>call<Entry[]>("/applications"),
  applicants:(gigId:string)=>call<Entry[]>("/gigs/"+key(gigId)+"/applicants"),
  hire:(id:string)=>call<Entry>("/applications/"+key(id)+"/hire",{}),
  reject:(id:string)=>call<Entry>("/applications/"+key(id)+"/reject",{}),
  submit:(id:string,workUrl:string)=>call<Entry>("/applications/"+key(id)+"/submit",{workUrl}),
  approve:(id:string)=>call<Entry>("/applications/"+key(id)+"/approve",{})
 }
}
export const api=makeApi()

```

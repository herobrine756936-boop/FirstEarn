# FirstEarn mock demo for F1 and F2

Use Node 24, run `npm ci` once and put `NEXT_PUBLIC_GIGS_MOCK=1` in the project root .env.local before starting Next. In separate terminals run `npm run mock` and `npm run dev -- --hostname 127.0.0.1`. Open http://127.0.0.1:3000 in separate browser profiles for each role. Use port 3000 and the same hostname for cookies.

Use student@demo.test (Riya), peer@demo.test (Dev), employer@demo.test (Campus Club) or other@demo.test (Design Club). All passwords are `demo`. One mock process serves everyone on the same machine. It starts empty and loses data on restart. Run `node scripts/test-mock.mjs` with port 4310 free before starting the demo. It starts and stops its own test server.

## Client contract

In client components use `import { api } from "@/lib/api"`. Import types and ApiError from `@/lib/gigs`. Each call returns a Promise of the listed type, already unwrapped. See [shared types](src/lib/gigs.ts) for all fields.

| Call | HTTP under /api/v1 | Body | Result |
|---|---|---|---|
| api.login(email,password) | POST /login | {email,password} | Me |
| api.me() | GET /me | none | Me |
| api.logout() | POST /logout | {} | {ok:true} |
| api.profile(skills) | POST /profile | {skills} | Me |
| api.postGig(input) | POST /gigs | NewGig | Gig |
| api.gigs() | GET /gigs | none | Gig[] |
| api.questions() | GET /questions | none | Question[] |
| api.assess(answers) | POST /assess | {answers} | Proof |
| api.proof() | GET /proof | none | Proof or null |
| api.matches() | GET /matches | none | Match[] |
| api.apply(gigId) | POST /applications | {gigId} | Entry |
| api.applications() or api.mine() | GET /applications | none | Entry[] |
| api.applicants(gigId) | GET /gigs/[gigId]/applicants | none | Entry[] |
| api.hire(id) | POST /applications/[id]/hire | {} | Entry |
| api.reject(id) | POST /applications/[id]/reject | {} | Entry |
| api.submit(id,workUrl) | POST /applications/[id]/submit | {workUrl} | Entry |
| api.approve(id) | POST /applications/[id]/approve | {} | Entry |

IDs and workUrl are strings. Use Entry.id for decisions, submission and approval. Entry contains id, gigId, alias, stage, proof (Skill[] snapshot), studentName (string or null), workUrl (string or null) and receipt (null or {id,amountInr,simulated:true,paidAt}). Amounts are integer rupees and paidAt is UTC ISO. Stages are applied, rejected, hired, submitted and paid.

## Demo order

1. **Employer** Sign in and call `api.postGig({title:"Fix a mobile landing page",description:"Fix the signup button at 360px",amountInr:500,skills:["html","css"],firstOnly:true})`. Save the returned Gig.id.
2. **Student** Sign in, read questions and submit zero-based choices as `api.assess({q1:0,q2:0,q3:0})`. Show Proof.passed, gaps and feedback. Join matches to gigs by gigId. Show percent, missing, eligible and reason. Expect 50%. Retry with `{q1:0,q2:1,q3:0}` for 100%. Apply only if eligible, open and no previous entry for that gig, even a rejection. Optionally repeat with peer.
3. **Employer** Refresh applicants. Show alias and proof only. Reject an applied entry or hire one. Hiring reveals only the selected name, assigns the gig and rejects other applicants. Rejected entries stay anonymous.
4. **Student** Refresh applications. Submit `https://example.org/work` only for a hired entry. The gig remains assigned.
5. **Employer** Refresh applicants, review workUrl and approve a submitted entry. The gig becomes completed. Approval retries return the same simulated receipt.
6. **Student** Refresh applications, me and matches. Sum amountInr once per distinct non-null receipt.id. Expect ₹500 and firstEligible false. First-only gigs are now ineligible.

Refresh on focus and after mutations. Handle ApiError.status and code (400 INVALID, 401 AUTH, 403 FORBIDDEN, 404 NOT_FOUND, 409 DUPLICATE/INELIGIBLE/BAD_STAGE). No live updates, real payment or persistent B3 backend.

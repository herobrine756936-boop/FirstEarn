# B3 application checks

Run `node --test src/server/skills/rules.test.mjs` with Node 24.

In the apply transaction, verify the student and open gig, then read proofs by student_id.
Treat an absent row as an empty passed array. Require gigs.skills <@ proofs.passed
and (NOT gigs.first_only OR profiles.first_eligible). Copy the same passed array
to applications.proof. Never recompute that snapshot on retry. Enforce unique
(gig_id, student_id) even after rejection. Recheck first_eligible at first-only hire.

The percentage is rounded required-skill coverage. It does not override status or payment restrictions.
Test a CSS miss on an HTML + CSS gig (50%), a passing retry (100%), then a failing retry
after application. The original anonymous application must retain both skills.

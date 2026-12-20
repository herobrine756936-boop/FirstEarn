# FirstEarn demo
Use Node 24 with npm ci, then run node scripts/demo.mjs --build and node scripts/demo.mjs. Open http://127.0.0.1:3100. For container hosting use Dockerfile.demo and a single instance. Keep port 4311 private. Use separate browser profiles for Start Earning and Hire Talent. The demo fills in the passwords. Demo accounts are shared and all uploads and simulated receipts reset on restart. Use sample files only.

# FirstEarn hybrid demo

Use Node 24. Run npm ci, then set NEXT_PUBLIC_GIGS_MOCK=1 in .env.local before starting Next or building.
Run npm run mock and npm run dev -- --hostname 127.0.0.1 in separate terminals.
Open http://127.0.0.1:3000 in two separate browser profiles. Use Hire Talent for Campus Club and Start Earning for Riya. Demo password is demo. Refresh after switching windows.

1. Post a ₹500 Open Challenge with a future closing time. Students submit text or an image without a quiz. The employer can select a single winner under Review. This closes entries immediately, even before the deadline. After the deadline only review is available.
2. Post a Direct Gig requiring HTML. Leave first-earners-only off if Riya already won. Pass the skill check, send an approach, delivery days and optional past-work image. Hire, submit an HTTPS link, approve and check Earnings.
3. For competing entries use Dev in a third browser profile. Only one student gets paid per gig. Keep text and images free of identifying details. Identity fields are hidden before selection, but content is not automatically redacted.

This is an in-memory simulation. Restarting the mock clears everything. Image previews are compressed. No actual payments or future job offers. Older documents describe the original direct-only workflow.
Run node scripts/test-mock.mjs with port 4310 free for a fresh automated demo.

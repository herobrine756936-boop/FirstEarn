# FirstEarn
Use Node 24. Run npm ci, npm run build and npm start. Visit http://127.0.0.1:3200/dashboard. For development run npm run dev instead. The active app uses scripts/server.mjs on loopback port 4312. The older mock scripts are isolated fixtures.

Create separate employer and student accounts in different browser profiles. Publish a gig as the employer. As a student, refresh Explore Gigs, choose Apply now, enter a short approach and delivery time, and optionally add a sample. Employers review anonymous entries and select a student. Hired students deliver in Applications. Approval records simulated earnings. For an open challenge, submit completed work and select a winner directly.

SQLite stores user accounts, sessions, work, and receipts in ~/.firstearn/firstearn.sqlite by default. Override FIRSTEARN_DATA to use another persistent directory. Run one instance. For containers mount a writable persistent volume at /data. Keep the database private, including its WAL and SHM files. Stop the app before copying the data directory for backup. Accounts have no email verification or password reset. Payments are simulated.

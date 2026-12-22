# Kapten Print (Phase 1)
1. Create a free Supabase project. Run `supabase/schema.sql` in the SQL Editor.
2. Edit your GCash number: Table Editor > shops. For the QR, put a public image link in `gcash_qr_url`.
3. Local test: copy `.env.example` to `.env.local`, fill it in, then `npm install && npm run dev`.
4. Open http://localhost:3000/p/kapten-print
5. Vercel: push to GitHub, import the repo, add the same env variables, deploy.

Not yet built: admin, file auto-delete (Phase 2), print agent (Phase 3), QR sign and reports (Phase 4).
Do not open to real customers until auto-delete exists.

## Phase 2
1. Run `supabase/phase2.sql` in the SQL Editor.
2. Set `ADMIN_PASSWORD` (long), `ADMIN_MPIN`, `CRON_SECRET` in Vercel and `.env.local`.
3. Go to /admin. Upload your GCash QR in Settings.

Files are deleted 24h after Ready or Rejected, whenever the dashboard is open, plus a daily backup run.
Not covered: pending jobs never acted on, and uploads never submitted. Clear those in Supabase Storage.
Until Phase 3, print by hand with "View file", then press "Mark Ready".

## Phase 3
Run `supabase/phase3.sql`, redeploy, then follow `agent/README.md`.

## Full setup order
1. Supabase: run `schema.sql`, `phase2.sql`, `phase3.sql` in that order.
2. Vercel: import the repo, add every variable in `.env.example`, deploy.
3. Shop: log in at /admin, open Settings, set name, GCash number, QR and prices.
4. Shop PC: follow `agent/README.md` (dry run first).
5. /admin/sign: open it on your final domain, download, print on A4. Scan it with a phone before posting.

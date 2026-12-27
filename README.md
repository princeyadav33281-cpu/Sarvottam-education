# Sarvottam Education Platform

## Run locally (Node 22)
    npm install
    cp .env.example .env    # add your Supabase URL and anon key
    npm run dev

## Supabase
Fresh project: run `supabase/setup_all.sql` once and skip the separate SQL files (steps 2 and the "Then run" lines). Hindi guide: SETUP_HINDI.md.
1. Create a new project.
2. Run `supabase/migrations/001_foundation.sql` in the SQL Editor.
3. Then run `supabase/migrations/002_auth_roles.sql` once.
- Then run `supabase/migrations/003_school.sql` once (school module).
- Then run `supabase/migrations/004_exams.sql` once (competitive exams).
- Then run `supabase/migrations/005_lms.sql` once (LMS).
- Then run `supabase/migrations/006_tests.sql` once (examinations).
- Then run `supabase/migrations/007_library.sql` once (digital library; creates the private `library` bucket).
- Then run `supabase/migrations/008_institute.sql` once (institute management).
- Then run `supabase/migrations/009_admin.sql` once (admin panels).
4. Authentication settings: allow sign-ups, keep email confirmation on, set minimum password length to 8.
5. Authentication > URL Configuration: set the Site URL to your app URL. Add that URL, the same URL with `?reset=1`, and the local equivalents (`http://localhost:5173/`) to Redirect URLs.
6. Set up custom SMTP before real users (the built-in email service is heavily limited).
7. Register your own account, then run once in the SQL Editor:
   `update public.profiles set role='super_admin', approved=true where email='you@example.com';`
8. The Super Admin makes other admins from Manage users. New accounts wait for approval.

Only use the anon/publishable key. Never put the service_role or secret key in this app.

## Deploy
1. Create a NEW repository and push this folder to `main`.
2. Settings > Pages > Source: GitHub Actions.
3. Settings > Secrets and variables > Actions > Variables: add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Run the workflow from the Actions tab.

## Structure
`src/pages` screens, `src/components` shared UI, `src/context` auth, `src/lib` Supabase, `public` manifest, icons, service worker.
Routes use `#/` so refreshing works on GitHub Pages.

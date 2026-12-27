# Project status

## Prompt 01: foundation (done, unverified)
React + Vite, hash routing, Supabase client, PWA manifest and service worker, GitHub Pages workflow, README.

## Prompt 02: authentication and roles (code written, unverified)
- Login, registration, password reset
- Student, teacher and parent profiles; parent-student linking
- Admin and Super Admin roles, role-based dashboard, protected routes
- Admin approval of new accounts; admins created only by the Super Admin
- RLS and checked database functions in `supabase/migrations/002_auth_roles.sql`

## Prompt 03: school education, Classes 1 to 12 (code written, unverified)
- Boards (Bihar Board, CBSE, NCERT), streams and 48 classes seeded by `supabase/migrations/003_school.sql`
- Admin add, edit, delete: classes, subjects, chapters, topics, lessons, batches, members, timetable, homework
- Teachers manage topics, lessons and homework for assigned subjects
- Timetable, homework, lessons and topic progress screens, with RLS
- Subjects, chapters and lesson content are NOT preloaded; enter them in Manage school
- Limits: dropdowns list 1000 items, no timetable clash check, no homework submission
- Test: students see only their batches; teachers cannot edit unassigned subjects; progress is private

## Prompt 04: competitive exams (code written, unverified)
- 10 exam names seeded; admin adds more in Manage content
- Syllabus, patterns, subjects, topics, courses, PYQs, plans, notes
- Quizzes and mock test categories, scored in the database so answers are hidden until submit
- NOT preloaded: syllabus, patterns, PYQs, notes, questions (use official sources; publish only material you may share)
- Not built: file uploads (links only), test timer, negative marking in scores, saved attempts
- Test: a student cannot read `quiz_questions` directly

## Prompt 05: LMS (code written, unverified)
- Free self-enrollment; paid courses enrolled by an admin after offline payment
- Chapter playlists, video lessons, bookmarks, watch history, completion, teacher assignment
- Live class links, with calendar file reminders (30 minutes before)
- YouTube resumes and auto-completes; other providers use "Mark completed"
- Not built: online payment, push reminders, video upload, parent/teacher progress screens
- Unlisted YouTube links can be shared by enrolled users: not secure for paid videos
- Test: an unenrolled student cannot read lessons or meeting links, or enroll in a paid course

## Prompt 06: examination system (code written, unverified)
- Question bank (MCQ, multiple correct, true/false, written), CSV/.xlsx import, random question picker
- Daily, chapter, weekly, monthly and mock tests; timer, palette, review marks, auto-submit
- Database scoring, negative marking, teacher/admin evaluation, explanations, ranks, subject analytics
- Answer keys: daily practice shows on submit; other tests only after `results_at`, which must be at or after `closes_at`
- One attempt per test; multiple-correct has no partial marks; an expired attempt is graded when next accessed
- Any approved student can take any published test (not limited by course or batch)
- Do not edit a test after students start it, or reuse its questions in daily practice before results
- Test: a student cannot select `questions`, `attempts` or `answer_marks`; late saves are rejected

## Prompt 07: digital library (code written, unverified)
- 11 categories, search, class and category filters, bookmarks
- Private storage bucket, 60 second download links, optional course-only access
- Admin uploads publish at once; teacher uploads wait for admin approval
- PDF only, 50 MB per file (your Supabase plan limits also apply); no materials preloaded
- Downloaded files can be shared by users; there is no copy protection
- NCERT and board material: link to the official site unless you have permission to host copies
- Test: a student not enrolled in a course cannot see or download its files; anonymous access fails

## Prompt 08: institute management (code written, unverified)
- Public admission form, student records, attendance, fee dues
- Payments recorded as pending, then verified by an admin (checked by hand, no gateway); receipt issued on verification
- ID cards, admit cards, certificates (bulk per batch), QR verification, revoke, print or save as PDF
- Assignment submissions and marks, doubts, announcements on every dashboard
- Not built: student photos, converting an application into an account, SMS or email notices
- Admission form has no CAPTCHA or rate limit: add one before publicising it
- Lists load at most 500 records, including bulk printing
- Test: students cannot create payments or documents; parents see only linked children

## Prompt 09: Super Admin and Admin panels (code written, unverified)
- Admin panel with analytics bars, notifications, moderation, reports
- Super Admin switches what Admins may CHANGE, by area (they can still view and export)
- App settings: site notice, open or close admissions; audit log from this migration onward
- User search, role filter and paging; reports with search, filters, paging, CSV and Excel (up to 20,000 rows); PDF prints the visible page
- Notifications are in-app only; the Manage content lists have paging but no search yet
- Test: a restricted Admin is refused; a student cannot call admin_stats or read audit_logs

## Not verified
- `npm install` / `npm run build` not run successfully
- SQL not run on a real database; RLS not tested
- Email links, deployment and offline mode not tested

## Test before real use
- A new account cannot see data until approved
- A student cannot change their own role or read another student
- A parent sees only linked children
- An admin cannot change roles or suspend another admin

## Not built
Attendance, fees, results, notices, unlinking parents, user search (list stops at 500), automated tests.

## Prompt 10: audit and packaging
- Fixed: URLs with auth codes no longer cached; offline fallback page; crash screen; expired-link page; verification page no longer hangs; touch target sizes
- Added: `supabase/setup_all.sql`, `SETUP_HINDI.md`, `FEATURE_REPORT.md`
- The "Not verified" list below and in FEATURE_REPORT.md still applies

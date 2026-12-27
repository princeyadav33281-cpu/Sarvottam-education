# Feature report

"Implemented" means the code is written. **Nothing has been run against a real Supabase project or a browser.**

## Implemented
Accounts and roles; school module (Classes 1 to 12); competitive exams; LMS; examinations; digital library; admission, attendance, fees, documents, assignments, doubts, announcements; admin panels, permissions, audit log, reports and exports; PWA; GitHub Pages workflow.

## Checked in the final audit
- All local imports resolve (bundled with external packages left out)
- Every table and function name used by the app exists in the SQL (name check only)

## Not verified
`npm install`, production build, SQL execution, RLS behaviour, buttons and forms, mobile layout, PWA install, offline mode, deployment.

## Pending
- Online payment gateway; SMS, email and push notices
- Student photos; turning an admission application into an account; unlinking parents
- Homework file uploads; video hosting with viewer restrictions; test limits by batch or course
- Search in content management lists; CAPTCHA on admission form
- Automated tests and a dependency lock file
- Exam syllabus, PYQs, lessons and library files (your content)

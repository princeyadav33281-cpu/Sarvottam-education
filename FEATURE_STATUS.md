# Feature status

"Code complete" means written and reviewed, **not tested with a real database**.

| # | Module | Status |
|---|---|---|
| 1 | Foundation and PWA | Code complete; service worker tested with a stand-in page |
| 2 | Login and roles (Student, Teacher, Parent, Admin, Super Admin) | Code complete |
| 3 | School, Classes 1-12 | Code complete |
| 4 | Competitive exams | Code complete |
| 5 | Courses, video lessons, live class links | Code complete |
| 6 | Tests and evaluation | Code complete |
| 7 | Digital library | Code complete |
| 8 | Admission, attendance, fees, documents, doubts | Code complete |
| 9 | Admin and Super Admin panels, reports | Code complete |
| 10 | Audit and packaging | Done, except build and database tests |

## Pending
- Online payment gateway; SMS, email and push notices
- Parent view of a child's test results and course progress
- Student photos; admission application to account; unlinking parents
- Homework file upload; protected video hosting
- Limiting tests by batch or course; partial marks for multiple-correct
- Search in Manage content; CAPTCHA/rate limit on admission form
- Automated tests; package-lock.json
- Your content: syllabus, previous papers, lessons, library files

## Know before use
- Any approved student can take any published test.
- Practice quizzes under Competitive exams return the answers on any submit, even a blank one.

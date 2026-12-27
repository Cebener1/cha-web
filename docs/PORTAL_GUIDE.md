# School Portal Guide

The Creative Hands Academy **School Portal** lives at `/portal` and shares the Supabase project (`lwoibrgpzkxqcdadhinw`) with the public website and the Admin CMS (`/admin`).

- Students, parents, teachers, registrars, accountants, librarians, school administrators and super administrators sign in at **`/portal/login`**.
- Website roles (`super_admin`, `website_admin`, `content_editor`) continue to use **`/admin/login`** for the public website CMS. A Super Administrator can use both areas.
- The portal contains demo data seeded with `scripts/seed-demo.mjs` for demonstration (KOK-style records adapted for CHA); real school records should replace the demo data before live use. Demo credentials are in `DEMO_ACCOUNTS.txt` (git-ignored; the shared password is listed there, never commit it).
- The portal is split into two school sections — **Nursery & Primary** (`nursery_primary`) and **High/Secondary School** (`high_school`) — see below; whole-school staff and family accounts are `all`.
- **Branding:** the portal login page, mobile top bar, mobile drawer and desktop sidebar show the school's transparent logo (`site_settings.logo_url`, default `/assets/cha/logo.png`) with no white background box, falling back to `/assets/cha/logo.png` if settings are unavailable.

> KOK-style feature set adapted for CHA as a **single-school** portal: the multi-school platform-owner layer, subscriptions, platform invoices and platform settings from the reference were deliberately left out. "Kingdom Builders" was adapted as CHA's **Character Builders** programme. No files outside this repository were used or modified in the reference project.

---

## 1. Roles

| Role | Purpose |
| --- | --- |
| `super_admin` | Existing CMS Super Administrator. Full access to the CMS and every portal area, including **Owner console**, **Payment settings**, **Team & accounts**, **Academic settings** |
| `school_admin` | Runs the school portal: everything except **Payment settings** (Paystack keys are Super Admin only) |
| `registrar` | Admissions, student records, results, progress, announcements, contact messages, fee categories (view), fee analytics |
| `accountant` | Fees & payments, fee categories, fee analytics, students (view), announcements |
| `teacher` | Students (view), results, attendance, timetable, learning materials, assignments, quizzes, CBT, reading club, progress, achievements, competitions, Character Builders, announcements |
| `librarian` | Library catalogue/loans and reading club, announcements |
| `parent` | Family view for linked children: results, attendance, timetable, fees, learning materials, assignments, quizzes, CBT, library, reading club, progress, achievements, competitions, Character Builders, study coach |
| `student` | Same family pages for their own record, plus the ability to submit assignments, quizzes, CBT attempts, reading responses and Character Builders reflections, request library loans/rewards, and use the study coach |

### Feature access matrix

| Feature (route) | super_admin | school_admin | registrar | accountant | teacher | librarian | parent / student |
| --- | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| Dashboard (`/portal`) | yes | yes | yes | yes | yes | yes | yes |
| Announcements | yes | yes | yes | yes | yes | yes | view |
| Students | yes | yes | yes | yes | yes | - | - |
| Admissions | yes | yes | yes | - | - | - | - |
| Results | yes | yes | yes | - | yes | - | own, published |
| Attendance | yes | yes | - | - | yes | - | own |
| Timetable | yes | yes | - | - | yes | - | own class |
| Academic settings | yes | yes | - | - | - | - | - |
| Learning materials | yes | yes | - | - | yes | - | own class, published |
| Assignments | yes | yes | - | - | yes | - | own class, published |
| Weekly quizzes | yes | yes | - | - | yes | - | own class, published |
| CBT tests | yes | yes | - | - | yes | - | own class, published |
| Library | yes | yes | - | - | yes (view) | yes | own loans + catalogue |
| Reading club | yes | yes | - | - | yes | yes | own class, published |
| Progress | yes | yes | yes | - | yes | - | own |
| Achievements | yes | yes | - | - | yes | - | own balance/badges + rewards shop |
| Competitions | yes | yes | - | - | yes | - | view |
| Character Builders | yes | yes | - | - | yes | - | view (students submit reflections) |
| Study coach | yes | yes | - | - | - | - | yes |
| Fees & payments | yes | yes | - | yes | - | - | own |
| Fee categories | yes | yes | view | yes | - | - | - |
| Fee analytics | yes | yes | yes | yes | - | - | - |
| Payment settings | yes | - | - | - | - | - | - |
| Owner console (`/portal/owner`) | yes | - | - | - | - | - | - |
| Contact messages | yes | yes | yes | - | - | - | - |
| Team & accounts | yes | yes | - | - | - | - | - |
| My profile | yes | yes | yes | yes | yes | yes | yes |

Access is enforced at **three layers**:

1. Page guards (`requirePortal(feature)` in `src/lib/portal/auth.ts`) redirect signed-out visitors to `/portal/login` and unauthorised roles to `/portal?denied=<feature>`.
2. Server-action guards (`requirePortalAction`, `requirePortalManageAction`, `requirePortalFeatureAction`, `requirePortalSuperAdminAction`) re-check the role on every mutation.
3. Postgres **Row Level Security** on every portal table (see section 9).

Navigation, feature matrix and `canManage()` live in `src/lib/portal/access.ts`.

### School sections (Nursery & Primary vs High/Secondary School)

Every staff profile, student, class, subject, learning record and content row carries a `division` value: `nursery_primary` (Nursery & Primary), `high_school` (High/Secondary School) or `all`. Students are always in one of the two sections. Classes are classified by name (Nursery/Primary → `nursery_primary`; JSS/SS/High/Secondary → `high_school`, see `src/lib/portal/division-shared.ts`).

| Account type | Division | Behaviour |
| --- | --- | --- |
| Section-scoped staff (e.g. Primary Teacher, High School Admin) | `nursery_primary` or `high_school` | Pinned to their section. No section switcher; students, announcements, timetable/learning content, results, attendance, fees, team list and other section-scoped lists show only that section. Attempts to read or write the other section via REST are rejected/coerced by database triggers. |
| Whole-school staff (`super_admin`, school admin `all`, registrar, accountant, librarian) | `all` | See both sections by default. The section switcher in the portal header has two options - **Nursery & Primary** and **High School** - and filters the view by setting the `cha_portal_division` cookie. Selecting a section also stores the user's remembered preference for next time. |
| Family accounts (parent, student) | `all` | Never section-scoped by the switcher. RLS and server actions limit parents/students to their own linked children/record, which may be in either or both sections. |

Implementation: `getPortalClient()` (`src/lib/portal/scoped-client.ts`) wraps the signed-in Supabase client and adds `.eq('division', ...)` filters for section-scoped staff on division-aware tables (`profiles`, content blocks/collections, `students`, `term_results`, `attendance_records`, `competition_scores`, and other portal tables with a `division` column). Database triggers (`enforce_division_scope()`) enforce section access on insert/update for authenticated users and coerce blank/`all` rows written by section-scoped staff to the actor's section. `guard_profile_division()` prevents non-super-admins from changing a profile's division. `src/lib/portal/division.ts` exposes the active section context used by layouts and pages.

**Portal demo data:** the live Supabase project is seeded with KOK-style demo content for both sections — 15 demo accounts (staff, teachers, parents and students across sections), classes Nursery 1–2, Primary 1–6, JSS 1–3 and SS 1–3, subjects, linked pupils, fee categories/payments, announcements, timetable slots, learning materials, assignments, quizzes/CBTs, term results, attendance, library/reading items, badges/rewards, points, competitions/scores and Character Builders challenges. Re-run `node scripts/seed-demo.mjs` to refresh; it writes emails and the shared password to the git-ignored `DEMO_ACCOUNTS.txt` (set `CHA_DEMO_PASSWORD` to choose it, otherwise an existing value is reused or a random one is generated).

---

## 2. Signing in and creating accounts

- Portal sign-in: **`/portal/login`**. Accounts are created by staff; there is no public self-registration.
- **Team & accounts** (`/portal/team`, visible to `super_admin` and `school_admin`) creates portal accounts (email, temporary password, full name, role). A `super_admin` can create any portal role; a `school_admin` can create school roles only (not another `super_admin`).
- The **Admin CMS -> Users & roles** page (Super Administrator) can also create portal roles and assign them to existing staff.
- **Deactivate** an account from Team & accounts to block sign-in without deleting its history.
- Passwords can be changed from **My profile** (`/portal/profile`) by any signed-in portal user.
- There is no password-reset email flow configured. A school admin can set a new temporary password from Team & accounts.

### Demo accounts

`DEMO_ACCOUNTS.txt` in the project root (git-ignored, never commit it) lists the seeded demo logins and the shared password for all of them. Emails use the `@cha.com.ng` domain:

| Role | Division | Email |
| --- | --- | --- |
| `super_admin` | all | `superadmin@cha.com.ng` |
| `school_admin` (whole school) | all | `admin@cha.com.ng` |
| `school_admin` (Nursery & Primary) | nursery_primary | `primary.admin@cha.com.ng` |
| `school_admin` (High School) | high_school | `high.admin@cha.com.ng` |
| `registrar` / `accountant` / `librarian` | all | `registrar@cha.com.ng`, `accountant@cha.com.ng`, `librarian@cha.com.ng` |
| `teacher` | nursery_primary / high_school | `primary.teacher@cha.com.ng`, `high.teacher@cha.com.ng` |
| `parent` | all | `parent@cha.com.ng` (children in both sections), `primary.parent@cha.com.ng`, `high.parent@cha.com.ng` |
| `student` | all (linked to own class) | `primary.student@cha.com.ng` (Primary 4), `high.student@cha.com.ng` (JSS 2), `high.student2@cha.com.ng` (SS 1) |

The demo password is for demonstration only. Before the portal is used for real school records, change or delete these accounts (Supabase Auth → Users, or `/portal/team`) and replace the demo records with confirmed school data.

### Linking parents and students to student records

Student records live in **Students** (`/portal/students`, managed by the registrar or school admin). Each student record has an admission number, class, guardian/emergency contacts and an optional **linked login account**.

- A `student` login sees only the student record linked to its profile (`students.profile_id`).
- A `parent` login sees the student records linked to it in `student_guardians`; a parent can be linked to more than one child.
- Linking is done from the student's edit panel in Students ("Linked parent accounts" and "Linked student login"). Each student login can be linked to only one student record. Until a parent or student account is linked, the family pages show an honest empty state.

---

## 3. School setup checklist (first-time use)

1. Sign in as `super_admin` or `school_admin`.
2. **Academic settings** (`/portal/academics`): set the current session/term, then add the school's real **classes** and **subjects**. New setup rows take the active section; whole-school staff switch section from the header before adding classes/subjects for a particular section. Class names determine the student's section automatically.
3. **Fee categories** (`/portal/fee-categories`): add fee items with amounts, category type, optional class restriction, active flag and an optional **result gate percent**.
4. **Payment settings** (`/portal/payment-settings`, Super Admin only): enter Paystack test keys first if online payments are wanted. Until enabled, families still see balances and the school records offline payments.
5. **Students** (`/portal/students`): enrol students and link parent/student login accounts.
6. **Timetable**, **Learning materials**, **Assignments**, **Quizzes**, **CBT tests**, **Reading club**, **Achievements**, **Competitions**, **Character Builders**: add real content when available.
7. **Announcements**: publish notices to portal users.

---

## 4. Daily operations

### Dashboard, mobile layout and speed

- **Dashboard** (`/portal`): every summary card is a link to the page it summarises (family: Linked students -> `/portal/profile`, Outstanding fees -> `/portal/fees`, Announcements -> `/portal/announcements`, Available tools -> `/portal#quick-links`; staff cards -> `/portal/students`, `/portal/admissions`, `/portal/fee-analytics`, `/portal/fees`, `/portal/academics`, `/portal/announcements` and `/portal#quick-links`). Quick-link panels carry `id="quick-links"` so the anchor scrolls to them below the sticky header.
- **Mobile compact view**: on phones, cards, panels, lists, fee summary/daily collection tiles, form sections and the portal shell use smaller padding, radius and typography, and stat grids switch to two columns with hints and icon chips hidden until `sm` (tablet/desktop) sizes. Desktop styling is unchanged from `sm` upward. The full-screen action overlay and the Paystack callback outcome scroll safely on small screens with compact emblems and wrapped text.
- **Mobile keyboards**: numeric inputs request the number pad (`inputMode="numeric"` for counts, marks, stock, points, attempts, duration, sort order), money/percentage fields request the decimal keypad (`inputMode="decimal"` for amounts, fees, costs, pass marks, result gates), phone fields request the phone keypad (`inputMode="tel"`), and free-text/authored answers request the alphabet keyboard (`inputMode="text"`, sentence capitalisation on written answers). Email, URL and search fields use their native keyboards. This applies across portal, admin CMS and public forms.
- **Faster navigation**: the portal layout and pages share one cached session/profile/settings lookup per request (`cache()` in `src/lib/auth.ts`, `src/lib/supabase/server.ts`, `src/lib/portal/scoped-client.ts`, `src/lib/portal/division.ts`, `src/lib/content.ts`), the staff dashboard runs its queries in parallel, and every portal/admin route has an animated logo fill-up `loading.tsx` loader plus an auth-guard `layout.tsx`. Clicking a link immediately shows the school emblem filling upward with a gold progress ring while the page data loads, and the dynamic-route loading boundaries allow Next.js prefetch to warm layouts in production. No database migration is needed.

### Action feedback

Every completed portal action (saving or deleting records, recording payments, submitting assessments, changing a password, or a Paystack start-up failure) triggers a full-screen animated confirmation over the portal: **Action successful** with a drawn green/gold check and the result message, or **Action failed** with a drawn red X and the error message. Success auto-dismisses after about 3.6 seconds (or press **Continue**, Escape, the close button or click the backdrop); failures stay until dismissed with **Back to form**, Escape or the close button. The overlay lives in `src/components/portal/PortalFeedback.tsx`, is mounted once by `PortalShell`, and honours reduced-motion preferences. The overlay content scrolls inside the viewport on short or small screens. Inline status messages inside forms remain as a fallback.

### Students and admissions

- **Students** (`/portal/students`): search/filter students, add or edit records, update status (`active`, `graduated`, `transferred`, `withdrawn`, `suspended`), manage guardian links and linked login accounts, view a student summary. Teachers, accountants and other non-registrar roles have read-only access where the matrix allows.
- **Promotion to the next class** (from `/portal/students`, super admin / school admin / registrar): open the collapsible **Promote students to the next class** panel, confirm the target session (defaults to the next academic session), tick the active students and submit. The server function derives the destination from the class progression (`Nursery 1 ? Nursery 2 ? Primary 1 ? Primary 6 ? JSS 1 ? JSS 2 ? JSS 3 ? SS 1 ? SS 2 ? SS 3 ? Graduated`). Primary 6 moves into the High School section; SS 3 is marked `graduated` with a graduation date and keeps its records. Section-scoped staff can only promote pupils currently in their own section; the same pupil can only be promoted once per session; pupils not on the progression or not active are skipped and reported. Each student card shows the latest promotion entry from `promotion_history`.
- **Admissions** (`/portal/admissions`): work the admission enquiry inbox submitted from the public website: status workflow, view enquiry details, contact by email/phone, delete. Website admins/super admins also see these in the CMS.
- **Contact messages** (`/portal/messages`): public contact-form messages for registrars, school admins and super admins; status workflow (new, read, replied, closed), reply by email, delete.

### Academic records

- **Results** (`/portal/results`): teachers and registrars create and publish term results (subject scores: CA1, CA2, CA3, exam; totals, grade, position/remarks as entered). Families only ever receive **published** results for their own linked children. A **fee gate** can hide a family's results when the percentage of billed fees paid is below the configured threshold (set in Academic settings; optional per-category thresholds in fee categories).
- **Attendance** (`/portal/attendance`): teachers mark daily attendance per class/student with **Present** or **Absent** only (the Late option was removed; existing late rows were migrated to Absent and the database constraint only allows `present`/`absent`) and review records. Families see only their own children's attendance with Present/Absent summaries.
- **Timetable** (`/portal/timetable`): teachers/admins add class timetable slots (day, start/end time, subject, teacher, room); families see the timetable for their children's classes.
- **Progress** (`/portal/progress`): student progress summary combining results, attendance, learning submissions and points. Families only see linked children.

### Learning

- **Learning materials** (`/portal/lms`): staff publish notes, videos, practice tests, quizzes, CBT resources and assignments per class/subject with an optional link and/or uploaded file (PDF, Word, PowerPoint, Excel, text, JPG/PNG/WebP up to 10 MB; uploads are validated server-side and written to the public `media` bucket under `learning/` with the service role). The page has type tabs with counts, search and class filter, collapsible create/edit forms and modern cards. Families only see published materials for their linked children's classes plus all-class materials, and never see drafts.
- **Assignments** (`/portal/assignments` and `/portal/assignments/[id]`): teachers create assignments (instructions, subject, class, due date, points, optional external file link and objective/short-answer/essay questions). Students submit from their own account; families see the published assignment and, for students, the submit form when open. Teachers review submissions and enter scores/feedback. Auto-marking applies to objective questions; the page allows students to resubmit and replace answers before the deadline.
- **Weekly quizzes** (`/portal/quizzes`, `/portal/quizzes/[id]`) and **CBT tests** (`/portal/cbt`, `/portal/cbt/[id]`): share the same assessment engine (`src/components/portal/AssessmentViews.tsx`).
  - Teachers/admins manage the question paper, duration, pass mark, attempts allowed, open/close window and publish state.
  - Students start a timed attempt in the browser; **questions are sanitised server-side before reaching the browser** (answer keys never sent to students or parents). On submit, the server marks objective questions, stores the attempt, enforces the attempts limit and awards points on pass.
  - **CBT tests show one question per page** (`paged` mode in `AssessmentRunner`): a **Previous**/**Next** pager and clickable question navigator move between questions, the header shows `Question X of Y · N of M answered`, and **Submit answers** appears on the last question. Hidden questions remain mounted in the form so answers are preserved when moving back and forth; the timer still auto-submits at 00:00. **Weekly quizzes** keep all questions on a single page with Submit answers at the bottom.
  - Parents see the published assessment and question paper read-only (no answer keys) and can review their child's attempts.
  - Teachers can view all attempts and delete attempts when needed.
- **Library** (`/portal/library`): catalogue items (books, etc.) with copies/available counts; librarians manage items and approve/decline/return loans; families browse the catalogue and request a loan for a linked child. Families only see their own loans.
- **Reading club** (`/portal/reading`): teachers/librarians publish stories, passages, PDFs/audio/video links and discovery texts by category (with an optional class restriction and weekend flag), plus optional comprehension questions. Students submit answers once per resource; objective questions are auto-marked and reading points are awarded when the score is at least 50% on an auto-marked question. Answer keys are never sent to students or parents. Families see only published reading for their children's classes.

### Wellbeing and recognition

- **Achievements** (`/portal/achievements`):
  - Staff: points leaderboard, manual award/deduct points, points history (deletable), badge catalogue + awarding badges to students, rewards shop setup (name, description, cost, stock, active), reward redemption approval (fulfilling deducts points and reduces stock; declining releases reserved points).
  - Families: each child's balance, reserved points, spendable points, earned badges, points history, rewards shop and request history. Families request a reward only for a linked child with enough spendable points; staff fulfil or decline.
  - Points also accrue automatically from learning activity (assignments, quizzes, CBT, reading, character challenges) where configured.
- **Competitions** (`/portal/competitions`): staff announce inter-class/inter-house competitions (title, term, description, rules, subjects, classes, opens date, prize/recognition, preparation materials, status). Class scores are recorded as rounds finish and shown ranked highest first. Families see competitions and scores.
- **Character Builders** (`/portal/character`): CHA's weekly character development programme. Staff publish challenges (title, week label, description, reflection prompt, due date, points, published flag), review submitted reflections, and record teacher nominations (note + optional points). Students submit a reflection of at least 10 characters once per challenge and earn the challenge points. Parents see published challenges, their children's reflections and nominations; they cannot submit on a child's behalf.
- **Study coach** (`/portal/tutor`): an AI study helper for parents and students; school administrators and super administrators can open the page to preview or support its use (see section 6).

### Finance

- **Fees & payments** (`/portal/fees`):
  - Families see each linked child's fee summary per active fee category, payments made and outstanding balance. When Paystack is enabled they can pay the full outstanding balance or a specific category online; otherwise the page directs them to the school office.
  - **Section-aware balances:** a student is billed only active categories that match their class (or apply to all classes) and whose section is `all` (whole school) or the student's own section (`nursery_primary` / `high_school`). This rule is shared by the fees page, dashboard, results fee gate, fee analytics, bank-transfer/POS submissions, record-payment checks and Paystack checkout, so a High School student is never charged Nursery & Primary fees even when a whole-school staff account is viewing all sections. The fee category dropdowns in **Record a payment** and family payment submission hide categories that do not apply to the selected student.
  - **Payment approval for bank transfer / POS:** students and parents open **Submit a bank transfer or POS payment** and send the student, fee category (optional), amount, payment method (Bank transfer / POS), bank/POS reference and optional date paid/notes via **Submit for approval**. Submissions are stored as `pending` with the submitting family user (`submitted_by`) and the entered reference (`external_reference`, duplicate-checked per student among pending/completed rows) through a service-role server action; families cannot insert or approve payments directly. Pending and rejected amounts are excluded from balances, daily collection and analytics. Staff with fees access (`accountant`, `school_admin`, `super_admin`, scoped to their active school section) review the **Payment approvals** panel: **Approve & confirm** updates `pending` → `completed` and records `recorded_by`, `reviewed_by` and `reviewed_at`; **Reject submission** updates `pending` → `rejected` with an optional reason (`review_notes`). Families see an awaiting-approval notice on their fees page, pending/confirmed status in history, and the rejection reason when declined.
  - Accountants and admins record manual payments (cash, bank transfer, POS) against a student and category, with reference and notes; payments can be reviewed/deleted as appropriate. When a student is selected in **Record a payment**, a **Money owed by [student]** dropdown appears in the Amount column listing the student's total outstanding balance and each fee category they still owe; picking one fills the amount automatically (and selects that fee category for a specific fee), while typing an amount still allows a custom or part payment. Students with nothing owing show a "no outstanding fees" note instead of the dropdown (`src/components/portal/PaymentRecordFields.tsx`).
  - **Staff quick payment:** in the **Student balances** list, hovering or keyboard-focusing an owing student pops up a **Make payment** action that starts a Paystack payment for the full outstanding balance (see section 7). Touch devices show the action inline. It is visible only to staff who can manage fees (`super_admin`, `school_admin`, `accountant`) and only for students in their active school section.
  - **Fees Daily Collection** card (top of `/portal/fees`, and a compact "Fees Daily Collection · Today" banner on the staff dashboard): shows completed payments received for today (West Africa Time), with the total collected, number of payments, average per payment, a Cash / POS / Bank Transfer / Online (Paystack) breakdown, and the day's payment list. Use the date picker to review any earlier day, or "Today" to return. Logic lives in `src/lib/portal/daily-collection.ts`.
- **Fee categories** (`/portal/fee-categories`): accountant/admin create and edit fees; registrars can view.
- **Fee analytics** (`/portal/fee-analytics`): expected vs collected vs outstanding totals, breakdown by category and class. Families have no access.
- **Payment settings** (`/portal/payment-settings`): Super Admin only. Configure Paystack test/live public and secret keys and the enabled flag. Secrets are stored in `payment_settings` (RLS enabled, no client policies) and read only by the server via the service-role key; saved secrets are never returned to the browser.

### Administration and account

- **Announcements** (`/portal/announcements`): school administrators, super administrators, registrars and teachers can publish notice drafts/scheduled posts by audience (Everyone, Parents, Students, Staff) and optional class filter; all portal roles can read announcements relevant to them (families see published notices for Everyone or their role and class only). Staff with permission can edit/delete.
- **Team & accounts** (`/portal/team`): list/search portal users, filter by group (Staff, Parents, Students), create accounts, change role/name/phone/title, reset temporary password, activate/deactivate, delete. `school_admin` and `super_admin` only. Super admins also get a link to Website CMS accounts (`/admin/users`).
- **Software Owner console** (`/portal/owner`, Super Administrator only): platform overview (tenants, active subscriptions, MRR, invoices collected/outstanding, active students); school tenant registry (name, short name, sections, contact/admin details, plan Basic/Starter/Premium/Professional, subscription status Active/Trial/Past due/Suspended, monthly fee, Paystack mode flag, next renewal, active and maintenance flags); per-tenant feature overrides (follow plan / enabled / disabled) across 24 portal features; subscription invoices (record, mark Paid/Pending, delete); platform support/billing-mode settings and notice; and the most recent owner audit entries. The tables live in Supabase with RLS restricted to `super_admin`, server actions use `requirePortalSuperAdminAction` + service role, and no payment secret is stored in the console. Plan-level feature suggestions are guidance in `src/lib/portal/platform.ts`; overrides and subscription status are recorded for rollout/billing control rather than enforced at runtime against school features yet.
- **My profile** (`/portal/profile`): view own details and summary, upload/remove a profile photo (JPG/PNG/WebP/GIF up to 2 MB, stored under `avatars/` in the `media` bucket with the service role after session validation), and change password in collapsible security panels. The avatar appears in the portal/admin header and team lists.

---

## 5. Family-facing behaviour and privacy

- Parent and student pages only ever show records RLS allows: linked children's rows for published/own data. Nothing for another family can be read by guessing IDs.
- Families cannot write students, results, attendance, fees, points, badges, competitions, character challenges or nominations. Family writes happen only through the portal's server actions after server-side checks:
  - requesting a library loan for a linked child,
  - requesting a reward redemption (`pending` only, at the listed cost) for a linked child,
  - students submitting their own assignment, assessment attempt, reading response and Character Builders reflection.
- Direct browser (anon-key) inserts are blocked by RLS for assignment submissions, assessment attempts, reading responses, Character Builders entries and library loans; those server actions write with the service-role client only after validating role, linked child, class, deadline and grading server-side. A direct browser insert of a valid pending reward request for a linked child (active, in-stock reward at its listed cost) is also allowed by a narrow RLS policy as defense in depth.
- Student-only forms render only for the `student` role. Parents see a note explaining that the child should sign in with the student account.
- **Answer keys** are stripped from quiz/CBT/assignment/reading questions before student and parent pages are rendered. Teachers and admins see the full paper for editing.
- **Result fee gate**: in Academic settings, `result_gate_percent` (0 = off) hides published results from a family when the percentage of billed fees paid is below the threshold. Individual fee categories can also set their own gate percentage; a result is withheld if either gate is not met. Staff still see the result and the reason; the family page explains what is required (without exposing other families' data).
- The **study coach** (`/portal/tutor`) is available to parents and students, plus school administrators and super administrators for preview/support. Other staff roles cannot open the page or call the API.

---

## 6. Study coach (AI)

- API route: `POST /api/portal/tutor` (signed-in portal account with study-coach access required: `parent`, `student`, `school_admin` or `super_admin`; other roles get 403. Rate-limited per user in the database).
- Page `/portal/tutor` is in the navigation for parents, students, school administrators and super administrators (school administrators/super administrators can preview it).
- Provider: Google Gemini via `GEMINI_API_KEY` (server-only). Optional `GEMINI_MODEL` (default `gemini-3.5-flash-lite`) and `TUTOR_DAILY_LIMIT` (default 12 questions per user per day, capped at 50).
- Quota is consumed atomically in Postgres (`consume_tutor_question`), so limits hold across server instances.
- **Safety**: prompts are screened server-side for unsafe/self-harm topics, personal contact details and social-media/private-messaging requests; these return a fixed safety response instead of calling the model. The system prompt restricts the coach to school learning, refuses to complete homework outright, and tells students to speak to a trusted adult when worried about safety.
- **Offline fallback**: with no API key or when the provider fails, the route returns prepared study guidance for common topics (arithmetic, fractions, photosynthesis, essay writing, study timetables) and marks the reply as offline guidance, so the feature never dead-ends.
- Usage is stored in `tutor_usage` per user per day; no chat history is stored.

---

## 7. Payments (Paystack)

- Configuration order: database `payment_settings` (if enabled with keys for the selected mode) overrides the environment fallback (`PAYSTACK_SECRET_KEY`, `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`).
- Flow (families):
  1. Parent/student clicks **Pay with Paystack** on `/portal/fees` (component `PayNowButton` posts to `/api/portal/paystack/initialize`).
  2. The server authenticates the session, confirms the role is parent/student, confirms via RLS that the student is linked, calculates the section-aware balance from active fee categories that apply to the student's section/class and completed payments, creates a unique `pending` payment, and calls Paystack's initialize endpoint with the server-side secret key and a callback URL. A category that does not apply to the student's section is rejected (400), so the checkout amount always matches the student's portal balance.
  3. Paystack returns `authorization_url`; the parent completes payment on Paystack.
  4. Paystack redirects to `/portal/payment/callback?reference=...`; the server verifies the transaction with Paystack **server-side**, checks the verified status, amount in kobo, currency (NGN), and the student metadata against the pending payment, and marks the payment `completed` before showing the result. Nothing is trusted from the query string beyond the reference used to look up the signed-in family's own payment. Paystack may send `reference` twice (beside `trxref`); the callback takes the first value instead of failing.
  - **Outcome card:** the callback shows a clear white card with a coloured status pill (**Confirmed**, **Not completed** or **Pending**), a large heading and amount for confirmed payments, a short readable message, the payment reference in a wrapping monospace block, and a full-width **Back to fees & payments** button. Success wording states that the payment was credited; a reference already marked completed shows "Payment confirmed" without re-verifying or double-crediting. Verification failures, temporary unavailability and thrown errors keep the payment pending/failed safely and ask the family not to pay again until they check with the school office.
- Flow (staff, commit `af7952f`): staff with `canManage(role, 'fees')` (`super_admin`, `school_admin`, `accountant`) hovering/focusing an owing student in **Student balances** on `/portal/fees` click **Make payment**. The same `/api/portal/paystack/initialize` route accepts a `student_id` for staff, verifies the role and that the student is in the caller's active school section (403 otherwise; teachers and other roles get 403, guests 401), computes the full outstanding balance server-side, and starts Paystack for that amount. The payment records the staff profile and a staff-initiated note, and the receipt email goes to the linked parent account if present, otherwise the student's guardian email. The callback verification is identical. Touch devices show the action inline instead of on hover.
- The Paystack callback returns to the host the payment was started on when it is a known app host (`cha.com.ng`, `www.cha.com.ng`, the `cha-web-iota.vercel.app` alias or a `*-boapetglobal-9012.vercel.app` deployment URL), falling back to `NEXT_PUBLIC_SITE_URL`. This keeps online payments working on the `cha-web-iota.vercel.app` alias even while the `cha.com.ng` custom-domain DNS is pending; the canonical URL in metadata remains `NEXT_PUBLIC_SITE_URL`.
- If Paystack is disabled or unconfigured, the initialize API returns `503` with a message directing families to the school office; families can still see balances and the school can record manual payments.
- Use Paystack test mode with test keys first. Never expose `PAYSTACK_SECRET_KEY` to the browser (`NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` is the only public key).

---

## 8. Database

Migrations added for the portal (applied to `lwoibrgpzkxqcdadhinw`):

- `supabase/migrations/20261225010000_portal_roles.sql` - extends allowed profile roles with the portal roles.
- `supabase/migrations/20261225010100_portal_schema.sql` - all portal tables, indexes, helpers (`is_portal_staff`, `is_portal_admin`, `is_family`, `my_role`, `my_student_ids`, `my_class_names`, `consume_tutor_question`), grants, RLS policies and the portal access policies on existing inboxes.
- `supabase/migrations/20261225010200_portal_security.sql` - `guard_profile_privileges` trigger (blocks non-super-admins from changing privileged profile fields/roles/active flag) and a policy allowing portal admins to update portal profiles where appropriate.
- `supabase/migrations/20261225010300_portal_integrity.sql` - removes direct student/family write policies on assignment submissions, assessment attempts, reading submissions, Character Builders entries and library loans, and replaces the family reward-redemption policy with a narrow pending/active/stock/cost-checked insert policy. Student/family writes are now performed by server actions using the service-role client after server-side validation.
- `supabase/migrations/20261225010400_portal_integrity_reward_cost.sql` - repairs the reward-redemption insert policy so its cost check compares the reward's listed cost to the requested redemption cost using qualified columns (`r.cost = reward_redemptions.cost`).
- `supabase/migrations/20261225010500_portal_divisions.sql` - adds `division` (`nursery_primary` | `high_school` | `all`) to profiles and division-aware content/portal tables, `my_division()` / `can_access_division(text)` helpers, `enforce_division_scope()` write triggers and `guard_profile_division()`; adds `school_motto` and `academic_year_label` to `portal_settings`.
- `supabase/migrations/20261225010600_portal_records_division.sql` - adds `division` to `term_results`, `attendance_records` and `competition_scores` with backfill and write triggers.
- `supabase/migrations/20261225010700_portal_subject_names.sql` - unique constraint on `subjects` becomes `(name, code)` so the same subject name can be offered in both sections.
- `supabase/migrations/20261225010800_portal_promotion_engine.sql` - adds `promotion_history jsonb`, `last_promoted_session`, `last_promotion_at` and `graduated_at` to `students`, and the `promote_students(p_student_ids uuid[], p_target_session text)` function (authenticated execute only; checks role `super_admin`/`school_admin`/`registrar`, checks each pupil's section against the caller's section, validates the session format, normalises class spellings such as `SSS 1`/`SS 1`/`KG`, derives the next class, skips ineligible pupils, updates atomically and returns `{ok, session, updated, skipped}`).
- `supabase/migrations/20261225010900_portal_owner_console.sql` - creates `platform_schools`, `platform_invoices`, `platform_school_features`, `platform_audit` and `platform_settings`, seeds the Creative Hands Academy tenant and owner settings row, adds `updated_at` triggers and `super_admin`-only RLS on every table.
- `supabase/migrations/20261225011000_portal_promotion_section_bridge.sql` - section-bridge fix so a section-scoped school admin can promote Primary 6 pupils into JSS 1 (High School). Replaces `enforce_division_scope()` (skips its section check only while the transaction-local `cha.promotion_actor` setting equals `auth.uid()`, which `promote_students` sets after validating role and old section) and replaces `promote_students()` with the guarded version.

Portal tables:

`portal_settings`, `classes`, `subjects`, `students` (including `promotion_history`, `last_promoted_session`, `last_promotion_at`, `graduated_at`), `student_guardians`, `fee_categories`, `payments`, `learning_materials`, `assignments`, `assignment_submissions`, `assessments` (kind `quiz`/`cbt`), `assessment_attempts`, `term_results`, `attendance_records`, `timetable_slots`, `portal_announcements`, `library_items`, `library_loans`, `reading_resources`, `reading_submissions`, `point_entries`, `badges`, `student_badges`, `rewards`, `reward_redemptions`, `competitions`, `competition_scores`, `character_challenges`, `character_entries`, `character_nominations`, `tutor_usage`, `payment_settings`.

Software Owner console tables (Super Administrator only): `platform_schools`, `platform_invoices`, `platform_school_features`, `platform_audit`, `platform_settings`.

Security summary:

- RLS enabled on every portal table. Students/parents select only their linked rows (or published content for their classes); staff read according to role helpers.
- Staff writes are restricted by role checks in policies (`is_portal_admin()`, `my_role() = 'teacher'`, role-specific writers) matching the feature matrix.
- Family write paths are tightly constrained. RLS blocks direct browser writes for assignment submissions, assessment attempts, reading responses, Character Builders entries and library loans; those writes happen in server actions that validate role, linked student, class, availability/deadline and grading server-side, then use the service-role client. Reading responses and Character Builders reflections stay unique per resource/challenge and student. The only direct family insert policy is a narrow reward-redemption policy requiring `pending`, a linked student, and an active in-stock reward at its listed cost (repaired in migration `20261225010400_portal_integrity_reward_cost.sql`); server actions set cost/status from the reward row and also use the service-role client.
- `payment_settings` has RLS enabled with no policies for authenticated users; only the server-side service-role client can read/write it. `portal_settings`/academic config writes are admin-only.
- `guard_profile_privileges` trigger prevents any non-super-admin from promoting themselves, changing `active`, or altering another user's privileged fields. `guard_profile_division` separately prevents non-super-admins from changing a profile's school section, and `enforce_division_scope` triggers reject (or coerce to the actor's section) writes outside a section-scoped staff member's assigned section even via direct REST calls.
- Server actions validate inputs with server-side form helpers and re-check permissions before writing. Writes that use the service-role client are only reached after those checks. The service-role key is never imported into client code.
- Rate limiting: public `/api/enquiries` and `/api/contact` keep their existing in-memory limiters; the study coach is limited atomically in the database per user per day; Paystack initialization is authenticated and tied to a linked student.

---

## 9. Environment variables

Portal-related variables (all optional; features degrade gracefully):

| Variable | Purpose |
| --- | --- |
| `PAYSTACK_SECRET_KEY` | Server-only Paystack secret key (fallback when DB payment settings are disabled) |
| `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` | Paystack public key for the same mode |
| `GEMINI_API_KEY` | Server-only Google Gemini key for the AI Study Coach |
| `GEMINI_MODEL` | Optional model override (default `gemini-3.5-flash-lite`) |
| `TUTOR_DAILY_LIMIT` | Optional daily question limit, capped at 50 (default 12) |

Existing variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_WHATSAPP_NUMBER`) are unchanged.

---

## 10. Verification

Run the portal end-to-end check against a running app and the linked Supabase project:

```powershell
node scripts/verify-portal.mjs http://localhost:3000
```

It creates temporary portal users, students and content, checks access for every role and page, checks that answer keys are hidden, checks the study coach safety/answer paths, checks RLS (parent/student scoping, direct-write blocks, reward-redemption safeguards, privilege escalation, payment settings privacy), and cleans up everything in a `finally` block. It reads `.env.local` and `ADMIN_CREDENTIALS.txt`.

Other checks:

```powershell
npm run typecheck
node scripts/smoke.mjs https://cha-web-iota.vercel.app
node scripts/verify-roles.mjs
node scripts/verify-admin-pages.mjs https://cha-web-iota.vercel.app
node scripts/verify-divisions.mjs https://cha-web-iota.vercel.app
node scripts/verify-owner-promotion.mjs https://cha-web-iota.vercel.app
```

`verify-divisions.mjs` signs in with the seeded demo accounts and checks: pre-paint theme script + day/night toggle on the public site, real logo asset, both section names on the home page; a section-scoped primary teacher only sees Primary students/announcements/timetable and cannot open team management; a whole-school admin sees both sections by default and is filtered via the `cha_portal_division` cookie; a pinned section admin stays in its section and has no switcher; team list scoping; and database write triggers (section-scoped teacher insert blocked via REST; `all` row coerced to actor's section). `verify-owner-promotion.mjs` signs in as the demo super admin, school admin, section admins, teacher and parent to check the Owner console page/tabs and denial for non-super-admins, Owner console RLS on `platform_schools`, `platform_school_features` and `platform_audit`, the profile avatar uploader, LMS forms/filters, and the full promotion progression on five temporary students (Nursery 2 ? Primary 1, Primary 4 ? Primary 5, Primary 6 ? JSS 1 across sections, JSS 1 ? JSS 2, SS 3 ? Graduated, duplicate-session skip, section and role denials); the temporary students are deleted in `finally`. It cleans up the temporary rows it creates. `smoke.mjs` and `verify-divisions.mjs` are read-only against production apart from those cleaned-up test rows; `verify-portal.mjs` creates and removes its own temporary users/records. After the portal UX/performance round (deployment `dpl_26VjrYtPaySMU5MPdhdMQTGcHWhF`, commit `cf0e3ad`), the suite passed live on `https://cha-web-iota.vercel.app`: `smoke.mjs` 22/22, `verify-admin-pages.mjs`, `verify-divisions.mjs`, `verify-portal.mjs` 221/221, `verify-roles.mjs` and `verify-owner-promotion.mjs`. Live feature checks also confirmed linked dashboard cards, compact mobile classes, `inputMode` keypads, CBT one-question paging (temporary assessments created and removed) and the redesigned payment callback outcome card. Earlier releases (deployments `dpl_CVCSW2T7Eo3XEPBpGpqftdvnYKaC`, `dpl_BAKCangeK88h6qF9pnXjrmuWQKQu` and `dpl_2pZshe7jzdKkvb4FGMaTifXyvYDh`) were checked for hero slider, transparent logo, tagline, staff **Make payment**, and Paystack callback fixes as noted in `docs/PROJECT_REPORT.md`.

---

## 11. Known limitations / next steps

- Payment settings and study coach require real keys to be set (Vercel + `.env.local`). Without them online payments are disabled and the coach uses offline guidance.
- Account recovery uses temporary passwords set by school admins; no automated reset email is configured.
- Assignment submission file uploads are link-based (`file_url`, optional, when the assignment allows it); there is no direct binary upload UI yet. A storage-backed upload can be added later.
- Notifications (new assignment, result published, reward requested) are in-portal only; no email/SMS service is wired up.
- Supabase Auth Site URL is `https://cha.com.ng`, and the redirect allowlist includes `https://cha.com.ng/**`, `https://www.cha.com.ng/**`, `https://cha-web-iota.vercel.app/**`, `https://cha-web-boapetglobal-9012.vercel.app/**` and `http://localhost:3000/**`, with public sign-up disabled. Public DNS for `cha.com.ng` is still pending at the registrar; until it is configured use `https://cha-web-iota.vercel.app`.
- Demo portal accounts and data are seeded in the live Supabase project. Replace them with confirmed school records and change/remove the demo accounts listed in `DEMO_ACCOUNTS.txt` before real use.

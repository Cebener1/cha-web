# School Portal Guide

The Creative Hands Academy **School Portal** lives at `/portal` and shares the Supabase project (`lwoibrgpzkxqcdadhinw`) with the public website and the Admin CMS (`/admin`).

- Students, parents, teachers, registrars, accountants, librarians, school administrators and super administrators sign in at **`/portal/login`**.
- Website roles (`super_admin`, `website_admin`, `content_editor`) continue to use **`/admin/login`** for the public website CMS. A Super Administrator can use both areas.
- The portal contains **no invented school data**. Classes, subjects, current session/term, fee categories and all records are entered by school staff in the portal. Empty states explain what to add next.

> KOK-style feature set adapted for CHA as a **single-school** portal: the multi-school platform-owner layer, subscriptions, platform invoices and platform settings from the reference were deliberately left out. "Kingdom Builders" was adapted as CHA's **Character Builders** programme. No files outside this repository were used or modified in the reference project.

---

## 1. Roles

| Role | Purpose |
| --- | --- |
| `super_admin` | Existing CMS Super Administrator. Full access to the CMS and every portal area, including **Payment settings**, **Team & accounts**, **Academic settings** |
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
| Contact messages | yes | yes | yes | - | - | - | - |
| Team & accounts | yes | yes | - | - | - | - | - |
| My profile | yes | yes | yes | yes | yes | yes | yes |

Access is enforced at **three layers**:

1. Page guards (`requirePortal(feature)` in `src/lib/portal/auth.ts`) redirect signed-out visitors to `/portal/login` and unauthorised roles to `/portal?denied=<feature>`.
2. Server-action guards (`requirePortalAction`, `requirePortalManageAction`, `requirePortalFeatureAction`, `requirePortalSuperAdminAction`) re-check the role on every mutation.
3. Postgres **Row Level Security** on every portal table (see section 9).

Navigation, feature matrix and `canManage()` live in `src/lib/portal/access.ts`.

---

## 2. Signing in and creating accounts

- Portal sign-in: **`/portal/login`**. Accounts are created by staff; there is no public self-registration.
- **Team & accounts** (`/portal/team`, visible to `super_admin` and `school_admin`) creates portal accounts (email, temporary password, full name, role). A `super_admin` can create any portal role; a `school_admin` can create school roles only (not another `super_admin`).
- The **Admin CMS -> Users & roles** page (Super Administrator) can also create portal roles and assign them to existing staff.
- **Deactivate** an account from Team & accounts to block sign-in without deleting its history.
- Passwords can be changed from **My profile** (`/portal/profile`) by any signed-in portal user.
- There is no password-reset email flow configured. A school admin can set a new temporary password from Team & accounts.

### Linking parents and students to student records

Student records live in **Students** (`/portal/students`, managed by the registrar or school admin). Each student record has an admission number, class, guardian/emergency contacts and an optional **linked login account**.

- A `student` login sees only the student record linked to its profile (`students.profile_id`).
- A `parent` login sees the student records linked to it in `student_guardians`; a parent can be linked to more than one child.
- Linking is done from the student's edit panel in Students ("Linked parent accounts" and "Linked student login"). Each student login can be linked to only one student record. Until a parent or student account is linked, the family pages show an honest empty state.

---

## 3. School setup checklist (first-time use)

1. Sign in as `super_admin` or `school_admin`.
2. **Academic settings** (`/portal/academics`): set the current session and term, then add the school's real **classes** and **subjects**. Do not guess levels; enter the classes the school actually runs.
3. **Fee categories** (`/portal/fee-categories`): add fee items with amounts, category type, optional class restriction, active flag and an optional **result gate percent**.
4. **Payment settings** (`/portal/payment-settings`, Super Admin only): enter Paystack test keys first if online payments are wanted. Until enabled, families still see balances and the school records offline payments.
5. **Students** (`/portal/students`): enrol students and link parent/student login accounts.
6. **Timetable**, **Learning materials**, **Assignments**, **Quizzes**, **CBT tests**, **Reading club**, **Achievements**, **Competitions**, **Character Builders**: add real content when available.
7. **Announcements**: publish notices to portal users.

---

## 4. Daily operations

### Students and admissions

- **Students** (`/portal/students`): search/filter students, add or edit records, update status (`active`, `graduated`, `transferred`, `withdrawn`, `suspended`), manage guardian links and linked login accounts, view a student summary. Teachers, accountants and other non-registrar roles have read-only access where the matrix allows.
- **Admissions** (`/portal/admissions`): work the admission enquiry inbox submitted from the public website: status workflow, view enquiry details, contact by email/phone, delete. Website admins/super admins also see these in the CMS.
- **Contact messages** (`/portal/messages`): public contact-form messages for registrars, school admins and super admins; status workflow (new, read, replied, closed), reply by email, delete.

### Academic records

- **Results** (`/portal/results`): teachers and registrars create and publish term results (subject scores: CA1, CA2, CA3, exam; totals, grade, position/remarks as entered). Families only ever receive **published** results for their own linked children. A **fee gate** can hide a family's results when the percentage of billed fees paid is below the configured threshold (set in Academic settings; optional per-category thresholds in fee categories).
- **Attendance** (`/portal/attendance`): teachers mark daily attendance per class/student (present, absent, late, excused) and review records. Families see only their own children's attendance.
- **Timetable** (`/portal/timetable`): teachers/admins add class timetable slots (day, start/end time, subject, teacher, room); families see the timetable for their children's classes.
- **Progress** (`/portal/progress`): student progress summary combining results, attendance, learning submissions and points. Families only see linked children.

### Learning

- **Learning materials** (`/portal/lms`): publish files/links/text notes per class/subject; families see published materials for their children's classes only.
- **Assignments** (`/portal/assignments` and `/portal/assignments/[id]`): teachers create assignments (instructions, subject, class, due date, points, optional external file link and objective/short-answer/essay questions). Students submit from their own account; families see the published assignment and, for students, the submit form when open. Teachers review submissions and enter scores/feedback. Auto-marking applies to objective questions; the page allows students to resubmit and replace answers before the deadline.
- **Weekly quizzes** (`/portal/quizzes`, `/portal/quizzes/[id]`) and **CBT tests** (`/portal/cbt`, `/portal/cbt/[id]`): share the same assessment engine (`src/components/portal/AssessmentViews.tsx`).
  - Teachers/admins manage the question paper, duration, pass mark, attempts allowed, open/close window and publish state.
  - Students start a timed attempt in the browser; **questions are sanitised server-side before reaching the browser** (answer keys never sent to students or parents). On submit, the server marks objective questions, stores the attempt, enforces the attempts limit and awards points on pass.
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
  - Accountants and admins record manual payments (cash, bank transfer, POS) against a student and category, with reference and notes; payments can be reviewed/deleted as appropriate.
- **Fee categories** (`/portal/fee-categories`): accountant/admin create and edit fees; registrars can view.
- **Fee analytics** (`/portal/fee-analytics`): expected vs collected vs outstanding totals, breakdown by category and class. Families have no access.
- **Payment settings** (`/portal/payment-settings`): Super Admin only. Configure Paystack test/live public and secret keys and the enabled flag. Secrets are stored in `payment_settings` (RLS enabled, no client policies) and read only by the server via the service-role key; saved secrets are never returned to the browser.

### Administration and account

- **Announcements** (`/portal/announcements`): school administrators, super administrators, registrars and teachers can publish notice drafts/scheduled posts by audience (Everyone, Parents, Students, Staff) and optional class filter; all portal roles can read announcements relevant to them (families see published notices for Everyone or their role and class only). Staff with permission can edit/delete.
- **Team & accounts** (`/portal/team`): list/search portal users, create accounts, change role/name/phone/title, reset temporary password, activate/deactivate, delete. `school_admin` and `super_admin` only.
- **My profile** (`/portal/profile`): view own details and change password.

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
- Flow:
  1. Parent/student clicks **Pay with Paystack** on `/portal/fees` (component `PayNowButton` posts to `/api/portal/paystack/initialize`).
  2. The server authenticates the session, confirms the role is parent/student, confirms via RLS that the student is linked, calculates the balance from fee categories and completed payments, creates a unique `pending` payment, and calls Paystack's initialize endpoint with the server-side secret key and a callback URL.
  3. Paystack returns `authorization_url`; the parent completes payment on Paystack.
  4. Paystack redirects to `/portal/payment/callback?reference=...`; the server verifies the transaction with Paystack **server-side**, checks the verified status, amount in kobo, currency (NGN), and the student metadata against the pending payment, and marks the payment `completed` before showing the result. Nothing is trusted from the query string beyond the reference used to look up the signed-in family's own payment.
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

Portal tables:

`portal_settings`, `classes`, `subjects`, `students`, `student_guardians`, `fee_categories`, `payments`, `learning_materials`, `assignments`, `assignment_submissions`, `assessments` (kind `quiz`/`cbt`), `assessment_attempts`, `term_results`, `attendance_records`, `timetable_slots`, `portal_announcements`, `library_items`, `library_loans`, `reading_resources`, `reading_submissions`, `point_entries`, `badges`, `student_badges`, `rewards`, `reward_redemptions`, `competitions`, `competition_scores`, `character_challenges`, `character_entries`, `character_nominations`, `tutor_usage`, `payment_settings`.

Security summary:

- RLS enabled on every portal table. Students/parents select only their linked rows (or published content for their classes); staff read according to role helpers.
- Staff writes are restricted by role checks in policies (`is_portal_admin()`, `my_role() = 'teacher'`, role-specific writers) matching the feature matrix.
- Family write paths are tightly constrained. RLS blocks direct browser writes for assignment submissions, assessment attempts, reading responses, Character Builders entries and library loans; those writes happen in server actions that validate role, linked student, class, availability/deadline and grading server-side, then use the service-role client. Reading responses and Character Builders reflections stay unique per resource/challenge and student. The only direct family insert policy is a narrow reward-redemption policy requiring `pending`, a linked student, and an active in-stock reward at its listed cost (repaired in migration `20261225010400_portal_integrity_reward_cost.sql`); server actions set cost/status from the reward row and also use the service-role client.
- `payment_settings` has RLS enabled with no policies for authenticated users; only the server-side service-role client can read/write it. `portal_settings`/academic config writes are admin-only.
- `guard_profile_privileges` trigger prevents any non-super-admin from promoting themselves, changing `active`, or altering another user's privileged fields.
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
```

---

## 11. Known limitations / next steps

- Payment settings and study coach require real keys to be set (Vercel + `.env.local`). Without them online payments are disabled and the coach uses offline guidance.
- Account recovery uses temporary passwords set by school admins; no automated reset email is configured.
- Assignment submission file uploads are link-based (`file_url`, optional, when the assignment allows it); there is no direct binary upload UI yet. A storage-backed upload can be added later.
- Notifications (new assignment, result published, reward requested) are in-portal only; no email/SMS service is wired up.
- Supabase Auth Site URL (`https://cha-web-iota.vercel.app`), redirect allowlist (production + `http://localhost:3000/**`) and disabled public sign-up are configured; update them when a custom domain is connected.

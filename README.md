# Creative Hands Academy — School Website & CMS

A premium, fully responsive school website, content management system and **full school portal** for **Creative Hands Academy**, Oye-Ekiti, Ekiti State, Nigeria.

- **Live website:** https://cha-web-iota.vercel.app (the custom domain `https://cha.com.ng` is attached to the Vercel project and set as the canonical site URL, but public DNS is not configured yet — see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#6-custom-domain))
- **Admin CMS:** https://cha-web-iota.vercel.app/admin/login
- **School portal:** https://cha-web-iota.vercel.app/portal/login
- **Stack:** Next.js 15 (App Router) · TypeScript · Tailwind CSS · Framer Motion · Supabase (Postgres, Auth, Storage) · Vercel

The website can be run and updated by school staff entirely from the admin CMS — editing text, uploading photos, replacing the logo, publishing news, managing gallery categories, reviewing admission enquiries and updating contact details without touching code. A day/night theme toggle is available across the public website, CMS and portal.

> **Content honesty:** Only publicly listed information was used for initial content. Nothing about the school's founding year, staff, results, levels, curriculum or achievements was invented. Where confirmed content is not yet available, the website shows an honest “coming soon” state. The school's supplied logo and photographs (`public/assets/cha/`, copied from `G:\CHA Images`) have replaced the illustrative placeholders on public pages and in the gallery, with captions limited to what is visible in each photo; any still-missing image keeps a clearly labelled placeholder.

---

## 1. What is included

### Public website

| Page | Highlights |
| --- | --- |
| `/` Home | CMS-managed full-width hero slider (each slide types out its headline and supporting text, then switches picture with the next slide; typing speed and hold time editable per slide), feature strip, welcome, educational philosophy, why choose us, programmes, learning environment, **Nursery & Primary / High School section showcase**, boarding, student life, gallery preview, news preview, testimonials, CTA, contact cards |
| `/about` About Us | Community introduction, story, mission, vision, core values, philosophy, leadership profiles (empty state until real profiles are published) |
| `/academics` Academics | Introduction and academic programme cards with age range, description and objectives (empty state until programmes are published) |
| `/admissions` Admissions | Working admission enquiry form, contact options, application process, requirements, FAQs |
| `/boarding` Boarding Facilities | Boarding introduction and information cards (accommodation, welfare, supervision, daily routines, safety, meals), boarding contact options |
| `/student-life` Student Life | Activity areas (sports, creative activities, arts & crafts, cultural, clubs, competitions, events) and confirmed activities |
| `/gallery` Gallery | Category filters, lightbox viewer, placeholder labelling |
| `/news` News & Events | Search, category filter, article cards, empty state |
| `/news/[slug]` Article | Rendered article with headings/lists/quotes/links, share buttons (WhatsApp, Facebook, X, copy link), related articles, NewsArticle JSON-LD |
| `/contact` Contact Us | Address with Google Maps directions, tap-to-call phones, WhatsApp, social links, contact form, map embed |
| `not-found` | Branded 404 page |
| `/sitemap.xml`, `/robots.txt` | Dynamic sitemap (includes published news) and robots rules that disallow `/admin` and `/api/` |

Additional technical features: dynamic SEO metadata, Open Graph/Twitter cards (using real school photos), canonical URLs, School/LocalBusiness JSON-LD, accessible skip link, keyboard focus styles, reduced-motion support, responsive header with mobile drawer, **day/night theme toggle** (persisted in `localStorage`, respects `prefers-color-scheme`, no flash before paint), back-to-top button and an animated brand loading screen where the school logo fills upward with a gold progress ring and shine while pages and route transitions load (public navigation, portal/admin `loading.tsx` fallbacks and the first-visit intro; the loaders respect `prefers-reduced-motion`). The header menu covers Home, About, Academics, Admissions, Student Life, News and Contact (Gallery and Boarding remain live pages at `/gallery` and `/boarding`, kept out of the header menu). The footer has two pill-style link blocks: **Quick Links** (Apply for Admission, School Portal, News & Events, Contact Us) and **Quick Access** (About Us, Academics, Boarding Facilities, Gallery), so every key page stays one tap away (Gallery and Boarding are kept out of the header menu and surfaced in Quick Access). The footer tagline reads: “Nurturing creativity, building strong character, and inspiring academic excellence. At Creative Hands Academy, we empower every child to discover their unique potential, develop confidence, embrace innovation, and grow into responsible individuals equipped to make a positive impact on the world.” The school logo is served as a transparent PNG (`/assets/cha/logo.png`) with no white background boxes in the header, footer, loader, portal shell and login pages (the original `logo.jpg` is kept for legacy links and School JSON-LD). Day-mode cards use stronger brand-blue borders and shadows plus a deeper tinted section background so white cards stand out clearly; hover/reveal animations (card lift, image zoom, icon tiles, arrow slides, drifting blobs, FAQ rows, gallery pills) respect reduced motion and touch devices. Public pages, gallery, hero and Open Graph image use the school's real logo and photographs under `public/assets/cha/` (registered in `src/lib/images.ts`); placeholder labels appear only when an image is missing or a placeholder URL is configured.

### Admin CMS (`/admin`)

- Dashboard overview with counts, content checklist and quick actions
- Website pages editor for **all public pages**: Homepage, About, Academics intro, Admissions, Boarding, Student Life, Gallery intro, News intro, Contact intro - each section editable (title, subtitle, body, image, repeatable items/cards, visibility, sort order)
- Homepage **hero slider editor** (`src/components/admin/HeroSlidesEditor.tsx`): add, reorder or remove slides; each slide has its own picture, headline, supporting text, typing speed (ms per letter) and hold time (seconds) stored in the hero block's `items`, with the first slide mirrored to the block's title/subtitle/image for fallback
- Academic programmes manager
- Student life activities manager
- Gallery manager (images + categories, bulk upload one by one, replace placeholders)
- News & events manager (draft / scheduled / published, featured image, SEO fields, search/filter)
- Testimonials manager
- Leadership profiles manager
- Admission enquiries inbox (status workflow: New → Contacted → Closed, tap-to-call/email, delete)
- Contact messages inbox (status workflow: New → Read → Replied → Closed, reply by email, delete)
- Website settings: school info, contact details, WhatsApp, logo, social links, Google Map embed, footer note, default SEO, social share image
- Users & roles (Super Administrator only): create accounts, change role/name, delete accounts

### School portal (`/portal`)

A full KOK-style school portal adapted for CHA as a single-school portal, on the same Supabase project as the website/CMS (`/admin` remains website-only). Full guide: [docs/PORTAL_GUIDE.md](docs/PORTAL_GUIDE.md).

- **Separate sign-in** at `/portal/login` for school staff, parents and students.
- **Role-aware dashboard and navigation** for `super_admin`, `school_admin`, `registrar`, `accountant`, `teacher`, `librarian`, `parent`, `student`.
- **Two school sections:** `nursery_primary` (Nursery & Primary) and `high_school` (High/Secondary School). Section-scoped staff (e.g. `primary.teacher@cha.com.ng`, `high.admin@cha.com.ng`) see only their section; whole-school staff (division `all`) can switch sections between **Nursery & Primary** and **High School** from the portal header via the `cha_portal_division` cookie. Family accounts keep access to their linked children across sections. Section scope applies to reads through `getPortalClient()` and to writes through database triggers, covering students, classes, staff profiles, results, attendance, timetable slots, announcements, assignments, assessments, reading, library, achievements/competitions, fees/payments and content records.
- **Demo portal data:** the linked Supabase project is populated with KOK-style demo data adapted for CHA (demo staff/parent/student accounts, Nursery 1–2, Primary 1–6, JSS 1–3 and SS 1–3 classes, subjects, linked pupils, fees/payments, announcements, timetable, learning materials, assignments, quizzes, CBTs, results, attendance, library/reading, badges/rewards, competitions and Character Builders challenges). Demo credentials are in the git-ignored `DEMO_ACCOUNTS.txt` (seeded by `scripts/seed-demo.mjs`).
- **Administration:** students and guardian/student account linking, admissions pipeline, contact messages, announcements, team & accounts (with school-section assignment).
- **Academic records:** results with publish workflow and configurable fee gate, attendance (a simple **Present / Absent** register — the former Late option was removed and existing late rows were migrated to absent), timetable, progress, academic settings (session/term/classes/subjects).
- **Learning:** learning materials, assignments (submission + review), weekly quizzes and CBT tests with a timed student runner, server-side marking and attempt limits, library catalogue/loans, reading club with comprehension questions and automatic points, progress tracking.
- **Wellbeing:** achievements (points, badges, rewards shop, family reward requests, staff fulfilment), inter-class competitions with class scores, **Character Builders** weekly challenges with student reflections and teacher nominations.
- **AI study coach:** Gemini-backed study helper for families (and preview for admins) with daily quota, safety screening, no-homework policy and an offline guidance fallback; works without a key.
- **Finance:** fee categories, family fee balances, online Paystack payments (server-verified), manual payments, fee analytics, result fee gate; Super Admin-only payment settings page with private keys. `/portal/fees` includes a **Fees Daily Collection** card (today's completed payments in West Africa Time: total, count, average, breakdown by Cash / POS / Bank Transfer / Paystack, the day's latest entries and a `?day=YYYY-MM-DD` picker), and the staff dashboard shows a "Fees Daily Collection · Today" banner linking to it. In **Record a payment**, selecting a student reveals a **Money owed** dropdown in the Amount column (total outstanding plus each owing fee category); choosing an entry auto-fills the amount and fee category, while custom/part amounts can still be typed. In the **Student balances** list, hovering or keyboard-focusing an owing student pops up a **Make payment** button that starts a Paystack payment for the full outstanding balance (super admin, school admin and accountant with fees access, scoped to their active school section); touch devices show the action inline. Staff-initiated payments are recorded with the staff user and a staff-initiated note, and the receipt email prefers a linked parent account then the student's guardian email. Fee billing is section-aware: a student is only billed for active categories whose `division` is `all` (whole school) or the student's own section, in addition to the class match, across `/portal/fees`, the results fee gate, dashboard, fee analytics, bank-transfer/POS submissions and Paystack initialization, so High School students are never billed Nursery & Primary fees (or vice versa) even when viewed from a whole-school staff account. **Payment approval:** students and parents can submit a **bank transfer or POS** payment from `/portal/fees` (**Submit a bank transfer or POS payment** → **Submit for approval**) with the fee, amount, bank/POS reference and optional date/notes. Family submissions are stored as `pending` (server action only, duplicate references blocked per student) and are excluded from balances, daily collection and analytics until a fees manager (`accountant`, `school_admin` or `super_admin` in the active school section) reviews them in the **Payment approvals** panel: **Approve & confirm** marks the payment `completed` and records the reviewer/recorder, while **Reject submission** (with an optional reason) marks it `rejected`; families see pending notices, rejected reasons and confirmed status in their payment history.
- **Action feedback overlay:** every portal action reports its result with a full-screen animated confirmation — a drawn check mark and green/gold glow for success, a drawn X with a red glow for failure, the server's message, and a Continue / Back to form button (success auto-dismisses after a few seconds; failure stays until dismissed; Escape, backdrop click or the close button also dismiss). It covers all portal forms (`ActionForm`), password changes, assessment submissions and Paystack start-up failures. Mounted once in `PortalShell` from `src/components/portal/PortalFeedback.tsx`; respects `prefers-reduced-motion`.
- **Dashboard & navigation polish:** every dashboard summary card links to its page (family and staff), quick links anchor to `/portal#quick-links`, **CBT tests show one question per page** with Previous/Next, clickable question navigator, answer preservation and Submit only on the last question (weekly quizzes remain one page), and routes render an immediate logo fill-up `loading.tsx` loader (full-screen overlay on public pages, in-shell panel in the portal/admin dashboard) with cached per-request session/settings lookups so page clicks feel fast. On phones, cards, panels, lists, forms and the portal shell compact to smaller padding/type and two-column stat grids while desktop styles stay unchanged at `sm` and up; numeric inputs request the numeric/decimal keypad, phone fields the tel keypad, and free-text fields the alphabet keyboard (`inputMode` across portal, admin and public forms).
- **Payment result page:** after Paystack checkout, `/portal/payment/callback` shows a clear status card with a Confirmed / Not completed / Pending pill, large title and naira amount, readable credited message, a wrapping **Payment reference** block, and a full-width **Back to fees & payments** button; repeated `reference`/`trxref` params are handled.
- **Branding:** the school's transparent logo (`site_settings.logo_url`, default `/assets/cha/logo.png`) appears on the portal login page and in the portal mobile/desktop sidebar; no white background wrapper.
- **Theme:** the day/night toggle is available in the portal header (and on both login pages) and follows the same `cha-theme` preference as the public site and CMS.
- **Modern navigation and UI:** pinned Dashboard, collapsible accordion navigation groups (active group open), mobile top bar with a left-hand hamburger opening the left drawer and a right-hand **profile/avatar dropdown** (name, email, role, **My profile**, **Announcements** when allowed, **Sign out**; closes on outside click, Escape or route change), bottom quick navigation, compact page headers, collapsible panels and long lists, animated page transitions, touch-friendly targets, avatar support and reduced-motion guards. Shared primitives live in `src/components/portal/ui.tsx` and `src/components/portal/PortalIcon.tsx`; the admin CMS shell mirrors the same design.
- **Profile avatars:** staff, parents and students can upload or remove a profile photo from `/portal/profile` (JPG/PNG/WebP/GIF up to 2 MB, validated server-side and stored in the public `media` bucket under `avatars/`). Avatars appear in the portal/admin header.
- **Student promotion engine:** authorised staff (super admin, school admin, registrar) can promote selected active students one class up for a target session from `/portal/students`: Nursery 1 ? Nursery 2 ? Primary 1 ? Primary 6 ? JSS 1 (moves into High School) ? JSS 2 ? JSS 3 ? SS 1 ? SS 2 ? SS 3 ? Graduated. Promotion is atomic, server-validated through the `promote_students` database function, limited by the caller's school section, skipped safely for ineligible pupils, one promotion per pupil per session, and recorded in each student's promotion history.
- **Software Owner console** (`/portal/owner`, Super Administrator only): platform-level view of school tenants, plans and subscriptions, subscription invoices, per-tenant feature overrides, support/billing-mode settings and an owner audit log. The teacher/school-admin/parent/student portal remains scoped to the school; payment secrets are never stored or shown in the owner console.
- **Learning materials uploads:** `/portal/lms` accepts PDF, Word, PowerPoint, Excel, text and image attachments up to 10 MB (uploaded server-side with the service role) as well as links; type tabs, search and class filter; families see only published materials for their linked classes (or all-class materials).
- **Security:** RLS on every portal table, role helpers, section-scoping triggers, server-action-only family writes with direct browser writes blocked, answer keys stripped before reaching students/parents, privilege-escalation trigger on profiles, server-side validation and guards on every server action.

### Roles and permissions

| Capability | Super Admin | Website Admin | Content Editor |
| --- | :-: | :-: | :-: |
| Dashboard | ✅ | ✅ | ✅ |
| Edit pages / blocks | ✅ | ✅ | ✅ |
| Programmes, student life, gallery, news, testimonials, leadership | ✅ | ✅ | ✅ |
| Upload media to Storage | ✅ | ✅ | ✅ |
| Admission enquiries & contact messages | ✅ | ✅ | ❌ |
| Website settings, logo, social, SEO | ✅ | ✅ | ❌ |
| Users & roles | ✅ | ❌ | ❌ |

Access control is enforced at three layers: route guards on the server (`requireStaff`, `requireManager`, `requireSuperAdmin`), server-action guards, and Postgres Row Level Security policies. User creation/deletion uses the service-role key exclusively on the server after a Super Administrator role check.

---

## 2. Project structure

```text
cha-web/
├── public/assets/                 # 9 original asset folders + illustrative SVG placeholders + README files
│   ├── cha/                       # Real school logo & optimised photographs (logo.png transparent logo, logo.jpg legacy, hero.jpg, about.jpg, campus-*, pupil-*, etc.)
│   ├── logo/ hero/ students/ classrooms/ facilities/
│   └── boarding/ activities/ gallery/ events/
├── scripts/
│   ├── create-admin.mjs           # Create/promote the initial Super Administrator
│   ├── seed-demo.mjs              # Seed KOK-style demo portal data + demo accounts (writes DEMO_ACCOUNTS.txt)
│   ├── smoke.mjs                  # End-to-end smoke test (pages, theme, sections, real images, forms, RLS)
│   ├── verify-roles.mjs           # Role + RLS verification against Supabase
│   ├── verify-admin-pages.mjs     # Authenticated admin page + guard verification
│   ├── verify-divisions.mjs       # Section scoping + theme checks (staff/family reads, switcher, write triggers)
│   └── verify-portal.mjs          # Portal end-to-end: pages, roles, answer-key hiding, RLS, study coach
    verify-owner-promotion.mjs   # Owner console, RLS, promotion engine, LMS/profile UI checks (temporary students removed)
├── src/
│   ├── actions/                   # CMS server actions + actions/portal/* for the school portal
│   ├── app/
│   │   ├── (public)/              # Public website routes
│   │   ├── admin/login/           # Admin sign-in
│   │   ├── admin/(dashboard)/     # Protected admin area (layout guard + role-filtered navigation)
│   │   ├── portal/login/          # Portal sign-in (staff, parents, students)
│   │   ├── portal/(dashboard)/    # Protected school portal (32 page routes across 26 feature areas)
│   │   ├── api/enquiries/         # Admission enquiry endpoint
│   │   ├── api/contact/           # Contact message endpoint
│   │   ├── api/portal/tutor/      # AI study coach endpoint (Gemini + offline fallback)
│   │   ├── api/portal/paystack/   # Paystack payment initialization
│   │   ├── sitemap.ts, robots.ts, not-found.tsx, layout.tsx, globals.css
│   ├── components/
│   │   ├── admin/                 # ActionForm, AdminShell, ImageUpload, ItemsEditor, NewsForm, LoginForm
│   │   ├── portal/                # PortalShell, DivisionSwitcher, ui, QuestionsBuilder, AssessmentRunner, AssessmentViews, TutorChat, etc.
│   │   ├── public/                # Header, footer, hero, forms, gallery, SchoolSections, share buttons, article body, etc.
│   │   ├── theme/                 # ThemeScript (pre-paint) + ThemeToggle (day/night)
│   │   └── ui/                    # Reveal (Framer Motion), SectionHeading
│   ├── lib/
│   │   ├── supabase/              # browser, server, middleware, public (anon), admin (service-role) clients
│   │   ├── portal/                # access, auth, division, scoped-client, types, fees, grading, payments, data, utils helpers
│   │   ├── actions helpers        # auth.ts, rate-limit.ts, validation.ts (zod)
│   │   ├── content.ts             # Typed content queries
│   │   ├── images.ts              # Real CHA assets + gallery seed
│   │   ├── defaults.ts, types.ts, utils.ts
│   └── middleware.ts              # Refreshes Supabase session cookies
├── supabase/migrations/           # Complete schema, RLS, storage policies and seed content + portal migrations
├── docs/                          # Deployment, CMS guide and project report
├── .env.example
└── README.md
```

---

## 3. Local development

Requirements: Node.js 20+ (tested on Node 26), npm, and access to the Supabase project.

```powershell
cd G:\CHA\cha-web
npm install
# copy .env.example to .env.local and fill in the values (this project's .env.local is pre-populated)
npm run dev
```

Open http://localhost:3000. On a low-memory machine, run `$env:NODE_OPTIONS='--max-old-space-size=2048'; npm run dev`.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL (`https://lwoibrgpzkxqcdadhinw.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon key (safe for browser) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-only secret.** Used for user management and admin scripts. Never expose with `NEXT_PUBLIC_`. |
| `NEXT_PUBLIC_SITE_URL` | Canonical public URL, used for sitemap, canonical tags, JSON-LD and share links |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Optional fallback WhatsApp number |
| `PAYSTACK_SECRET_KEY` | Optional server-only Paystack secret key (fallback when DB payment settings are disabled) |
| `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` | Optional Paystack public key for the same mode |
| `GEMINI_API_KEY` | Optional server-only Google Gemini key for the AI Study Coach (offline guidance is used without it) |
| `GEMINI_MODEL` | Optional model override (default `gemini-3.5-flash-lite`) |
| `TUTOR_DAILY_LIMIT` | Optional daily study-coach question limit per user, capped at 50 (default 12) |

### Useful commands

```powershell
npm run typecheck            # TypeScript check
npm run build                # Production build
npm run admin:create -- <email> <password> "Full Name"   # Create/promote a Super Admin
node scripts/smoke.mjs https://cha-web-iota.vercel.app   # Read-only smoke test
$env:SMOKE_WRITE='1'; node scripts/smoke.mjs https://cha-web-iota.vercel.app   # Also submits + cleans up test form data
node scripts/verify-roles.mjs                # Verifies RLS for anon, editor and website admin
node scripts/verify-admin-pages.mjs https://cha-web-iota.vercel.app   # Verifies every admin page + editor guard
node scripts/verify-portal.mjs http://localhost:3000   # Full portal E2E (temporary users/content, cleaned up)
node scripts/verify-divisions.mjs https://cha-web-iota.vercel.app   # Section scoping, switcher, write triggers + theme checks
node scripts/verify-owner-promotion.mjs https://cha-web-iota.vercel.app   # Owner console, promotion engine, LMS/profile checks
node scripts/seed-demo.mjs                   # Re-seed demo portal data/accounts (idempotent upserts; writes DEMO_ACCOUNTS.txt)
```

`smoke.mjs` and `verify-admin-pages.mjs` default to `http://localhost:3000`. For deployed checks, pass the base URL as shown. They read credentials from `.env.local` and (for admin checks) `ADMIN_CREDENTIALS.txt` or `ADMIN_EMAIL`/`ADMIN_PASSWORD` env vars. `verify-roles.mjs` creates temporary staff accounts and deletes them afterwards. `verify-divisions.mjs` uses the seeded demo accounts (password in the git-ignored `DEMO_ACCOUNTS.txt`), cleans up the test rows it creates, and needs the Supabase keys from `.env.local`.

---

## 4. Admin access

- URL: `/admin/login`
- Initial Super Administrator: `cashbacksnow+me@gmail.com`
- Password: stored locally in `ADMIN_CREDENTIALS.txt` (git-ignored; not committed to Git or included in this README)

**Change the password after first sign-in** (Supabase Dashboard → Authentication → Users → select the user → Reset/Update password), or create a new Super Administrator and delete the initial one.

New website CMS staff accounts are created by a Super Administrator from **Admin → Users & roles**. Accounts are confirmed immediately; the role is stored in `public.profiles`. School portal staff, parent and student accounts are managed separately in **School Portal → Team & accounts** (see [docs/PORTAL_GUIDE.md](docs/PORTAL_GUIDE.md)).

For the full day-to-day guide see [docs/CMS_GUIDE.md](docs/CMS_GUIDE.md).

---

## 5. Data model and security

Migration: [`supabase/migrations/20261225000000_initial_schema.sql`](supabase/migrations/20261225000000_initial_schema.sql) (already applied to project `lwoibrgpzkxqcdadhinw`).

Tables: `profiles`, `site_settings` (single row), `content_blocks` (JSON `items`), `academic_programmes`, `leadership_profiles`, `student_life_activities`, `gallery_categories`, `gallery_images`, `news_posts`, `testimonials`, `admission_enquiries`, `contact_messages`.

School portal migrations (also applied to the same project):

- `20261225010000_portal_roles.sql` - adds the portal roles to the profile role constraint.
- `20261225010100_portal_schema.sql` - 30+ portal tables, helper functions, grants and RLS policies (students, guardians, fees/payments, learning, assessments, results, attendance, timetable, announcements, library, reading, achievements, competitions, Character Builders, study coach usage, payment settings).
- `20261225010200_portal_security.sql` - profile privilege guard trigger and portal profile update policy.
- `20261225010300_portal_integrity.sql` - removes direct browser student/family write policies for submissions, attempts, reading, Character Builders and library loans, and adds a narrow valid-pending reward-redemption insert policy; family writes go through validated server actions using the service-role client.
- `20261225010400_portal_integrity_reward_cost.sql` - repairs the reward-redemption insert policy so the reward cost check compares the reward's listed cost with the requested `reward_redemptions.cost` (the earlier subquery column reference was ambiguous).
- `20261225010500_portal_divisions.sql` - adds `division` (`nursery_primary` / `high_school` / `all`) to staff profiles and portal/content tables, helpers `my_division()` / `can_access_division(text)`, and `enforce_division_scope()` triggers that coerce `all`/blank rows to the actor's section for section-scoped staff; adds `school_motto`/`academic_year_label` to `portal_settings`.
- `20261225010600_portal_records_division.sql` - adds `division` to `term_results`, `attendance_records` and `competition_scores` with backfill and section-aware write triggers.
- `20261225010700_portal_subject_names.sql` - replaces the global unique constraint on `subjects.name` with unique `(name, code)` so the same subject name can exist in both school sections.
- `20261225010800_portal_promotion_engine.sql` - student promotion history fields and the `promote_students(uuid[], text)` function.
- `20261225010900_portal_owner_console.sql` - Software Owner console tables, tenant seed and super-admin-only RLS.
- `20261225011000_portal_promotion_section_bridge.sql` - section bridge for promotion across Nursery/Primary and High School.
- `20261227090000_portal_payment_approval_attendance.sql` - adds payment approval metadata (`submitted_by`, `external_reference`, `reviewed_by`, `reviewed_at`, `review_notes`), extends `payments.status` with `rejected` and adds approval indexes; migrates attendance `late` rows to `absent` and restricts `attendance_records.status` to `present` / `absent`.

See [docs/PORTAL_GUIDE.md](docs/PORTAL_GUIDE.md) for the full portal access matrix, school-section model, features, payment/study coach setup and security notes. Demo portal data was seeded into the linked Supabase project by `scripts/seed-demo.mjs`; demo credentials are in the git-ignored `DEMO_ACCOUNTS.txt` (shared password, never committed).

Security measures:

- **RLS enabled on every table.** Public reads limited to published content; `news_posts` also requires `status = 'published'` and `published_at <= now()`. Hidden content is visible only to authenticated staff.
- **Public forms insert only.** Anonymous visitors can insert enquiries/messages (with database-level length checks) but cannot select, update or delete them. Only Website Admins/Super Admins can read inbox data.
- **Settings write** restricted to managers; **profiles select** limited to own profile or managers; role changes go through server actions that verify `super_admin` and use the service-role key server-side.
- **Storage `media` bucket:** public read, staff-only insert/update/delete, 8 MB limit, image MIME types only (JPG, PNG, WebP, GIF, SVG).
- **Server validation:** zod schemas for enquiry, contact, login, roles and news; server actions validate inputs and permissions again.
- **Rate limiting:** in-memory per-IP limit on `/api/enquiries` and `/api/contact` (6 requests per 10 minutes) plus a hidden honeypot field.
- **Middleware** refreshes sessions on every request; `/admin` pages call server guards and redirect to `/admin/login` or `/admin?denied=…`.
- **Section scoping:** `getPortalClient()` wraps the user-scoped Supabase client so section-scoped staff only read rows from their assigned section on division-aware tables; Postgres triggers enforce the same rule on writes even if a client calls the REST API directly. Family roles keep access to their own linked children across sections, limited by existing RLS.
- No service-role key is imported into any client component. `.env.local`, `ADMIN_CREDENTIALS.txt` and `DEMO_ACCOUNTS.txt` are git-ignored.

Operational notes:

- Database migration management: `supabase link --project-ref lwoibrgpzkxqcdadhinw` then `supabase db push` (see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)).
- Rate limiting is per serverless instance and resets on cold start — suitable as a first line of defence. For heavier abuse protection, enable Vercel WAF or a shared store (Upstash) later.
- Inboxes have no email notifications configured; staff should check `/admin/enquiries` and `/admin/messages`.

---

## 6. Content status: confirmations needed from the school

All initial content is provisional and editable from the CMS. The following items were deliberately **not invented** and should be supplied by school management:

The school's supplied logo and 23 photographs were optimised into `public/assets/cha/`, registered in `src/lib/images.ts`, linked as images in the seeded content blocks, and seeded as 16 gallery images (the six illustrative placeholder gallery rows were removed). Public pages, hero, about, boarding and gallery now use real photos; captions only describe what is visible in each photo and do not assert dates or official event names. Demo portal data and demo accounts exist in the live Supabase project for demonstration; they are clearly labelled `(demo)` in `DEMO_ACCOUNTS.txt` and should be reviewed, changed or removed before real school use.

1. **Official logo** - supplied and seeded (`site_settings.logo_url = '/assets/cha/logo.png'`, transparent PNG generated from the supplied emblem; the original `logo.jpg` is kept for legacy links and JSON-LD). Staff can still replace it in Site settings → Branding.
2. **Official photographs** — supplied and seeded for hero, about, welcome/learning environment, boarding and the 16-image gallery. Additional real classroom/boarding/event photos can be uploaded in the CMS; placeholders are shown only when an image is missing or a placeholder URL is set. Please confirm captions and consent for any photos showing pupils.
3. **Academic programmes** — school levels/sections (e.g. early years, primary, secondary), age ranges, curriculum, learning objectives.
4. **Leadership & management profiles** — names, roles, biographies and photos.
5. **Student life activities** — confirmed sports, clubs, competitions, cultural/creative activities and events.
6. **Parent testimonials** — only with permission from each parent.
7. **News & announcements** — first articles/events.
8. **School email address**, verified phone numbers, WhatsApp number, social media links (Facebook URL is from the public listing; others are empty).
9. **Boarding details** — accommodation, welfare, routines, safety and meals specifics (currently generic descriptions that the school should confirm or replace).
10. **Admissions process/requirements/FAQs** — confirm actual steps and documents.
11. **Google Maps** — add an exact embed URL in Site settings if desired (current link searches the school name).
12. **Official Facebook assets** — the public Facebook page was checked; it returned only the page name publicly without login, so no photographs or logo could be collected. This respects Facebook access restrictions.

---

## 7. Deployment

Deployed to Vercel (project `boapetglobal-9012/cha-web`): https://cha-web-iota.vercel.app (latest production deployment `dpl_38B6M3cj7bHCiyH9Pxac9XftsnP7` for commit `d6d7055`, section-aware fee balances and Paystack checkout amounts that no longer add other-section fees; earlier `dpl_6PYfzNusGyvpEXaSrhPAWauAYjMK` for commit `98f395c`, animated school-logo fill-up page loaders across public pages, portal/admin route transitions and the first-visit brand intro; earlier `dpl_AW8CquLS3BmsPuUKrTR5UPAhyrXr` for commit `1d3ba76`, bank-transfer/POS payment approval, top-right profile menu and Present/Absent-only attendance, with migration `20261227090000_portal_payment_approval_attendance.sql` applied first; earlier `dpl_8Q84amuTDumiucidoDQqmTYgbiH2` for commit `0505a8c`, night-mode hover contrast fix for portal cards and links; `dpl_DztXCSBXuhYhoTLbjSRvuws1Memh` for commit `f73c6d4`, real school logo favicon; `dpl_26VjrYtPaySMU5MPdhdMQTGcHWhF` for commit `cf0e3ad`, linked dashboard cards, CBT paging, compact mobile portal/keyboards, clearer payment callback and faster navigation; earlier `dpl_2pZshe7jzdKkvb4FGMaTifXyvYDh` for commit `6668134`, `dpl_BAKCangeK88h6qF9pnXjrmuWQKQu` for commit `2151d36`, `dpl_CVCSW2T7Eo3XEPBpGpqftdvnYKaC` for commits `af7952f`/`c70ce86`, and `dpl_FisoCPTSoUDcYj3VcWF5zWf71u9q` for commit `c111605`; also aliased to `cha-web-boapetglobal-9012.vercel.app` and reserved for `cha.com.ng`). The Vercel domain `cha.com.ng` has been added to the project and `NEXT_PUBLIC_SITE_URL` / Supabase Auth URLs now use `https://cha.com.ng`, but public DNS for `cha.com.ng` is not configured yet (it currently returns NXDOMAIN) — until DNS is set at the registrar, use the `cha-web-iota.vercel.app` URLs. Step-by-step DNS instructions are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#6-custom-domain).

GitHub repo: https://github.com/Cebener1/cha-web — `main` updated with the website, portal and latest enhancements (owner account `Cebener1`). Vercel is currently deployed via CLI; connect the repo in Vercel for automatic deploys. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#4-github-status-and-how-to-push).

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for environment variables, redeploying, custom domains, Supabase migration steps and GitHub instructions.

---

## 8. Verification summary

The following were executed against the live deployment on Vercel (`https://cha-web-iota.vercel.app`): the full suite on `dpl_28WsFKgFcaLJcg5Qtgzur3Rojqjd` (commit `ec0107d`), re-runs after the footer Quick Links/Quick Access restyles, and on the latest deployment `dpl_38B6M3cj7bHCiyH9Pxac9XftsnP7` (commit `d6d7055`, section-aware fee balances and Paystack amounts) plus the previous release `dpl_6PYfzNusGyvpEXaSrhPAWauAYjMK` (commit `98f395c`, animated logo fill-up page loaders) and `dpl_AW8CquLS3BmsPuUKrTR5UPAhyrXr` (commit `1d3ba76`, payment approval + profile menu + Present/Absent attendance) — typecheck, local production build, `smoke.mjs` (22/22), full `verify-portal.mjs`, live feature checks and local API/headless-Chrome checks — all passed.

- Typecheck: `tsgo --noEmit` (TypeScript native preview) passed on the final code; local `npm run build` also completed successfully (Next.js 15.5.31, all routes compiled).
- `scripts/smoke.mjs https://cha-web-iota.vercel.app` — all 22 checks passed (all public pages, school sections, real logo/photos, day/night toggle, portal login + theme, sitemap, robots, admin redirect, login, 404, enquiry validation and honeypot)
- `scripts/verify-divisions.mjs https://cha-web-iota.vercel.app` — all 34 checks passed (pre-paint theme script + toggle, real logo, both section names, primary teacher scoping on students/announcements/timetable, team-management denial, whole-school admin default/switch views via cookie, **section-aware fee balances: Aisha Bello (CHA/2026/004, High School) shows 36,500 owing and not 99,500 owing in both All-sections and High School views**, pinned section admins, team list scoping, REST write-guard trigger and `all`→section coercion, demo accounts file)
- `scripts/verify-roles.mjs` — all 13 checks passed (Super Admin sign-in, editor and website-admin RLS matrix)
- `scripts/verify-admin-pages.mjs https://cha-web-iota.vercel.app` — all 22 checks passed (all 14 admin pages render for Super Admin; Content Editor is allowed content pages and redirected away from settings/enquiries/messages/users)
- `scripts/verify-portal.mjs https://cha-web-iota.vercel.app` — all **248** checks passed (role/page access for portal roles, answer-key hiding, study coach refusal and live answer path, parent/student scoping, direct-write blocks, genuine-submission regrade block, reward-redemption safeguards, privilege trigger, Payment settings privacy, **new:** parent and student bank-transfer/POS submission forms and header profile-menu markup, accountant **Payment approvals** queue, family cannot insert/approve payments directly, pending submission visible to family and staff, accountant approve → `completed` with reviewer/recorder, parent sees approved status, accountant reject with reason → `rejected`, family sees rejected status and reason, database rejects Late attendance and accepts Absent, Present/Absent-only attendance pages and teacher register, plus cleanup of temporary users/data)
- `scripts/verify-owner-promotion.mjs https://cha-web-iota.vercel.app` — all 32 checks passed (owner console tabs and RLS, profile avatar uploader and LMS forms, promotion engine across sections)
- Feature spot-checks on the live deployment: public header has no Gallery/Boarding links, footer shows the Quick Links block (Apply for Admission, School Portal, News & Events, Contact Us) and a separate Quick Access block with four different links (About Us, Academics, Boarding Facilities, Gallery), both styled as pill lists, new `.site-card`/`.tile-hover`/`.drift-soft`/`.faq-item` CSS is served, the section switcher renders only Nursery & Primary and High School, and the accountant sees the Fees Daily Collection panel on `/portal/fees` plus the daily banner on `/portal`, while teachers/students do not.
- Deployment `dpl_2pZshe7jzdKkvb4FGMaTifXyvYDh` (commit `6668134`): Paystack callback page now accepts repeated `reference`/`trxref` query parameters (Paystack redirect can include `reference` twice), fixing the `trim is not a function` server error (digest `3387528507`); verified live with repeated-reference URLs returning "Payment confirmed" and `smoke.mjs` 22/22.
- Deployment `dpl_BAKCangeK88h6qF9pnXjrmuWQKQu` (commit `2151d36`): Paystack callback now returns to the host the payment started on when it is a trusted app host, instead of the not-yet-live `cha.com.ng`; two successful student Paystack transactions (`CHA-PS-MY4F0KL6-6HPBPU` bank transfer and `CHA-PS-MY4F2X25-MQDSTD` card, 5,000 each) that stayed pending after the failed callback were reconciled to `completed` after server-side Paystack verification, and the live callback page shows "Payment confirmed" (live `smoke.mjs` 22/22).
- Deployment `dpl_38B6M3cj7bHCiyH9Pxac9XftsnP7` (commit `d6d7055`): section-aware fee balances and Paystack amounts. Aisha Bello (High School, CHA/2026/004) owes ₦36,500 (High School fees ₦86,500 minus ₦50,000 paid) but the Paystack checkout and whole-school views loaded all active fee categories and added the Nursery & Primary fees (₦63,000), showing ₦99,500. Fixed by adding `feeCategoryAppliesToStudent()` in `src/lib/portal/fees.ts` to require an active category matching the student's class and section (`all` or the student's own `division`), using it in `summariseStudentFees()` (shared by fees pages, dashboard, results gate, fee analytics and `/api/portal/paystack/initialize`), filtering `PaymentRecordFields` category options per selected student, and validating the category section/class/active state server-side in `recordPaymentAction` and `submitManualPaymentAction`; `fee-analytics` category rows also use the helper. No database migration or env change. Local `npx tsc --noEmit`, `npm run build`, `smoke.mjs` (22/22), `verify-portal.mjs` (248/248) and `verify-divisions.mjs` (34/34) passed; local `/api/portal/paystack/initialize` calls created pending rows of ₦36,500 for Aisha in both All-sections and High School views, ₦15,000 for the High School tuition category, and returned 400 for a Nursery fee (test rows cleaned). Live: `smoke.mjs` 22/22, `verify-divisions.mjs` 34/34 (Aisha shows ₦36,500 owing, not ₦99,500, in both views), and a live `/api/portal/paystack/initialize` call created a ₦36,500 pending payment row while a Nursery category returned 400 (test row cleaned).
- Deployment `dpl_6PYfzNusGyvpEXaSrhPAWauAYjMK` (commit `98f395c`): animated logo fill-up page loaders. Local `npx tsc --noEmit` and `npm run build` passed; local and live `smoke.mjs` (22/22) passed. Headless-Chrome (Edge) CDP checks on the local production build confirmed: the first-visit brand intro shows the logo filling upward over 0.95s with a rotating gold ring in light and dark mode; portal client-side navigation shows the in-shell `Loading portal page` logo fill-up fallback over a held 1.7s cycle while the shell stays mounted, then replaces it with the real page; public/portal streamed navigation shows the full-screen logo overlay; `prefers-reduced-motion: reduce` disables all loader animations and shows the full logo; `/admin` and `/portal` still return HTTP 307 redirects to login. Live checks (16/16) confirmed the loader markup on home, `cha-logo-fill`/`cha-logo-loader__fill`/`cha-route-loading` and reduced-motion rules in the served CSS, preserved portal/admin login and public-content strings, and the `/admin` + `/portal` 307 redirects.
- Deployment `dpl_AW8CquLS3BmsPuUKrTR5UPAhyrXr` (commit `1d3ba76`): bank-transfer/POS payment approval, top-right profile/avatar menu and Present/Absent-only attendance. Migration `20261227090000_portal_payment_approval_attendance.sql` was applied and recorded in `supabase_migrations.schema_migrations` before deploy (5 payment approval columns, `payments.status` allows `rejected`, `attendance_records.status` allows only `present`/`absent`, 0 `late` rows). Local typecheck (`npx tsc --noEmit`) and `npm run build` passed; local and live `smoke.mjs` (22/22) passed; live `verify-portal.mjs` passed **248/248** checks including the new payment-approval, profile-menu and attendance checks. Local headless-Chrome CDP end-to-end checks passed: mobile 390px header (hamburger left, logo, theme toggle, avatar/chevron right) and dropdown items/positioning in light and dark mode, outside-click/Escape close, desktop dropdown at far right, parent bank-transfer and POS submissions stored `pending` with `submitted_by`/`external_reference`, tampered submission for an unlinked student rejected without creating a row, accountant approval (`completed`, `recorded_by`/`reviewed_by`/`reviewed_at`) and rejection with reason (`rejected`, `review_notes`, family sees reason), and teacher attendance register exposing only Present/Absent with tampered `late` rejected server-side and Absent saved/reloaded.
- Deployment `dpl_8Q84amuTDumiucidoDQqmTYgbiH2` (commit `0505a8c`): night-mode hover contrast fix. Local typecheck (`tsgo --noEmit`) and `npm run build` passed; local and live `smoke.mjs` (22/22) and `verify-portal.mjs` (221/221) passed. Live CSS contains the dark-mode hover surface and text overrides, and headless Chrome on the local production build confirmed the hovered Daily Collection tile stays dark with light text (`rgba(148, 163, 184, 0.12)` over `rgb(13, 26, 58)` around `rgb(238, 243, 255)` text) and hovered quick links render light blue text (`rgb(157, 185, 255)`) on a dark blue surface (`rgba(29, 70, 184, 0.32)`).
- Portal UX/performance deployment `dpl_26VjrYtPaySMU5MPdhdMQTGcHWhF` (commit `cf0e3ad`): local typecheck (`tsgo --noEmit`) and `npm run build` passed; local and live `smoke.mjs` (22/22), `verify-admin-pages.mjs`, `verify-divisions.mjs`, `verify-portal.mjs` (221/221), `verify-roles.mjs` and `verify-owner-promotion.mjs` all passed. Live feature checks confirmed linked dashboard StatCards (including `/portal#quick-links`), compact mobile grid/card classes, `inputMode` keypads (`decimal` for fees amount and CBT calculation answers, `tel` for team phones, `text` for names/search), CBT one-question paging vs. single-page quizzes using temporary assessments (deleted afterwards), and the callback outcome card with Confirmed pill, naira amount, wrapped reference and back button for `CHA-PS-MY4F2X25-MQDSTD` with repeated `reference` params. The latest portal SQL was re-applied successfully and the live verification passed after it; this release added no SQL migrations.
- Deployment `dpl_CVCSW2T7Eo3XEPBpGpqftdvnYKaC` (commits `af7952f`, `c70ce86`): local typecheck (`tsgo --noEmit`) and `npm run build` passed; on the live site `smoke.mjs` (22/22), `verify-divisions.mjs` (all checks), `verify-admin-pages.mjs` (all checks) and `verify-portal.mjs` (all 221 checks) passed; live spot-checks confirmed the homepage typing slider markup (3 slides with per-slide photos and `type_ms`/`hold_ms`), the longer footer tagline on the site and in `/admin/settings`, `/assets/cha/logo.png` in the public header/footer, portal login, portal shell (`/portal`, `/portal/fees`) and admin login with no white wrapper, the admin Homepage hero slide editor (`Hero slides (typing slider)`, slide picture, typing speed and hold seconds) and the accountant `/portal/fees` **Make payment** action. Locally the full suite was also run after the changes: `verify-roles.mjs`, `verify-owner-promotion.mjs` (passed on rerun; first run hit a transient timeout) and `_tmp` checks for the hover-pay API (staff 200, section-mismatch/teacher 403, parent 200, guest 401 with cleanup).
- Earlier runs: `smoke.mjs` with `SMOKE_WRITE=1` (24 checks) and `verify-portal.mjs` against a locally rebuilt production server — passed before the latest feature additions.

Local development note: the dev server on this particular machine hit Node's default heap limit while compiling; production on Vercel built normally. If `npm run dev` runs out of memory locally, use `NODE_OPTIONS=--max-old-space-size=2048`. Demo portal credentials are in the git-ignored `DEMO_ACCOUNTS.txt`; all demo accounts share the password listed there and are marked `(demo)`.

Full report: [docs/PROJECT_REPORT.md](docs/PROJECT_REPORT.md).

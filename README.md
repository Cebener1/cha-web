# Creative Hands Academy — School Website & CMS

A premium, fully responsive school website, content management system and **full school portal** for **Creative Hands Academy**, Oye-Ekiti, Ekiti State, Nigeria.

- **Live website:** https://cha-web-iota.vercel.app
- **Admin CMS:** https://cha-web-iota.vercel.app/admin/login
- **School portal:** https://cha-web-iota.vercel.app/portal/login
- **Stack:** Next.js 15 (App Router) · TypeScript · Tailwind CSS · Framer Motion · Supabase (Postgres, Auth, Storage) · Vercel

The website can be run and updated by school staff entirely from the admin CMS — editing text, uploading photos, replacing the logo, publishing news, managing gallery categories, reviewing admission enquiries and updating contact details without touching code.

> **Content honesty:** Only publicly listed information was used for initial content. Nothing about the school's founding year, staff, results, levels, curriculum or achievements was invented. Where confirmed content is not yet available, the website shows an honest “coming soon” state, and the gallery uses clearly labelled illustrative placeholders.

---

## 1. What is included

### Public website

| Page | Highlights |
| --- | --- |
| `/` Home | Full-width hero, feature strip, welcome, educational philosophy, why choose us, programmes, learning environment, boarding, student life, gallery preview, news preview, testimonials, CTA, contact cards |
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

Additional technical features: dynamic SEO metadata, Open Graph/Twitter cards, canonical URLs, School/LocalBusiness JSON-LD, accessible skip link, keyboard focus styles, reduced-motion support, responsive header with mobile drawer, back-to-top button, branded loading screen.

### Admin CMS (`/admin`)

- Dashboard overview with counts, content checklist and quick actions
- Website pages editor for **all public pages**: Homepage, About, Academics intro, Admissions, Boarding, Student Life, Gallery intro, News intro, Contact intro — each section editable (title, subtitle, body, image, repeatable items/cards, visibility, sort order)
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
- **Administration:** students and guardian/student account linking, admissions pipeline, contact messages, announcements, team & accounts.
- **Academic records:** results with publish workflow and configurable fee gate, attendance, timetable, progress, academic settings (session/term/classes/subjects).
- **Learning:** learning materials, assignments (submission + review), weekly quizzes and CBT tests with a timed student runner, server-side marking and attempt limits, library catalogue/loans, reading club with comprehension questions and automatic points, progress tracking.
- **Wellbeing:** achievements (points, badges, rewards shop, family reward requests, staff fulfilment), inter-class competitions with class scores, **Character Builders** weekly challenges with student reflections and teacher nominations.
- **AI study coach:** Gemini-backed study helper for families (and preview for admins) with daily quota, safety screening, no-homework policy and an offline guidance fallback; works without a key.
- **Finance:** fee categories, family fee balances, online Paystack payments (server-verified), manual payments, fee analytics, result fee gate; Super Admin-only payment settings page with private keys.
- **Security:** RLS on every portal table, role helpers, server-action-only family writes with direct browser writes blocked, answer keys stripped before reaching students/parents, privilege-escalation trigger on profiles, server-side validation and guards on every server action.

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
├── public/assets/                 # 9 asset folders + illustrative SVG placeholders + README files
│   ├── logo/ hero/ students/ classrooms/ facilities/
│   └── boarding/ activities/ gallery/ events/
├── scripts/
│   ├── create-admin.mjs           # Create/promote the initial Super Administrator
│   ├── smoke.mjs                  # End-to-end smoke test (pages, forms, RLS)
│   ├── verify-roles.mjs           # Role + RLS verification against Supabase
│   ├── verify-admin-pages.mjs     # Authenticated admin page + guard verification
│   └── verify-portal.mjs          # Portal end-to-end: pages, roles, answer-key hiding, RLS, study coach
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
│   │   ├── portal/                # PortalShell, ui, QuestionsBuilder, AssessmentRunner, AssessmentViews, TutorChat, etc.
│   │   ├── public/                # Header, footer, hero, forms, gallery, share buttons, article body, etc.
│   │   └── ui/                    # Reveal (Framer Motion), SectionHeading
│   ├── lib/
│   │   ├── supabase/              # browser, server, middleware, public (anon), admin (service-role) clients
│   │   ├── portal/                # access, auth, types, fees, grading, payments, data, utils helpers
│   │   ├── actions helpers        # auth.ts, rate-limit.ts, validation.ts (zod)
│   │   ├── content.ts             # Typed content queries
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
```

`smoke.mjs` and `verify-admin-pages.mjs` default to `http://localhost:3000`. For deployed checks, pass the base URL as shown. They read credentials from `.env.local` and (for admin checks) `ADMIN_CREDENTIALS.txt` or `ADMIN_EMAIL`/`ADMIN_PASSWORD` env vars. `verify-roles.mjs` creates temporary staff accounts and deletes them afterwards.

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

See [docs/PORTAL_GUIDE.md](docs/PORTAL_GUIDE.md) for the full portal access matrix, features, payment/study coach setup and security notes.

Security measures:

- **RLS enabled on every table.** Public reads limited to published content; `news_posts` also requires `status = 'published'` and `published_at <= now()`. Hidden content is visible only to authenticated staff.
- **Public forms insert only.** Anonymous visitors can insert enquiries/messages (with database-level length checks) but cannot select, update or delete them. Only Website Admins/Super Admins can read inbox data.
- **Settings write** restricted to managers; **profiles select** limited to own profile or managers; role changes go through server actions that verify `super_admin` and use the service-role key server-side.
- **Storage `media` bucket:** public read, staff-only insert/update/delete, 8 MB limit, image MIME types only (JPG, PNG, WebP, GIF, SVG).
- **Server validation:** zod schemas for enquiry, contact, login, roles and news; server actions validate inputs and permissions again.
- **Rate limiting:** in-memory per-IP limit on `/api/enquiries` and `/api/contact` (6 requests per 10 minutes) plus a hidden honeypot field.
- **Middleware** refreshes sessions on every request; `/admin` pages call server guards and redirect to `/admin/login` or `/admin?denied=…`.
- No service-role key is imported into any client component. `.env.local` and `ADMIN_CREDENTIALS.txt` are git-ignored.

Operational notes:

- Database migration management: `supabase link --project-ref lwoibrgpzkxqcdadhinw` then `supabase db push` (see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)).
- Rate limiting is per serverless instance and resets on cold start — suitable as a first line of defence. For heavier abuse protection, enable Vercel WAF or a shared store (Upstash) later.
- Inboxes have no email notifications configured; staff should check `/admin/enquiries` and `/admin/messages`.

---

## 6. Content status: confirmations needed from the school

All initial content is provisional and editable from the CMS. The following items were deliberately **not invented** and should be supplied by school management:

1. **Official logo** — upload in Site settings → Branding. Until then a text wordmark is used (no unofficial logo is presented).
2. **Official photographs** — classroom, students, campus, facilities, boarding, activities, events. Six clearly labelled illustrative SVG placeholders are in the gallery (`is_placeholder = true`) and should be deleted or replaced with real photos. Hero, welcome, environment, boarding and about section images also use labelled illustrative placeholders until replaced.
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

Deployed to Vercel (project `boapetglobal-9012/cha-web`): https://cha-web-iota.vercel.app

GitHub repo target: https://github.com/Cebener1/cha-web — **push is pending** because every GitHub account available on this machine has READ-only permission on that repository. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#4-github-status-and-how-to-push) for exactly how to finish the push once write access is granted.

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for environment variables, redeploying, custom domains, Supabase migration steps and GitHub instructions.

---

## 8. Verification summary

The following were executed against the live deployment on Vercel:

- `npm run typecheck` — passed
- `npm run build` — passed (Next.js 15.5.31)
- `scripts/smoke.mjs https://cha-web-iota.vercel.app` with `SMOKE_WRITE=1` — all 24 checks passed (all public pages, sitemap, robots, admin redirect, login page, 404, form validation, honeypot, real enquiry + contact inserts, cleanup, RLS checks that anonymous users cannot read inboxes)
- `scripts/verify-roles.mjs` — all 13 checks passed (Super Admin sign-in, editor and website-admin RLS matrix)
- `scripts/verify-admin-pages.mjs https://cha-web-iota.vercel.app` — all 22 checks passed (all 14 admin pages render for Super Admin; Content Editor is allowed content pages and redirected away from settings/enquiries/messages/users)
- `scripts/verify-portal.mjs https://cha-web-iota.vercel.app` and `http://localhost:3000` — all 221 checks passed on both the final production deployment and the rebuilt local production server (role/page access for portal roles, answer-key hiding, study coach refusal and live answer path, parent/student scoping, direct-write blocks, genuine-submission regrade block, reward-redemption safeguards, privilege trigger, Payment settings privacy, plus cleanup of temporary users/data)

Local development note: the dev server on this particular machine hit Node's default heap limit while compiling, while `next build` succeeded with `NODE_OPTIONS=--max-old-space-size=2048`; production on Vercel built normally. If `npm run dev` runs out of memory locally, use that environment variable.

Full report: [docs/PROJECT_REPORT.md](docs/PROJECT_REPORT.md).

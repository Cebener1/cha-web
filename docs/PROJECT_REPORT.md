# Creative Hands Academy Website & CMS — Project Report

Date: 25 December 2026

## 1. Summary

A complete, premium school website and CMS for **Creative Hands Academy (CHA)**, Oye-Ekiti, Ekiti State, was built as a new Next.js application at `G:\CHA\cha-web`, backed by Supabase project `CHa` (`lwoibrgpzkxqcdadhinw`) and deployed to Vercel.

- **Live website:** https://cha-web-iota.vercel.app
- **Admin CMS:** https://cha-web-iota.vercel.app/admin/login
- **Vercel project:** `boapetglobal-9012/cha-web`
- **Source:** `G:\CHA\cha-web` (local Git repository, branch `main`, initial commit ready)
- **GitHub:** https://github.com/Cebener1/cha-web — push blocked by repository permissions (see §9)

`G:\KOK\kok-portal` was used only as a read-only reference for portal/CMS patterns and left untouched (still clean at commit `8668b2c`). No files in `G:\KOK` were modified.

## 2. What was delivered

### Public website (9 pages + article pages + system routes)

1. **Home** – premium hero with headline/supporting text, feature strip, welcome, educational philosophy, why-choose-us cards, academic programmes, learning environment, boarding, student life, gallery preview, news preview, testimonials, admissions CTA, contact cards.
2. **About Us** – introduction, story, mission, vision, core values, educational philosophy, leadership profiles (honest empty state until confirmed profiles are published).
3. **Academics** – introduction and programme cards with age range, description and learning objectives (honest empty state until programmes are published).
4. **Admissions** – live admission enquiry form with validation/success states, direct call/WhatsApp/visit options, application process steps, requirements and FAQs.
5. **Boarding Facilities** – introduction, six boarding information sections (accommodation, welfare, supervision, daily routines, safety, meals), boarding enquiry CTAs.
6. **Student Life** – confirmed activities list plus seven activity-area cards (sports, creative activities, arts & crafts, cultural activities, clubs & societies, competitions, school events), enquiry CTA.
7. **Gallery** – category filters, responsive image grid, keyboard-accessible lightbox, placeholder labelling notice.
8. **News & Events** – search, category filters, article cards, empty and no-results states.
9. **News article** – formatted article body, featured image, share buttons (WhatsApp, Facebook, X, copy link), related articles, NewsArticle JSON-LD, per-article SEO metadata.
10. **Contact Us** – address with Google Maps directions, tap-to-call numbers, email once added, WhatsApp chat link, social links, working contact form, Google Maps embed and admission CTA.
11. **404 page**, **sitemap.xml** (dynamic, includes published articles), **robots.txt** (disallows `/admin` and `/api/`).

Design system: deep royal blue, golden yellow, warm orange, white and very light blue; Poppins headings + Inter body (Google Fonts via `next/font`); reusable colour tokens, buttons, cards, section headings; Framer Motion reveals and page loader; accessible skip link, focus rings, semantic landmarks, reduced-motion support, mobile-first responsive layouts.

### Admin CMS

1. Dashboard overview with counts and a live content-readiness checklist
2. Website pages editor for Home, About, Academics intro, Admissions, Boarding, Student Life, Gallery intro, News intro, Contact intro (title, subtitle, body, image upload, repeatable items/cards, sort order, publish/hide)
3. Academic programmes manager (create/edit/delete)
4. Student life activities manager (create/edit/delete) plus student-life area editing under pages
5. Gallery manager (images + categories; upload/replace/delete; placeholder flag; captions; alt text)
6. News & events manager (list with status filters and search; create/edit/delete; draft/scheduled/published; featured image; SEO fields)
7. Testimonials manager (create/edit/delete)
8. Leadership profiles manager (create/edit/delete)
9. Admission enquiries inbox (statuses New/Contacted/Closed, call/email links, delete)
10. Contact messages inbox (statuses New/Read/Replied/Closed, reply-by-email link, delete)
11. Website settings (school info, contact details, WhatsApp, logo, social links, Google Maps embed, footer note, default SEO, social share image)
12. Users & roles (Super Admin only): create accounts, update name/role, delete accounts, with self-protection rules
13. Role-based navigation filtering and server-side guards

### Backend

- Supabase Postgres schema with 12 tables, indexes, triggers and RLS on every table
- Supabase Auth email/password for staff; middleware refreshes sessions; admin layout and server actions re-check roles
- Supabase Storage `media` bucket (public read, staff write, 8 MB limit, image MIME types)
- Server actions with server-side permission checks and `revalidatePath` cache refresh
- API routes `/api/enquiries` and `/api/contact` with zod validation, honeypot and per-IP rate limiting (6 per 10 minutes)
- Seed content for every page (provisional, honest wording) and 6 labelled illustrative gallery placeholders
- Scripts: `create-admin.mjs`, `smoke.mjs`, `verify-roles.mjs`, `verify-admin-pages.mjs`
- Documentation: `README.md`, `docs/DEPLOYMENT.md`, `docs/CMS_GUIDE.md`, this report
- `.env.example` and pre-populated local `.env.local` (git-ignored)

## 3. Honesty and content policy

Only the publicly listed school information was used (name, address, phone numbers, Facebook URL, general description, boarding mention). Nothing was invented about:

- founding year, history dates or milestones
- accreditation, examination results, awards or achievements
- staff names, leadership or management
- school levels, curriculum, fees or academic calendar
- testimonials, alumni or enrolment figures

Where confirmed content does not exist yet:

- Programmes and leadership show “coming soon” states with a contact link
- Activities, testimonials and news show friendly empty states
- Images use clearly labelled illustrative SVG placeholders (`Temporary illustrative image — official school photograph pending`, `Illustrative placeholder`, gallery notice)
- The logo is a text wordmark (no fake logo); staff upload the official logo in Settings
- No dead links: social icons render only when a URL is configured; all form submissions work

## 4. Security implementation

| Layer | Measures |
| --- | --- |
| Authentication | Supabase Auth email/password; no public sign-up; sessions refreshed by middleware; login form validates and checks profile before entering admin |
| Authorisation (app) | `requireStaff`, `requireManager`, `requireSuperAdmin` server guards on every admin page; `requireStaffAction`, `requireManagerAction`, `requireSuperAdminAction` on every server action |
| Authorisation (DB) | RLS enabled on all tables; public reads limited to published content and future-dated news hidden; staff write vs manager-only tables enforced via `is_staff()` and `can_manage()` security-definer helpers |
| Inboxes | Anonymous insert only with length checks; select/update/delete restricted to managers |
| User management | Service-role key used only server-side after a Super Admin check; cannot delete self or remove own Super Admin role |
| Storage | Public read, staff-only writes, 8 MB limit, image MIME types only |
| Forms | zod validation server-side, honeypot field, in-memory rate limiting, generic error messages, no secrets in responses |
| Headers/links | External links use `noopener noreferrer`; URL fields validated in settings; no dangerouslySetInnerHTML for user content except JSON-LD built from controlled fields |
| Secrets | `.env.local`, `ADMIN_CREDENTIALS.txt`, `.vercel`, `vercel-deploy.log` git-ignored; service-role key absent from client bundles |

## 5. Verification results

All checks below were run and passed after the final deployment:

### Build and types

- `npx tsc --noEmit` — passed with no errors
- `npm run build` — passed (Next.js 15.5.31, compiled successfully, all routes generated)

### Production smoke test — `node scripts/smoke.mjs https://cha-web-iota.vercel.app` (`SMOKE_WRITE=1`)

24/24 checks passed:

- All 9 public pages return 200 and contain their expected content (including placeholder labels and empty states)
- `/sitemap.xml` and `/robots.txt` correct
- `/admin` (unauthenticated) redirects (307) to `/admin/login`
- `/admin/login` renders
- Unknown route returns 404
- `/api/enquiries` rejects invalid payload (400)
- `/api/enquiries` silently accepts honeypot submission (200, nothing stored)
- Real admission enquiry stores successfully (200 + row confirmed via service role)
- Real contact message stores successfully (200 + row confirmed)
- Anonymous cannot read `admission_enquiries` or `contact_messages` (RLS)
- Anonymous can read `site_settings` and published `content_blocks`
- Test rows deleted after verification

### Role & RLS verification — `node scripts/verify-roles.mjs`

13/13 checks passed:

- Super Admin sign-in works and profile role is `super_admin`; can read enquiries and blocks
- Content Editor: can read and create content blocks; cannot read enquiries; cannot read contact messages; cannot update site settings; only sees own profile
- Website Admin: can read enquiries and contact messages; can update site settings; public settings remain readable by anonymous visitors
- Temporary test users and test content were deleted afterwards

### Authenticated admin pages — `node scripts/verify-admin-pages.mjs https://cha-web-iota.vercel.app`

22/22 checks passed:

- Super Admin receives 200 on all 14 admin pages: `/admin`, `/admin/pages/home`, `/admin/pages/about`, `/admin/academics`, `/admin/student-life`, `/admin/gallery`, `/admin/news`, `/admin/news/new`, `/admin/testimonials`, `/admin/leadership`, `/admin/enquiries`, `/admin/messages`, `/admin/settings`, `/admin/users`
- Content Editor receives 200 on allowed pages (`/admin`, pages, gallery, news)
- Content Editor is redirected away from `/admin/settings`, `/admin/enquiries` and `/admin/messages` (`?denied=manager`) and `/admin/users` (`?denied=super_admin`)
- Temporary test editor was deleted afterwards

### Not exhaustively browser-tested

Full interactive browser automation (clicking every form button, drag/drop, lightbox on mobile devices) was not run on this machine. The underlying API inserts, RLS policies, auth cookie sessions and all admin page renders were verified as above. Server-action mutations share the same permission checks and RLS policies; a quick manual pass through the CMS after first sign-in is recommended.

## 6. Initial administrator account

- **Email:** `cashbacksnow+me@gmail.com`
- **Role:** Super Administrator
- **Password:** stored in `G:\CHA\cha-web\ADMIN_CREDENTIALS.txt` (git-ignored). This was generated as a strong random password and also written to the auth user.

Please change this password after first sign-in (Supabase Dashboard → Authentication → Users → update password) and store it in a password manager. Additional staff accounts can then be created from **Admin → Users & roles**.

## 7. Asset folders

Prepared under `public/assets/` with a `README.txt` in each:

`logo/`, `hero/`, `students/`, `classrooms/`, `facilities/`, `boarding/`, `activities/`, `gallery/`, `events/`

Existing illustrative placeholders:

- `public/assets/hero/placeholder-hero.svg`
- `public/assets/gallery/placeholder-1.svg` … `placeholder-6.svg`

### Facebook page inspection

The public page `https://www.facebook.com/creativehandsacademy` was checked; without logging in it returned only the page name/title (“Creative Hands Academy, Oye - Ekiti, Ekiti State. | Oye”). No logo or photographs were publicly downloadable, and access restrictions were not bypassed. The CMS upload areas are ready for the school to supply the original logo and genuine photographs.

## 8. Items requiring confirmation or input from the school

| # | Item | Where to update |
| --- | --- | --- |
| 1 | Official school logo | Admin → Site settings → Branding |
| 2 | Genuine photographs for hero, welcome, environment, boarding, about, gallery, programmes, activities, news | Respective managers; replace placeholders and untick “placeholder” |
| 3 | Confirmed school levels / programmes, age ranges, curriculum and objectives | Admin → Programmes |
| 4 | Leadership/management names, roles, bios, photos | Admin → Leadership |
| 5 | Confirmed student activities, clubs, sports, events | Admin → Student life + Website pages → Student Life |
| 6 | Parent testimonials (with permission) | Admin → Testimonials |
| 7 | News articles and announcements | Admin → News & events |
| 8 | School email address, verified phone numbers, WhatsApp number | Admin → Site settings |
| 9 | Other social media URLs (Instagram, X, YouTube) | Admin → Site settings / Social media |
| 10 | Confirmed boarding details (accommodation, welfare, routines, safety, meals) | Website pages → Boarding |
| 11 | Confirmed admissions process, requirements and FAQs | Website pages → Admissions |
| 12 | Official Google Maps embed URL | Admin → Site settings |
| 13 | Review provisional wording across all pages | Website pages editor |

## 9. Blockers and pending items

1. **GitHub push blocked.** The repo `Cebener1/cha-web` is empty and present on GitHub, but all nine GitHub accounts authenticated on this machine have only READ permission (verified again on 25 Dec 2026). The local repository is committed on `main` with remote `origin` set. To finish: grant write/collaborator access to a usable account, or push to a repo under an account with write access (exact commands in `docs/DEPLOYMENT.md` §4). After pushing, connect the GitHub repo to Vercel for automatic deploys if desired.
2. **Vercel account mismatch to confirm.** Deployment was made with the logged-in CLI account `boapetglobal-9012`, not the `cashbacksnow+me@gmail.com` account named in the credentials file. If `boapetglobal-9012` is not the intended owner, transfer the project or redeploy under the correct Vercel account and update `NEXT_PUBLIC_SITE_URL`.
3. **Custom domain not configured.** The site uses the Vercel subdomain `cha-web-iota.vercel.app`. Add the school's real domain in Vercel and update `NEXT_PUBLIC_SITE_URL`, then submit the sitemap in Google Search Console.
4. **No transactional email notifications.** New enquiries/messages are stored in the CMS only; staff must check the dashboard. Adding email notifications (e.g. Resend) would be a useful next enhancement.
5. **Rate limiting is in-memory per instance.** Fine as a basic control; consider Vercel WAF or Upstash for stricter, shared limits if the site attracts abuse.
6. **Rate limiting / testing IP note:** end-to-end tests used the same IP as this machine; the limits (6 per 10 minutes per route) were not exceeded during verification, but normal office NAT users share the same limit — if many parents submit from one school network this may need raising or replacing with a shared store.
7. **Dev-server memory on this build machine.** `next dev` hit Node's default heap limit while compiling on this specific machine; production build and Vercel deployment are fine. Use `NODE_OPTIONS=--max-old-space-size=2048` locally if needed.
8. **Server actions UI interactions** were verified by typecheck/build, RLS tests and authenticated page renders rather than full browser clicks (see §5).

## 10. Recommended next steps

1. Share the live URL with school management for review.
2. Sign in to the CMS, change the admin password, and create staff accounts with appropriate roles.
3. Upload the official logo and genuine photographs; replace gallery placeholders.
4. Publish confirmed programmes, leadership profiles, activities, admissions/boarding details and the first news article.
5. Provide confirmed contact email, social links and map embed.
6. Resolve GitHub write access and push the repository; connect Vercel to GitHub.
7. Connect the school's domain and Google Search Console; submit `sitemap.xml`.
8. Optional enhancements: email notifications for enquiries/messages, analytics, a fees page if approved, downloadable admission forms, and a shared rate-limit store.

## 11. Project references

- `README.md` — overview, setup, structure, commands, verification summary
- `docs/DEPLOYMENT.md` — Vercel/Supabase operations, env vars, custom domain, GitHub push instructions, troubleshooting
- `docs/CMS_GUIDE.md` — staff guide for every CMS area and role
- `supabase/migrations/20261225000000_initial_schema.sql` — database schema, RLS, storage and seed data
- `scripts/` — admin creation, smoke, role and admin-page verification scripts

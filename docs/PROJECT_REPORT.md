# Creative Hands Academy Website & CMS — Project Report

Date: 27 December 2026

## 1. Summary

A complete, premium school website, CMS and **school portal** for **Creative Hands Academy (CHA)**, Oye-Ekiti, Ekiti State, was built as a new Next.js application at `G:\CHA\cha-web`, backed by Supabase project `CHa` (`lwoibrgpzkxqcdadhinw`) and deployed to Vercel.

- **Live website:** https://cha-web-iota.vercel.app (custom domain `https://cha.com.ng` attached to Vercel and set as canonical, but public DNS is still pending — see §9)
- **Admin CMS:** https://cha-web-iota.vercel.app/admin/login
- **School portal:** https://cha-web-iota.vercel.app/portal/login
- **Latest production deployment:** `dpl_6PYfzNusGyvpEXaSrhPAWauAYjMK` (27 Dec 2026, commit `98f395c`, animated school-logo fill-up page loaders for public pages, portal/admin route transitions and the first-visit brand intro; earlier `dpl_AW8CquLS3BmsPuUKrTR5UPAhyrXr` for `1d3ba76`, bank-transfer/POS payment approval, top-right profile menu and Present/Absent-only attendance; earlier `dpl_8Q84amuTDumiucidoDQqmTYgbiH2` for `0505a8c` night-mode hover contrast fix, `dpl_DztXCSBXuhYhoTLbjSRvuws1Memh` for `f73c6d4` real school logo favicon, `dpl_26VjrYtPaySMU5MPdhdMQTGcHWhF` for `cf0e3ad`, `dpl_2pZshe7jzdKkvb4FGMaTifXyvYDh` for `6668134`, `dpl_BAKCangeK88h6qF9pnXjrmuWQKQu` for `2151d36` and `dpl_CVCSW2T7Eo3XEPBpGpqftdvnYKaC` for commits `af7952f`, `c70ce86`)
- **Vercel project:** `boapetglobal-9012/cha-web`
- **Source:** `G:\CHA\cha-web` (local Git repository, branch `main`)
- **GitHub:** https://github.com/Cebener1/cha-web — `main` pushed as owner `Cebener1` (automatic Vercel deploys not connected yet)

`G:\KOK\kok-portal` was used only as a read-only reference for portal/CMS patterns and left untouched (still clean at commit `8668b2c`). No files in `G:\KOK` were modified.

## 2. What was delivered

### Public website (9 pages + article pages + system routes)

1. **Home** – CMS-managed full-width hero typing slider (each slide pairs its own picture with a headline and supporting text that type out letter by letter, hold, then switch to the next slide; typing speed and hold time per slide are editable in the CMS), feature strip, welcome, educational philosophy, why-choose-us cards, academic programmes, learning environment, boarding, student life, gallery preview, news preview, testimonials, admissions CTA, contact cards.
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

### School portal (`/portal`)

A full KOK-style single-school portal adapted for CHA on the same Supabase project. `/admin` remains the website CMS; `/portal` is the role-aware school portal for `super_admin`, `school_admin`, `registrar`, `accountant`, `teacher`, `librarian`, `parent` and `student`. Full guide: `docs/PORTAL_GUIDE.md`.

1. **Portal sign-in** at `/portal/login` (separate from `/admin/login`); password change on My profile; Team & accounts for creating staff/parent/student accounts, resetting temporary passwords and deactivating accounts.
2. **Dashboard & announcements** — role-aware overview, announcements with audience (Everyone, Parents, Students, Staff), class filter and optional scheduling; staff inboxes for admissions and contact messages.
3. **Students & admissions** — student records with class, guardian/emergency contacts, status workflow, parent/guardian links and linked student login accounts; convert admission enquiries into student records.
4. **Academic records** — students, classes/subjects/session/term settings, results with draft/publish workflow and fee gate, attendance, timetable, progress summaries.
5. **Learning** — learning materials, assignments with optional auto-marked questions and external file links, weekly quizzes and CBT tests with a shared timed assessment runner, server-side marking and attempt limits; answer keys are stripped from family views.
6. **Library & reading club** — library catalogue/loans and reading resources with comprehension questions, auto-marking and reading points.
7. **Achievements & wellbeing** — points ledger, manual award/deduct, badges, rewards shop and redemption approval, inter-class competitions with class scores, Character Builders challenges/reflections/nominations.
8. **AI study coach** — `/portal/tutor` and `POST /api/portal/tutor` backed by Google Gemini with atomic daily quota in Postgres, safety screening, no-homework policy and offline guidance fallback.
9. **Finance** — fee categories, per-student summaries/balances, manual payments, fee analytics, Paystack online payment initialization and server-verified callback; Payment settings (Paystack keys) restricted to Super Admin.
10. **Security** — server guards and RLS on every portal table, profile privilege guard trigger, family-scoped reads, and server-action-only family writes with direct browser writes blocked for submissions/attempts/reading/character entries/library loans.

### Latest enhancements (25 December 2026)

1. **Real school images** – 23 supplied files from `G:\CHA Images` were optimised into `public/assets/cha/` (logo, hero, about, campus/garden/sculpture, pupils, cultural and classroom artwork photos), plus a transparent `logo.png` derived from the supplied emblem, and registered in `src/lib/images.ts`. Public pages, section content blocks, Open Graph defaults and 16 seeded gallery images use them; the six illustrative gallery placeholders were removed from the DB. Placeholder labels now appear only when an image is missing or set to a placeholder URL. Captions describe only what is visible in each photo.
2. **Day/night theme** — class-based Tailwind dark mode with a pre-paint `ThemeScript` (no flash), `ThemeToggle` in the public header, admin sidebar, portal header and both login pages, persisted in `localStorage` (`cha-theme`) and defaulting to `prefers-color-scheme`. Extensive dark-mode styling and card hover/reveal animations were added in `globals.css`; `Reveal`/`FadeIn` respect reduced motion.
3. **School-section separation** — **Nursery & Primary** (`nursery_primary`) vs **High/Secondary School** (`high_school`), with whole-school/family accounts as `all`. Staff profiles, content blocks and collections, students, results, attendance, timetable, learning, fees, library, achievements, competitions and subject uniqueness are section-aware. `getPortalClient()` scopes reads for section-scoped staff; Postgres `enforce_division_scope()` triggers enforce section access on writes and coerce blank/`all` rows to the actor's section; `guard_profile_division()` blocks non-super-admin division changes. Whole-school staff get a header `DivisionSwitcher` (`cha_portal_division` cookie); section-scoped staff are pinned and have no switcher; families keep their linked children across sections under existing RLS. The public homepage gained a `SchoolSections` showcase naming both sections.
4. **KOK-style demo portal data + demo accounts** — `scripts/seed-demo.mjs` seeded 15 demo accounts, classes (Nursery 1–2, Primary 1–6, JSS 1–3, SS 1–3), subjects, linked students/guardians, fees/payments, announcements, timetable, materials, assignments, quizzes/CBTs, results, attendance, library/reading, badges/rewards/points, competitions/scores and Character Builders challenges, separated into both school sections. Credentials (shared password) are in git-ignored `DEMO_ACCOUNTS.txt` and are not committed.
5. **Temporary domain and canonical URL** — Vercel domain `cha.com.ng` added to the project; `NEXT_PUBLIC_SITE_URL` (Vercel Production/Preview/Development and local env) defaults to `https://cha.com.ng`; `getSiteUrl()` falls back to it; Supabase Auth Site URL and redirect allowlist updated to include `cha.com.ng`/`www.cha.com.ng`, existing Vercel aliases and localhost. Public DNS for `cha.com.ng` is not configured yet (see §9).
6. **Team management scoping** — `/portal/team` now shows a school-section selector/badge; section-scoped school admins cannot create/edit/delete staff outside their section; self role/active/section changes remain blocked; whole-school and family accounts stay `all`.
7. **Verification scripts** — `scripts/smoke.mjs` updated for real images, school sections and theme; new `scripts/verify-divisions.mjs` verifies section scoping, switcher cookie, team-list scoping, REST write triggers and theme; all passed against the latest production deployment (see §5).

8. **Modern portal & CMS UI** - shared compact primitives in `src/components/portal/ui.tsx` (compact headers, collapsible `Panel`, `Collapsible`, `StatCard`, `LinkTile`, `Badge`, `EmptyState`, `PageTabs`) and `PortalIcon.tsx`; `PortalShell` and `AdminShell` now use a pinned Dashboard, accordion navigation groups (active group open), a mobile top bar with drawer and bottom quick navigation, avatar + theme controls and animated page transitions. Long portal pages (`progress`, `attendance`, `fee-analytics`, `tutor`, dashboard announcements/quick links, etc.) gained collapsible panels, and the public header/footer include portal login links. Global styles add button sheen, active/press feedback, image zoom, page-enter transitions, touch-safe bottom padding and reduced-motion guards.
9. **Profile avatars** - `AvatarUpload` on `/portal/profile` validates JPG/PNG/WebP/GIF up to 2 MB, previews/removes, and uploads via the server action to the public `media` bucket under `avatars/{userId}-{timestamp}.{ext}` using the service role after session checks; avatars appear in the portal/admin headers.
10. **Learning materials improvements** - `/portal/lms` has type tabs with counts, search and class filters, modern cards, collapsible create/edit forms and an optional file upload (PDF, Word, PowerPoint, Excel, text or image up to 10 MB, uploaded server-side to `learning/` in the `media` bucket; `next.config.ts` server-action body limit raised to 12 MB). Families only see published materials for their linked classes plus all-class materials, and never see drafts. A parent with no linked students is told that class materials cannot be shown.
11. **Student promotion engine** - `20261225010800_portal_promotion_engine.sql` adds promotion history fields and `public.promote_students(uuid[], text)`; `/portal/students` has a collapsible **Promote students to the next class** panel for super admins, school admins and registrars. Progression: Nursery 1 ? Nursery 2 ? Primary 1 ? Primary 6 ? JSS 1 (moves to `high_school`) ? JSS 2 ? JSS 3 ? SS 1 ? SS 2 ? SS 3 ? Graduated (status `graduated`, graduation date kept, class kept). The RPC validates role, target session, class/section consistency and caller section; skips non-active/unknown/already-promoted pupils; records `promotion_history` entries; and returns `{ok, session, updated, skipped}`. Migration `20261225011000_portal_promotion_section_bridge.sql` lets section-scoped admins move Primary 6 pupils into High School without tripping `enforce_division_scope()` (bypass is limited to the transaction-local actor id set by the RPC after validation).
12. **Software Owner console** - `/portal/owner` (Super Administrator only, added to `PORTAL_NAV` and `ROLE_FEATURES.super_admin`) with tabs Schools & plans, Feature overrides, Invoices, Support settings and Audit log. Migration `20261225010900_portal_owner_console.sql` creates `platform_schools`, `platform_invoices`, `platform_school_features`, `platform_audit` and `platform_settings`, seeds the Creative Hands Academy tenant and restricts all five tables to `super_admin` via RLS. Server actions (`src/actions/portal/owner.ts`) guard with `requirePortalSuperAdminAction`, use the service-role client after validation, and record audit entries. No payment secret is stored or shown. Plan/feature overrides and subscription state are tracked for billing/rollout control and are not enforced against school features at runtime yet.
13. **CBT/quiz runner polish** - `AssessmentRunner` (shared by quizzes and CBT) now shows a sticky timer/header, an answered-question count and jump navigator, highlights the last minute, warns before leaving while an attempt is open, and auto-submits at 00:00; answer keys remain server-only. CHA already had its own timed assessment engine, so KOK code was used as a parity reference rather than ported.
14. **Team & account pages** - `/portal/team` and `/admin/users` were rebuilt with compact role/group cards, grouped collapsible user lists, `?group=` filter chips, compact create/edit forms and cross-links between portal team and Website CMS accounts.

### Latest polish (26 December 2026, commits `ec0107d`, `6dedf86`, `4e6b182` and `c111605`)

15. **Public website header/footer & day-mode contrast** - removed Gallery and Boarding from the header menu (pages remain live and are linked from the footer); footer's **Quick Links** block now uses a pill-style structure with four important links (Apply for Admission, School Portal, News & Events, Contact Us), and a separate **Quick Access** column carries four different important links (About Us, Academics, Boarding Facilities, Gallery). Day-mode cards now use `.site-card`/`.card` with stronger brand-blue borders (`rgba(18,48,143,0.16)`), deeper shadows, rings on icon chips and badges, and a deeper tinted background for `bg-brand-blueSoft/60` sections so white cards stand out; dark-mode overrides remain scoped under `.dark`.
16. **Public animations** - added `drift-soft` background blobs, `tile-hover` icon chips, `arrow-slide` links/button arrows, `faq-item` open/hover states, image zoom frames, gallery pill hover/lift, header/footer hover effects and card lift across the home, about, academics, admissions, boarding, student-life, contact, news, article and gallery pages; all new motion is disabled under `prefers-reduced-motion` and neutralised on hover-less devices.
17. **Portal section switcher & Fees Daily Collection** - the header section switcher for whole-school staff now shows only **Nursery & Primary** and **High School** (no "All" option; the `all` value remains for DB/roles). `/portal/fees` gained a **Fees Daily Collection** card (Africa/Lagos day, default today, `?day=YYYY-MM-DD` picker): total collected, payment count, average, method breakdown (Cash, POS, Bank Transfer, Paystack) and the day's latest 25 completed payments; the staff dashboard shows a matching "Fees Daily Collection · Today" banner for finance-capable roles. Logic is in `src/lib/portal/daily-collection.ts`; no database migration was needed. KOK was not modified (G: drive was unavailable this round; the card is a native CHA implementation against existing `payments` rows).

18. **Full-screen portal action feedback** - every portal action (all `ActionForm` submissions, password updates, assessment submissions and Paystack start-up failures) now raises a full-screen animated overlay in `PortalShell`: a green/gold success state with an SVG check-draw, sparkles, pulse rings and auto-dismiss, or a red failure state with an SVG X-draw, error message and "Back to form" button. Success/failure events are dispatched through `notifyPortalFeedback()` in `src/components/portal/PortalFeedback.tsx`; Escape, the close button and backdrop click dismiss it, body scroll locks while open, and `prefers-reduced-motion` disables particles and motion. Inline form messages are kept as fallback.

19. **Outstanding-fee picker when recording a payment** - in `/portal/fees` -> Record a payment, selecting a student reveals a **Money owed by [student]** dropdown in the Amount column built from `summariseStudentFees` (total outstanding balance and each fee category with a balance above zero). Choosing the total fills the amount and sets the payment to general; choosing a fee category fills that category's outstanding balance and selects the matching fee category. Manual/part amounts remain editable, students with no outstanding fees see a paid-up note, and the dropdown clears when the student changes or the form resets after a successful save (`src/components/portal/PaymentRecordFields.tsx`).

### Latest feature round (26 December 2026, commits `af7952f`, `c70ce86`)

20. **CMS-managed hero typing slider** - the homepage hero is now a stacked-photo slider driven by the `hero` content block's `items` (`src/components/public/HeroSlider.tsx`). Each slide carries its own `image_url`, `title`, `text`, typing speed `type_ms` (ms per letter, clamped 10-250, default 45) and `hold_ms` (how long the completed slide stays before switching, clamped 800-30000, default 4500). The headline types first, then the supporting text, then the slide holds and cross-fades to the next slide's picture while the new text types out. Dots, a pause/play control and an `01 / 03` counter are included; `prefers-reduced-motion` disables typing and auto-advance (manual dots still work) and a single slide types once then stays. Existing hero fields still act as fallback: CMS `items` win, a legacy title/subtitle/image block becomes slide 1 followed by built-in defaults, and a fresh install uses `DEFAULT_HERO_SLIDES` in `src/lib/defaults.ts`. The DB hero block was seeded with three slides (`hero.jpg`, `pupils-cultural.jpg`, `pupils-mural.jpg`). Staff edit slides in Admin -> Website pages -> Homepage via the new `src/components/admin/HeroSlidesEditor.tsx` (add/remove/reorder slides, image upload, headline, supporting text, typing speed and hold seconds per slide; slide 1 mirrors the block's title/subtitle/image). `src/actions/blocks.ts` only accepts `image_url`, `type_ms` and `hold_ms` in `items`.
21. **Transparent logo & portal branding** - `public/assets/cha/logo.png` is a transparent PNG generated from the supplied emblem (border flood-fill plus rim colour de-matting), replacing white-boxed logo presentations across the public header/footer/loader and portal. `site_settings.logo_url` is now `/assets/cha/logo.png`; `CHA_IMAGES.logoJpg = '/assets/cha/logo.jpg'` is retained for legacy links and the homepage `School` JSON-LD. `PortalShell` receives `logoUrl` from the portal layout and shows the transparent logo in the mobile top bar, mobile drawer and desktop sidebar instead of the CHA gradient square; `/portal/login` and `/admin/login` show the same logo with no white wrapper, and the footer/loader white wrappers were removed.
22. **Longer footer tagline** - the footer tagline is now: "Nurturing creativity, building strong character, and inspiring academic excellence. At Creative Hands Academy, we empower every child to discover their unique potential, develop confidence, embrace innovation, and grow into responsible individuals equipped to make a positive impact on the world." It lives in `SCHOOL_TAGLINE` (`src/lib/defaults.ts`), `DEFAULT_SETTINGS.tagline` and the live `site_settings.tagline`.

### Staff hover payment on portal fees (commit `af7952f`)

23. **Make payment via Paystack from the balances list** - hovering or keyboard-focusing an owing student in the **Student balances** list on `/portal/fees` pops up a **Make payment** action that starts a Paystack payment for that student's full outstanding balance (POST `/api/portal/paystack/initialize` with `student_id`; the server computes the balance, never the client). It is available only to staff with `canManage(role, 'fees')` (Super Admin, School Admin, Accountant) and only for students in the caller's active school section (otherwise 403); teachers/other roles get 403 and unauthenticated requests 401. Touch/keyboard devices show the action inline. The staff profile is recorded on the pending/completed payment and the receipt email prefers a linked parent account, then the guardian email. The parent/student **Pay with Paystack** flow is unchanged. Files: `src/components/portal/StudentBalanceList.tsx`, `src/app/portal/(dashboard)/fees/page.tsx`, `src/app/api/portal/paystack/initialize/route.ts`.

### Portal speed, mobile compactness, CBT paging & payment feedback (26 December 2026, commit `cf0e3ad`)

24. **Dashboard cards link to their pages** - every `StatCard` on the family and staff dashboards at `/portal` now links to its matching page: family Linked students -> `/portal/profile`, Outstanding fees -> `/portal/fees`, Announcements -> `/portal/announcements`, Available tools -> `/portal#quick-links`; staff Active students -> `/portal/students`, Open applications -> `/portal/admissions`, Fees collected -> `/portal/fee-analytics`, Outstanding fees -> `/portal/fees`, Active classes/subjects -> `/portal/academics`, Announcements -> `/portal/announcements`, Available tools -> `/portal#quick-links`. The quick-link panels carry `id="quick-links"` with `scroll-mt-20` so dashboard anchors land below the sticky header. `StatCard` renders as a `Link` when given an `href` (`src/components/portal/ui.tsx`), with hover lift and pressed feedback.

25. **CBT tests show one question per page** - `AssessmentRunner` (`src/components/portal/AssessmentRunner.tsx`) accepts `paged` (passed as `assessment.kind === 'cbt'` from `AssessmentViews`). In paged mode, only the current question's `fieldset` is visible; the inactive fieldsets stay mounted with `hidden` so typed answers remain in the form and submit with the rest. The pager row has **Previous** and **Next** buttons, with **Submit answers** shown only on the last question; the question navigator chips are buttons that jump directly to a question, the current question gets a gold ring, the header shows `Question X of Y · N of M answered`, and changing pages scrolls the form back to the top. Weekly quizzes keep the all-questions-on-one-page layout, and timer auto-submit (`requestSubmit`) is unchanged in both modes.

26. **Compact mobile portal & correct mobile keyboards** - shared portal UI (`src/components/portal/ui.tsx`: `PortalPageHeader`, `Panel`, `Collapsible`, `StatCard`, `LinkTile`, `EmptyState`, `Notice`) and portal/admin cards, lists, fee daily collection cards, student balance rows, forms and the portal shell use smaller padding, radii and type on mobile with the previous desktop styling restored from `sm` upward. Dashboard and stat grids use two columns on phones (`grid-cols-2 gap-2`), stat-card hint text and icon chips are hidden on phones, `.admin-card` is `p-3` on phones (desktop `sm:p-5`), and `PortalShell` main content uses compact padding with bottom-nav safe-area clearance. Inputs across portal, admin and public forms now set `inputMode` and related keyboard hints: numeric fields (`type="number"` counts, marks, stock, points, attempts, duration, sort order) use `numeric`, money/percentage/decimal fields (`amount`, fee, cost, pass mark, result gate percent) use `decimal`, phone fields use `tel`, URLs/emails keep their types' keyboards, and free-text alphabetical fields use `text` with `autoCapitalize="sentences"` for written answers. Assessment calculation answers use `decimal`; essay/short answers use `text`. `PortalFeedback`'s full-screen overlay is now a scrollable inner layer with a compact emblem and typography on phones so long result messages and action buttons are never clipped. The Paystack callback outcome card uses the same compact mobile rhythm.

27. **Clearer payment success page** - `/portal/payment/callback` renders a distinct white `Outcome` card with a tone-coloured ring/pill (**Confirmed**, **Not completed** or **Pending**), large heading, the amount in naira for verified payments, a readable wrapped message, a separate **Payment reference** block in monospace with `break-all select-all`, and a full-width **Back to fees & payments** button. Success messages no longer embed the reference inside prose; a previously confirmed payment says it has already been credited and thanks the payer. Repeated `reference`/`trxref` parameters from Paystack continue to be handled via `firstParam`, and the callback origin-host fix remains in place.

28. **Faster page navigation** - request-level lookups are deduplicated with React `cache()`: `getSession`, the server Supabase client, `getPortalClient`, `getSettings` and `getDivisionContext`, so the layout and page share one auth/profile/settings lookup per request. The staff dashboard starts announcements and all count/finance queries together in one `Promise.all` instead of waiting on sequential round-trips. Every portal dashboard route and admin route now has a `loading.tsx` skeleton (`RouteLoading` components) plus a small `layout.tsx` auth guard, giving immediate navigation feedback on click and enabling Next.js production prefetch of dynamic routes while preserving the same role redirects. No new database migration was required for this round (the latest portal SQL migrations remain the `2026122501xxxx` files listed below; the user also re-applied the latest SQL successfully).

29. **Real school logo favicon** (commit `f73c6d4`) - replaced the placeholder `src/app/icon.svg` with icons generated from the real transparent school logo `public/assets/cha/logo.png`: `src/app/favicon.ico` (16/32/48/64px multi-size), `src/app/icon.png` (256px browser icon) and `src/app/apple-icon.png` (180px on a white tile for iOS). Next.js emits the icon/apple-touch link tags on every public, portal and admin page; all three files return 200 with the correct content types on production deployment `dpl_DztXCSBXuhYhoTLbjSRvuws1Memh`.

30. **Night-mode hover contrast for cards and links** (commit `0505a8c`) - hovering a portal card in dark mode could apply a light Tailwind hover background (for example `hover:bg-white` on the Daily Collection method tiles on `/portal/fees`) while the dark-mode text overrides kept text light, making labels and amounts wash out. `src/app/globals.css` now has dark overrides for the light hover surfaces (`hover:bg-white`, `hover:bg-slate-50/60-80`, opacity variants of `hover:bg-brand-blueSoft`, `hover:bg-blue-50/100`, `hover:bg-emerald-50/100`, `hover:bg-red-50` and `hover:bg-rose-50`) so they stay dark/tinted; matching dark-mode hover text overrides keep `hover:text-brand-blue`, `hover:text-brand-blueDark`, `group-hover:text-brand-blue` and `hover:text-red-500` readable, and light status text (`text-emerald-600/900`, `text-red-600`, `text-rose-600/800`) is adjusted for dark surfaces. Light mode is unchanged, and production deployment `dpl_8Q84amuTDumiucidoDQqmTYgbiH2` serves the overrides.
31. **Bank-transfer/POS payment approval, top-right profile menu and Present/Absent-only attendance** (commit `1d3ba76`, deployment `dpl_AW8CquLS3BmsPuUKrTR5UPAhyrXr`) - (a) **Payment approval:** students and parents can submit bank-transfer or POS payments from `/portal/fees` (**Submit a bank transfer or POS payment** → **Submit for approval**). `submitManualPaymentAction` in `src/actions/portal/fees.ts` validates the linked student (via `getPortalClient()` RLS), active class-matching fee category, amount (₦0.01–₦10,000,000), method (`bank_transfer`/`pos`), bank/POS reference (3–80 chars, uppercased and duplicate-checked per student among pending/completed rows), optional paid date (not more than 36h ahead) and notes, then inserts a `pending` row with `submitted_by` and `external_reference` through the service-role client (families still cannot insert/approve payments directly under RLS). Pending/rejected rows are excluded from balances, daily collection and analytics because those count `completed` only. Staff with fees access (`accountant`, `school_admin`, `super_admin`, scoped to their active school section) get a **Payment approvals** panel: **Approve & confirm** (`approvePaymentAction`) updates `pending` → `completed` and records `recorded_by`, `reviewed_by`, `reviewed_at`; **Reject submission** (`rejectPaymentAction`) updates `pending` → `rejected` with an optional `review_notes` reason; both filter `.eq('status', 'pending')` and check the updated row count to prevent double-review. Families see awaiting-approval notices, pending/confirmed status in history and the rejection reason when declined. Migration `20261227090000_portal_payment_approval_attendance.sql` (applied live to Supabase) adds `submitted_by`, `external_reference`, `reviewed_by`, `reviewed_at`, `review_notes`, extends `payments.status` with `rejected`, and adds indexes. (b) **Header & profile menu:** `PortalShell.tsx` moves the mobile hamburger to the **top-left** and adds a top-right **ProfileMenu** avatar/chevron trigger (square avatar tile with initial fallback) opening a dropdown with name, email, role badge, **My profile**, **Announcements** (when the role can access them) and **Sign out**; it closes on route change, outside pointer/touch, Escape or item click, fits inside a 390px viewport and uses the existing dark-mode surfaces. The desktop header also gets the profile dropdown at the far right. (c) **Attendance Present/Absent only:** the Late option is removed from `/portal/attendance` (status list, labels, tones, counts and stat cards), `ATTENDANCE_STATUSES` in `src/actions/portal/records.ts` allows only `present`/`absent`, existing `late` rows were migrated to `absent`, and the database check constraint allows only `present`/`absent`; legacy non-present rows render as Absent defensively. Demo seeding (`scripts/seed-demo.mjs`) now uses Present/Absent only. Verified locally with `npx tsc --noEmit`, `npm run build`, `smoke.mjs` (22/22), and a headless-Chrome CDP end-to-end run covering mobile/desktop header layout and dropdowns in light/dark mode, parent bank-transfer and POS submissions, tampered unlinked-student rejection, accountant approval/rejection with family-visible status and reason, and Present/Absent attendance UI, server validation and database storage. Verified live on deployment `dpl_AW8CquLS3BmsPuUKrTR5UPAhyrXr` with `smoke.mjs` (22/22) and `verify-portal.mjs` (**248/248** checks, including student and parent submission forms, accountant approval queue, direct-write blocks on payments, approval/rejection flows, and Present/Absent attendance constraints).
32. **Animated logo fill-up page loaders** (commit `98f395c`, deployment `dpl_6PYfzNusGyvpEXaSrhPAWauAYjMK`) - page loading states now animate the real school emblem instead of showing pulsing skeleton blocks. A shared `BrandLoadingMark` component (`src/components/BrandLoadingMark.tsx`) layers a dimmed logo silhouette with a full-colour copy clipped upward from bottom to top (`cha-logo-fill`), a rising gold shine line (`cha-logo-scan`), a rotating gold progress ring and a breathing halo, with size variants and an `on-dark` tone; the CSS keyframes, dark-mode rules and `prefers-reduced-motion` overrides live in `src/app/globals.css` (under reduced motion the logo is shown complete with no animation). Both `RouteLoading` components (`src/components/portal/RouteLoading.tsx`, `src/components/admin/RouteLoading.tsx`) render it inside `.cha-route-loading` for every portal and admin dashboard `loading.tsx`, so client-side navigation shows the logo filling in inside the existing shell over a full 1.7s cycle. A new `src/app/(public)/loading.tsx` renders the fixed full-screen `.cha-page-loading-overlay` during public route transitions, and `BrandLoader` (the once-per-session first-visit intro) uses the same fill-up mark over a fast 0.95s cycle and honours the CMS logo (`logoUrl`) when configured. Root-level loading was intentionally not added above `/admin` and `/portal` so unauthenticated redirects stay HTTP 307 (the dashboard layouts still guard access and the per-route loaders remain active); no database changes were needed. Verified with `npx tsc --noEmit`, `npm run build`, local/live `smoke.mjs` (22/22), headless Edge CDP checks (light/dark intro, in-shell portal route loader with the RSC request held, streamed route fallback, reduced motion, preserved 307 redirects) and 16 live HTML/CSS checks on `dpl_6PYfzNusGyvpEXaSrhPAWauAYjMK`.

### Backend

- Supabase Postgres schema: initial website/CMS tables plus 30+ portal tables, indexes, triggers and RLS on every table
- Supabase Auth email/password for staff and portal users; public sign-up disabled; middleware refreshes sessions; admin/portal layouts and server actions re-check roles
- Supabase Storage `media` bucket (public read, staff write, 8 MB limit, image MIME types)
- Server actions with server-side permission checks and `revalidatePath` cache refresh (CMS + `src/actions/portal/*`)
- API routes `/api/enquiries`, `/api/contact` with zod validation, honeypot and per-IP rate limiting (6 per 10 minutes); `/api/portal/tutor` (study coach) and `/api/portal/paystack/initialize` (Paystack initialization)
- Seed content for every public page (provisional, honest wording) with real school photos and 16 gallery photographs; demo portal data for both school sections seeded by `scripts/seed-demo.mjs`
- Scripts: `create-admin.mjs`, `seed-demo.mjs`, `smoke.mjs`, `verify-roles.mjs`, `verify-admin-pages.mjs`, `verify-divisions.mjs`, `verify-portal.mjs`, `verify-owner-promotion.mjs`
- Latest migrations (all applied and recorded in `supabase_migrations.schema_migrations`): `20261225010500_portal_divisions.sql`, `20261225010600_portal_records_division.sql`, `20261225010700_portal_subject_names.sql`, `20261225010800_portal_promotion_engine.sql`, `20261225010900_portal_owner_console.sql`, `20261225011000_portal_promotion_section_bridge.sql`, `20261227090000_portal_payment_approval_attendance.sql`
- Documentation: `README.md`, `docs/DEPLOYMENT.md`, `docs/CMS_GUIDE.md`, `docs/PORTAL_GUIDE.md`, this report
- `.env.example` and pre-populated local `.env.local` (git-ignored), including optional portal Paystack/Gemini variables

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
- The school's supplied logo and photographs are used on the public site and in the gallery; captions describe only what is visible in each image (no invented dates, event names or facility claims). Placeholders remain only for missing images and are clearly labelled
- Content blocks, programmes and other data not yet confirmed by the school keep honest empty states; demo portal records are labelled as demo in `DEMO_ACCOUNTS.txt` and can be replaced by school staff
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
| Portal access | `requirePortal` page guards and `requirePortalAction`/`requirePortalManageAction`/`requirePortalFeatureAction`/`requirePortalSuperAdminAction` action guards; feature matrix in `src/lib/portal/access.ts`; Paystack secret and Payment settings service-role-only |
| Portal DB | RLS on every portal table; `is_portal_staff`, `is_portal_admin`, `is_family`, `my_student_ids` helpers; family reads limited to linked children/published class content; migration `20261225010300_portal_integrity.sql` blocks direct browser student/family writes for submissions, attempts, reading, Character Builders and library loans and adds a narrow reward-redemption insert policy; `20261225010400_portal_integrity_reward_cost.sql` repairs that policy's cost check |
| Portal server actions | Role re-checked on every action; family write paths validate linked student, class, deadline, availability and grading server-side before using the service-role client; `guard_profile_privileges` trigger blocks role/active/email self-escalation; study coach quota via atomic Postgres function; Paystack callback verifies status, amount (kobo), currency and student metadata server-side |
| Headers/links | External links use `noopener noreferrer`; URL fields validated in settings; no dangerouslySetInnerHTML for user content except JSON-LD built from controlled fields |
| Secrets | `.env.local`, `ADMIN_CREDENTIALS.txt`, `DEMO_ACCOUNTS.txt`, `.vercel`, `vercel-deploy.log` git-ignored; service-role key, Paystack secret and Gemini key absent from client bundles |
| School sections | Section-scoped staff reads filtered by `getPortalClient()`; `enforce_division_scope()` triggers enforce section access/coercion on writes via REST or server actions; `guard_profile_division()` blocks non-super-admin division changes |

## 5. Verification results

The full verifier suite below ran and passed on production deployment `dpl_28WsFKgFcaLJcg5Qtgzur3Rojqjd` (commit `ec0107d`) on 26 December 2026. After the footer Quick Links (commit `6dedf86`) and Quick Access (commit `4e6b182`, `dpl_GmdDZBbEkgphxA7yy2RgoAea8eS3`) restyles and the full-screen portal action feedback (commit `c111605`, `dpl_FisoCPTSoUDcYj3VcWF5zWf71u9q`), typecheck, local production build, `smoke.mjs` (22/22), `verify-divisions.mjs` (30/30) and `verify-portal.mjs` (221/221) were re-run and passed, along with live footer checks and a client-bundle check confirming the overlay code ships; unless noted otherwise, earlier feature sections were verified on `dpl_4PwfFoKPxBp9pKcnJh72DfhtzjXa` on 25 December 2026.

Latest feature round on production deployment `dpl_CVCSW2T7Eo3XEPBpGpqftdvnYKaC` (commits `af7952f`, `c70ce86`, 26 Dec 2026): typecheck (`tsgo --noEmit`) and local `npm run build` passed; local and live `smoke.mjs` (22/22), `verify-divisions.mjs`, `verify-portal.mjs` (221/221), `verify-admin-pages.mjs`, `verify-roles.mjs` and `verify-owner-promotion.mjs` passed. Live spot-checks confirmed the homepage typing-slider markup (three slides with per-slide photos and `type_ms`/`hold_ms`), the longer footer tagline on the site and in `/admin/settings`, `/assets/cha/logo.png` in the public header/footer, portal login, portal shell and admin login with no white wrapper, the admin Homepage hero slide editor, the accountant **Make payment** action on `/portal/fees`, and `logo.png` served as `image/png`. A local `_tmp` API test verified the staff payment action (staff 200, section mismatch 403, teacher 403, parent 200, guest 401, test rows cleaned). Earlier feature sections were verified on `dpl_4PwfFoKPxBp9pKcnJh72DfhtzjXa` (25 Dec 2026) and later deployments unless noted.

Latest portal UX/performance round on production deployment `dpl_26VjrYtPaySMU5MPdhdMQTGcHWhF` (commit `cf0e3ad`, 26 Dec 2026): `tsgo --noEmit` and local `npm run build` passed; local and live `smoke.mjs` (22/22), `verify-admin-pages.mjs`, `verify-divisions.mjs`, `verify-portal.mjs` (221/221), `verify-roles.mjs` and `verify-owner-promotion.mjs` all passed. Live feature checks confirmed: linked `StatCard` anchors on parent, admin and teacher dashboards (with `/portal#quick-links` and `id="quick-links"` present), the compact phone grid classes and compact portal card/team classes, `inputMode="decimal"` on `/portal/fees` amount and CBT calculation answers, `inputMode="tel"` for team phone fields and `inputMode="text"` for names/search fields, temporary CBT and quiz assessments (created in the linked Supabase project, then deleted): CBT showed `Question 1 of 2`, one hidden fieldset, Previous, Next, navigator buttons, decimal keypad and no submit button on page 1, while the quiz showed all questions with Submit immediately and no hidden fieldsets; the callback URL with repeated `reference` params for `CHA-PS-MY4F2X25-MQDSTD` returned 200 with the **Confirmed** pill, naira amount, wrapped reference and **Back to fees & payments** button. Mobile layout changes were verified through rendered markup, CSS classes and builds rather than a physical-device browser session.

Night-mode hover contrast fix on production deployment `dpl_8Q84amuTDumiucidoDQqmTYgbiH2` (commit `0505a8c`, 27 Dec 2026): `tsgo --noEmit` and local `npm run build` passed; local and live `smoke.mjs` (22/22) and `verify-portal.mjs` (221/221) passed. The built and live production CSS contain the dark hover surface and hover text rules. A headless Chrome check of the local production server in dark mode on `/portal/fees` confirmed the Daily Collection method tile hover resolves to `rgba(148, 163, 184, 0.12)` over the panel `rgb(13, 26, 58)` while the amount stays `rgb(238, 243, 255)` and labels remain muted light blue (no white flash); a hovered quick-link item on `/portal` resolves to `rgba(29, 70, 184, 0.32)` with text `rgb(157, 185, 255)`. No SQL migration or environment change was needed.

Paystack callback fix on production deployment `dpl_BAKCangeK88h6qF9pnXjrmuWQKQu` (commit `2151d36`, 26 Dec 2026): a student's Paystack test payment succeeded at Paystack but the callback URL used the canonical `https://cha.com.ng` origin, which is not resolvable yet, so the payment row stayed `pending`. `initialize/route.ts` now returns the callback to the host the payment was started on when it is a trusted app host (`cha.com.ng`, `www.cha.com.ng`, `cha-web-iota.vercel.app`, `*-boapetglobal-9012.vercel.app`, localhost), falling back to `NEXT_PUBLIC_SITE_URL`. Two pending student payments that had succeeded at Paystack (`CHA-PS-MY4F0KL6-6HPBPU`, ₦5,000 bank transfer paid 12:48:43 UTC; `CHA-PS-MY4F2X25-MQDSTD`, ₦5,000 card paid 12:50:15 UTC) were each verified server-side against Paystack (success, amount, currency, student and payment metadata all matched) and marked `completed`. The student's retry produced two separate successful transactions, so the school should review/refund one if the second was an accidental duplicate; the live callback page then rendered "Payment confirmed" for `CHA-PS-MY4F2X25-MQDSTD`, `/portal/fees` showed the payment, and live `smoke.mjs` passed 22/22. A follow-up issue appeared when Paystack's redirect included `reference` twice (`?reference=...&trxref=...&reference=...`): `searchParams.reference` arrived as an array and the callback page crashed with `TypeError ...trim is not a function` (digest `3387528507`). Deployment `dpl_2pZshe7jzdKkvb4FGMaTifXyvYDh` (commit `6668134`) accepts repeated `reference`/`trxref` params, verified locally and live with repeated references (200 "Payment confirmed") plus live `smoke.mjs` 22/22.

### Build and types

- `tsgo --noEmit` (TypeScript native preview) — passed with no errors after the latest changes. `npm run build` also completed successfully locally on 26 December 2026 after installing dependencies (Next.js 15.5.31, all routes compiled). On this low-memory machine regular `tsc` can hit Windows commit exhaustion, so `tsgo` is the quicker typecheck.
- Vercel production builds - passed (Next.js 15.5.31, deployments READY and aliased to `cha-web-iota.vercel.app`), latest on `dpl_6PYfzNusGyvpEXaSrhPAWauAYjMK` (also verified on `dpl_AW8CquLS3BmsPuUKrTR5UPAhyrXr` and earlier deployments).
- Earlier baseline (before the latest image/theme/section changes): local `npx tsc --noEmit` passed and a local `npm run build` passed.

### Production smoke test — `node scripts/smoke.mjs https://cha-web-iota.vercel.app`

22/22 checks passed on the latest deployment:

- All 9 public pages return 200 with expected content (including real school photos and the two school-section cards)
- Home shows the real school logo asset and real school photographs
- Day/night theme toggle is present and the pre-paint theme script is rendered
- `/portal/login` loads and has the theme toggle
- `/sitemap.xml` and `/robots.txt` correct
- `/admin` (unauthenticated) redirects (307) to `/admin/login`; `/admin/login` renders
- Unknown route returns 404
- `/api/enquiries` rejects invalid payload (400) and silently accepts honeypot submission (200, nothing stored)

Earlier baseline: with `SMOKE_WRITE=1`, 24/24 checks also verified real admission enquiry/contact inserts, anonymous RLS inability to read inboxes and cleanup of temporary rows.

### Section division verification — `node scripts/verify-divisions.mjs https://cha-web-iota.vercel.app`

30/30 checks passed:

- Home page: pre-paint theme script, day/night toggle, real logo asset, both school-section names
- Section-scoped primary teacher (`primary.teacher@cha.com.ng`): can open Students; sees Primary 4 pupil (CHA/2026/001) and not High School pupil (CHA/2026/003); no section switcher; sees Primary and whole-school announcements but not High School-only announcement; timetable shows Primary 4 and hides JSS 2; cannot open `/portal/team` (307)
- Whole-school school admin (`admin@cha.com.ng`): sees both sections by default and has the section switcher; with `cha_portal_division=nursery_primary` or `high_school` cookies sees only that section's students and announcements
- Pinned section admins (`primary.admin@cha.com.ng`, `high.admin@cha.com.ng`): pinned to their section, no switcher; primary admin's team list includes the Primary teacher and excludes the High School teacher
- REST write guards: section-scoped teacher cannot insert a High School assignment via REST (rejected with section message); a whole-school (`all`) row written by section staff is coerced to `division=nursery_primary`
- `DEMO_ACCOUNTS.txt` exists with the demo emails; temporary test rows cleaned up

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

### Portal verification - `node scripts/verify-portal.mjs` (ran on production deployment `dpl_28WsFKgFcaLJcg5Qtgzur3Rojqjd`; earlier also passed on `dpl_4zDxAo4hTByLRqdJd5gM9W9gYz29` and a locally rebuilt server)

221/221 checks passed on `https://cha-web-iota.vercel.app` after the latest changes (and earlier on the local rebuilt server):

- Portal login and every portal page for `super_admin`, `school_admin`, `registrar`, `accountant`, `teacher`, `librarian`, parent and student accounts; unauthorised roles are redirected with `?denied=<feature>` and unauthenticated visitors go to `/portal/login`
- Staff-only features (Payment settings, Team & accounts, Academic settings, Fee analytics, etc.) are denied to non-authorised roles; teacher access to `/portal/academics` and `/portal/tutor` is denied; study coach API allows only `parent`, `student`, `school_admin`, `super_admin`
- Family pages show only linked children and published content; draft results, other-family results, unpublished assessments and answer keys are hidden from families; students see submit forms only for their own open work
- RLS checks: parent/student scoping; self-promotion and self-deactivation blocked by the profile privilege trigger; parent/student direct inserts into points, attendance, students, assignment submissions, assessment attempts, reading submissions and Character Builders entries are blocked; a genuine server-written submission cannot be regraded by a student
- Reward-redemption policy: fulfilled requests, forged costs and other-family requests are rejected; a valid pending request at the listed cost for a linked child is allowed; library loans are accepted only via the server action
- Study coach API rejects unauthenticated requests (401); personal contact details are refused with a safety response; a real student learning question returned a live Gemini answer (`offline=false`); Paystack initialize rejects unauthenticated requests (401)
- `payment_settings` cannot be read or enabled by a school admin through RLS; temporary portal users, students, content and rows were removed in cleanup

The final portal verification run also caught a policy defect: migration `20261225010300_portal_integrity.sql` compared `r.cost = cost` inside a subquery over `public.rewards`, so the unqualified `cost` resolved to `rewards.cost` and the cost check was always true. Migration `20261225010400_portal_integrity_reward_cost.sql` repairs the policy to compare `r.cost = reward_redemptions.cost`, was applied to Supabase, and the re-run passed all 221 checks including “family cannot forge a reward cost”.

### Animated logo loader verification - deployment `dpl_6PYfzNusGyvpEXaSrhPAWauAYjMK` (commit `98f395c`)

- Local `npx tsc --noEmit` and `npm run build` passed; local and live `smoke.mjs` 22/22 passed.
- Headless Chrome/Edge CDP tests on the local production server: first-visit `BrandLoader` intro shows the fill-up logo (0.95s animation, rotating ring) in light and dark mode; public/portal streamed full navigation renders the logo fallback; signing in as Super Admin and navigating to `/portal/payment-settings` through the real mobile drawer (with its RSC request held) renders `.cha-route-loading` inside the mounted portal shell with the `Loading portal page` label, 1.7s `cha-logo-fill` animation and rotating ring, then replaces it with the real page; `prefers-reduced-motion: reduce` sets `animation: none` and `clip-path: none` so the full logo is visible; `/admin` and `/portal` still return 307 to their login pages.
- Live checks on `https://cha-web-iota.vercel.app` (16/16): home returns the loader markup and all required public content, served CSS contains `cha-logo-fill`, `cha-logo-loader__fill`, `cha-route-loading` and the reduced-motion rules, `/portal/login` keeps `School Portal Sign In`, `/admin/login` keeps `Admin Sign In`, and `/admin` + `/portal` return 307 redirects.

### Software Owner console, promotion & UI verification - `node scripts/verify-owner-promotion.mjs https://cha-web-iota.vercel.app`

32/32 checks passed on `dpl_CVCSW2T7Eo3XEPBpGpqftdvnYKaC` (and earlier on `dpl_28WsFKgFcaLJcg5Qtgzur3Rojqjd` and `dpl_4PwfFoKPxBp9pKcnJh72DfhtzjXa`; re-checked on `dpl_BAKCangeK88h6qF9pnXjrmuWQKQu` with the superadmin login from `ADMIN_CREDENTIALS.txt`):

- Super Administrator opens `/portal/owner` and every tab (Schools & plans, Feature overrides, Invoices, Support settings, Audit log); the seeded Creative Hands Academy tenant is present and no missing-table notice is shown; School Administrator is redirected to `/portal?denied=owner`
- Owner console RLS: super admin can read `platform_schools`; school admin gets zero rows and cannot insert schools, write `platform_audit` or write `platform_school_features`; anonymous cannot read `platform_schools`
- Profile page renders the avatar uploader; LMS staff page renders the add form, file upload and search; parent LMS page is read-only with class scoping; type/search filters render the empty state with a "Show all materials" reset
- Promotion (temporary students only, deleted in `finally`): Primary admin promotes Nursery 2 ? Primary 1, Primary 4 ? Primary 5 and Primary 6 ? JSS 1 (`division` changes to `high_school`); promotion history stores session, outcome, actor and divisions; repeating the same session is skipped as already promoted; Primary admin cannot promote a High School pupil; Teacher role cannot promote; High admin promotes JSS 1 ? JSS 2 and SS 3 ? Graduated (status `graduated`, graduation date set, class kept); Super admin can promote across sections; the students page shows the latest promotion entry

### Not exhaustively browser-tested

- Avatar and learning-material file uploads were typechecked and their pages/forms verified, but the binary upload server actions were not exercised end-to-end by the automated scripts (no test file was posted during verification).

Full interactive browser automation (clicking every form button, drag/drop, lightbox on mobile devices, and end-to-end Paystack checkout redirects) was not run on this machine. The underlying API inserts, RLS policies, auth cookie sessions, role guards, live study-coach API path and page renders were verified as above. Server-action writes were exercised indirectly where noted (for example, a valid pending reward request via RLS and the service-role path), not by clicking every form in a browser; a quick manual pass through the CMS and portal after first sign-in is recommended.

## 6. Initial administrator account

- **Email:** `cashbacksnow+me@gmail.com`
- **Role:** Super Administrator
- **Password:** stored in `G:\CHA\cha-web\ADMIN_CREDENTIALS.txt` (git-ignored). This was generated as a strong random password and also written to the auth user.

Please change this password after first sign-in (Supabase Dashboard → Authentication → Users → update password) and store it in a password manager. Additional website CMS accounts can then be created from **Admin → Users & roles**; school portal accounts are created from **Portal → Team & accounts**.

### Demo portal accounts

`DEMO_ACCOUNTS.txt` (git-ignored, project root) lists 15 seeded demo accounts and their shared password (in the same git-ignored file): `superadmin@cha.com.ng` (super admin, all sections), `admin@cha.com.ng` (whole-school school admin), `primary.admin@cha.com.ng` and `high.admin@cha.com.ng` (section-pinned school admins), `registrar@`, `accountant@`, `librarian@` (all sections), `primary.teacher@` and `high.teacher@` (section teachers), `parent@` (children in both sections), `primary.parent@`, `high.parent@`, and `primary.student@` (Primary 4), `high.student@` (JSS 2), `high.student2@` (SS 1). These are demo-only; change or delete them before real school use.

## 7. Asset folders

Prepared under `public/assets/` with a `README.txt` in each:

`logo/`, `hero/`, `students/`, `classrooms/`, `facilities/`, `boarding/`, `activities/`, `gallery/`, `events/`

Real school assets supplied from `G:\CHA Images` were optimised into `public/assets/cha/` (23 files: `logo.jpg`, `logo-alt.jpg`, `hero.jpg`, `about.jpg`, `campus-garden.jpg`, `campus-hands.jpg`, `campus-sculpture.jpg`, `campus-sculpture-2.jpg`, `campus-walkway.jpg`, `classroom-block.jpg`, `pupils-group.jpg`, `pupils-activity.jpg`, `pupils-cultural.jpg`, `pupil-cultural.jpg`, `pupils-mural.jpg`, `cultural-dance.jpg`, `anniversary-6.jpg`, `school-helicopter.jpg`, `pupil-art-1.jpg` … `pupil-art-5.jpg`), plus the generated transparent `logo.png` (24 files total), and registered in `src/lib/images.ts`. Seeded content blocks and 16 gallery rows use these paths (`public/assets/cha/...` or `/assets/cha/...` in DB). These are served locally, so no Supabase Storage upload is needed for seeded images. Original illustrative placeholders remain under `public/assets/{hero,gallery}/` only as fallbacks when an image URL is missing or set to a placeholder.

### Facebook page inspection

The public page `https://www.facebook.com/creativehandsacademy` was checked; without logging in it returned only the page name/title (“Creative Hands Academy, Oye - Ekiti, Ekiti State. | Oye”). No logo or photographs were publicly downloadable, and access restrictions were not bypassed. The CMS upload areas are ready for the school to supply the original logo and genuine photographs.

## 8. Items requiring confirmation or input from the school

| # | Item | Where to update |
| --- | --- | --- |
| 1 | Official school logo — supplied and seeded from `CHA Images` as the transparent `/assets/cha/logo.png` (the white background was removed); confirm it is the preferred logo/crop | Admin → Site settings → Branding |
| 2 | Captions and photo consent for the supplied photographs; additional genuine photos for classrooms, boarding, events | Admin → Gallery + Website pages |
| 3 | Confirmed school levels / programmes, age ranges, curriculum and objectives (sections now represented as Nursery & Primary and High/Secondary School) | Admin → Programmes |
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

1. **Vercel GitHub integration not connected.** The repository `https://github.com/Cebener1/cha-web` now has `main` pushed (initial website/CMS release and full school portal) using the owner account `Cebener1`; the other authenticated accounts still have READ-only access. Production was deployed via CLI, so new pushes do not auto-deploy yet. Connect `Cebener1/cha-web` in Vercel Dashboard → cha-web → Settings → Git (or run `vercel git connect`) to enable automatic production deployments from `main`.
2. **Vercel account mismatch to confirm.** Deployment was made with the logged-in CLI account `boapetglobal-9012`, not the `cashbacksnow+me@gmail.com` account named in the credentials file. If `boapetglobal-9012` is not the intended owner, transfer the project or redeploy under the correct Vercel account and update `NEXT_PUBLIC_SITE_URL`.
3. **Custom domain `cha.com.ng` DNS is still pending.** The domain is attached to the Vercel project (`cha-web`), and `NEXT_PUBLIC_SITE_URL` (Production/Preview/Development) plus Supabase Auth Site URL/redirect allowlist point to `https://cha.com.ng`. However, public DNS returns `NXDOMAIN` and Vercel reports `invalid_configuration` because no registrar records are set. At the registrar either add `A  @  ->  76.76.21.21` (recommended; optionally `CNAME www -> cname.vercel-dns.com` and add `www.cha.com.ng` in Vercel) or change nameservers to `ns1.vercel-dns.com` / `ns2.vercel-dns.com`, then run `vercel domains verify cha.com.ng --scope boapetglobal-9012`. Until then the live URLs are `https://cha-web-iota.vercel.app/...`. Confirm the domain is registered/owned by the school; if not, register it or substitute the school's real domain and update env/auth settings.
4. **No transactional email notifications.** New enquiries/messages are stored in the CMS only; staff must check the dashboard. Adding email notifications (e.g. Resend) would be a useful next enhancement.
5. **Rate limiting is in-memory per instance.** Fine as a basic control; consider Vercel WAF or Upstash for stricter, shared limits if the site attracts abuse.
6. **Rate limiting / testing IP note:** end-to-end tests used the same IP as this machine; the limits (6 per 10 minutes per route) were not exceeded during verification, but normal office NAT users share the same limit — if many parents submit from one school network this may need raising or replacing with a shared store.
7. **Dev-server memory on this build machine.** `next dev` hit Node's default heap limit while compiling on this specific machine; production build and Vercel deployment are fine. Use `NODE_OPTIONS=--max-old-space-size=2048` locally if needed.
8. **Server actions UI interactions** were verified by typecheck/build, RLS tests and authenticated page renders rather than full browser clicks (see §5).
9. **Portal data is demo data.** The live Supabase project is seeded with KOK-style demo data adapted for CHA across both sections (see §2 and `docs/PORTAL_GUIDE.md`). `scripts/seed-demo.mjs` can refresh it; `DEMO_ACCOUNTS.txt` (git-ignored) holds the 15 demo emails and shared password. Replace the demo records with confirmed school data and change or delete the demo accounts before real school use — particularly `superadmin@cha.com.ng`, which is a portal `super_admin` demo login.
10. **Payment keys are Paystack test keys.** Online payments work with test keys; switch to live keys in Portal -> Payment settings (Super Admin only) or Vercel env and test a small live transaction before announcing online payments. Without online keys, staff can still record manual payments.
11. **AI study coach uses a Gemini key with a daily quota.** Default 12 questions per user per day (`consume_tutor_question`), configurable via `TUTOR_DAILY_LIMIT` (max 50) and `GEMINI_MODEL`. Usage/quota should be reviewed with the school; without a key the coach falls back to offline guidance.
12. **Assignment uploads are link-based.** Students can paste an external file link only when the assignment allows it; there is no binary upload UI yet.
13. **Supabase Auth URL settings updated 25 Dec 2026:** Site URL `https://cha.com.ng`, redirect allowlist `https://cha.com.ng/**`, `https://www.cha.com.ng/**`, `https://cha-web-iota.vercel.app/**`, `https://cha-web-boapetglobal-9012.vercel.app/**` and `http://localhost:3000/**`, public sign-up disabled (`disable_signup=true`). Password sign-in on the live Vercel alias works now; custom-domain redirect links activate once `cha.com.ng` DNS is configured.
14. **Verification cleanup:** `scripts/verify-portal.mjs` removes temporary users/data in `finally`; `scripts/verify-divisions.mjs` removes the temporary assignment row it creates. If a run is interrupted, delete leftover `pc.*@example.com` accounts/data as noted in `docs/DEPLOYMENT.md`.
15. **Demo password handling:** the shared demo password is intentionally kept only in the git-ignored `DEMO_ACCOUNTS.txt`; `scripts/seed-demo.mjs` generates a random password if no file/env value exists and `scripts/verify-divisions.mjs` reads the file or `CHA_DEMO_PASSWORD`. Do not commit `DEMO_ACCOUNTS.txt` or publish the password.

## 10. Recommended next steps

1. Share the live website and portal URLs with school management for review.
2. Sign in to the CMS, change the admin password, and create website CMS staff accounts with appropriate roles. Create school portal accounts in **Portal → Team & accounts**.
3. Review the supplied logo/photographs and captions, confirm photo consent, and upload any additional genuine photos (classrooms, boarding, events) to replace remaining placeholders.
4. Publish confirmed programmes, leadership profiles, activities, admissions/boarding details and the first news article.
5. Provide confirmed contact email, social links and map embed.
6. Portal onboarding: replace the demo records with confirmed school data — set current session/term and add classes/subjects per section in **Portal -> Academic settings**, add **Fee categories**, review/remove demo accounts in **Portal -> Team & accounts**, enrol real students and link parent/student logins in **Portal -> Students**, then add timetable/learning materials/assignments/reading/achievements/Character Builders/announcements.
7. Test Paystack with test keys, then switch to live keys in **Portal -> Payment settings**; record manual payments meanwhile.
8. Connect `Cebener1/cha-web` to the Vercel project so pushes to `main` auto-deploy.
9. Finish `cha.com.ng` DNS at the registrar (`A @ -> 76.76.21.21` or Vercel nameservers), run `vercel domains verify cha.com.ng`, then submit `https://cha.com.ng/sitemap.xml` in Google Search Console. If the school prefers another domain, update `NEXT_PUBLIC_SITE_URL`, Supabase Auth URLs and Vercel Domains.
10. Optional enhancements: email/SMS notifications for enquiries, messages, assignments and payments; direct binary file uploads; shared rate-limit store; automated password reset; browser E2E tests.

## 11. Project references

- `README.md` — overview, setup, structure, commands, verification summary
- `docs/DEPLOYMENT.md` — Vercel/Supabase operations, env vars, custom domain, GitHub push instructions, troubleshooting
- `docs/CMS_GUIDE.md` — staff guide for every CMS area and role
- `docs/PORTAL_GUIDE.md` — school portal role matrix, setup checklist, operations, finance/study coach, security and verification
- `supabase/migrations/20261225000000_initial_schema.sql` — initial website/CMS database schema, RLS, storage and seed data
- `supabase/migrations/20261225010000_portal_roles.sql`, `20261225010100_portal_schema.sql`, `20261225010200_portal_security.sql`, `20261225010300_portal_integrity.sql`, `20261225010400_portal_integrity_reward_cost.sql` - portal roles, schema/RLS, privilege guard, write-integrity hardening and reward-cost policy repair
- `supabase/migrations/20261225010500_portal_divisions.sql`, `20261225010600_portal_records_division.sql`, `20261225010700_portal_subject_names.sql` - school-section columns/helpers/triggers, record division backfill/triggers and section-aware subject uniqueness
- `scripts/` — admin creation, demo seeding (`seed-demo.mjs`), smoke, role/admin-page verification, section verification (`verify-divisions.mjs`) and full portal verification (`verify-portal.mjs`)

# Deployment & Operations Guide

## 1. Live environment

| Item | Value |
| --- | --- |
| Production URL (live alias) | https://cha-web-iota.vercel.app |
| Custom domain (canonical once DNS is configured) | https://cha.com.ng — attached to the Vercel project; **public DNS pending** (registrar has no NS/A records; resolves NXDOMAIN) |
| Latest production deployment | `dpl_38B6M3cj7bHCiyH9Pxac9XftsnP7` (commit `d6d7055`, 27 Dec 2026; section-aware fee balances and Paystack amounts that exclude other-section fee categories; earlier `dpl_6PYfzNusGyvpEXaSrhPAWauAYjMK` for `98f395c` animated logo fill-up page loaders, `dpl_AW8CquLS3BmsPuUKrTR5UPAhyrXr` for `1d3ba76` payment approval/profile menu/Present-Absent attendance, `dpl_8Q84amuTDumiucidoDQqmTYgbiH2` for `0505a8c`, `dpl_2pZshe7jzdKkvb4FGMaTifXyvYDh` for `6668134`, `dpl_BAKCangeK88h6qF9pnXjrmuWQKQu` for `2151d36` and `dpl_CVCSW2T7Eo3XEPBpGpqftdvnYKaC` for `c70ce86`; also aliased to `cha-web-boapetglobal-9012.vercel.app` and reserved for `cha.com.ng`) |
| Vercel project | `boapetglobal-9012/cha-web` (https://vercel.com/boapetglobal-9012/cha-web) |
| Vercel CLI scope | `boapetglobal-9012` |
| Supabase project | `CHa` — ref `lwoibrgpzkxqcdadhinw` (region eu-west-1) |
| Supabase URL | https://lwoibrgpzkxqcdadhinw.supabase.co |
| GitHub repo target | https://github.com/Cebener1/cha-web |
| Local project | `G:\CHA\cha-web` (original); working clone used on 26 Dec 2026: `C:\Users\US\cha-web` |

The same deployment is also aliased to `cha-web-boapetglobal-9012.vercel.app`. That team-scoped alias currently redirects through Vercel SSO/Deployment Protection, so share **`cha-web-iota.vercel.app`** publicly until `cha.com.ng` DNS is live. `cha-web.vercel.app` belongs to an unrelated project and is **not** ours.

## 2. Environment variables on Vercel

These are configured for Production, Preview and Development environments:

| Name | Type | Value |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Config (public) | `https://lwoibrgpzkxqcdadhinw.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Config (public) | Supabase anon key (in `.env.local` / Supabase dashboard) |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret (server-only) | Supabase service-role key |
| `NEXT_PUBLIC_SITE_URL` | Config (public) | `https://cha.com.ng` (canonical; the live alias `cha-web-iota.vercel.app` still works) |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Config (public) | WhatsApp fallback number |
| `PAYSTACK_SECRET_KEY` | Secret (server-only) | Paystack secret key (optional; DB Payment settings override it) |
| `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` | Config (public) | Paystack public key for the same mode (optional) |
| `GEMINI_API_KEY` | Secret (server-only) | Google Gemini key for the AI Study Coach (optional; offline guidance without it) |
| `GEMINI_MODEL` | Config (public/server) | Optional model override (default `gemini-3.5-flash-lite`) |
| `TUTOR_DAILY_LIMIT` | Config | Optional daily study-coach limit per user (default 12, max 50) |

The last five variables are optional for the school portal. Paystack and Gemini keys are already configured for Production and Preview in Vercel (and locally in `.env.local`, which is git-ignored); `GEMINI_MODEL` and `TUTOR_DAILY_LIMIT` are optional overrides and use their defaults unless set. Paystack keys saved in the portal's **Payment settings** page (Super Admin only) take precedence over the environment fallback when enabled. If a key needs rotation, update it in Vercel (and in Payment settings if that is the active source, or disable DB settings to fall back to env) and redeploy.

If the canonical URL changes again (e.g. moving from `cha.com.ng` to another domain), update `NEXT_PUBLIC_SITE_URL` in Vercel and `.env.local` and redeploy so canonical tags, JSON-LD, sitemap, robots and share links use the new domain. The app falls back to `https://cha.com.ng` when `NEXT_PUBLIC_SITE_URL` is unset.

To set variables again via CLI:

```powershell
vercel env add NAME production --type config --value "VALUE" --force --yes --scope boapetglobal-9012
vercel env add SUPABASE_SERVICE_ROLE_KEY production --type secret --value "VALUE" --force --yes --scope boapetglobal-9012
```

`NEXT_PUBLIC_*` names must be `--type config` (they are exposed to browsers by design); the service-role key must be `--type secret`.

## 3. Redeploying

### Manual deployment (used for the initial launch)

```powershell
cd G:\CHA\cha-web
vercel deploy --prod --yes --scope boapetglobal-9012
```

The build normally runs `next build` on Vercel. Locally, if the build runs out of memory, set `$env:NODE_OPTIONS='--max-old-space-size=2048'` before `npm run build`.

**Latest production deployment (27 December 2026):** `dpl_38B6M3cj7bHCiyH9Pxac9XftsnP7` for commit `d6d7055` (section-aware fee balances and Paystack amounts: students are billed only active fee categories whose `division` is `all` or their own school section, so Paystack checkout matches the balance shown in the portal; READY and aliased to `https://cha-web-iota.vercel.app`). This release changed application code only and required no SQL migration. The previous release was `dpl_6PYfzNusGyvpEXaSrhPAWauAYjMK` for commit `98f395c` (animated school-logo fill-up page loaders on public, portal/admin and first-visit brand screens; no SQL migration), preceded by `dpl_AW8CquLS3BmsPuUKrTR5UPAhyrXr` for commit `1d3ba76` (bank-transfer/POS payment approval, top-right profile/avatar dropdown with hamburger at top-left, and Present/Absent-only attendance), which included migration `supabase/migrations/20261227090000_portal_payment_approval_attendance.sql` applied before deploy. Earlier: `dpl_8Q84amuTDumiucidoDQqmTYgbiH2` for `0505a8c`, `dpl_DztXCSBXuhYhoTLbjSRvuws1Memh` for `f73c6d4`, and `dpl_26VjrYtPaySMU5MPdhdMQTGcHWhF` for `cf0e3ad`. See `docs/PROJECT_REPORT.md` for the full deployment history.

### Continuous deployment from GitHub (recommended)

The code is now pushed to `Cebener1/cha-web`. Connect the repo to the Vercel project (Vercel Dashboard → cha-web → Settings → Git → Connect Git Repository, or `vercel git connect`). Every push to `main` will then deploy to production and pull requests will get preview URLs.

Alternatively, deploy from the Vercel dashboard or CLI after pulling from GitHub.

### Vercel account note

The Vercel CLI is signed in as **`boapetglobal-9012`**, whereas the email associated with the credentials file is `cashbacksnow+me@gmail.com`. If the project should live under a different Vercel account/team, transfer it in Vercel (Project Settings → General → Transfer) or deploy again from the desired account with the same environment variables. The project name `cha-web` and the canonical URL will change accordingly; remember to update `NEXT_PUBLIC_SITE_URL`.

## 4. GitHub status and how to push

`G:\CHA\cha-web` is a local Git repository with branch `main`, remote `origin` set to `https://github.com/Cebener1/cha-web.git`, and three commits on `main` (initial website/CMS release, full school portal, and the real-images / day-night theme / school-sections / demo-data / domain update). `main` is pushed to `origin/main`; the working tree is clean except for git-ignored secrets and logs.

GitHub CLI is currently signed in as **`Cebener1`** (owner, active) and the push succeeded. The other accounts authenticated on this machine (`cbners-dev`, `AyorBam`, `IamAYB-me`, `Mrviralmarx`, `MrStephen-collab`, `sheunfadey`, `boapetglobal`, `mrwrightorwrong`, `temmy-boop`) remain READ-only on this repository, so switch back to the owner account before pushing:

```powershell
gh auth switch -u Cebener1
cd G:\CHA\cha-web
git push
```

If the repository ownership changes or you prefer a different remote, either grant a usable account **Write** access in GitHub → repo → Settings → Collaborators, or point `origin` at another repository and push:

```powershell
git remote set-url origin https://github.com/<owner>/<repo>.git
git push -u origin main
```

Vercel production is currently deployed from the local CLI, not from GitHub. Connect the repository in Vercel Dashboard → cha-web → Settings → Git (or run `vercel git connect`) to make pushes to `main` deploy automatically.

### Never commit

- `.env` / `.env.local`
- `ADMIN_CREDENTIALS.txt` (initial admin password)
- `DEMO_ACCOUNTS.txt` (demo portal credentials; git-ignored, never commit or publish its password)
- `.vercel/` (linked project metadata)
- `vercel-deploy.log`

All are in `.gitignore`. Demo data is seeded by `node scripts/seed-demo.mjs`; before real school use, change or remove the 15 `*@cha.com.ng` demo accounts (see section 5).

## 5. Supabase operations

### Applying schema changes

The initial migration, the five portal migrations (`20261225010000_portal_roles.sql`, `20261225010100_portal_schema.sql`, `20261225010200_portal_security.sql`, `20261225010300_portal_integrity.sql`, `20261225010400_portal_integrity_reward_cost.sql`), the section/enhancement migrations (`20261225010500_portal_divisions.sql`, `20261225010600_portal_records_division.sql`, `20261225010700_portal_subject_names.sql`), the promotion engine (`20261225010800_portal_promotion_engine.sql`, with the section-bridge fix in `20261225011000_portal_promotion_section_bridge.sql`) and the Software Owner console (`20261225010900_portal_owner_console.sql`) have already been applied to `CHa` (recorded in `supabase_migrations.schema_migrations`):

```powershell
supabase link --project-ref lwoibrgpzkxqcdadhinw
supabase db push --remote lwoibrgpzkxqcdadhinw --include-all --yes
```

To create a new migration locally: `supabase migration new <name>` and add SQL, then `supabase db push`.

The latest portal SQL through `20261227090000_portal_payment_approval_attendance.sql` has been applied to Supabase and recorded in `supabase_migrations.schema_migrations` (27 December 2026). It adds `submitted_by`, `external_reference`, `reviewed_by`, `reviewed_at`, `review_notes` to `payments`, allows `rejected` in the payment status check, adds approval indexes, migrates existing `attendance_records.status = 'late'` rows to `absent`, and restricts attendance to `present` / `absent`. The live `verify-portal.mjs`, `verify-roles.mjs` and `verify-owner-promotion.mjs` checks passed on the previous release; the new release is verified live on `dpl_AW8CquLS3BmsPuUKrTR5UPAhyrXr` with `smoke.mjs` (22/22) and `verify-portal.mjs` (248/248 checks, including the payment-approval, profile-menu and Present/Absent attendance checks). The subsequent loader release `dpl_6PYfzNusGyvpEXaSrhPAWauAYjMK` (`98f395c`) added no schema changes and is verified live with `smoke.mjs` (22/22) plus 16 HTML/CSS/redirect checks and locally with headless-browser loader tests. The fee-section fix `dpl_38B6M3cj7bHCiyH9Pxac9XftsnP7` (`d6d7055`) also added no schema changes and is verified live with `smoke.mjs` (22/22), `verify-divisions.mjs` (34/34, including Aisha Bello's High School balance of ₦36,500 in both All-sections and High School views) and a live `/api/portal/paystack/initialize` check that created a ₦36,500 pending payment row and rejected a cross-section fee with 400 (test row deleted); locally `verify-portal.mjs` passed 248/248. UI/performance releases `cf0e3ad`, `0505a8c`, `98f395c` and `d6d7055` added no schema changes.

- `20261225010800_portal_promotion_engine.sql` adds `promotion_history`, `last_promoted_session`, `last_promotion_at` and `graduated_at` to `students`, plus `public.promote_students(uuid[], text)` (authenticated execute, role + section checked, atomic, one promotion per student per session; SS 3 is marked `graduated`).
- `20261225010900_portal_owner_console.sql` adds `platform_schools`, `platform_invoices`, `platform_school_features`, `platform_audit` and `platform_settings`, seeds the Creative Hands Academy tenant, and restricts every table to `super_admin` through RLS. If the linked Supabase project's migration history is out of step, these files can also be run through the Supabase Management API `database/query` endpoint (as was done for this release) and recorded in `supabase_migrations.schema_migrations`.
- Server Actions upload request bodies are capped at 12 MB in `next.config.ts` (`experimental.serverActions.bodySizeLimit`) to allow the 10 MB learning-material attachment limit; profile avatars are capped at 2 MB.

### Database password

The database password is kept in `C:\Users\US\Desktop\chaweb.txt` (contains `$`; quote it with single quotes in PowerShell). Do not commit it.

### Backups

Enable/verify Supabase project backups in the Supabase Dashboard (Database → Backups). For content safety, take a manual backup before large content imports or schema changes.

### Auth settings

- Email/password sign-in is used for staff and portal accounts; public self-registration is disabled in Supabase Auth (`disable_signup = true`). Accounts are created only by a Super Administrator, a School Administrator (portal staff roles), or `scripts/create-admin.mjs`.
- Auth URL settings are configured: Site URL `https://cha.com.ng`, Redirect URLs `https://cha.com.ng/**`, `https://www.cha.com.ng/**`, `https://cha-web-iota.vercel.app/**`, `https://cha-web-boapetglobal-9012.vercel.app/**` and `http://localhost:3000/**`. Update these in Supabase Dashboard -> Authentication -> URL Configuration if the domain changes or local testing uses another port. Email/password and magic-link redirects point to `cha.com.ng` once its DNS is live; until then staff sign in through the `cha-web-iota.vercel.app` alias (password sign-in does not depend on the redirect allowlist).
- Auth emails are not used by the app; `email_confirm: true` is set when creating users. Portal accounts (staff, parents, students) follow the same email/password sign-in at `/portal/login`.
- Portal accounts are created by a Super Administrator (Admin -> Users & roles or Portal Team & accounts) or a School Administrator (Portal Team & accounts). Parents/students see a student only after the student record is linked in Portal -> Students.

### School portal operations

- **Migrations:** the initial migration, five portal migrations and three section migrations (`20261225010500_portal_divisions.sql`, `20261225010600_portal_records_division.sql`, `20261225010700_portal_subject_names.sql`) are applied to `CHa`. If you recreate the project, run `supabase db push --include-all` and then `node scripts/verify-portal.mjs http://localhost:3000` and `node scripts/verify-divisions.mjs http://localhost:3000` against a running instance.
- **Seeded website content (current DB state):** `site_settings.logo_url = '/assets/cha/logo.png'` (transparent PNG generated from the supplied emblem; `logo.jpg` kept for legacy links/JSON-LD), `site_settings.tagline` is the long footer tagline, and the `home`/`hero` content block has `items` with three slides (each with `title`, `text`, `image_url`, `type_ms: 45`, `hold_ms: 4500`) plus its `title`/`subtitle`/`image_url` mirroring slide 1. These are editable in Admin -> Website pages -> Homepage (hero slide editor) and Admin -> Site settings.
- **Staff payment shortcut:** on `/portal/fees`, hovering or focusing an owing student in **Student balances** reveals a **Make payment** button that starts a Paystack payment for the full outstanding balance (`/api/portal/paystack/initialize`). Staff access requires `canManage(role, 'fees')` (super admin, school admin, accountant) and a student in the caller's active section; touch devices show the action inline. The staff user is recorded on the payment and the receipt email prefers a linked parent then the guardian email. Parents/students keep their existing **Pay with Paystack** flow.
- **Section-aware fees:** a student's billed fees include only active fee categories whose `class_name` matches (or is blank) **and** whose `division` is `all` or the student's own section (`feeCategoryAppliesToStudent` in `src/lib/portal/fees.ts`). This applies on `/portal/fees`, the staff dashboard finance totals, `/portal/fee-analytics`, the results fee gate, bank-transfer/POS submissions, record-payment category validation and the Paystack initialize route, so a High School student is never billed Nursery & Primary categories even when a whole-school staff account loads every fee category. Fee category options in **Record a payment** / **Submit a bank transfer or POS payment** also filter to the selected student's section and class. Fee categories themselves can be scoped to a section when created/edited by section-scoped staff, or created as `all` (whole school) by default from a whole-school view.
- **School sections:** `nursery_primary` = Nursery & Primary, `high_school` = High/Secondary School, `all` = whole-school staff/family accounts. Section-scoped staff are pinned to their section in the app (`getPortalClient()`) and in the database (`enforce_division_scope()` triggers on inserts/updates). Whole-school staff switch sections with the header control (two options: **Nursery & Primary** and **High School**; there is no "All" button in the header control), which sets the `cha_portal_division` cookie; the `all` value remains in the database and for role/account records. Existing staff default to `all`; demo staff include examples of each type. To assign a section, edit the staff account in `/portal/team` (Super Admin or whole-school School Admin only).
- **Demo data:** `node scripts/seed-demo.mjs` seeds/refreshes the demo portal content and 15 demo accounts (emails and shared password listed in git-ignored `DEMO_ACCOUNTS.txt`). The script is idempotent for existing demo records and writes credentials only to `DEMO_ACCOUNTS.txt`; the password is never hardcoded in the script (set `CHA_DEMO_PASSWORD` or let it reuse/generate one). Demo gallery images are seeded in Supabase (16 real photos) and seeded content blocks point at `public/assets/cha/*`. Review or remove demo accounts/data before using the portal for real school records.
- **Payment settings:** `/portal/payment-settings` (Super Administrator only) stores Paystack keys in `payment_settings`, a table with RLS enabled and no client policies. Only the server (service-role key) reads it. Environment variables `PAYSTACK_SECRET_KEY` / `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` act as a fallback only when the database settings are disabled. Use test keys first; the callback verifies status, amount, currency and metadata server-side.
- **Study coach:** `/api/portal/tutor` uses `GEMINI_API_KEY` (model default `gemini-3.5-flash-lite`, fallbacks tried if the model is unavailable). The daily limit is enforced atomically in Postgres via `consume_tutor_question` (default 12). Without a key the route returns offline study guidance. No chat history is stored.
- **Result fee gate:** `/portal/academics` sets `portal_settings.result_gate_percent` (0 = off); `/portal/fee-categories` can also set per-category gate percentages. It withholds family result viewing when the percentage of billed fees paid is below the configured gate (global or the category-specific gate).
- **Account linking:** after creating parent/student accounts in Team & accounts, a registrar/school admin links them from `/portal/students` (parent links via `student_guardians`; student login via `students.profile_id`). A student login can be linked to one student record.
- **Cleanup of verification data:** `scripts/verify-portal.mjs` removes its temporary users and rows in a `finally` block. If it is interrupted (Ctrl+C/kill), leftover `pc.*@example.com` accounts and records may remain; delete them in Supabase Dashboard -> Authentication -> Users and the relevant portal tables (records with `PC-` in admission numbers or `PC ` name prefixes).

### Storage

Bucket `media` (public read, staff write, 8 MB, JPG/PNG/WebP/GIF/SVG). Uploaded files live under `uploads/<timestamp>-<random>-<filename>`. Removing a gallery row does not delete the file from Storage; files can be removed from Supabase Dashboard → Storage when no longer needed.

### In-memory rate limiting

`/api/enquiries` and `/api/contact` allow 6 submissions per IP per 10 minutes per serverless instance. This is a lightweight first line of defence. For stronger protection under attack, add a Vercel Firewall rate-limit rule or move the limiter to a shared store (e.g. Upstash Redis).

### Admin password reset

- Supabase Dashboard → Authentication → Users → choose user → Reset password / Update password.
- Or via CLI: edit and re-run `node scripts/create-admin.mjs <email> <new-password> "Name"` for a Super Admin (it updates an existing user's password if the email exists and ensures the profile role is `super_admin`).

## 6. Custom domain (`cha.com.ng`)

Current status (25 Dec 2026): `cha.com.ng` has been added to the Vercel project `boapetglobal-9012/cha-web`, and `NEXT_PUBLIC_SITE_URL` (Production/Preview/Development) and Supabase Auth URLs use it. **Public DNS is not configured yet:** Google/Cloudflare DoH return `NXDOMAIN` for `cha.com.ng`, and `vercel domains inspect cha.com.ng --scope boapetglobal-9012` reports no current nameservers and `invalid_configuration`. Vercel's own nameservers (`ns1.vercel-dns.com`, `ns2.vercel-dns.com`) already answer for the zone once queried directly, but the `.com.ng` parent zone does not delegate to them.

To finish the connection at the domain's registrar / DNS provider (Vercel does not control the `.ng` registration), do **one** of:

1. **Recommended — A record:** create `A  @  ->  76.76.21.21` (and optionally `CNAME  www  ->  cname.vercel-dns.com`, then add `www.cha.com.ng` in Vercel → Settings → Domains), or
2. **Nameservers:** change the domain's nameservers at the registrar to `ns1.vercel-dns.com` and `ns2.vercel-dns.com`.

Then verify:

```powershell
vercel domains verify cha.com.ng --scope boapetglobal-9012
nslookup cha.com.ng
curl.exe -I https://cha.com.ng
```

After DNS resolves, `https://cha.com.ng`, `https://www.cha.com.ng` (if added) and `https://cha-web-iota.vercel.app` all serve the same deployment; Vercel provisions the TLS certificate automatically. Update Google Search Console and submit `https://cha.com.ng/sitemap.xml`. If the domain is not owned/registered by the school, either register it or use the school's real domain and update `NEXT_PUBLIC_SITE_URL`, Supabase Auth URLs, Vercel Domains and this doc accordingly.

## 7. Troubleshooting

| Symptom | Likely cause / fix |
| --- | --- |
| Admin login loops back or says account has no access | Auth user exists but `profiles` row missing/wrong role. Run `node scripts/create-admin.mjs <email> <password> "Name"` to set `super_admin`, or check `public.profiles` in Supabase. |
| 500 on forms | Check Vercel function logs; verify Supabase URL/anon key env vars and that RLS insert policies exist. |
| Image upload fails | User must be signed in with a staff profile; file must be an image under 8 MB; check `media` bucket exists and its policies are present. |
| Admin page redirects to `/admin?denied=…` | The role is not allowed for that page (e.g. Content Editor opening Settings/Users). Sign in with a manager or Super Admin account. |
| “Programmes coming soon” / “Leadership profiles coming soon” on the site | Honest empty state — add and publish programmes/profiles in the CMS. |
| Build fails with heap error locally | `$env:NODE_OPTIONS='--max-old-space-size=2048'; npm run build` |
| `cha.com.ng` returns NXDOMAIN / “no such host” | DNS is not configured at the registrar yet — add `A @ 76.76.21.21` or set the nameservers to `ns1.vercel-dns.com` / `ns2.vercel-dns.com`, then run `vercel domains verify cha.com.ng --scope boapetglobal-9012`. Use `cha-web-iota.vercel.app` meanwhile. |
| Portal staff see records from the wrong school section | Check the staff account's section in `/portal/team` (Nursery & Primary, High School or whole school) and the active section badge in the portal header. Whole-school staff switch sections from the header; `cha_portal_division` cookie holds the choice. |
| Theme toggle not remembered | The preference is stored in `localStorage` under `cha-theme`; clear site data to reset to the system `prefers-color-scheme`. |

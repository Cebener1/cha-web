# Deployment & Operations Guide

## 1. Live environment

| Item | Value |
| --- | --- |
| Production URL (canonical) | https://cha-web-iota.vercel.app |
| Vercel project | `boapetglobal-9012/cha-web` (https://vercel.com/boapetglobal-9012/cha-web) |
| Vercel CLI scope | `boapetglobal-9012` |
| Supabase project | `CHa` — ref `lwoibrgpzkxqcdadhinw` (region eu-west-1) |
| Supabase URL | https://lwoibrgpzkxqcdadhinw.supabase.co |
| GitHub repo target | https://github.com/Cebener1/cha-web |
| Local project | `G:\CHA\cha-web` |

The same deployment is also aliased to `cha-web-boapetglobal-9012.vercel.app`. That team-scoped alias currently redirects through Vercel SSO/Deployment Protection, so share **`cha-web-iota.vercel.app`** publicly. `cha-web.vercel.app` belongs to an unrelated project and is **not** ours.

## 2. Environment variables on Vercel

These are configured for both Production and Preview environments:

| Name | Type | Value |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Config (public) | `https://lwoibrgpzkxqcdadhinw.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Config (public) | Supabase anon key (in `.env.local` / Supabase dashboard) |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret (server-only) | Supabase service-role key |
| `NEXT_PUBLIC_SITE_URL` | Config (public) | `https://cha-web-iota.vercel.app` |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Config (public) | WhatsApp fallback number |
| `PAYSTACK_SECRET_KEY` | Secret (server-only) | Paystack secret key (optional; DB Payment settings override it) |
| `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` | Config (public) | Paystack public key for the same mode (optional) |
| `GEMINI_API_KEY` | Secret (server-only) | Google Gemini key for the AI Study Coach (optional; offline guidance without it) |
| `GEMINI_MODEL` | Config (public/server) | Optional model override (default `gemini-3.5-flash-lite`) |
| `TUTOR_DAILY_LIMIT` | Config | Optional daily study-coach limit per user (default 12, max 50) |

The last five variables are optional for the school portal. Paystack and Gemini keys are already configured for Production and Preview in Vercel (and locally in `.env.local`, which is git-ignored); `GEMINI_MODEL` and `TUTOR_DAILY_LIMIT` are optional overrides and use their defaults unless set. Paystack keys saved in the portal's **Payment settings** page (Super Admin only) take precedence over the environment fallback when enabled. If a key needs rotation, update it in Vercel (and in Payment settings if that is the active source, or disable DB settings to fall back to env) and redeploy.

If the site is moved to a custom domain (e.g. `https://creativehandsacademy.org`), update `NEXT_PUBLIC_SITE_URL` and redeploy so canonical tags, JSON-LD, sitemap, robots and share links use the new domain.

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

### Continuous deployment from GitHub (recommended once push works)

Once the code is in `Cebener1/cha-web`, connect the repo to the Vercel project (Vercel Dashboard → cha-web → Settings → Git → Connect Git Repository, or `vercel git connect`). Every push to `main` will then deploy to production and pull requests will get preview URLs.

Alternatively, deploy from the Vercel dashboard or CLI after pulling from GitHub.

### Vercel account note

The Vercel CLI is signed in as **`boapetglobal-9012`**, whereas the email associated with the credentials file is `cashbacksnow+me@gmail.com`. If the project should live under a different Vercel account/team, transfer it in Vercel (Project Settings → General → Transfer) or deploy again from the desired account with the same environment variables. The project name `cha-web` and the canonical URL will change accordingly; remember to update `NEXT_PUBLIC_SITE_URL`.

## 4. GitHub status and how to push

`G:\CHA\cha-web` is a local Git repository with branch `main`, remote `origin` set to `https://github.com/Cebener1/cha-web.git`, and two commits on `main` (the initial website/CMS release and the full school portal); the working tree is clean.

**Current blocker:** all nine GitHub accounts authenticated on this machine (`cbners-dev`, `AyorBam`, `IamAYB-me`, `Mrviralmarx`, `MrStephen-collab`, `sheunfadey`, `boapetglobal`, `mrwrightorwrong`, `temmy-boop`) have only **READ** permission on `Cebener1/cha-web`. Pushing returns a 403. The repository is public and empty.

To finish, do **one** of the following:

1. Sign in as the repo owner (`Cebener1`) or add a collaborator with write access, e.g. from the owner account: GitHub → repo → Settings → Collaborators → add the account you want to use with **Write** permission; then run:
   ```powershell
   gh auth switch -u <account-with-write>
   cd G:\CHA\cha-web
   git push -u origin main
   ```
2. Or create a new empty repository under an account that has push access (for example `boapetglobal/cha-web`) and:
   ```powershell
   cd G:\CHA\cha-web
   git remote set-url origin https://github.com/<owner>/<repo>.git
   git push -u origin main
   ```
3. Or push using the owner's credentials/SSH or a Personal Access Token with `repo` scope for the owner:
   ```powershell
   git push https://<owner>:<token>@github.com/Cebener1/cha-web.git main
   ```

After pushing, connect the repository in Vercel if you want automatic deploys.

### Never commit

- `.env` / `.env.local`
- `ADMIN_CREDENTIALS.txt` (initial admin password)
- `.vercel/` (linked project metadata)
- `vercel-deploy.log`

All are in `.gitignore`.

## 5. Supabase operations

### Applying schema changes

The initial migration and the five portal migrations (`20261225010000_portal_roles.sql`, `20261225010100_portal_schema.sql`, `20261225010200_portal_security.sql`, `20261225010300_portal_integrity.sql`, `20261225010400_portal_integrity_reward_cost.sql`) have already been applied:

```powershell
supabase link --project-ref lwoibrgpzkxqcdadhinw
supabase db push --remote lwoibrgpzkxqcdadhinw --include-all --yes
```

To create a new migration locally: `supabase migration new <name>` and add SQL, then `supabase db push`.

### Database password

The database password is kept in `C:\Users\US\Desktop\chaweb.txt` (contains `$`; quote it with single quotes in PowerShell). Do not commit it.

### Backups

Enable/verify Supabase project backups in the Supabase Dashboard (Database → Backups). For content safety, take a manual backup before large content imports or schema changes.

### Auth settings

- Email/password sign-in is used for staff and portal accounts; public self-registration is disabled in Supabase Auth (`disable_signup = true`). Accounts are created only by a Super Administrator, a School Administrator (portal staff roles), or `scripts/create-admin.mjs`.
- Auth URL settings are configured: Site URL `https://cha-web-iota.vercel.app`, Redirect URLs `https://cha-web-iota.vercel.app/**` and `http://localhost:3000/**`. Update these in Supabase Dashboard -> Authentication -> URL Configuration if a custom domain is connected or local testing uses another port.
- Auth emails are not used by the app; `email_confirm: true` is set when creating users. Portal accounts (staff, parents, students) follow the same email/password sign-in at `/portal/login`.
- Portal accounts are created by a Super Administrator (Admin -> Users & roles or Portal Team & accounts) or a School Administrator (Portal Team & accounts). Parents/students see a student only after the student record is linked in Portal -> Students.

### School portal operations

- **Migrations:** the five portal migrations are applied to `CHa`. If you recreate the project, run `supabase db push --include-all` and then `node scripts/verify-portal.mjs http://localhost:3000` against a local production build.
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

## 6. Custom domain

1. Vercel Dashboard → cha-web → Settings → Domains → add the domain and follow DNS instructions (A / CNAME records).
2. Update `NEXT_PUBLIC_SITE_URL` in Vercel to `https://<domain>` and redeploy.
3. Optionally keep `cha-web-iota.vercel.app` as a redirect.
4. Update the site URL in Google Search Console and submit the new sitemap (`/sitemap.xml`).

## 7. Troubleshooting

| Symptom | Likely cause / fix |
| --- | --- |
| Admin login loops back or says account has no access | Auth user exists but `profiles` row missing/wrong role. Run `node scripts/create-admin.mjs <email> <password> "Name"` to set `super_admin`, or check `public.profiles` in Supabase. |
| 500 on forms | Check Vercel function logs; verify Supabase URL/anon key env vars and that RLS insert policies exist. |
| Image upload fails | User must be signed in with a staff profile; file must be an image under 8 MB; check `media` bucket exists and its policies are present. |
| Admin page redirects to `/admin?denied=…` | The role is not allowed for that page (e.g. Content Editor opening Settings/Users). Sign in with a manager or Super Admin account. |
| “Programmes coming soon” / “Leadership profiles coming soon” on the site | Honest empty state — add and publish programmes/profiles in the CMS. |
| Build fails with heap error locally | `$env:NODE_OPTIONS='--max-old-space-size=2048'; npm run build` |

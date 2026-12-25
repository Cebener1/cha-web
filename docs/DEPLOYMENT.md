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

`G:\CHA\cha-web` is a local Git repository with branch `main`, remote `origin` set to `https://github.com/Cebener1/cha-web.git`, and a complete initial commit.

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

The initial migration has already been applied:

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

- Email/password sign-in is used for staff accounts; public users cannot self-register. Admin accounts are created only by a Super Administrator or `scripts/create-admin.mjs`.
- Optional hardening: in Supabase Dashboard → Authentication → Sign In / Providers, disable "Allow new users to sign up" to prevent anyone creating an auth user directly with the anon key. Such a user would still have no access to admin pages unless a profile exists (and RLS would grant them nothing until a manager grants a role), but turning signups off is safer.
- Auth emails are not used by the app; `email_confirm: true` is set when creating users.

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

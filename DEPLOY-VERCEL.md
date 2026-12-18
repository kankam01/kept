# Deploying Kept to Vercel

The short version: add a free Postgres database, put its connection string in Vercel as
`DATABASE_URL`, add one more variable so you can sign in, deploy, then lock the project so
only you can open the link.

---

## Why a database is required

Vercel functions have a read-only filesystem with a small writable `/tmp` that is wiped and
is not shared between instances, so a file on disk cannot hold data there
(https://vercel.com/docs/functions/runtimes, "File system support").

Kept writes on sign-in, when a card is created, and on every message a guest leaves. Without
a database the app builds and the pages load, but those writes fail and sign-in returns
"This server has no writable disk, so data/kept.json cannot be saved."

The code already handles both cases: `DATABASE_URL` unset means the JSON file (your machine),
`DATABASE_URL` set means Postgres (Vercel). Nothing else changes.

## 1. The database (free)

Neon's free plan is $0 with no card, 1 GB of storage per project
(https://neon.com/pricing, checked 17 December 2026). Supabase or any other Postgres works
the same way.

1. Sign up at https://neon.com and create a project. Pick a region close to Vercel's default
   (`us-east-1`) unless you have a reason not to.
2. Copy the connection string. It looks like
   `postgresql://user:password@ep-something.us-east-1.aws.neon.tech/neondb?sslmode=require`.
3. Treat it like a password. Do not commit it, do not paste it in chat.

The tables are created on first use, so there is no setup step and no migration to run.

## 2. Import the project into Vercel

1. Go to https://vercel.com/new and import `github.com/kankam01/kept`.
2. Leave the settings on the import screen alone. They should read:

| Setting | Value |
| --- | --- |
| Framework Preset | Next.js (detected automatically) |
| Root Directory | `./` (leave as it is) |
| Build Command | `npm run build` (default) |
| Output Directory | `.next` (default) |
| Install Command | `npm install` (default) |

3. Deploy. The first build fails only if `lib/db.ts` is still in the repo; that file is gone
   in this version.

4. After the first deploy, set the Node version: Project → Settings → Build and Deployment →
   Node.js Version → **22.x**, then redeploy. Vercel's default is the newest LTS (26.x as of
   December 2026, https://vercel.com/docs/functions/runtimes/node-js/node-js-versions). Kept
   is tested on Node 22, so pinning it removes a variable.

## 3. Environment variables

Project → Settings → Environment Variables. Add both to Production, Preview and Development.

| Name | Value | Why |
| --- | --- | --- |
| `DATABASE_URL` | the Neon connection string | where the data lives |
| `KEPT_DEV_CODE` | six digits you choose | the code that signs you in while there is no SMS provider |

`KEPT_DEV_CODE` matters: there is no SMS provider yet, so on a real deployment this is the
only way in. Without it no code works, because the local `123456` shortcut is switched off
when `NODE_ENV` is production.

Environment variables only reach new deployments, so redeploy after adding them
(Deployments → the newest one → Redeploy).

## 4. Lock it down before you share anything

Project → Settings → Deployment Protection:

1. **Vercel Authentication: On.** It restricts access to Vercel users who have access to the
   project. A stranger gets a Vercel login page, and without access they can only ask you for
   it.
2. **Scope: All Deployments.** This is the setting that covers the production URL as well as
   previews.

Both are on every plan, Hobby included
(https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/vercel-authentication
and https://vercel.com/docs/deployment-protection).

The scope matters: a new project starts on Standard Protection, which leaves production
domains public, so the `.vercel.app` production URL stays open until you switch to All
Deployments.

What a stranger sees once it is on: the Vercel sign-in page, then a request-access screen.
The app itself never renders for them.

Password Protection (one shared password instead of a Vercel account) is Pro only, $20 per
month per project, and not available on Hobby
(https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/password-protection).

Two ways to undo it without meaning to: do not create a Shareable Link for a deployment, and
do not add the Protection Bypass for Automation header anywhere public. Both skip the login.

## 5. What still does not work

- **No SMS.** The six-digit code is printed in the function logs (Deployments → the
  deployment → Logs) and `KEPT_DEV_CODE` always works. The swap point is marked in
  `lib/auth.ts`, in `issueLoginCode()`.
- **No rate limiting** on the code endpoint, no message moderation, no editing or deleting.
- **The closing date is displayed but not enforced.**
- **Private messages** stay off the public page (enforced on the server), but anyone with a
  card link can add a message.

## 6. Running it locally afterwards

```
npm install
npm run dev
```

`pg` is a new dependency, so run the install once. With no `DATABASE_URL`, everything still
goes to `data/kept.json` exactly as before.

To point a local run at the deployed database instead:

- macOS or Linux: `DATABASE_URL='postgresql://...' npm run dev`
- Windows PowerShell: `$env:DATABASE_URL="postgresql://..."; npm run dev`

## 7. If something goes wrong

| What you see | What it means |
| --- | --- |
| Build fails: `Cannot find module 'better-sqlite3'` | `lib/db.ts` is still in the repo. Delete it. |
| Sign-in: "This server has no writable disk" | `DATABASE_URL` is missing on that deployment. |
| Sign-in: "That code is wrong or has expired" | `KEPT_DEV_CODE` is unset, or is not six digits. |
| Signed in, but the dashboard is empty | The number was used against the other backend (the file locally, Postgres on Vercel). Sign in again with the same number, or use the same database in both places. |
| Deploy builds, then every page 500s | Check the function logs; usually a wrong or expired connection string. |

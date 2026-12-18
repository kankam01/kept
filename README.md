# Kept — version one

A message card app. Someone creates a card in two minutes, gets one link, shares it on
WhatsApp, and every message people write lands on a public page and in their dashboard.

This is the first slice: **create a card, share the link, collect messages.** No money,
no gifts, no payments anywhere in the code.

---

## 1. What you need

- Windows 10 or 11.
- **Node.js 20 LTS or newer** (I tested on 22). Check with `node -v`; anything from
  `v20.0.0` up works. If it says 18 or lower, install Node 20 LTS or 22 LTS from
  nodejs.org first — that is the usual cause of an install conflict.
- The project folder unzipped somewhere normal, for example `C:\Users\User\Desktop\kept`.

Open the folder in File Explorer, then in the terminal: right-click the folder, "Open in
Terminal", or run `cd` into it in PowerShell.

## 2. Run it — two commands

```
npm install
```
Downloads the libraries the app needs (Next.js and React, nothing else). A few dozen
small packages, no compilation, no build tools, no Python. It prints something like
`added 32 packages` and ends back at the prompt. You only do this once, or again after I
send you a package with new dependencies.

```
npm run dev
```
Starts the app. When it is ready it prints `Local: http://localhost:3000`. Leave this
window open while you test; the app stops when you close it or press `Ctrl+C`.

Then open **http://localhost:3000** in your browser.

If you would rather run the production build:

```
npm run build
npm start
```
`npm run build` compiles and type-checks the app (about 20 seconds, it ends with a route
table). `npm start` serves that build on port 3000.

## 3. Signing in while you test

- Type any Ghana number, for example `024 555 0198`.
- The six-digit code is printed in the terminal window running `npm run dev`, in a box that
  says `KEPT sign-in code`.
- The fixed code **123456** also always works, so you never have to look for it.

There is no SMS provider connected yet. See "Before this could go live" below.

## 4. What works

- **Sign in** with a phone number and a six-digit code. No passwords. A new number makes
  an account.
- **Create a card**: wedding or funeral, a title, who it is for, the day, and when messages
  close. The preview panel shows how the card opens.
- **Public card page** at `/c/<slug>`: the album view — initials, the names in serif, the
  date, then each message as a letter signed in terracotta.
- **Leave a message**: the guest writes on a cream page, signs their name, and chooses who
  can read it. A wedding defaults to "Everyone with the link", a funeral defaults to
  "Only the family", and the guest can change it.
- **Private messages stay off the public page.** They appear in the owner's dashboard
  marked `Private`. That rule is enforced on the server, not in the browser.
- **Dashboard**: message count, how many are private, the share link with Copy, a
  "Share on WhatsApp" button, and every message newest first.
- **More than one card** per account: a row of pills switches between them.
- Sign out, and a friendly empty state before the first card exists.

## 5. What is stubbed or missing

- **SMS**: codes are printed to the terminal. Everything else about sign-in is real. The
  swap point is marked in `lib/auth.ts`, in `issueLoginCode()`.
- **No payments, no gifts.** This slice deliberately leaves them out, so there is no money
  strip on the dashboard and no amount field on the message form.
- **No photo upload.** Cards show initials in a warm circle instead. Each card record
  already has a `cover_photo` field waiting for it.
- **No message editing or deleting**, no moderation, no notifications, no admin.
- **The closing date is displayed but not enforced.** Messages are accepted after it.
- **No rate limiting** on code requests, and the session cookie is not `secure` because you
  are running on plain HTTP locally.
- **No pagination**: the dashboard renders every message. Fine to a few hundred.
- **Storage is one JSON file** (`data/kept.json`) when `DATABASE_URL` is unset, and
  Postgres when it is set. On your machine it stays a file; a serverless host such as
  Vercel needs the database, because it has no writable disk. See `DEPLOY-VERCEL.md`.

## 6. Before this could go live

Three decisions, in the order they block things:

1. **Which SMS provider.** Hubtel and Arkesel are the Ghana-native options, Twilio works
   too. You need an approved sender ID and to know the price per code (roughly 3–6 pesewas
   per message locally). Until this is chosen, sign-in only works on your machine.
2. **Where the data lives.** Locally everything is one JSON file, `data/kept.json`. Set the
   `DATABASE_URL` environment variable and the same records go to Postgres instead, with no
   other change: that switch already exists in `lib/store.ts`. A file on disk does not
   survive a serverless host such as Vercel, so a Vercel deploy needs the database. The
   steps are in `DEPLOY-VERCEL.md`.
3. **The domain.** The name is decided: Kept. Nothing is registered yet, so the link is
   still `yourdomain/c/<slug>` and the share link reads `http://localhost:3000/c/<slug>`
   while you run it locally. Once you pick and register a domain, the share link follows
   automatically from whatever host serves the app - no code change needed.

Then, before real users: rate limit the code endpoint, set the cookie `secure` and the app
behind HTTPS, and back up `data/kept.json` on a schedule.

## 6a. Putting it on Vercel

Read `DEPLOY-VERCEL.md`. Short version: connect the repo to Vercel, add a free Postgres
connection string as `DATABASE_URL`, and turn on Vercel Authentication so only you can open
the link. Nothing else in the project needs changing.

## 7. Where things are

```
kept/
  app/
    page.tsx                    sends you to the dashboard or sign-in
    signin/page.tsx             phone number, then the six-digit code
    cards/new/page.tsx          create a card (occasion, names, dates, preview)
    c/[slug]/page.tsx           the public card page guests see
    c/[slug]/write/page.tsx     the guest's page (loads the card)
    dashboard/page.tsx          count, share link, message list
    api/auth/request-code/      sends (prints) a code
    api/auth/verify/            checks the code, starts the session
    api/auth/signout/           ends it
    api/cards/                  creates a card
    api/cards/[slug]/messages/  saves a guest's message
    globals.css                 the whole look: colours, type, buttons, rows
  components/                   wordmark, monogram, share block, write form
  lib/store.ts                  picks the backend: JSON file, or Postgres if DATABASE_URL is set
  lib/store-json.ts             the JSON file: read, write, atomic save
  lib/store-pg.ts               the same records in Postgres, tables created on first use
  lib/auth.ts                   phone numbers, codes, sessions
  lib/cards.ts                  reading and writing cards and messages
  lib/shared.ts                 types and small helpers the browser also uses
  next.config.ts                Next settings (keeps the pg library out of the bundle)
  DEPLOY-VERCEL.md              how to put this on Vercel, and how to lock it down
  data/kept.json               created on first run; delete it to start clean
```

Design tokens (paper, cream, terracotta, the serif stack, 18px cards) are at the top of
`app/globals.css`. The screens follow the mockups you picked: create card A, public page B,
leave a message B with the who-can-read-it row, dashboard A, sign in B.

## 8. Resetting

Stop the app, delete the `data` folder, start it again. You get an empty store and the
file is recreated on the next sign-in or card.

## 9. If something goes wrong

- **`npm install` complains about Node** — this build wants Node 20 or newer. Run
  `node -v`; if it is 18 or lower, install Node 20 LTS or 22 LTS from nodejs.org, then
  delete `node_modules` and run `npm install` again. There is nothing to compile, so no
  Visual Studio build tools and no Python are needed.
- **Port 3000 is busy** — something else is already running there. Close it, or run
  `set PORT=3001 && npm run dev` and open http://localhost:3001.
- **"That code is wrong or has expired"** — the code is only valid for 10 minutes and only
  the newest one counts. Use `123456`, or ask for a new code.
- **You want a clean start** — stop the app, delete the `data` folder, start again.

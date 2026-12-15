# Terapia web

The web app for **Terapia**, the Cognitive Behavioural Therapy (CBT) self-help product. It is
separate from AceMinds: its own app, its own storage, its own look.

What it does today, and what it does not, is written up in
[docs/15-terapia-web-first-slice.md](../../docs/15-terapia-web-first-slice.md).

## Run it

```bash
cd apps/terapia-web
npm install
npm run dev          # http://localhost:5174
```

No environment variables are needed. There is no server, no database and no account: what a
person writes is kept in their own browser (`localStorage`, key `terapia.v1`).

| Variable | Default | Meaning |
|---|---|---|
| `NEXT_PUBLIC_TERAPIA_STAGE` | unset (live) | Unset builds the live site. Set to `preview` for a test copy: a notice on every page, and search engines asked to stay out. On Vercel it is `preview` for branch previews. |
| `NEXT_PUBLIC_SITE_URL` | `https://terapia.name.ng` | The public address, used in the sitemap and page metadata. On Vercel it is set to `https://terapia-web.vercel.app`. |

## Check it

```bash
npx tsc --noEmit -p .     # types
npx next build            # production build
cd e2e && npm install && npx playwright install chromium && npm test   # browser tests
```

The browser tests build the app, serve it on port 5299 and walk it on a 360 px phone screen
and a desktop screen. CI runs all three on every pull request that touches this folder
(`.github/workflows/terapia-ci.yml`).

## Where things are

| Path | What is there |
|---|---|
| `src/lib/content.ts` | The lessons, each with its passage of Scripture in five translations (KJV, NKJV, NIV, NLT, MSG), the publishers' notices, the named Scripture reader and the review status; thinking patterns, feelings and journal prompts. |
| `src/lib/crisis.ts` | Emergency and helpline contacts, with the rules for changing them. |
| `src/lib/store.ts` | Everything that is kept on the device, and the only code that reads or writes it. |
| `src/lib/site.ts` | Name, address, preview or live stage, version of the agreement wording. |
| `src/theme.ts`, `src/app/globals.css` | Colours, type and spacing from `terapia/terapia_design_system.md`. |
| `src/views/` | One file per screen. |
| `src/app/` | Routes. `(app)/` holds the screens that need the welcome steps first. |
| `e2e/` | Browser tests. |

## Rules that are easy to break

1. **Nothing a person writes may leave the browser.** No analytics, no error reporter, no
   third-party script, font or image. The content policy in `next.config.mjs` and the browser
   tests both enforce this.
2. **Crisis support stays one tap from every screen**, works without the welcome steps and
   without scripts, and never claims that anyone is watching.
3. **A helpline number is shown only if the organisation publishes it on its own website.**
   Record the date it was checked in `src/lib/crisis.ts`.
4. **No streaks, scores, badges or reminders that press people to come back.**
5. **A lesson is a draft until a named clinician approves it.** Do not set the stage to `live`
   to get round this.

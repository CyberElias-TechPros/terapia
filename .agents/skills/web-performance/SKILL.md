---
name: web-performance
description: Keep AceMinds fast on a low-cost Android phone on a 3G-speed line with metered data. Use when adding a dependency, an image, a font, a heavy component or a data call, or when a page feels slow.
---

# Web speed on slow phones and networks

## When to use

- A new package, image, font or third-party script.
- A page that is slow to show or to respond.
- Before release of a public page.

## Where things are in AceMinds

- Fonts: self-hosted variable fonts (`@fontsource-variable/dm-sans`, `fraunces`).
- Heavy client parts: MUI, Framer Motion, `canvas-confetti`, PostHog, Sentry.
- Public pages are server-rendered and cached for six hours; signed-in screens are client-rendered.
- Build output: `npx next build` prints first-load JavaScript per route.

## Rules

1. Measure first, on a throttled phone profile, not on a desktop. Fix the biggest cost, then measure again.
2. Targets at the 75th percentile: largest paint within 2.5 s, layout shift under 0.1, response to a tap within 200 ms.
3. Data is money for these users. Watch total bytes per screen, not only speed.
4. Ship less JavaScript: server components for public pages, `next/dynamic` for the calculator, charts, confetti and anything not on first view.
5. Import single MUI icons and components by path where the bundler does not tree-shake; no whole-library imports.
6. Load analytics and error reporting after the page is usable; never in the way of first paint.
7. Images: right size, modern format, width and height set, lazy below the fold, eager and high priority only for the one main image.
8. Fonts: only the weights used, `font-display: swap`, preload at most one.
9. No layout jumps: reserve room for content that arrives late.
10. One request where one will do: no request chains on first load; cache what does not change (subjects, topics).
11. Keep taps quick: break up long work, do not re-render the whole question list on each answer, debounce saves but never lose one.
12. An exam must survive a dropped connection: keep answers locally until the server confirms, retry, and tell the user plainly.
13. Do not add a package to save twenty lines.

## Steps

1. Build and read the per-route sizes; note the before numbers.
2. Find the biggest cost (bundle analyser, Lighthouse mobile, the network tab throttled).
3. Make one change.
4. Rebuild and compare.
5. Record before and after in the PR.

## Done means

- Before and after numbers are in the PR.
- No route's first-load JavaScript grew without a stated reason.
- The change was looked at with network throttling on.

## Left out on purpose

- CDN, edge-worker and server tuning: Vercel and Supabase handle these on the free plans.
- Database query tuning: see `postgres-supabase-database`.
- Paid real-user monitoring: use the free field data in Search Console and PageSpeed Insights.

## Sources

Merged from 12 skills in 12 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Project-wide rules are in [`../README.md`](../README.md).

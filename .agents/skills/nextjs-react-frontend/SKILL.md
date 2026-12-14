---
name: nextjs-react-frontend
description: Build and change the AceMinds web app (Next.js 14 App Router, React 18, MUI) the way the repo already does it. Use for any work under apps/aceminds-web.
---

# Next.js and React front end

## When to use

- Adding or changing a page, a view, a component or a data call.
- Deciding what runs on the server and what runs in the browser.
- A build, hydration or caching problem.

## Where things are in AceMinds

- App: `apps/aceminds-web` (Next.js 14.2.35). Routes: `src/app`. Signed-in screens are client views in `src/views`, mounted by thin pages.
- Public pages (home, `/topics/**`, legal, `llms.txt`, sitemap, robots) are server-rendered and cached: `revalidate = 21600` and `CATALOG_MAX_AGE` in `src/lib/publicCatalog.ts`.
- Navigation uses the repo's own wrapper: `src/lib/router.tsx`. Its `Link` takes `to`, not `href`.
- Data: `src/lib/supabase.ts` (client), `src/lib/cbt.ts` (edge function calls), `src/lib/catalog.ts`, `src/lib/store.ts` (subjects, exam types).
- Only `NEXT_PUBLIC_*` variables reach the browser. Local builds have no `.env`, so the public catalogue is empty locally.

## Rules

1. Server components by default for public pages. Put `'use client'` as low in the tree as possible, on the piece that needs state or browser APIs.
2. No hooks, browser globals or event handlers in server components. No secrets in client components.
3. Fetch public data on the server with a stated cache time. When the fetch fails at run time, throw so the last good page stays; return empty only at build time. `publicCatalog.ts` already does this: keep it.
4. Each async route segment gets a loading state and an error boundary.
5. Load heavy, rarely used parts with `next/dynamic` (calculator, charts, confetti).
6. Set `metadata` per page from `src/lib/site.ts`; never hard-code a title, price or count in a page.
7. Keep question content and answers off the public path. They come only through the `cbt` function for a signed-in user.
8. Derive state instead of copying it. One source for each fact; effects only for things outside React.
9. Give list items stable keys; never use the array index for questions that can be re-ordered.
10. Type everything. No `any` to quiet the compiler.
11. Images: set width and height; use `next/image` for anything not an icon.
12. Do not upgrade Next, React or MUI as a side effect of a feature.

## Steps

1. Find the nearest existing page or view and copy its structure.
2. Decide server or client for each new piece and write down why if it is client.
3. Build; run `npx tsc --noEmit -p .` then `git checkout tsconfig.tsbuildinfo`.
4. Run `npx next build`; read the route table for anything that became dynamic by accident.
5. Look at the result in the dev server at phone width.

## Done means

- Type check and build pass.
- No new client component above a server one without need.
- No public page calls Supabase from the browser for data it could render on the server.

## Left out on purpose

- Server Actions for mutations (most sources): writes here go through the `cbt` edge function so limits and answer checks stay in one place.
- Next 15/16 advice (async request APIs, `proxy` rename, `use cache`): this app is on 14.2.
- Pages Router migration notes and Vue/Tailwind stacks.

## Sources

Merged from 12 skills in 12 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Project-wide rules are in [`../README.md`](../README.md).

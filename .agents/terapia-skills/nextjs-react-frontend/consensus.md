# What the sources agree on: `nextjs-react-frontend`

Made by a script, not by hand. It took every bullet and numbered line from the 10 source files (209 lines), grouped lines that share most of their words, and kept the groups found in two or more sources. The number is how many sources carry the point; the text is one source's wording. Matching is by words only, so some groups are loose. It was the starting list for [`SKILL.md`](SKILL.md), which was then written by hand for Terapia.

| Sources | Point | Found in |
|---|---|---|
| 3 | Use Server Actions - For mutations with progressive enhancement | 1, 5, 6 |
| 3 | Add loading.tsx and error.tsx at every route segment that performs async data fetching | 5, 6, 7 |
| 3 | Building new Next.js applications with App Router | 1, 6, 7 |
| 3 | Use Suspense boundaries - Enable streaming for slow data | 1, 4, 6 |
| 3 | bundle-dynamic-imports - Use next/dynamic for heavy components | 3, 4, 8 |
| 3 | Data fetched on the client that could move to the server | 4, 5, 8 |
| 2 | Use App Router (app/ directory), never Pages Router (pages/) | 1, 5 |
| 2 | Data fetching, caching, and revalidation (time-based and tag-based). | 1, 6 |
| 2 | Start with Server Components - Add 'use client' only when needed | 1, 6 |
| 2 | Don't pass serializable data - Server → Client boundary limitations | 1, 4 |
| 2 | Don't use hooks in Server Components - No useState, useEffect | 1, 7 |
| 2 | Don't fetch in Client Components - Use Server Components or React Query | 1, 2 |
| 2 | Server Components vs Server Actions vs Route Handlers | 2, 7 |
| 2 | review frontend code for performance issues | 4, 8 |
| 2 | In API routes and server components, create promises early and await them as late as possible. | 4, 8 |
| 2 | Defer analytics, logging, and other non-critical third-party code until after hydration. | 4, 8 |
| 2 | Load optional modules only when the related feature is activated. | 4, 8 |
| 2 | rerender-dependencies - Use primitive dependencies in effects | 4, 8 |
| 2 | rerender-transitions - Use startTransition for non-urgent updates | 4, 8 |
| 2 | Use virtualization or content-visibility for long lists when appropriate. | 4, 8 |
| 2 | Hoist static JSX outside render paths when it is truly constant. | 4, 8 |
| 2 | Cache repeated property access or derived results in tight loops. | 4, 8 |
| 2 | Default to server components — They ship no JavaScript. Add "use client" only where you need state, effects, or browser APIs — and add it to the leaf, not the page. | 5, 6 |

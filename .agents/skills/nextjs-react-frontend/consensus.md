# What the sources agree on: `nextjs-react-frontend`

Made by a script, not by hand. It took every bullet and numbered line from the 12 source files (288 lines), grouped lines that share most of their words, and kept the groups found in two or more sources. The number is how many sources carry the point; the text is one source's wording. Matching is by words only, so some groups are loose. It was the starting list for [`SKILL.md`](SKILL.md), which was then written by hand for AceMinds.

| Sources | Point | Found in |
|---|---|---|
| 4 | Skip loading.tsx/error.tsx boundaries on async route segments | 2, 5, 6, 8 |
| 4 | Building or reviewing a Next.js App Router application. | 1, 5, 6, 7 |
| 3 | Use Server Actions - For mutations with progressive enhancement | 1, 2, 5 |
| 3 | Default to Server Components; add 'use client' only when needed | 1, 5, 8 |
| 3 | Use Suspense boundaries for progressive streaming | 1, 5, 8 |
| 3 | Don't use hooks in Server Components - No useState, useEffect | 1, 6, 8 |
| 3 | Use dynamic imports for heavy or infrequently used components. | 3, 9, 10 |
| 3 | Server Components vs Server Actions vs Route Handlers | 4, 6, 8 |
| 2 | Use App Router (app/ directory), never Pages Router (pages/) | 1, 2 |
| 2 | Data fetching, caching, and revalidation (time-based and tag-based). | 1, 5 |
| 2 | Default to server components — They ship no JavaScript. Add "use client" only where you need state, effects, or browser APIs — and add it to the leaf, not the page. | 2, 5 |
| 2 | Layout/page components with proper data fetching | 2, 4 |
| 2 | Keep 'use client' boundary as deep in the component tree as possible | 5, 8 |
| 2 | "use client" at the top of a page turns the entire subtree into client components. Push it to the interactive leaf — the button, not the layout. | 5, 8 |
| 2 | Next.js caching changed materially between versions 14 and 15 — fetch is no longer cached by default in 15. Never rely on remembered defaults; set them. | 5, 7 |
| 2 | review frontend code for performance issues | 9, 10 |
| 2 | In API routes and server components, create promises early and await them as late as possible. | 9, 10 |
| 2 | Use Suspense boundaries when streaming content helps unblock rendering. | 9, 10 |
| 2 | Defer analytics, logging, and other non-critical third-party code until after hydration. | 9, 10 |
| 2 | Load optional modules only when the related feature is activated. | 9, 10 |
| 2 | server-serialization - Minimize data passed to client components | 9, 10 |
| 2 | rerender-dependencies - Use primitive dependencies in effects | 9, 10 |
| 2 | rerender-transitions - Use startTransition for non-urgent updates | 9, 10 |
| 2 | Use virtualization or content-visibility for long lists when appropriate. | 9, 10 |
| 2 | Hoist static JSX outside render paths when it is truly constant. | 9, 10 |
| 2 | Cache repeated property access or derived results in tight loops. | 9, 10 |
| 2 | Data fetched on the client that could move to the server | 9, 10 |
| 2 | Writing new React components or Next.js pages | 10, 11 |
| 2 | Ensure sufficient contrast (4.5:1 for normal text, 3:1 for large text) | 11, 12 |

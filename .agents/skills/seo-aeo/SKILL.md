---
name: seo-aeo
description: Make AceMinds easy to find in Google and in AI answers, with facts that match the live app. Use when changing a public page, the sitemap, robots, structured data, llms.txt or any public number or claim.
---

# Search and AI-answer visibility

## When to use

- Adding or changing a public page or its title and description.
- Changing a price, a limit, a count or an FAQ answer.
- Checking how the site looks to a crawler.

## Where things are in AceMinds

- One source of public facts: `apps/aceminds-web/src/lib/site.ts` (`PLANS`, `HOME_FAQS`, `EXAM_GUIDES`, `faqJsonLd()`, `appJsonLd()`, `og()`).
- Live counts: `src/lib/publicCatalog.ts` (`getPublicCatalog()`, `isPublicTopic`).
- Crawler files: `src/app/robots.ts`, `sitemap.ts`, `llms.txt/route.ts`, `manifest.ts`.
- Pages: `/`, `/topics`, `/topics/<exam>`, `/topics/<subject>`, `/topics/<topic>`, `/terms`, `/privacy`, `/sources`.
- Signed-in screens are not for indexing and are disallowed in `robots.ts`.

## Rules

1. Every public claim must be true on live today. Counts come from the catalogue, prices and limits from `site.ts`. No invented ratings, reviews or pass rates.
2. One `h1` per page that says what the page is; a unique title (about 60 characters) and description (about 155) per page.
3. Answer the question first. Start each page and each FAQ answer with the direct answer in one or two sentences, then the detail. AI systems quote short, complete, self-contained passages.
4. Use the words candidates search with: "JAMB past questions", "WAEC Mathematics past questions", "CBT practice".
5. Structured data must match what the page shows: `FAQPage` only for questions visible on the page, offers with real naira prices, no `aggregateRating` without real ratings.
6. A page with nothing on it does not go in the sitemap. Topics and subjects with no live questions stay out.
7. Readable, stable addresses. When a page goes away, redirect it or return 404; do not leave an empty shell.
8. Link pages to each other: exam to subjects, subject to topics, topic back up. Important pages get links from several places.
9. Keep `robots.txt` open for public pages, closed for private ones, with the sitemap line. Name AI crawlers on purpose.
10. Keep `/llms.txt` short, factual and generated from the same data as the pages.
11. Speed and phone layout count: see `web-performance`.
12. Changes are judged in Search Console over weeks, not by a tool score on the day.

## Steps

1. Change the fact in `site.ts` or the catalogue logic, not in the page.
2. Build with the fake catalogue or check on live after deploy: view source for title, description, `h1`, JSON-LD.
3. Check `robots.txt`, `sitemap.xml` and `llms.txt` still agree with the pages.
4. Run the Rich Results Test on one page of each type.
5. Ask the owner to request indexing for new page types.

## Done means

- No number or claim on a public page disagrees with live.
- Structured data on the changed pages is valid and matches visible text.
- No empty page is in the sitemap.

## Left out on purpose

- Backlink outreach, keyword-volume tools and rank trackers: they cost money or need accounts the project lacks.
- Local SEO, e-commerce product feeds, hreflang: one country, one language.
- Programmatic pages for their own sake: only pages with real questions behind them.

## Sources

Merged from 12 skills in 12 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Project-wide rules are in [`../README.md`](../README.md).

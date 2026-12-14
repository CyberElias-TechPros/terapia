# What the sources agree on: `web-performance`

Made by a script, not by hand. It took every bullet and numbered line from the 12 source files (442 lines), grouped lines that share most of their words, and kept the groups found in two or more sources. The number is how many sources carry the point; the text is one source's wording. Matching is by words only, so some groups are loose. It was the starting list for [`SKILL.md`](SKILL.md), which was then written by hand for AceMinds.

| Sources | Point | Found in |
|---|---|---|
| 4 | Use when optimizing for Core Web Vitals (LCP, FID, CLS) | 3, 6, 9, 10 |
| 3 | Web Vitals Extension - Monitor Core Web Vitals | 1, 3, 6 |
| 3 | Image optimization (WebP, AVIF, responsive) | 3, 4, 6 |
| 2 | Lazy loading: loading="lazy" for below-the-fold | 3, 10 |
| 2 | Monitor real user metrics (RUM) | 3, 6 |
| 2 | A user or monitoring system reports a slow page, endpoint, query, or job | 1, 9 |
| 2 | Images without dimensions, lazy loading, or responsive sizes | 1, 3 |
| 2 | Render-blocking resources: JS/CSS in <head> without async/defer/media attributes | 2, 3 |
| 2 | Use when reducing JavaScript bundle size | 3, 6 |
| 2 | Optimizing images, fonts, and other assets | 3, 6 |
| 2 | Don't Block Rendering - Avoid render-blocking CSS and JavaScript | 3, 6 |
| 2 | Long-running JavaScript blocking the main thread | 3, 6 |
| 2 | Break long tasks (> 50 ms). Yield to the main thread between chunks: | 3, 8 |
| 2 | Optimize critical rendering path | 3, 6 |
| 2 | Find the LCP element — It is nearly always a hero image or a heading blocked by a font or a script. Preload it; do not lazy-load it. | 3, 10 |
| 2 | Preload Critical Resources - Use <link rel="preload"> for critical assets | 3, 6 |
| 2 | Establish a baseline. Lighthouse scan, WebPageTest run, or Real User Monitoring data. Capture current Core Web Vitals. | 3, 6 |
| 2 | Lab traces (Chrome DevTools Performance panel, Lighthouse). | 3, 8 |
| 2 | Optimizing without measuring. Performance theater without baseline metrics. Always measure first. | 3, 6 |
| 2 | Don't Optimize Blindly - Measure first, then optimize | 4, 6 |
| 2 | Bundle splitting and lazy loading | 4, 6 |
| 2 | Measure current performance: latency p50/p95/p99, throughput, memory, CPU. | 5, 9 |
| 2 | Baseline metrics captured before any optimization | 5, 9 |
| 2 | @react-best-practices - React performance patterns | 6, 11 |

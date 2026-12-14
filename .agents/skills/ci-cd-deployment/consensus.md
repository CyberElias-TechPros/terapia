# What the sources agree on: `ci-cd-deployment`

Made by a script, not by hand. It took every bullet and numbered line from the 12 source files (249 lines), grouped lines that share most of their words, and kept the groups found in two or more sources. The number is how many sources carry the point; the text is one source's wording. Matching is by words only, so some groups are loose. It was the starting list for [`SKILL.md`](SKILL.md), which was then written by hand for AceMinds.

| Sources | Point | Found in |
|---|---|---|
| 2 | Self-hosted runners are isolated | 7, 10 |
| 2 | Required secrets, env vars, and service integrations | 2, 6 |
| 2 | Deploy to staging → run smoke tests → deploy to production (canary) → full rollout | 3, 5 |
| 2 | Save pipeline configuration in .github/workflows/, .gitlab-ci.yml, or equivalent | 5, 10 |
| 2 | Deploying to Kubernetes (use kubernetes-orchestration skill) | 7, 12 |
| 2 | add dependency caching with lockfile-based keys | 8, 10 |

# What the sources agree on: `code-review`

Made by a script, not by hand. It took every bullet and numbered line from the 12 source files (603 lines), grouped lines that share most of their words, and kept the groups found in two or more sources. The number is how many sources carry the point; the text is one source's wording. Matching is by words only, so some groups are loose. It was the starting list for [`SKILL.md`](SKILL.md), which was then written by hand for AceMinds.

| Sources | Point | Found in |
|---|---|---|
| 2 | Rubber Stamping: Approving without actually reviewing | 3, 4 |
| 2 | Unused exports — Exported types/functions never imported | 11, 12 |
| 2 | Does it match the spec or task requirements? | 3, 12 |
| 2 | Are edge cases handled? (empty input, null, max values, concurrent access) | 3, 12 |
| 2 | Are error paths handled (not just the happy path)? | 3, 12 |
| 2 | Are there off-by-one errors, race conditions, or state inconsistencies? | 3, 9 |
| 2 | Is user input validated and sanitized? | 3, 12 |
| 2 | Raw queries — String concatenation instead of parameterized | 3, 11 |
| 2 | Are dependencies from trusted sources with no known vulnerabilities? | 3, 11 |
| 2 | Security-sensitive changes without security-focused review | 3, 9 |
| 2 | @requesting-code-review - Prepare code for review | 4, 10 |
| 2 | Use when establishing code review standards for a team | 4, 10 |
| 2 | Perfectionism: Blocking PRs for minor style preferences | 4, 7 |
| 2 | Hardcoded secrets (passwords, API keys, tokens, connection strings) | 5, 11 |
| 2 | Debug statements left in production code | 5, 12 |
| 2 | When auditing existing code for quality | 6, 9 |
| 2 | Don't Be Vague - Provide specific feedback with examples | 6, 10 |
| 2 | Question: Needs clarification (not necessarily a problem) | 6, 9 |
| 2 | Google Code Review Guidelines | 7, 10 |
| 2 | Single Responsibility — Class/function doing multiple things | 9, 11 |
| 2 | Low coverage on changed files — New code not tested | 10, 11 |
| 2 | Comments: Are they explaining "why," not "what"? Comments that restate the code are noise. | 10, 12 |
| 2 | Injection: Is user input ever interpolated into SQL, shell commands, or HTML? | 11, 12 |
| 2 | Are race conditions possible? (async operations, shared state, database transactions) | 11, 12 |
| 2 | Over-fetching: Selecting all columns when only 2 are needed. Returning full objects when IDs suffice. | 11, 12 |
| 2 | Naming: Do variable/function names describe what they do, not how they do it? | 11, 12 |
| 2 | Coupling: Does this create tight coupling between modules that should be independent? | 11, 12 |
| 2 | Error handling returns appropriate status codes | 11, 12 |
| 2 | Sync I/O: readFileSync, execSync in request handlers. Blocks the event loop. | 11, 12 |

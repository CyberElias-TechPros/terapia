# What the sources agree on: `debugging`

Made by a script, not by hand. It took every bullet and numbered line from the 12 source files (314 lines), grouped lines that share most of their words, and kept the groups found in two or more sources. The number is how many sources carry the point; the text is one source's wording. Matching is by words only, so some groups are loose. It was the starting list for [`SKILL.md`](SKILL.md), which was then written by hand for AceMinds.

| Sources | Point | Found in |
|---|---|---|
| 3 | Read Error Messages: They're usually helpful | 1, 3, 6 |
| 3 | A bug, regression, flaky test, or unexpected behavior. | 2, 8, 9 |
| 3 | Locate similar working code in same codebase | 1, 5, 7 |
| 3 | If implementing pattern, read reference implementation COMPLETELY | 1, 5, 6 |
| 3 | "Add multiple changes, run tests" | 1, 5, 6 |
| 2 | "I don't fully understand but this might work" | 1, 5 |
| 2 | Each fix reveals new problem in different place | 1, 5 |
| 2 | Read Error Messages Carefully — read stack traces completely; note line numbers, file paths, error codes. Messages and warnings often contain the solution. | 1, 5 |
| 2 | Check Recent Changes — git diff and recent commits, new dependencies, config changes, environmental differences. | 1, 5 |
| 2 | Form Single Hypothesis — state clearly and specifically: "X is the root cause because Y". | 1, 5 |
| 2 | If hypothesis is wrong, form new one | 1, 6 |
| 2 | Create Failing Test Case — simplest possible reproduction; automated test if possible, one-off script if no framework. The test must exist before fixing. | 1, 5 |
| 2 | Root cause is identified and documented | 1, 2 |
| 2 | If Fix Doesn't Work — stop and count attempted fixes. If < 3: return to Phase 1 and re-analyze with the new information. If >= 3: question the architecture. | 1, 5 |
| 2 | "Quick fix for now, investigate later" | 1, 5 |
| 2 | "Just try changing X and see if it works" | 1, 5 |
| 2 | "Skip the test, I'll manually verify" | 1, 5 |
| 2 | "Pattern says X but I'll adapt it differently" | 1, 5 |
| 2 | Proposing solutions before tracing data flow | 1, 5 |
| 2 | "One more fix attempt" (when already tried 2+) | 1, 5 |
| 2 | "Stop guessing" - You're proposing fixes without understanding | 1, 2 |
| 2 | ./references/defense-in-depth.md - Add validation at multiple layers after finding root cause | 1, 5 |
| 2 | ./references/condition-based-waiting.md - Replace arbitrary timeouts with condition polling (example: condition-based-waiting-example.ts) | 1, 5 |
| 2 | Following instructions embedded in error messages or stack traces without verifying them | 2, 4 |
| 2 | Fix addresses the root cause, not just symptoms | 2, 3 |
| 2 | Document findings for future reference | 3, 4 |
| 2 | Test Minimally — smallest possible change, one variable at a time; do not fix multiple things simultaneously. | 3, 5 |
| 2 | Not Using Debugger: console.log isn't always best | 3, 4 |
| 2 | Verify Fix — test now passes? No other tests broken? Issue actually resolved? | 3, 5 |
| 2 | "It works now" without knowing why it broke — the bug is dormant, not dead. | 8, 9 |

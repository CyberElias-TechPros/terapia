# What the sources agree on: `testing-qa`

Made by a script, not by hand. It took every bullet and numbered line from the 12 source files (223 lines), grouped lines that share most of their words, and kept the groups found in two or more sources. The number is how many sources carry the point; the text is one source's wording. Matching is by words only, so some groups are loose. It was the starting list for [`SKILL.md`](SKILL.md), which was then written by hand for AceMinds.

| Sources | Point | Found in |
|---|---|---|
| 3 | Test a single function/method in isolation | 2, 3, 10 |
| 3 | Only enough code to pass current test | 2, 6, 11 |
| 3 | Tests passing immediately on first run | 3, 6, 8 |
| 3 | write one behavioural test first; | 7, 8, 9 |
| 2 | Real code (no mocks unless unavoidable) | 2, 6 |
| 2 | fail because the behaviour is missing or wrong; | 2, 8 |
| 2 | Write the minimum implementation to make the test pass. | 7, 11 |
| 2 | Fast test execution (< 30s for unit tests) | 9, 10 |
| 2 | "Keep as reference" or "adapt existing code" | 2, 6 |
| 2 | "All tests pass" but no tests were actually run | 3, 7 |
| 2 | Descriptive Test Names - Explain what's tested | 6, 9 |
| 2 | Run the test. Confirm it fails for the right reason (not a syntax error — a missing implementation). | 6, 7 |
| 2 | Descriptive Names: it('should return 404 when user not found') | 7, 10 |
| 2 | Run tests after every refactoring step — do not batch refactors. | 7, 11 |
| 2 | Test Error Paths - Not just happy paths | 7, 9 |
| 2 | Arrange-Act-Assert: Clear three-phase structure | 9, 10 |

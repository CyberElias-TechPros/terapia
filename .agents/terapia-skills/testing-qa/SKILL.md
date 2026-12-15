---
name: testing-qa
description: Prove Terapia changes work with tests at the level where the risk is, and prove its promises: nothing leaves the site, crisis support is one tap away, work is never lost. Use when adding or changing a screen, flow, store function, header or content rule, and before every hand-over.
---

# Testing

## When to use

- Any new screen or flow.
- A change to the store, the guard, headers or the stage gate.
- A bug: write the failing test first.

## Where things are in Terapia

- Browser tests: `apps/terapia-web/e2e/tests/public.spec.mjs`, `apps/terapia-web/e2e/tests/app.spec.mjs`, helpers in `apps/terapia-web/e2e/tests/helpers.mjs`. 49 tests, each run at 360 px and 1280 px.
- Config: `apps/terapia-web/e2e/playwright.config.mjs` builds the app in preview stage and serves it on port 5299.
- CI: `.github/workflows/terapia-ci.yml` runs type-check, build, the live-build refusal check and the browser tests.
- Not tested: real phones, Safari, Firefox, screen readers, storage refused by the browser (`docs/15-terapia-web-first-slice.md`).

## Rules

1. A bug gets a test that fails before the fix and passes after.
2. Every new screen is added to the checks that run on all screens: one `h1`, no sideways scroll at 360 px, crisis button present, no request to another site, no script error.
3. Test what a person does and sees: roles, labels and visible text. Not class names or internal state.
4. The promises are tests, and stay tests: no off-site request; private text never appears in any request; crisis page works with scripts off; a live build fails while any lesson is a draft.
5. Test loss of work: reload mid-flow, leave and return, delete, and a quick delete right after opening. Autosave races have bitten once.
6. Test the unhappy paths: empty input, damaged stored data, data from an older version, storage unavailable, very long text, large-text setting.
7. Seed state through the helper rather than clicking through the welcome steps in every test; keep one test that does click through.
8. Wait on what the page shows, never on a fixed sleep. A flaky test is fixed or removed, not retried into passing.
9. Unique marker strings in private text make the "never leaves the browser" checks exact.
10. Before release, add what automation cannot do: a real low-cost Android phone, an iPhone, a screen reader pass, and a person ringing each helpline.
11. When accounts arrive: test every access rule as the owner, as another user and as nobody, against a real database.
12. Report honestly: what ran, what passed, what was not tested.

## Steps

1. Write the test for the new behaviour or the bug; see it fail.
2. Make it pass; run the whole suite at both sizes.
3. Add the screen to the all-screens checks.
4. Run type-check and build.
5. Write what was and was not tested in the hand-over.

## Done means

- New behaviour has a test that failed first.
- The suite passes at phone and desktop sizes in CI.
- Untested areas are named.

## Left out on purpose

- Unit-test coverage targets and mocking frameworks: the risk is in flows and promises, which browser tests cover.
- Visual regression snapshots: brittle across machines; a manual look at 360 px is enough for now.
- Load and performance test suites: a static site with no server.
- Cypress, Selenium and page-object frameworks: Playwright with small helpers is already in place.

## Sources

Merged from 10 skills in 10 repositories, listed with commit and licence in [`sources/README.md`](sources/README.md). The points several of them share are in [`consensus.md`](consensus.md). Rules for all Terapia work are in [`../README.md`](../README.md).

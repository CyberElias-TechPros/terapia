# What the sources agree on: `payments-billing`

Made by a script, not by hand. It took every bullet and numbered line from the 12 source files (213 lines), grouped lines that share most of their words, and kept the groups found in two or more sources. The number is how many sources carry the point; the text is one source's wording. Matching is by words only, so some groups are loose. It was the starting list for [`SKILL.md`](SKILL.md), which was then written by hand for AceMinds.

| Sources | Point | Found in |
|---|---|---|
| 2 | Working on payment integration tasks or workflows | 4, 5 |
| 2 | Comprehensive webhook handling for async events | 4, 8 |
| 2 | Payment integration code with error handling | 4, 10 |
| 2 | customer.subscription.updated: Subscription changed | 1, 10 |
| 2 | Subscription billing and recurring payments | 1, 4 |
| 2 | Subscription lifecycle management (create, upgrade, downgrade, cancel, pause) | 2, 9 |
| 2 | Adding a checkout or payment-intent flow to the store. | 4, 8 |
| 2 | Raw request body used for verification. Body-parsing middleware (e.g. express.json()) mutates bytes and breaks the signature - exempt the webhook route. | 4, 7 |

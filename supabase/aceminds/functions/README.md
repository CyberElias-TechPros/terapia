# functions

## Tests

```
cd supabase/aceminds/tests && npm ci && npm run test:edge     # needs Deno 2 on the PATH
```

`tests/edge.mjs` runs both functions for real (in Deno, files unchanged) against the schema
built from the migrations in an in-process Postgres, through `tests/postgrest-lite.mjs` — a
small stand-in for the Supabase REST and Auth services — and a stand-in for Paystack. It
covers every action of `cbt` and the webhook, twice: on the database as it is before
`ops/go-live.sql`, and after it. The stand-in answers HTTP 501 for any query it does not
understand and the run fails if that happens, so a new kind of query in a function means
teaching the stand-in, not a silent pass. `--verbose` prints the function logs.

`paymentSummary` and `activatePaidTransaction` exist in both functions on purpose (each is
deployed as one file). The test fails if the two copies differ.


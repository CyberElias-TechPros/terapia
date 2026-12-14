# What the sources agree on: `backend-api-edge-functions`

Made by a script, not by hand. It took every bullet and numbered line from the 12 source files (396 lines), grouped lines that share most of their words, and kept the groups found in two or more sources. The number is how many sources carry the point; the text is one source's wording. Matching is by words only, so some groups are loose. It was the starting list for [`SKILL.md`](SKILL.md), which was then written by hand for AceMinds.

| Sources | Point | Found in |
|---|---|---|
| 4 | Error responses follow a single consistent format | 1, 6, 10, 12 |
| 4 | Version breaking changes, never surprise clients | 2, 3, 7, 10 |
| 3 | Inconsistent Error Formats: Standardize error responses | 1, 2, 12 |
| 3 | fastapi: FastAPI Python REST/GraphQL APIs | 2, 10, 11 |
| 3 | Use HTTP methods for actions (GET, POST, PUT, PATCH, DELETE) | 2, 10, 12 |
| 3 | Versioning from day one: Plan for API evolution | 2, 10, 12 |
| 3 | Use predictable naming patterns (snakecase or camelCase, pick one) | 3, 6, 10 |
| 3 | Ignore HTTP status code semantics | 3, 5, 8 |
| 2 | List endpoints support pagination | 1, 6 |
| 2 | Subscriptions for real-time updates | 2, 10 |
| 2 | All endpoints documented (OpenAPI/Swagger) | 6, 7 |
| 2 | Breaking vs. non-breaking changes policy defined | 7, 10 |
| 2 | The same key accepted with a different request body, silently returning the first response | 1, 10 |
| 2 | Every endpoint: purpose, inputs, outputs, error codes — documented. | 1, 7 |
| 2 | New fields are additive and optional (backward compatible) | 1, 7 |
| 2 | Stateless design: Each request contains all needed information | 2, 12 |
| 2 | Use HTTP Status Codes Correctly: 2xx success, 4xx client errors, 5xx server errors | 2, 10 |
| 2 | Pagination: Use cursor-based pagination (Relay spec) | 2, 4 |
| 2 | OpenAPI 3.2 — Use OpenAPI for REST API documentation | 4, 10 |
| 2 | RFC 7807: Problem Details for HTTP APIs - Standard error format | 4, 10 |
| 2 | Decide pagination, filtering, sorting, and concurrency behavior. | 6, 8 |
| 2 | Appropriate status codes returned (not 200 for everything) | 6, 12 |
| 2 | Authentication required (or explicitly marked as public) | 6, 10 |
| 2 | Versioning: URI (/v1/users), header (Accept: application/vnd.api+json;version=1), content negotiation | 7, 10 |
| 2 | Define a consistent error representation with a stable machine-readable code and safe human-readable message. | 8, 11 |

# What the sources agree on: `security-review`

Made by a script, not by hand. It took every bullet and numbered line from the 12 source files (466 lines), grouped lines that share most of their words, and kept the groups found in two or more sources. The number is how many sources carry the point; the text is one source's wording. Matching is by words only, so some groups are loose. It was the starting list for [`SKILL.md`](SKILL.md), which was then written by hand for AceMinds.

| Sources | Point | Found in |
|---|---|---|
| 3 | Scan for hardcoded secrets, API keys, and passwords | 1, 3, 6 |
| 2 | Name the assets. What's worth stealing or breaking? Credentials, PII, payment data, admin actions, money movement. | 1, 10 |
| 2 | Run STRIDE over each boundary — a quick lens, not a ceremony: | 1, 12 |
| 2 | Security headers: CSP, HSTS, X-Frame-Options, SameSite cookies, CORP/COEP | 1, 9 |
| 2 | Session cookies Secure, HttpOnly, SameSite=Lax or Strict. | 1, 10 |
| 2 | Adding new authentication flows or changing auth logic | 1, 11 |
| 2 | Destructive filesystem operations resolve symlinks, then verify allowlisted root, minimum depth, and ownership before running | 1, 12 |
| 2 | Security headers present in response (check with browser DevTools) | 1, 3 |
| 2 | Dependencies — known vulnerabilities? supply chain risk? | 3, 11 |
| 2 | Review file upload security and validation | 3, 11 |
| 2 | Data protection: Encryption at rest/in transit, key management, data classification | 3, 9 |
| 2 | Verify CSP (Content Security Policy) settings | 3, 4 |
| 2 | OWASP ASVS: Application Security Verification Standard, security requirements | 4, 9 |
| 2 | Injection — SQL, NoSQL, command, LDAP, XSS, template injection? | 6, 11 |
| 2 | Input validation: Parameterized queries, input sanitization, output encoding | 8, 9 |
| 2 | Do not test production destructively or without written authorization. | 9, 10 |

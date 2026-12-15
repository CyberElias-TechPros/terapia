# What the sources agree on: `localisation`

Made by a script, not by hand. It took every bullet and numbered line from the 10 source files (214 lines), grouped lines that share most of their words, and kept the groups found in two or more sources. The number is how many sources carry the point; the text is one source's wording. Matching is by words only, so some groups are loose. It was the starting list for [`SKILL.md`](SKILL.md), which was then written by hand for Terapia.

| Sources | Point | Found in |
|---|---|---|
| 3 | All user-facing strings use translation keys | 2, 3, 6 |
| 2 | Handle date/number formats per locale | 2, 6 |
| 2 | Locale files exist for all supported languages | 2, 3 |
| 2 | Test with mirrored layout for RTL | 2, 8 |
| 2 | Identify hardcoded user-facing strings — grep for string literals in UI components and templates: | 3, 5 |
| 2 | Replace all hardcoded strings in components with useTranslations(): | 3, 5 |
| 2 | Always add translator context for ambiguous strings. | 3, 7 |

# What the sources agree on: `accessibility`

Made by a script, not by hand. It took every bullet and numbered line from the 10 source files (301 lines), grouped lines that share most of their words, and kept the groups found in two or more sources. The number is how many sources carry the point; the text is one source's wording. Matching is by words only, so some groups are loose. It was the starting list for [`SKILL.md`](SKILL.md), which was then written by hand for Terapia.

| Sources | Point | Found in |
|---|---|---|
| 4 | Reduced motion: Test with prefers-reduced-motion: reduce | 2, 8, 9, 10 |
| 3 | All form inputs have associated labels | 6, 8, 10 |
| 3 | WAI-ARIA Authoring Practices | 2, 3, 7 |
| 3 | references/shared/accessibility-checklist.md — Quick reference for WCAG 2.2 AA | 2, 8, 10 |
| 3 | Focus order issues: Tab order doesn't match visual order | 6, 9, 10 |
| 3 | Zoom to 200% - content remains usable, no horizontal scroll | 8, 9, 10 |
| 2 | Missing alt text: Images without descriptions | 6, 10 |
| 2 | Color contrast passes 4.5:1 text / 3:1 large text / 3:1 UI components | 9, 10 |
| 2 | Images have meaningful alt text (or are correctly identified as decorative) | 1, 8 |
| 2 | Tab through the entire page using only the keyboard. Everything interactive must be reachable and operable (Enter/Space for buttons, arrows within composite widgets). | 2, 9 |
| 2 | Screen reader: Test with VoiceOver (Mac), NVDA (Windows), or TalkBack (Android) | 2, 6 |
| 2 | Test with forced colors / high contrast mode (Windows High Contrast) | 2, 10 |
| 2 | Interactive elements meet the 24x24px (Web) or 44x44pt (Native) target size. | 2, 3 |
| 2 | Auditing existing code for accessibility barriers or compliance gaps. | 3, 10 |
| 2 | Provide Text Alternatives: All non-text content needs descriptions | 3, 6 |
| 2 | Implement aria-live or live regions for dynamic status updates. | 3, 9 |
| 2 | Modals trap focus while open and restore focus to the trigger on close. | 3, 9 |
| 2 | Announce Changes: Use live regions for dynamic content | 6, 10 |
| 2 | Color contrast for all text/background pairs (use a contrast checker) | 6, 8 |
| 2 | No keyboard trap (focus can always leave) | 6, 8 |
| 2 | Tab and Shift+Tab move through interactive elements in logical order | 8, 10 |
| 2 | Activate buttons and links with Enter/Space | 8, 10 |
| 2 | Assistive tech matrix - default VoiceOver + Safari (macOS/iOS) and NVDA + Chrome (Windows). | 8, 9 |
| 2 | Critical - blocks task completion for assistive-tech users, or a Level A failure on a core flow. Fix before ship. | 8, 9 |
| 2 | Visible focus indicator on every focusable element - never outline: none without a replacement. | 9, 10 |
| 2 | Audio-only content: transcript. No autoplaying audio longer than 3 seconds without a stop control. | 9, 10 |

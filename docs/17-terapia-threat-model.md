# Terapia: how a person's notes could be exposed

> **Status:** written by an AI agent from the code as it stands. Nobody with security training
> has reviewed it, and no outside security test has been done. It is roadmap item 7
> ([roadmap](16-terapia-roadmap.md)). Review it whenever what the app stores, or where, changes.

Terapia holds the most private writing a person may ever put into a phone: upsetting thoughts,
moods, a journal, and a plan for the days when they are not safe. This document lists the ways
that writing could reach someone it should not, what the app does about each, and what it does
not do. The second half covers the accounts design that is planned and not built.

## What is protected, and where it is

| Thing | Where it is kept | Leaves the device? |
|---|---|---|
| Thought records, mood check-ins, journal, small steps, problem records, the plan and its contacts | `localStorage['terapia.v1']` in the person's browser, as plain JSON. With a passcode set: `localStorage['terapia.v1.locked']`, sealed | No |
| Name or nickname, settings, the three consents and their dates | The same place | No |
| The passcode | Nowhere. It is typed, turned into a key, and forgotten. The key is held in memory while the app is open | No |
| A copy of the app's own pages, for offline use | The browser's Cache Storage (`terapia-pages-*`, `terapia-assets`). No notes | No |
| A file from "Download my data" or "Download a copy to read" | Wherever the person saves it. **Not locked** | Only if the person sends it |
| Page requests (address asked for, IP address, time) | The host's logs (Vercel) | Yes, as with any website. Never contains notes: no note is ever part of an address or a request |

There is no server-side store, no account, no analytics, no error reporter and no third-party
script.

## Who might try, or might simply see

1. **Someone who picks up the phone**: a partner, parent, child, friend or employer. By far
   the most likely. May be merely curious, or may be the person the notes are about.
2. **Someone who is given, buys or finds the phone**, or the files of its browser.
3. **A browser extension or other software on the device.**
4. **Someone on the network**: public Wi-Fi, an internet provider, a workplace.
5. **A fault in Terapia's own code or in something it is built from.**
6. **The host, or someone who takes over the project's hosting or code.**
7. **The project itself**, by a careless later change (adding a tracker, logging text).

## Risks and safeguards

| # | Risk | Safeguard in the app | What is left |
|---|---|---|---|
| 1 | Someone opens Terapia on a shared or borrowed phone and reads the notes | **Optional passcode lock.** Notes are sealed (see below) and the app asks for the passcode on every opening, after five minutes out of sight, and on "Lock now". The welcome steps, the privacy page and Settings say plainly that without a passcode anyone using the browser can open the notes | The lock is optional and off until the person turns it on. The app does not nag |
| 2 | Someone watches the person type, or guesses a short passcode | Minimum six characters; the form recommends a few words. Nothing limits guesses made in the app itself, but each guess costs the key-stretching time | A six-digit passcode would fall to someone who copies the browser's files and tries all million numbers on a computer: hours, not years. Settings and the privacy page say the lock is for someone who picks up the phone, not for a determined person with technical skill |
| 3 | The person being coerced to open the notes | "Delete everything" is two taps and removes notes, passcode and the offline copy. Crisis support never needs the passcode | There is no hidden mode and no decoy. The app cannot protect someone who is forced to unlock it |
| 4 | Notes seen on screen, in the app switcher or over a shoulder | Auto-lock after five minutes hidden; "Lock now" in the bar (wider screens) and in Settings | A web page cannot blank its own preview in the phone's app switcher |
| 5 | A forgotten passcode | Said three times before the lock is set, with a box to tick. No reset exists, by design: a reset would mean someone else could open the notes | The person loses their notes. A downloaded file made earlier can be restored |
| 6 | A downloaded file is found | The export notice and Settings say the file is not locked and should be kept somewhere private | The file is plain text. Encrypting exports is not built |
| 7 | A browser extension reads the page or the storage | Nothing can be done from inside a web page. With the lock on, storage holds only the sealed copy, but an extension can still read the screen while notes are open | Accepted. The help page could say more about extensions |
| 8 | Malicious script running in the page (XSS) | React escapes everything a person types; the app never uses `dangerouslySetInnerHTML` on user text; phone numbers are reduced to digits before going into a `tel:` link; the `next` address after the welcome steps is checked to be on this site. The content policy allows connections, forms, frames and images only to this site, so even injected script has nowhere to send notes. Restored files are cleaned field by field and never trusted | The content policy allows inline script (`'unsafe-inline'`), because Next.js writes page data inline. A stricter policy with a nonce per request is possible and not done |
| 9 | Notes sent somewhere by mistake in a later change | The content policy is enforced by the browser; the browser tests fail if any screen makes a request to another site or if a request carries a known piece of private text; there is no analytics or error reporter to misconfigure | Depends on the tests continuing to run. Preview builds on Vercel use a shorter policy so Vercel's toolbar works; they are for testing, never for real notes |
| 10 | Someone on the network reads or alters pages | HTTPS only, with HSTS. Notes are never sent, so there is nothing of the person's to intercept. `Referrer-Policy: no-referrer` | The network can see that the person visited Terapia, and which page. A person hiding the visit itself needs more than this app can give |
| 11 | The offline copy leaks notes | The service worker stores only Terapia's own pages and build files, fetched without any note. A test asserts that the worker's script never mentions the notes store. "Delete everything" removes the copy and the worker | None known |
| 12 | A poisoned update: the host, the code repository or a dependency is taken over, and a new version of the app sends notes out | Dependencies are pinned by a lockfile; changes go through pull requests with checks; the content policy is served with the page | **Not solved, and it cannot be from inside a web app.** Whoever controls what the site serves controls the app, the policy and the lock screen. This is the main reason the lock is described as protection against people near the phone and not against the project or its host |
| 13 | Notes lost, not exposed: the browser clears its storage, or a private window is closed | The app shows a strip when the browser refuses to save; download and restore exist; help and privacy pages say clearing the browser removes notes | Browsers may clear storage for sites not visited for a while (Safari in particular). Installing to the home screen makes this less likely. Sync is not built |
| 14 | A crash report or log carries note text | There is no error reporter. The error page says so and writes only to the browser's own console | A person helping someone could see the console; it contains the error, not notes |
| 15 | A child or someone the app is not for uses it | The welcome steps ask the person to confirm they are 18 or older | It is a tick box. No age check is possible without collecting identity |

## How the passcode lock works

- The passcode is stretched with PBKDF2-HMAC-SHA-256, 600,000 rounds, and a random 16-byte salt
  into an AES-256-GCM key. All of it is the browser's built-in Web Crypto; no cryptography is
  hand-written and no library is added.
- Every save seals the whole notes object with a fresh random 12-byte nonce. The sealed copy
  replaces the plain one: `terapia.v1` is removed when the lock is turned on.
- Stored beside the sealed data, unsealed: the salt, the nonce, the round count, and two
  display settings (larger text, less motion) so the lock screen can honour them. Nothing else.
  That a sealed copy exists tells anyone looking that Terapia has been used.
- The key is non-extractable and lives in memory only. Closing the tab, reloading, locking, or
  five minutes out of sight discards it.
- A wrong passcode fails the authenticated decryption; the app learns nothing else and stores
  no count of attempts.
- Changing or removing the passcode asks for the current one first.
- If the browser has no Web Crypto (very old browsers, or a page not served over HTTPS), the
  lock is not offered, and Settings says so.

**What this is not.** It is not protection for the device as a whole, it does not hide that the
app is used, and a short passcode is only as strong as the time it takes to try them all. The
phone's own screen lock is the stronger protection, and the help page should keep saying so.

## Known gaps, in order of how much they matter

1. **No independent review or test** of any of this.
2. **Exports are not encrypted.**
3. **`'unsafe-inline'` in the script policy.**
4. **A short numeric passcode is weak** against someone holding a copy of the storage. Raising
   the minimum, or measuring strength without scolding, is a design question for the owner.
5. **No protection against a hostile update** (risk 12). The honest wording on the privacy page
   is the safeguard.

## The planned accounts and sync design (not built)

Nothing below exists. It is here because the design decisions are cheapest to make before any
code, and gate C in the roadmap requires this section to be finished first.

| Risk that accounts would add | Proposed safeguard | Open question |
|---|---|---|
| A server holds everyone's notes: one breach exposes all of them | Seal notes on the device before upload, with a key the server never sees (the lock above is the same mechanism). The server stores sealed blobs only | Owner decision 4 in the roadmap: with this design a forgotten password means lost notes |
| Staff or a contractor reads notes | With sealing on the device, they cannot. Without it, row-level security, no staff read path, and audit logs, and the privacy page must say the server could read them | Which design is chosen |
| Account takeover (reused or phished password) | Email one-time codes or passkeys instead of passwords; with device sealing, a taken-over account still yields only sealed data | Recovery without weakening the sealing |
| An email address ties a named person to a mental health app | Collect the least possible; consider accounts with no email (a recovery phrase) | Usability on low-cost phones |
| Legal duties: sensitive personal data under the Nigeria Data Protection Act | Impact assessment, a named data protection officer, processor agreement and data location for the database host, breach plan, deletion that reaches backups | All of it is for the lawyer (roadmap item 2) |
| Sync conflicts lose notes | Merge by record, newest wins, never delete on merge (the rule "Restore from a file" already follows) | Deletions need to sync without resurrecting notes |
| Notes in server logs or error traces | Never log request bodies; keep the no-error-reporter rule or scrub by allow-list | To be tested, not assumed |

Until every row has an answer and the lawyer has seen the result, accounts stay unbuilt.

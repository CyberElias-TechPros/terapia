---
name: "Terapia Sanctuary"
description: "Calm, private, clinically-governed CBT mental wellness design system built for spacious reflection, gentle pacing, and zero-guilt self-help."
---

## Overview

Terapia Sanctuary is a quiet, reassuring digital learning space for adults and university students practising Cognitive Behavioural Therapy skills. Unlike high-density exam tools, Terapia uses generous whitespace, warm botanical greens over soft stone-cream surfaces, and one primary action per screen. There are no streak counters, red urgency badges, or guilt-driven reminders.

- **Brand personality:** Warm, private, grounded, and non-judgmental.
- **Design style:** Soft editorial minimalism with tonal stone surfaces, generous breathing room, and tactile rounded cards.

## Colors

Rooted in a calming **Botanical Sage** primary (`#0F5238` / `#2D6A4F`) and warm **Stone Cream** background (`#F8FAF6`), paired with a gentle **Rosewood** tertiary accent (`#713638` / `#FFDAD9`) reserved for always-free Crisis Support entry points.

```yaml
colors:
  crisis: "#713638"
  on-crisis: "#FFFFFF"
  crisis-container: "#FFDAD9"
  on-crisis-container: "#541F22"
  light:
    primary: "#0F5238"
    on-primary: "#FFFFFF"
    primary-container: "#2D6A4F"
    on-primary-container: "#FFFFFF"
    secondary: "#4C6357"
    on-secondary: "#FFFFFF"
    secondary-container: "#CFE9D8"
    on-secondary-container: "#1F352A"
    tertiary: "#713638"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FFDAD9"
    on-tertiary-container: "#541F22"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F8FAF6"
    on-background: "#191C1A"
    surface: "#F8FAF6"
    surface-dim: "#D8DBD7"
    surface-bright: "#F8FAF6"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F2F4F0"
    surface-container: "#ECEEEA"
    surface-container-high: "#E7E9E5"
    surface-container-highest: "#E1E3DF"
    on-surface: "#191C1A"
    surface-variant: "#DBE5DD"
    on-surface-variant: "#404943"
    outline: "#707973"
    outline-variant: "#BFC9C1"
    inverse-surface: "#2E312F"
    inverse-on-surface: "#EFF1ED"
    inverse-primary: "#95D4B3"
  dark:
    primary: "#95D4B3"
    on-primary: "#003824"
    primary-container: "#2D6A4F"
    on-primary-container: "#A8E7C5"
    secondary: "#B3CCBD"
    on-secondary: "#1F352A"
    secondary-container: "#354C3F"
    on-secondary-container: "#E1E3DF"
    tertiary: "#FFB3B3"
    on-tertiary: "#541F22"
    tertiary-container: "#8D4D4E"
    on-tertiary-container: "#FFCFCE"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#111412"
    on-background: "#E1E3DF"
    surface: "#111412"
    surface-dim: "#111412"
    surface-bright: "#373A37"
    surface-container-lowest: "#0C0F0D"
    surface-container-low: "#191C1A"
    surface-container: "#1D201E"
    surface-container-high: "#272B28"
    surface-container-highest: "#323633"
    on-surface: "#E1E3DF"
    surface-variant: "#404943"
    on-surface-variant: "#BFC9C1"
    outline: "#8A938C"
    outline-variant: "#404943"
    inverse-surface: "#E1E3DF"
    inverse-on-surface: "#2E312F"
    inverse-primary: "#2C694E"
```

## Typography

**Gelasio** brings warm, human editorial calm to headings and reflection prompts. **PT Sans** ensures effortless, low-fatigue reading across lessons and journals. **Spline Sans Mono** formats time estimates and step counters cleanly.

```yaml
typography:
  display-lg:
    fontFamily: "Gelasio"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 44px
    letterSpacing: -0.25px
  display-lg-mobile:
    fontFamily: "Gelasio"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Gelasio"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Gelasio"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: 0px
  title-lg:
    fontFamily: "PT Sans"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "PT Sans"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "PT Sans"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body-md:
    fontFamily: "PT Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0.1px
  body-sm:
    fontFamily: "PT Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "PT Sans"
    fontSize: 15px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "PT Sans"
    fontSize: 13px
    fontWeight: 700
    lineHeight: 18px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

Spacious single-column reading and reflection flows (`max-w-3xl` centered on desktop, `20px` safe margins on mobile) with generous `24px–32px` internal card padding. Crisis Support is always reachable in ≤2 taps from the persistent top utility bar or footer without ever intruding on private writing.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 20px
```

## Elevation & Depth

Soft tonal layering (`surface` `#F8FAF6` → `surface-container-lowest` `#FFFFFF`) paired with gentle `1px` `outline-variant` borders. No harsh shadows or high-contrast visual noise.

## Shapes

Generous, organic corners (`16px` `lg` for cards, `12px` `md` for buttons and text areas, `9999px` `full` for emotion chips and privacy badges) to reinforce a safe, approachable atmosphere.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Slow, unhurried transitions (`240ms–320ms` `ease-out`) with full `prefers-reduced-motion` compliance. Guided breathing exercises use gentle opacity and scale pacing; nothing flashes or demands urgent attention.

```yaml
motion:
  gentle-fade:
    duration: 280ms
    delay: 0ms
    timingFunction: ease-out
  breath-cycle:
    duration: 4000ms
    delay: 0ms
    timingFunction: ease-in-out
```

## Voice & Content Strategy

- **Tone of voice:** Warm, grounded, respectful, and honest about limits. Never diagnose, never pressure, never shame missed days.
- **Copy example:** *"Whenever you're ready, we can look at one thought together—or you can just check in with how today feels."*
- **Privacy reassurance:** Explicitly remind users on reflective screens that journals and thought records stay private to their account and are never read by admins or AI.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`

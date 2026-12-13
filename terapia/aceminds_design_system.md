---
name: "AceMinds Exam Studio"
description: "High-clarity, distraction-free computer-based testing design system built for Nigerian JAMB, WAEC, and NECO candidates across desktop labs and budget Android devices."
---

## Overview

AceMinds Exam Studio pairs **calm, clinical legibility** during active study and timed mock exams with **confident, energetic momentum** on readiness dashboards. Designed for Nigerian secondary school and UTME candidates alternating between school desktop labs and 390px mobile phones on intermittent data, every surface prioritizes scan speed, thumb-zone ergonomics, and zero-clutter focus.

- **Brand personality:** Focused, dependable, encouraging, and precise.
- **Design style:** Crisp, flat-first modern utility with tonal surface hierarchy, hairline structural borders, and restrained cobalt/amber accents.

## Colors

The palette anchors on a deep, trustworthy **Cobalt Blue** primary (`#0037B0` / `#1D4ED8`) paired with a warm **Amber** secondary/flag accent (`#B45309` / `#FEF3C7`) and **Emerald** readiness indicators (`#047857` / `#D1FAE5`) over cool paper-white surfaces (`#FAF8FF` and `#FFFFFF`). Semantic colors are strictly reserved for status (answered, flagged, correct, incorrect, low-time warning) and never used decoratively.

```yaml
colors:
  success: "#047857"
  on-success: "#FFFFFF"
  success-container: "#D1FAE5"
  on-success-container: "#065F46"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#92400E"
  light:
    primary: "#0037B0"
    on-primary: "#FFFFFF"
    primary-container: "#1D4ED8"
    on-primary-container: "#FFFFFF"
    secondary: "#4D5B94"
    on-secondary: "#FFFFFF"
    secondary-container: "#DCE1FF"
    on-secondary-container: "#1D2C63"
    tertiary: "#7F2500"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FFDBCF"
    on-tertiary-container: "#5C1900"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FAF8FF"
    on-background: "#1A1B23"
    surface: "#FAF8FF"
    surface-dim: "#D9D9E5"
    surface-bright: "#FAF8FF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F3F2FE"
    surface-container: "#EDEDF9"
    surface-container-high: "#E8E7F3"
    surface-container-highest: "#E2E1ED"
    on-surface: "#1A1B23"
    surface-variant: "#E0E1F4"
    on-surface-variant: "#434655"
    outline: "#747686"
    outline-variant: "#C4C5D7"
    inverse-surface: "#2E3039"
    inverse-on-surface: "#F0F0FB"
    inverse-primary: "#B7C4FF"
  dark:
    primary: "#B7C4FF"
    on-primary: "#002682"
    primary-container: "#1D4ED8"
    on-primary-container: "#CAD3FF"
    secondary: "#B7C4FF"
    on-secondary: "#1D2C63"
    secondary-container: "#35437B"
    on-secondary-container: "#E0E1F4"
    tertiary: "#FFB59C"
    on-tertiary: "#5C1900"
    tertiary-container: "#A73400"
    on-tertiary-container: "#FFC9B7"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#11131B"
    on-background: "#E2E1ED"
    surface: "#11131B"
    surface-dim: "#11131B"
    surface-bright: "#373942"
    surface-container-lowest: "#0C0E16"
    surface-container-low: "#1A1B23"
    surface-container: "#1E1F27"
    surface-container-high: "#282932"
    surface-container-highest: "#33343D"
    on-surface: "#E2E1ED"
    surface-variant: "#434655"
    on-surface-variant: "#C4C5D7"
    outline: "#8E90A0"
    outline-variant: "#434655"
    inverse-surface: "#E2E1ED"
    inverse-on-surface: "#2E3039"
    inverse-primary: "#2151DA"
```

## Typography

**Archivo** anchors display headings, section titles, and action labels with crisp grotesque authority. **Lato** powers body copy, comprehension passages, and answer options with open counters for long-session reading comfort. **Source Code Pro** renders countdown timers, question-grid indices, scores, and formulas with `tabular-nums` alignment.

```yaml
typography:
  display-lg:
    fontFamily: "Archivo"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Archivo"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Archivo"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Archivo"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.25px
  title-lg:
    fontFamily: "Archivo"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Archivo"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Lato"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body-md:
    fontFamily: "Lato"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0.1px
  body-sm:
    fontFamily: "Lato"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0.15px
  label-lg:
    fontFamily: "Archivo"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Archivo"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.25px
  label-sm:
    fontFamily: "Archivo"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.4px
  mono-lg:
    fontFamily: "Source Code Pro"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
    fontFeature: "'tnum' 1"
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
    fontFeature: "'tnum' 1"
```

## Layout & Spacing

Desktop uses a **240px persistent left sidebar** paired with a **1200px max-width fluid main canvas** on Destination screens, and a **distraction-free full-bleed 12-column workspace** (question stage + right question-grid rail) inside active Mock Exams. Mobile uses a **single-column 390px layout** with a **fixed 4-tab bottom navigation bar** on Destination screens and a **sticky top timer + bottom thumb dock** during Mock Exams. Built on a strict **4px/8px spatial grid**.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 20px
```

## Elevation & Depth

Hierarchy relies on **tonal surface steps** (`surface` → `surface-container-lowest` `#FFFFFF` cards) and **1px hairline borders** (`outline-variant`) rather than heavy drop shadows. Drop shadows are reserved strictly for floating overlays (the mobile question-grid bottom sheet and the toggleable CBT calculator). Active exam cards never use decorative shadows or gradients.

## Shapes

Structured, approachable geometry: crisp `8px` (`DEFAULT`) and `12px` (`md`) corners for answer options, question tiles, and action buttons so dense grids remain scannable, and `16px` (`lg`) for primary cards. `full` (`9999px`) is reserved for status pills and badges, never for rectangular exam answer options.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Motion is instantaneous and functional inside exams—no decorative bounces or looping animations during timed tests. Option taps, flag toggles, and calculator drawers respond within `100ms–180ms` using `transform` and `opacity` only, honoring `prefers-reduced-motion`.

```yaml
motion:
  option-tap:
    duration: 90ms
    delay: 0ms
    timingFunction: ease-out
  drawer-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  drawer-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Direct, encouraging, and grounded in Nigerian exam reality—never condescending or buzzword-heavy. Example: *"Maths accuracy is 54%. A 10-question Trigonometry drill takes 8 minutes."*
- **Capitalisation:** Sentence case for headings, buttons, and navigation labels; uppercase reserved for exam board/subject codes (`JAMB`, `UTME`, `PHY`, `MTH`).
- **Button labels:** Verb-led outcomes (`Start 120-min Mock`, `Drill Weakest Topic`, `Submit Exam`, `Clear Flag`).
- **Numbers & time:** `tabular-nums` everywhere; countdowns formatted as `01:42:18`, scores as `268 / 400`, dates as `12 Dec 2026`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`

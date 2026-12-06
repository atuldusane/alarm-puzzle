# Alarm Clock — Design System v2 "Gen Z Premium" (MASTER)

> **Superseded (2026-12-06):** the source of truth is now [`DESIGN.md`](../../DESIGN.md) at the project root, written from the shipping code. This file is kept for history and the reasoning behind early decisions; where they differ (tabs, add button, fonts, toggle, button height), DESIGN.md wins.

> Global source of truth. Page files in `pages/` override this file where they differ.
> Platform: **iPhone + Android phones** · Stack: **Expo (React Native)** · Code tokens: `../../src/theme/tokens.ts` + `../../src/theme/theme.tsx`
> (The earlier SwiftUI implementation is archived in `../../archive/swiftui/`.)
> The earlier "classy" v1 is archived in `../_archive/classy-v1/`.

---

## 1. Product & Personality

An alarm clock for iPhone with multiple alarms and a calendar. Alarms **only stop once you solve a quick puzzle**.

**Personality: confident, playful, a bit cheeky, and never cheap.** It's Gen Z energy with $50K polish: bold colour blocks, chunky type and tactile "sticker" tiles, held together by strict rhythm, readability and restraint.

| Principle | In practice |
|---|---|
| **Bold, not noisy** | Black canvas, **one** hero accent (Volt), plus pop colours used only on puzzle tiles and illustrations. |
| **Tactile** | Chunky rounded shapes, satisfying press springs and haptics. Things feel like physical stickers or buttons. |
| **Legible half-asleep** | Big chunky digits, at least 4.5:1 contrast, and a 13pt floor for any text. |
| **Cheeky copy, clear UI** | Copy can be fun ("rise & grind, bestie"), but button labels stay plain ("Solve to stop"). |
| **Firm but fair** | Puzzles wake you up but never trap you, and they are always accessible. |
| **Ours, not a clone** | Our own accent (lime, not yellow), our own mascot and our own tile art. No borrowed characters or layouts. |

---

## 2. UI Style — "Soft Pop-Block"

A premium take on neubrutalism, combining Vibrant & Block-based with Neubrutalism (both match "Gen Z" in the style data), and softened for iOS:

- **Canvas:** ink black `#0B0B0C`. The app is **dark-first**, because it lives on a nightstand.
- **Colour blocks:** puzzle-type tiles are solid pop colours (lilac, coral, sky, bubblegum, mint, sun) with **ink text**, so they read like stickers.
- **Shape:** big continuous corners (24–28pt), not the sharp 0px corners of raw brutalism.
- **Depth (updated 2026-12-06, "Daylight"):** in **light mode**, cards, groups and tiles get a soft two-layer shadow (`0 1 2 rgba(11,11,12,.06)`, `0 6 18 rgba(11,11,12,.05)`) and **no outline**. The old 2pt ink outline + hard 4pt shadow is retired. In dark mode, use flat colour only.
- **No:** gradients on UI surfaces, glassmorphism, neon glows, heavy or coloured drop shadows, or 3D-rendered emoji.
- **Icons:** SF Symbols, `.bold` weight, `.rounded` when available, to match the chunky type. Never use emoji as icons.
- **Illustrations:** flat "sticker" spot art, made of simple shapes with 2pt ink strokes, one pop colour each, and a slight ±3° tilt. One mascot: **"Snooz"**, a sleepy crescent-moon blob, used in onboarding, empty states and the "Good morning" screen only. Never use it on functional screens.

---

## 3. Colour Palette

All values are checked against WCAG AA (4.5:1 or higher for text). Each ratio below is measured on the lowest-contrast surface the colour appears on.

### Core — dark mode (default)

| Token | Hex | Use | Min contrast |
|---|---|---|---|
| `bg` | `#0B0B0C` | App canvas | — |
| `surface` | `#1A1A1E` | Alarm cards, list rows | — |
| `surfaceRaised` | `#26262B` | Inputs, pressed rows, keypad keys | — |
| `separator` | `#34343A` | Hairlines (non-text) | — |
| `textPrimary` | `#F7F5F0` | Times, titles, body | 13.8:1 |
| `textSecondary` | `#B4B1AA` | Labels, metadata | 7.0:1 |
| `textTertiary` | `#97938C` | Disabled alarms, placeholders | 4.9:1 |
| **`volt`** (accent) | **`#D7FF3D`** | Primary button, active toggle, today, progress, next-alarm digits | 13.1:1 |
| `onVolt` | `#0B0B0C` | Text/icons on Volt | 17.1:1 |
| `voltPressed` | `#C2EB24` | Pressed primary button | — |
| `success` | `#7FE3B5` | Solved, correct | 9.7:1 |
| `danger` | `#FF6B57` | Delete, wrong answer | 5.4:1 |
| `onDanger` | `#0B0B0C` | Text on danger fill | 7.0:1 |

### Pop palette — tile and illustration fills (always with **ink `#0B0B0C` text**)

| Token | Hex | Ink-on-fill | Assigned puzzle |
|---|---|---|---|
| `popLilac` | `#B8A4FF` | 9.2:1 | Math |
| `popCoral` | `#FF8A66` | 8.5:1 | Pattern memory |
| `popSky` | `#7CCBFF` | 11.1:1 | Sequence tap |
| `popBubble` | `#FF9ED6` | 10.4:1 | Type the phrase |
| `popMint` | `#7FE3B5` | 12.7:1 | Shake |
| `popSun` | `#FFD25E` | 13.7:1 | Colors (Stroop) |
| `popPeach` | `#FFC59E` | 12.9:1 | Unscramble |

Each pop colour belongs to one puzzle type everywhere (picker tile, alarm card chip, ringing screen), so colour becomes recognisable. The name and icon are always shown with it, so colour is never the only cue.

### Light mode — "Daylight" (2026-12-06)

Neutral paper and white cards with soft depth. On light, **ink carries the brand**: primary fills are ink with Volt inside (the inverse of dark mode), so Volt never sits directly on a light surface.

| Token | Hex | Min contrast |
|---|---|---|
| `bg` | `#F2F2EE` (neutral paper) | — |
| `surface` | `#FFFFFF` + soft shadow | — |
| `surfaceRaised` | `#EAEAE4` | — |
| `separator` | `#E1E1DA` | — |
| `textPrimary` | `#0B0B0C` | 17.5:1 on bg |
| `textSecondary` | `#56574F` | 6.5:1 on bg, 6.1:1 on surfaceRaised |
| `textTertiary` | `#65665E` | 5.2:1 on bg, 4.8:1 on surfaceRaised |
| `accentFill` / `onAccentFill` | `#0B0B0C` / `#D7FF3D` | Volt on ink 17.1:1 |
| `voltText` (accent text on light) | `#0B0B0C` (ink, semibold) | 17.5:1 |
| `success` | `#1F6E46` | 5.3:1 |
| `danger` | `#C4361F` | 4.6:1 |
| Pop fills | same hex as dark | ink text ≥ 8.5:1 |

**Rules**
- **Volt is never used for text or as a bare fill on light backgrounds** (it's about 1.1:1). Primary button, toggle-on and selected day use `accentFill` / `onAccentFill`: Volt on ink in dark, ink with Volt in light.
- Use at most **one Volt element per screen region**. Volt marks "the thing to do or look at".
- Always use semantic tokens (`Color.ds.volt`). Never put raw hex values in views.
- **Night comfort:** the alarm list and editor use dark mode regardless of the system setting between 9 PM and 7 AM (users can turn this off in Settings). Large Volt fills (over 30% of the screen) are only allowed on the **ringing** screen, where waking up is the goal.

---

## 4. Typography

> **Update (2026-12-06) — refined scale. Overrides the tables below where they differ.**
> Headlines no longer use Bricolage: everything is SF Pro (iOS) / Inter (Android). Display 26pt semibold, title 19pt, headline 16pt medium, body 16pt, subheadline 14pt, footnote 13pt. Buttons are 50pt tall.
> Times on alarm cards, wheels, the world clock and the stopwatch use **light (300) numerals**. Heavy numerals stay only on the ringing and puzzle screens, where you need to read them half-asleep.
> The next-alarm hero is a centred "Alarm in 9 hours 42 minutes" (display) with the date and time below it (subheadline). It no longer shows a big Volt time.

**Pairing: Bricolage Grotesque (display) + SF Pro on iPhone / Inter on Android (body/UI) + SF Pro Rounded on iPhone / Inter on Android (digits).**

Why two body faces: each platform gets its most legible, familiar UI face. SF Pro isn't licensed for Android, and Inter is the closest open equivalent (SIL OFL), with tabular figures for clock digits.

- **Bricolage Grotesque** (Google Fonts, SIL OFL, free for commercial use): a chunky, quirky grotesque with real optical sizes. It's the current Gen Z editorial look while still feeling premium. Bundle the variable TTF; it's used for **headlines only**.
- **SF Pro** (system): the most legible face on iPhone, with full Dynamic Type support. Used for **all body and small text**.
- **SF Pro Rounded Bold** (system) for every time and number: chunky, friendly, with tabular digits.

| Role | Font | Scales with | Default | Notes |
|---|---|---|---|---|
| **Ringing time** | SF Pro Rounded | `.largeTitle` | 104pt `.bold` `.monospacedDigit()` | Huge and chunky |
| **Hero time** (next alarm) | SF Pro Rounded | `.largeTitle` | 72pt `.bold` mono | Rendered in Volt |
| **Card time** | SF Pro Rounded | `.largeTitle` | 40pt `.semibold` mono | Alarm list |
| **Display** | **Bricolage Grotesque** ExtraBold (800), opsz 96 | `.largeTitle` | 36pt, tracking −0.5 | "your alarms", "pick your poison". Lowercase is fine. |
| **Title** | Bricolage Grotesque Bold (700) | `.title2` | 24pt | Sheet titles, month name |
| **Tile label** | Bricolage Grotesque Bold (700) | `.title3` | 22pt | Puzzle tile names ("Math"). **The smallest Bricolage size allowed.** |
| **Headline** | SF Pro | `.headline` | 17pt `.semibold` | Alarm label, row titles, button labels |
| **Body** | SF Pro | `.body` | 17pt `.regular` | Running text |
| **Subheadline** | SF Pro | `.subheadline` | 15pt `.medium` | Repeat days, helper text |
| **Footnote** (floor) | SF Pro | `.footnote` | 13pt `.semibold` | Chips, chart axes, metadata |

### Readability rules (non-negotiable)
1. **Bricolage Grotesque only at 22pt and above.** Everything smaller is SF Pro.
2. **Nothing below 13pt.** No `.caption` or `.caption2`, including chips, badges and chart labels.
3. Small text on dark backgrounds uses `.medium` or `.semibold`; there is no light weight below 17pt.
4. **Text in images, illustrations, App Store screenshots and onboarding art:** headlines may use Bricolage (≥ 28pt equivalent), and every other word uses **SF Pro Semibold ≥ 15pt**. Contrast must be ≥ 4.5:1. No hand-lettered, script or distorted fonts. Prefer live `Text` over baked-in image text.
5. Every changing number uses `.monospacedDigit()`.
6. System text size is respected on both platforms (iOS Dynamic Type, Android font scale). Body text may scale up to 2.4×; display text and big digits are capped at 1.4× and 1.3× (`maxFontSizeMultiplier`), and the big clock also uses `adjustsFontSizeToFit`. Cards and tile grids reflow instead of truncating.
7. Case: Display headlines may be lowercase for voice. Buttons, labels and settings use sentence case. Never use ALL CAPS longer than 2 words.

---

## 5. Spacing, Radius, Layout

**4pt base grid.**

| Token | pt | Use |
|---|---|---|
| `xxs` | 4 | Icon–label gap |
| `xs` | 8 | Chip gap, min gap between tap targets |
| `sm` | 12 | Tile grid gap, compact row padding |
| `md` | 16 | **Screen side gutter** |
| `lg` | 20 | Card padding |
| `xl` | 24 | Between cards |
| `xxl` | 32 | Between sections |
| `xxxl` | 48 | Hero spacing |
| `huge` | 64 | Ringing-screen rhythm |

| Radius | pt | Use |
|---|---|---|
| `sm` | 12 | Chips, keys, inputs |
| `md` | 20 | Calendar selection, small tiles |
| `lg` | 28 | Cards, puzzle tiles |
| `xl` | 36 | Hero blocks, sheets |
| `capsule` | — | Buttons, toggles, chips |

Always use `.continuous` corners.

**Layout:** a 2-tab bar (Alarms, Calendar) with labels. Settings opens from a toolbar icon. "Add alarm" is a Volt circular FAB (64pt) at the bottom right, sitting 16pt above the tab bar, with the accessibility label "Add alarm". Respect safe areas, and support landscape on the ringing screen.

---

## 6. Components

### Buttons

| Variant | Spec |
|---|---|
| **Primary** | Capsule, `accentFill` fill, `onAccentFill` label (Volt/ink in dark, ink/Volt in light) in SF Pro `.headline` **bold**, 60pt high, full width minus 2×`md`. No outline. One per screen. |
| **Secondary** | Capsule, `surfaceRaised` fill, `textPrimary` label, 60pt. |
| **Pop** | Capsule filled with a pop colour, ink label. Only inside the puzzle context (e.g. "Preview puzzle"). |
| **Tertiary** | Text only: `volt` (dark) / `voltText` (light), `.headline`, 44×44 minimum hit area. |
| **Destructive** | `danger` text button; `danger` fill + `onDanger` only inside confirmation sheets. |
| **FAB** | 64pt circle, `volt`, SF Symbol `plus` 24pt `.bold`, `onVolt`. |

**States**
- **Press:** "squish" (scale 0.95, plus y +2pt and shadow collapsing to 0 in light mode) with spring `motion.bouncy` and a `.impact(weight: .medium)` haptic.
- **Disabled:** 40% opacity + `.disabled(true)`.
- **Loading:** a `ProgressView` in the label, with the button width locked.
- **Focus:** use the system focus ring.

### Cards

**Alarm card**
```
┌────────────────────────────────────────────┐
│  6:45 am                          [ ●━━ ]  │  ← 40pt Rounded semibold · system Toggle tinted Volt
│  gym 🡒 weekdays                           │  ← .headline · .subheadline textSecondary
│  ( ▦ Math · medium )                       │  ← pop chip: popLilac fill, ink .footnote semibold
└────────────────────────────────────────────┘
```
- `surface` fill, radius `lg` (28), padding `lg` (20), `xl` (24) between cards. No outline in either mode; soft shadow in light mode.
- **Off state:** text moves to `textTertiary`, the chip drops to 35% fill opacity (its ink text stays at full contrast), and the toggle shows its off state.
- Swiping left deletes with an Undo toast; a context menu offers Duplicate, Skip next, and Delete.
- The whole card is one VoiceOver element ("6:45 AM, gym, weekdays, math puzzle, on"), with the toggle exposed as an action.

**Next-alarm hero:** no card. "next up" in Bricolage 24pt, the time in 72pt Volt, then "rings in 7h 12m" in `.subheadline`.

**Puzzle tile** (picker grid, 2 columns, gap `sm`):
- A square tile filled with its pop colour, radius `lg`. The name is in Bricolage Bold 22pt ink at the top left, with the sticker illustration bottom right (≈55% of the tile, tilted ±3°).
- **Selected:** a 3pt Volt ring outside a 3pt ink gap, plus a `checkmark.circle.fill` badge. Colour is never the only cue.
- Tiles are at least 112pt tall (eight of them sit in a collapsible "Stop with" row), and the whole tile is the tap target.

**Chips** (sound category, repeat days): capsule, minimum height 36pt with a 44pt hit area, `.footnote` `.semibold`. **Selected** chips are `textPrimary` filled with `bg` text; **unselected** chips use a `surfaceRaised` fill.

**Calendar cell:** at least 44×44. Today: Volt ring. Selected: Volt fill with ink text. Days with alarms get a 5pt dot in the alarm's pop colour, plus a VoiceOver count.

### System controls
`Toggle` with `.tint(Color.ds.volt)` (the thumb stays white; ink check is implied by position), the wheel `DatePicker`, and `.sheet` for the editor, with a confirmation before dismissing unsaved changes.

---

## 7. Motion & Haptics

| Token | Value | Use |
|---|---|---|
| `motion.snappy` | spring(response 0.22, damping 0.8) | Toggles, chips |
| `motion.bouncy` | spring(response 0.35, damping 0.62) | Button squish, tile select, FAB |
| `motion.standard` | spring(response 0.45, damping 0.85) | Card insert/remove, sheets |
| `motion.pulse` | easeInOut 0.9s, repeating | Ringing Volt blob |

- **Signature moment:** when a puzzle is solved, a sticker-confetti burst (6–10 pop-colour shapes, 700ms), a `.success` haptic, and Snooz waking up. Cross-fade under Reduce Motion.
- Animate only transform and opacity. Bounce is for **feedback** (press, select, solve), never for layout. Exit animations take ~65% of the enter duration.
- **Reduce Motion:** no bounce, pulse or confetti; use fades instead.
- **Haptics:** medium impact for press and select, `.success` for solved, `.error` for wrong, a `.selection` tick for keypad keys.

---

## 8. Chart Colours

For the "your mornings" stats screen (wake streak, solve time, snoozes).

| Series | Dark | Light (as stroke) | Meaning |
|---|---|---|---|
| `chart1` | `#D7FF3D` Volt | `#3F5A00` | Main metric (wake time / streak) |
| `chart2` | `#B8A4FF` Lilac | `#5B3FD9` | Puzzle solve time |
| `chart3` | `#FF8A66` Coral | `#B44A2A` | Snoozes |
| `chart4` | `#7CCBFF` Sky | `#1F6FA8` | Goal / target (dashed) |
| `chart5` | `#7FE3B5` Mint | `#1F6E46` | First-try solves |
| Grid | `#34343A` | `#E2DCCD` | 1pt |
| Axis labels | `textSecondary` | `textSecondary` | SF Pro `.footnote` `.semibold` (13pt floor) |

- Use Swift Charts. Bars are chunky with radius 8, and lines are 3pt with rounded caps. Use at most 3 series per chart; no pie charts.
- Label series directly, use a different symbol shape per series, and draw the target as a dashed line. Never rely on colour alone.
- **Streak hero:** a big number in SF Pro Rounded Bold 56pt, with a Bricolage caption ("days no snooze") above a 7-day bar row.
- Provide an `accessibilityChartDescriptor` and a text summary. Empty state: Snooz plus "wake up a few times and your stats show up here".

---

## 9. Anti-patterns to Avoid

**Gen Z gone cheap**
- ❌ Several neon colours fighting on one screen. Volt is the only accent; pop colours stay on tiles and illustrations.
- ❌ Gradients, glow, glassmorphism, blurred drop shadows, 3D emoji, or meme images in the UI.
- ❌ Distorted, hand-lettered or all-caps meme fonts; Bricolage below 22pt; any text below 13pt.
- ❌ Copy that tries too hard in functional labels. "Solve to stop" beats "slay the alarm 💅".
- ❌ Outlines and hard shadows in dark mode (muddy); mixing rounded and sharp corners.
- ❌ Copying another app's look, such as a yellow/black brand, sun or pillow mascots, or the same tile layout.

**Alarm behaviour**
- ❌ Large Volt or white fills on non-ringing screens at night.
- ❌ Puzzles with resetting timers, tiny targets, precise drags or gesture-only answers.
- ❌ Punishment mechanics: infinite wrong-answer loops, or volume spikes as a penalty.
- ❌ No accessible path. VoiceOver users always get a solvable puzzle (see `pages/ringing-puzzle.md`).
- ❌ Unlimited or hidden snooze. It's finite (default 3) and the remaining count is visible.
- ❌ Not warning that Silent mode, Focus or low volume will silence the alarm.
- ❌ Deleting without undo; ambiguous AM/PM; no "rings in…" confirmation after saving.

**Layout and accessibility**
- ❌ Fixed font sizes without `relativeTo:`; truncated labels at large text sizes.
- ❌ Tap targets under 44pt; calendar dots without text alternatives; colour-only selected states.
- ❌ More than one primary button per screen; settings as a tab; hamburger menus.

---

## 10. Pre-delivery Checklist

- [ ] Every colour comes from `Color.ds.*`; Volt is never used as text on light backgrounds
- [ ] Bricolage is ≥ 22pt everywhere; nothing is below 13pt; all digits are monospaced
- [ ] Dark, light and *Increase Contrast* modes checked
- [ ] Dynamic Type works up to accessibility3: the grid goes from 2 columns to 1 with no truncation
- [ ] VoiceOver labels on cards, tiles, keys and day cells; reading order matches visual order
- [ ] Tap targets ≥ 44pt with ≥ 8pt gaps; puzzle keys ≥ 72pt
- [ ] Reduce Motion removes bounce, pulse and confetti
- [ ] Tested on iPhone SE, standard and Pro Max sizes, plus landscape on the ringing screen
- [ ] A groggy user solves a puzzle in under 30s (hallway test)
- [ ] All illustrations and the mascot are original

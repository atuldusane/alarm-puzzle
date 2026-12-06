# Alarm Clock — Design System (MASTER)

> Global source of truth. Page files in `pages/` override this file where they differ.
> Platform: **iOS 17+ (iPhone)** · Stack: **SwiftUI** · Code tokens: `../../DesignSystem/Theme.swift`

---

## 1. Product & Principles

A quiet, premium alarm clock for iPhone. Features: multiple alarms, a calendar, and alarms that **only stop once you solve a short puzzle**.

| Principle | What it means in practice |
|---|---|
| **Calm by default** | Dark, low-light UI that won't wake a partner. One accent colour. No visual noise. |
| **One thing per screen** | Every screen has one primary action. Secondary actions are visually quieter. |
| **Legible half-asleep** | Big numbers, high contrast, large tap targets. Nothing important is small or thin. |
| **Firm but fair** | The puzzle must wake you up, never trap or punish you. It is always solvable, always accessible, and never depends on fine motor skill. |
| **Native, not generic** | Uses iOS conventions (SF Symbols, sheets, haptics, Dynamic Type). "Classy" comes from restraint and craft, not decoration. |

---

## 2. UI Style

**Dark-first editorial minimalism.** It combines OLED dark mode with Swiss minimalism (the category's recommended style), plus one warm champagne accent and a serif display face for a classy feel.

- **Surfaces:** near-black background (`#0A0A0D`, not pure black, which smears on OLED while scrolling) with softly raised cards.
- **Depth:** shown by surface tone, not shadows. In dark mode, shadows are invisible, and a 1px hairline separator is enough.
- **Accent:** champagne/brass `#DDBF8A`. It is used *only* for the primary action, active toggles, the current day and the puzzle progress ring. If everything is gold, nothing is.
- **Iconography:** **SF Symbols only**, at `.regular` weight and `.medium` scale, matching the text weight beside them. Never use emoji as icons.
- **Light mode:** fully supported, with a warm ivory background (`#F6F4EF`). It is designed as its own palette, not an inverted copy of dark mode.
- **Materials:** use `.ultraThinMaterial` only for sheets and the tab bar, where blur signals a layer above. Never use it as decoration on cards.

---

## 3. Colour Palette

All text and functional colours are checked against **WCAG AA, at least 4.5:1** on every surface they appear on (ratios below are against the *lowest-contrast* surface they sit on).

### Dark mode (default)

| Token | Hex | Use | Min contrast |
|---|---|---|---|
| `bg` | `#0A0A0D` | App background | — |
| `surface` | `#16161B` | Cards, list rows | — |
| `surfaceRaised` | `#202027` | Pressed rows, inputs, puzzle tiles | — |
| `separator` | `#34343D` | Hairlines (1px, non-text) | — |
| `textPrimary` | `#F4F1EA` | Times, titles, body | 14.4:1 |
| `textSecondary` | `#ADA9A1` | Labels, repeat days, metadata | 6.9:1 |
| `textTertiary` | `#918D85` | Disabled alarms, placeholders | 4.9:1 |
| `accent` | `#DDBF8A` | Primary button fill, active toggle, today, progress | 9.2:1 |
| `onAccent` | `#1B1509` | Text/icon on accent fill | 10.3:1 |
| `accentPressed` | `#C7A66F` | Pressed primary button | — |
| `success` | `#86CFA6` | Puzzle solved, correct answer | 8.9:1 |
| `warning` | `#EBC867` | Low volume / Focus mode will silence alarm | 10.0:1 |
| `danger` | `#FF7A6B` | Delete, wrong answer | 6.4:1 |
| `onDanger` | `#1B0A08` | Text on danger fill | 7.5:1 |

### Light mode

| Token | Hex | Min contrast |
|---|---|---|
| `bg` | `#F6F4EF` | — |
| `surface` | `#FFFFFF` | — |
| `surfaceRaised` | `#EFECE5` | — |
| `separator` | `#DCD7CC` | — |
| `textPrimary` | `#17161B` | 15.3:1 |
| `textSecondary` | `#5C5850` | 6.0:1 |
| `textTertiary` | `#66625A` | 5.1:1 |
| `accent` | `#7C5A1E` | 5.3:1 |
| `onAccent` | `#FFFFFF` | 6.3:1 |
| `accentPressed` | `#664A17` | — |
| `success` | `#2A6E48` | 5.2:1 |
| `warning` | `#765A0A` | 5.5:1 |
| `danger` | `#C2362A` | 4.6:1 |
| `onDanger` | `#FFFFFF` | 5.5:1 |

**Rules**
- Never put raw hex values in views. Always use semantic tokens (`Color.ds.textPrimary`).
- Colour never carries meaning alone. A wrong answer shows `danger` **plus** an `xmark` symbol, a shake and a haptic. A disabled alarm uses `textTertiary` **plus** the toggle's off state.
- Run *Increase Contrast* (Settings › Accessibility) and check both themes before release.

---

## 4. Typography

**Pairing: New York (serif display) + SF Pro (sans body/UI).** Both are Apple system fonts, so you get:
- the best on-screen legibility on iPhone (SF Pro is tuned for exactly these pixels),
- full **Dynamic Type** scaling and optical sizes for free,
- no licensing, no font download and no layout shift.

| Role | Font | iOS style | Size / weight (default) | Notes |
|---|---|---|---|---|
| **Hero time** | SF Pro Rounded | custom, `relativeTo: .largeTitle` | 76pt, `.light`, `.monospacedDigit()` | Ringing screen and next-alarm hero. Light (not thin), so it stays readable. |
| **Card time** | SF Pro Rounded | `relativeTo: .largeTitle` | 44pt, `.light`, `.monospacedDigit()` | Alarm list. Tabular digits stop the text jumping as values change. |
| **Display / screen title** | **New York** (`.serif`) | `.largeTitle` | 34pt, `.medium` | "Alarms", "Calendar", "Good morning". The classy voice. |
| **Section heading** | New York | `.title2` | 22pt, `.medium` | Month name, sheet titles. |
| **Headline** | SF Pro | `.headline` | 17pt, `.semibold` | Alarm label, list row titles. |
| **Body** | SF Pro | `.body` | 17pt, `.regular` | All running text. Line spacing ≈ 1.3× (system). |
| **Callout** | SF Pro | `.callout` | 16pt, `.regular` | Helper text in settings. |
| **Subheadline** | SF Pro | `.subheadline` | 15pt, `.regular` | Repeat days ("Weekdays"), puzzle type. |
| **Footnote** (smallest) | SF Pro | `.footnote` | 13pt, `.medium` | Metadata, chart axis labels. **This is the floor.** |

### Readability rules (non-negotiable)
1. **Small text is always SF Pro**, never serif. New York is used only at 22pt and above.
2. **Minimum size is 13pt (`.footnote`).** `.caption` and `.caption2` (12pt and 11pt) are not used anywhere, including chart labels and badges.
3. **No weights lighter than `.light`.** `.ultraLight` and `.thin` disappear on dark backgrounds and when you're half-asleep.
4. **Small text uses `.medium` weight on dark backgrounds** (light text on dark looks thinner).
5. **Text inside images, illustrations, App Store screenshots and onboarding art must use SF Pro** (regular or semibold, at least 15pt equivalent) at ≥4.5:1 contrast. No script, decorative or serif fonts in imagery. Prefer real `Text` over baked-in image text so it scales and localises.
6. **Dynamic Type is supported up to `accessibility3`.** Above `.xxxLarge`, alarm cards switch from a horizontal layout to a vertical stack. Text never truncates; it wraps.
7. Use `.monospacedDigit()` on **every** number that changes (times, countdowns, puzzle numbers, chart values).

**Web/marketing fallback (non-iOS surfaces only):** headings `Newsreader` 500, body `Inter` 400/500 (Google Fonts, `font-display: swap`).

---

## 5. Spacing, Radius, Layout

**4pt base grid.** Every padding, gap and inset is a token.

| Token | pt | Typical use |
|---|---|---|
| `xxs` | 4 | Icon-to-label gap |
| `xs` | 8 | Gap between repeat-day chips, min space between tap targets |
| `sm` | 12 | Inside compact rows |
| `md` | 16 | **Screen side gutter**, card inner gap |
| `lg` | 20 | Card padding |
| `xl` | 24 | Between cards / list groups |
| `xxl` | 32 | Between sections |
| `xxxl` | 48 | Above hero time, top of empty states |
| `huge` | 64 | Ringing-screen vertical rhythm |

| Radius token | pt | Use |
|---|---|---|
| `radius.sm` | 10 | Chips, small tiles, inputs |
| `radius.md` | 16 | Puzzle tiles, calendar day cells (selected) |
| `radius.lg` | 22 | Cards |
| `radius.xl` | 32 | Sheets (system), hero containers |
| `capsule` | — | Primary and secondary buttons |

Use `RoundedRectangle(cornerRadius:, style: .continuous)` everywhere. Continuous (squircle) corners are the iOS signature, and circular corners look cheap next to system UI.

**Layout**
- Respect safe areas. Fixed bottom buttons sit at least `md` (16pt) above the home indicator.
- Navigation: **tab bar with 2 tabs** (Alarms, Calendar) and labels on both. Settings opens from a toolbar gear, not as a tab.
- "Add alarm" is a toolbar `+` (44×44 hit area), with an accessible label "Add alarm".
- Support landscape on the ringing screen (bedside dock use).

---

## 6. Components

### Buttons

| Variant | Spec | Use |
|---|---|---|
| **Primary** | Capsule, `accent` fill, `onAccent` label, `.headline`, **56pt high**, full width minus 2×`md` | One per screen: "Save", "Submit answer", "Done" |
| **Secondary** | Capsule, `surfaceRaised` fill, `textPrimary` label, 56pt | "Snooze", "Cancel" in custom flows |
| **Tertiary / text** | No fill, `accent` label, `.body` `.semibold`, minimum 44×44 hit area | "Edit", "Skip once" |
| **Destructive** | `danger` label (text button), or `danger` fill with `onDanger` label inside confirmation sheets only | "Delete alarm" |
| **Icon button** | SF Symbol 20pt `.medium`, 44×44 hit area, `accessibilityLabel` required | Toolbar `+`, settings gear |

**States**
- **Pressed:** scale 0.97 + `accentPressed` fill, animated with a spring (response 0.25, damping 0.8). Light haptic (`.sensoryFeedback(.impact(weight: .light))`).
- **Disabled:** 40% opacity + `.disabled(true)` (VoiceOver announces "dimmed").
- **Loading:** label swaps to `ProgressView`, button width stays fixed, and the button is disabled.
- **Focus (keyboard/Switch Control):** use the system focus ring. Never remove it.

### Cards

**Alarm card** (the main component)
```
┌──────────────────────────────────────────┐
│  6:45 AM                        [ ●━━ ]  │  ← Card time 44pt light + system Toggle (accent tint)
│  Gym · Weekdays                          │  ← .headline label · .subheadline textSecondary
│  ⊞ Math puzzle · Medium                  │  ← SF Symbol + .footnote medium, textSecondary
└──────────────────────────────────────────┘
```
- `surface` fill, `radius.lg` (22, continuous), padding `lg` (20), `xl` (24) between cards.
- No border and no shadow in dark mode. In light mode, a `separator` 1px stroke OR a shadow of y 2, blur 12, black 6%, never both.
- **Off state:** time and label move to `textTertiary`; the toggle shows its off state.
- Tap opens the editor sheet. Swiping left deletes, with a visible "Delete" button in the edit menu, an Undo toast, and a context menu.
- The whole card is one VoiceOver element: "6:45 AM, Gym, weekdays, math puzzle, on". The toggle is exposed as an adjustable action.

**Next-alarm hero** (top of the Alarms tab): no card chrome. The hero time sits directly on `bg`, with "Rings in 7 hr 12 min" in `.subheadline` `textSecondary` beneath it.

**Calendar day cell:** 44×44 minimum. Today gets an `accent` ring; the selected day gets an `accent` fill with `onAccent` text. Days with alarms get a 4pt dot **plus** an accessibility label ("2 alarms").

### Toggles, pickers, sheets
- Use the system `Toggle` with `.tint(Color.ds.accent)`. Don't build a custom switch.
- The time picker is the system wheel `DatePicker`, which is familiar and accessible.
- The alarm editor is a `.sheet` with `.presentationDetents([.large])`. Confirm before dismissing if there are unsaved changes.

---

## 7. Motion & Haptics

| Token | Value | Use |
|---|---|---|
| `motion.quick` | spring(response 0.25, damping 0.85) | Press, toggle |
| `motion.standard` | spring(response 0.4, damping 0.85) | Card insert/remove, tab content |
| `motion.gentle` | easeInOut 0.6s | Ringing-screen breathing glow |
| Exit | ~65% of the enter duration | Dismissals |

- Animate only opacity, scale and offset. Never animate frame sizes.
- Insert a new alarm with `.transition(.move(edge: .top).combined(with: .opacity))`, staggered 40ms per item on first load only.
- **Reduced Motion:** replace movement and scale with cross-fades, and stop the breathing glow (`@Environment(\.accessibilityReduceMotion)`).
- **Haptics:** light impact on toggle, success notification on puzzle solved, error notification on a wrong answer. Never use continuous haptics outside the ringing state.

---

## 8. Chart Colours

Used for the optional "Mornings" insights view: wake-up consistency, puzzle solve time, and snoozes per week. Order is fixed. Each colour is checked at ≥7:1 (dark) or ≥4.4:1 (light) against card surfaces.

| Series | Dark | Light | Typical meaning |
|---|---|---|---|
| `chart1` | `#DDBF8A` | `#7C5A1E` | Primary series (wake time) |
| `chart2` | `#8FB3E8` | `#2F5FA8` | Target / goal |
| `chart3` | `#86CFA6` | `#2A6E48` | Solved first try |
| `chart4` | `#E59AB4` | `#A8436A` | Snoozes |
| `chart5` | `#B6A3EA` | `#6A52B8` | Puzzle time |
| Gridlines | `#34343D` | `#DCD7CC` | 1px, low contrast |
| Axis labels | `textSecondary` | `textSecondary` | `.footnote` `.medium` (13pt floor) |

- Use **Swift Charts**. Use a line chart for trends over days and a bar chart for weekly comparisons. Use at most 3 series per chart, and no pie charts.
- Never rely on colour alone: label lines directly at their end, use different `symbol` shapes per series (`.circle`, `.square`, `.triangle`), and use a dashed line for the target.
- Every chart has an `accessibilityChartDescriptor` and a one-line text summary above it ("You woke up 12 min earlier on average this week").
- Empty state: "Your mornings will show up here after a few alarms", never an empty axis frame.

---

## 9. Anti-patterns to Avoid (alarm-clock specific)

**Visual**
- ❌ Bright white screens or vivid gradients at night. They blind the user and wake a partner.
- ❌ Thin/ultralight clock digits ("elegant" in a mock-up, unreadable at 6 AM).
- ❌ Proportional digits that make the time jitter as it changes. Use `.monospacedDigit()`.
- ❌ Gold accent everywhere, glows, neon, glassmorphism cards, skeuomorphic flip clocks. These read as cheap, not classy.
- ❌ Emoji as icons; mixing icon sets; serif text below 22pt; any text below 13pt.
- ❌ Text baked into images in decorative fonts.

**Alarm behaviour**
- ❌ A puzzle that can't be solved half-asleep: timers that reset progress, tiny tap targets, gesture-only answers, or precise dragging.
- ❌ Punishing mechanics (extra-loud penalty, infinite wrong-answer loops with no hint). Firm, not cruel.
- ❌ No accessible path. Every puzzle must work with VoiceOver, Switch Control and large text, plus a non-visual alternative (see `pages/ringing-puzzle.md`).
- ❌ Hiding that iOS Silent mode or Focus can stop the alarm. Show a clear `warning` banner with a fix.
- ❌ Unlimited or hidden snooze. Snooze must be visible, finite (default 3) and secondary to "Solve to stop".
- ❌ Ambiguous AM/PM, or "Rings in…" text missing after you save. Always confirm with "Alarm set for 7 hr 12 min from now".
- ❌ Deleting an alarm with no undo; dismissing an edited sheet without confirming.

**Layout and navigation**
- ❌ More than one primary button per screen; hamburger menus; settings as a tab.
- ❌ Fixed font sizes (`.system(size:)` without `relativeTo:`). They break Dynamic Type.
- ❌ Content under the Dynamic Island or home indicator.
- ❌ Calendar cells smaller than 44pt, or event dots with no text alternative.

---

## 10. Pre-delivery Checklist

- [ ] Every colour comes from `Color.ds.*`; no raw hex values in views
- [ ] Both themes checked, plus *Increase Contrast* and *Smart Invert*
- [ ] Dynamic Type works from xSmall to accessibility3 with no truncation
- [ ] VoiceOver: every card, toggle, day cell and puzzle tile is labelled; reading order matches the visual order
- [ ] All tap targets ≥ 44×44pt, with ≥ 8pt between targets
- [ ] Reduce Motion turns movement into fades and stops the glow
- [ ] Haptics on toggle, solve and error only
- [ ] Tested on iPhone SE (375pt), iPhone 15/16, iPhone Pro Max, and landscape on the ringing screen
- [ ] The puzzle can be solved in under 30s by a groggy user (hallway test it)

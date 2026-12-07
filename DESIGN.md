---
name: UpHype
description: An alarm clock that only stops when you prove you're awake. Dark nightstand canvas, one lime accent, sticker-bright puzzles.
colors:
  ink: "#0B0B0C"
  volt: "#D7FF3D"
  volt-pressed: "#C2EB24"
  night-surface: "#1A1A1E"
  night-surface-raised: "#26262B"
  night-separator: "#34343A"
  night-text: "#F7F5F0"
  night-text-secondary: "#B4B1AA"
  night-text-tertiary: "#97938C"
  night-success: "#7FE3B5"
  night-danger: "#FF6B57"
  day-paper: "#F2F2EE"
  day-surface: "#FFFFFF"
  day-surface-raised: "#EAEAE4"
  day-separator: "#E1E1DA"
  day-text-secondary: "#56574F"
  day-text-tertiary: "#65665E"
  day-success: "#1F6E46"
  day-danger: "#C4361F"
  pop-lilac: "#B8A4FF"
  pop-coral: "#FF8A66"
  pop-sky: "#7CCBFF"
  pop-bubble: "#FF9ED6"
  pop-mint: "#7FE3B5"
  pop-sun: "#FFD25E"
  pop-peach: "#FFC59E"
typography:
  display:
    fontFamily: "SF Pro (iOS), Inter (Android)"
    fontSize: "26px"
    fontWeight: 600
    lineHeight: "32px"
    letterSpacing: "-0.4px"
  title:
    fontFamily: "SF Pro (iOS), Inter (Android)"
    fontSize: "19px"
    fontWeight: 600
    lineHeight: "24px"
    letterSpacing: "-0.2px"
  tile-label:
    fontFamily: "SF Pro (iOS), Inter (Android)"
    fontSize: "17px"
    fontWeight: 700
    lineHeight: "21px"
  headline:
    fontFamily: "SF Pro (iOS), Inter (Android)"
    fontSize: "16px"
    fontWeight: 500
    lineHeight: "21px"
  button:
    fontFamily: "SF Pro (iOS), Inter (Android)"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: "21px"
  body:
    fontFamily: "SF Pro (iOS), Inter (Android)"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "22px"
  subheadline:
    fontFamily: "SF Pro (iOS), Inter (Android)"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "19px"
  footnote:
    fontFamily: "SF Pro (iOS), Inter (Android)"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: "17px"
  numeral-light:
    fontFamily: "SF Pro (iOS), Inter Light (Android)"
    fontSize: "40px"
    fontWeight: 300
    lineHeight: 1.15
    fontFeature: "tnum"
  numeral-heavy:
    fontFamily: "SF Pro Rounded (iOS), Inter Bold (Android)"
    fontSize: "104px"
    fontWeight: 700
    lineHeight: 1.15
    fontFeature: "tnum"
rounded:
  sm: "12px"
  md: "20px"
  lg: "28px"
  xl: "36px"
  pill: "999px"
spacing:
  xxs: "4px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "24px"
  xxl: "32px"
  xxxl: "48px"
  huge: "64px"
components:
  button-primary-night:
    backgroundColor: "{colors.volt}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    height: "50px"
    padding: "0 20px"
  button-primary-day:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.volt}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    height: "50px"
    padding: "0 20px"
  button-secondary:
    backgroundColor: "{colors.night-surface-raised}"
    textColor: "{colors.night-text}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    height: "50px"
    padding: "0 20px"
  card:
    backgroundColor: "{colors.night-surface}"
    rounded: "{rounded.lg}"
    padding: "16px 20px"
  puzzle-chip:
    backgroundColor: "{colors.pop-lilac}"
    textColor: "{colors.ink}"
    typography: "{typography.footnote}"
    rounded: "{rounded.pill}"
    height: "36px"
    padding: "0 12px"
  puzzle-chip-mix:
    backgroundColor: "{colors.night-surface-raised}"
    textColor: "{colors.night-text}"
    typography: "{typography.footnote}"
    rounded: "{rounded.pill}"
    height: "36px"
    padding: "0 12px"
  choice-chip:
    backgroundColor: "{colors.night-surface-raised}"
    textColor: "{colors.night-text}"
    typography: "{typography.footnote}"
    rounded: "{rounded.pill}"
    height: "44px"
    padding: "0 16px"
  choice-chip-selected:
    backgroundColor: "{colors.night-text}"
    textColor: "{colors.ink}"
    typography: "{typography.footnote}"
    rounded: "{rounded.pill}"
    height: "44px"
    padding: "0 16px"
  puzzle-tile:
    backgroundColor: "{colors.pop-sky}"
    textColor: "{colors.ink}"
    typography: "{typography.tile-label}"
    rounded: "{rounded.lg}"
    padding: "16px"
  puzzle-key:
    backgroundColor: "{colors.night-surface-raised}"
    textColor: "{colors.night-text}"
    rounded: "{rounded.sm}"
    height: "72px"
  toggle-on:
    backgroundColor: "{colors.volt}"
    rounded: "{rounded.pill}"
    width: "44px"
    height: "26px"
  sheet:
    backgroundColor: "{colors.night-surface}"
    rounded: "{rounded.xl}"
    padding: "12px 20px"
---

# Design System: UpHype

## Overview

**Creative North Star: "The Nightstand Sticker Book"**

UpHype lives on a nightstand in a dark room. The canvas is ink black and quiet, so setting an alarm at 11 PM never blasts light into tired eyes. The colour arrives as stickers: each puzzle owns one bright pop colour and a little hand-drawn glyph, and those stickers are what you peel off in the morning to prove you're awake. Between the two sits one lime accent, Volt, that marks the single thing to do or look at.

The personality is confident, playful and never cheap: Gen Z energy held together by strict rhythm, readable numerals and restraint. Shapes are big and soft (28px continuous corners), presses squish with a spring and a haptic, and copy can wink while button labels stay plain ("Solve to stop"). The system is dark-first; light mode ("Daylight") is a paper-and-ink inversion in which ink carries the brand and Volt only ever sits inside ink.

Screens split into two moods. Planning screens (alarm list, editor, calendar, world clock, stopwatch) are calm Operate surfaces: light-weight numerals, neutral cards, colour only in puzzle chips. Waking screens (ringing, puzzle, good morning) are always dark and loud: heavy rounded digits, a Volt blob, full-bleed pop tiles, sized for a groggy thumb.

**Key Characteristics:**
- Ink-black canvas with one accent (Volt); pop colours only on puzzle tiles, chips and stickers.
- Every puzzle kind owns one pop colour everywhere it appears, always paired with its name and glyph.
- Light (300) numerals for planning, heavy rounded numerals for waking.
- Big continuous corners, capsule buttons, squish-on-press with haptics.
- Flat in the dark; soft two-layer shadow in Daylight. No outlines, gradients or glow.
- Night comfort: the app is forced dark from 9 PM to 7 AM; the ringing flow is always dark.

## Colors

One loud accent on a hushed neutral base, plus a sticker box of seven pastel-bright pops that each belong to a puzzle.

### Primary
- **Volt** (#D7FF3D): the one accent. Primary button fill, toggle-on track, today's ring and selected day in the calendar, running stopwatch digits, the ringing screen's blob. On light backgrounds it never appears as text or a bare fill; it sits inside ink instead.
- **Volt Pressed** (#C2EB24): pressed primary button.
- **Ink** (#0B0B0C): the dark canvas, every label on Volt and on pop fills, and in Daylight the primary button fill (with Volt text).

### Secondary
The pop palette. Each is a fill, always with ink text (8.5:1 or better), and each is bound to one puzzle:
- **Lilac** (#B8A4FF): Math.
- **Coral** (#FF8A66): Memory.
- **Sky** (#7CCBFF): Sequence.
- **Bubblegum** (#FF9ED6): Affirmations.
- **Mint** (#7FE3B5): Shake; also the "correct" fill for finished tiles.
- **Sun** (#FFD25E): Colors.
- **Peach** (#FFC59E): Unscramble.

### Neutral
- **Night Surface** (#1A1A1E): alarm cards, list groups, sheets in dark mode.
- **Night Surface Raised** (#26262B): keypad keys, unselected chips, secondary buttons, inputs, the Mix chip.
- **Night Separator** (#34343A): hairlines and the off-state outline.
- **Night Text** (#F7F5F0), **Secondary** (#B4B1AA), **Tertiary** (#97938C): times and titles; labels and metadata; off alarms and placeholders.
- **Daylight Paper** (#F2F2EE), **Surface** (#FFFFFF), **Raised** (#EAEAE4), **Separator** (#E1E1DA): the light-mode set. Text is ink, with secondary #56574F and tertiary #65665E.
- **Success** (#7FE3B5 night / #1F6E46 day) and **Danger** (#FF6B57 night / #C4361F day): solved and correct; delete and wrong answer. Danger fills carry ink text at night and white text by day.

### Named Rules
**The One Volt Rule.** One Volt element per screen region. Volt marks the thing to do or look at; two of them means neither is.

**The Sticker Ownership Rule.** A pop colour belongs to its puzzle on every screen (picker tile, alarm chip, calendar dot, puzzle header) and is never used for anything else. It always travels with the puzzle's name and glyph, so colour is never the only cue.

**The Ink Inside Rule.** In Daylight, Volt is only ever drawn inside ink (button fill, toggle, selected day); accents that would be Volt text become ink semibold.

## Typography

**Display Font:** SF Pro on iPhone, Inter on Android
**Body Font:** SF Pro on iPhone, Inter on Android
**Numeral Font:** SF Pro (light weights) and SF Pro Rounded (semibold and up) on iPhone; Inter on Android. Always tabular.

**Character:** One quiet, highly legible UI family per platform, so the stickers and the numbers carry the personality. Weight does the work: light numerals read as premium on the planning screens, heavy rounded numerals read at a glance when half-asleep.

### Hierarchy
- **Display** (600, 26/32, -0.4 tracking): screen titles and the next-alarm hero ("Alarm in 8 hours 47 minutes").
- **Title** (600, 19/24): section headers ("Alarms"), puzzle instructions, sheet titles.
- **Tile Label** (700, 17/21): puzzle picker tile names, ink on pop.
- **Headline** (500, 16/21): row titles, card labels, toast text.
- **Button** (600, 16/21): every button and text action.
- **Body** (400, 16/22): running copy, inputs.
- **Subheadline** (400, 14/19): metadata, hints, dates.
- **Footnote** (500, 13/17): chips, day letters, captions. The smallest size anywhere.
- **Numerals, light** (300): 40 on alarm cards, 44 on the time wheel, 56 for local time in the world clock, 64 on the stopwatch, 26 in calendar rows.
- **Numerals, heavy** (700, rounded on iPhone): 104 on the ringing screen, 72 when snoozed, 52 for the math prompt, 32 to 40 on keys and tiles.

### Named Rules
**The 13 Floor Rule.** Nothing is smaller than 13pt (footnote). Text follows the system text size: display faces cap at 1.4x, numerals at 1.3x, body at 2.4x, and layouts restructure rather than truncate.

**The Weight Means Mood Rule.** Light numerals on planning screens, heavy numerals only on waking screens. Never a heavy time on the alarm list.

## Layout

A single centred column with a 16px side gutter, capped at 560px and centred on tablets and unfolded foldables. Vertical rhythm is generous: 24px between sections, 12px between cards, 20px inside cards. Planning screens scroll; their primary action sits at the bottom of the editor in the thumb zone (Cancel / Save footer).

The alarm card adapts by width and text size: on wide screens the time, weekday row and switch share one row; on narrow phones (iPhone SE, 360dp Android) or large text, every card moves the weekday row under the time together. The ringing screen supports landscape by placing the clock and the actions side by side. Puzzle keys and tiles size themselves to the screen height so the whole grid and its submit key are visible without scrolling, never below 56px.

Bottom tab bar with four labelled tabs (Alarm, World clock, Calendar, Stopwatch). Safe areas are respected everywhere; Android draws edge to edge with insets.

## Elevation & Depth

Flat in the dark: depth comes from three tonal steps (canvas, surface, raised). In Daylight, cards, groups and tiles lift off the paper with one soft two-layer shadow and no outline. Sheets sit over a 55% black scrim.

### Shadow Vocabulary
- **Daylight lift** (`box-shadow: 0px 1px 2px rgba(11, 11, 12, 0.06), 0px 6px 18px rgba(11, 11, 12, 0.05)`): every card, group and picker tile in light mode. Dark mode uses none.

### Named Rules
**The Tone Not Shadow Rule.** In dark mode, separation is tonal only. No shadows, glows or outlines on night surfaces.

## Shapes

Soft, chunky and continuous (squircle) corners on everything. Capsules for buttons, chips, toggles and toasts; 28px for cards, groups and puzzle tiles; 20px for small tiles and swatches; 12px for keypad keys and inputs; 36px for the top of sheets. Rounded and sharp are never mixed. Borders appear only as state: a 3px Volt ring around a selected picker tile, a 2px Volt ring for today in the calendar, a 2px pop-colour outline on an off alarm's chip, a 1.5px dashed separator around the iPhone silent-mode tip.

## Components

### Buttons
Tactile capsules that squish when pressed.
- **Shape:** capsule (999px), 50px tall, full width of their column.
- **Primary:** Volt with ink label at night; ink with Volt label by day. One per screen.
- **Secondary:** raised surface with primary text (Snooze, Done, Lap).
- **Pop:** a puzzle's pop colour with ink label, only in puzzle context ("Try it"; Volt when the alarm mixes several puzzles).
- **Text actions:** Volt text at night, ink semibold by day, 44px minimum hit area (Undo, Edit, Add alarm for this day). Destructive text actions use Danger.
- **Press:** scale to 0.95 on a bouncy spring with a medium haptic; disabled is 40% opacity. Reduce Motion removes the scale.

### Chips
- **Puzzle chip:** capsule, 36px tall, the puzzle's pop fill, 16px glyph and ink footnote label ("Math · medium"). Off alarms swap the fill for a 2px outline in the same colour.
- **Mix chip:** for alarms with several puzzles, a raised-surface capsule with one 8px dot per puzzle in its pop colour, labelled "Mix · medium". The alarm uses one puzzle per ring, taking turns.
- **Choice chips** (tone, volume, difficulty, snooze length): 44px capsules; unselected raised surface, selected inverts to primary-text fill with canvas-coloured label.

### Cards / Containers
- **Corner Style:** 28px continuous.
- **Background:** Night Surface; white in Daylight.
- **Shadow Strategy:** none at night; Daylight lift by day.
- **Border:** none.
- **Internal Padding:** 16px vertical, 20px horizontal.
- **Alarm card:** light 40px time with a small am/pm, the week as seven day letters with a 4px dot over each ringing day, the Volt toggle at the right, then the label and the puzzle chip. Off alarms drop to tertiary text. Swiping left reveals Duplicate and Delete as two 76px rounded actions; deleting shows an Undo toast.

### Inputs / Fields
- **Alarm name:** a plain underlined field, separator hairline that turns Volt (ink by day) on focus.
- **Affirmation field:** raised-surface box, 12px corners, 56px tall, body text, the keyboard's return key reads Next until the last line.
- **Time:** native spinner on iPhone; on Android a looping wheel of light 44px numerals where neighbours shrink and fade.

### Navigation
Bottom tab bar on the canvas colour with a separator hairline; labelled icons drawn in a rounded 2px stroke; active tab in primary text, inactive in secondary; labels 13pt semibold that shrink to fit rather than truncate. The alarm editor opens as a modal; the ringing flow is a full-screen, non-dismissible cover.

### Toggle
A slim filled pill (44×26, 20px thumb) with the thumb inside and no border: off is a Separator-filled track with a tertiary thumb; on is a Volt track with an ink thumb (ink and Volt by day). The thumb slides on the snappy spring and stretches slightly mid-travel; 44px hit area.

### Puzzle tiles and keys (signature)
The stickers. Picker tiles are pop-filled, 28px corners, with the name top-left, a one-line blurb and the tilted glyph bottom-right; selection adds a Volt ring and an ink check badge. On the puzzle screen, keys are 12px-corner raised squares with heavy numerals (the submit key is Volt), and game tiles are pop-filled 20px squares that flip to Mint with a check when done.

### Sheets
Date and city pickers rise from the bottom: Night Surface, 36px top corners, a grab handle, capped at 480 to 520px wide, over a 55% black scrim.

## Do's and Don'ts

### Do:
- **Do** use exactly one Volt element per screen region, and use `accentFill` / `onAccentFill` so it inverts correctly in Daylight.
- **Do** pair every pop colour with its puzzle's name and glyph, and keep each colour bound to its own puzzle.
- **Do** use light (300) numerals on planning screens and heavy rounded numerals only on ringing and puzzle screens.
- **Do** keep text at 13pt or above and let it scale, restructuring the layout (stacking the weekday row, resizing tiles) instead of truncating.
- **Do** give every tappable thing a 44pt / 48dp hit area and a squish plus haptic.
- **Do** keep the ringing, puzzle and good-morning screens dark regardless of system or time.

### Don't:
- **Don't** use gradients, glassmorphism, neon glow, outlines or hard shadows on UI surfaces; no shadows at all in dark mode.
- **Don't** put Volt text or bare Volt fills on light backgrounds.
- **Don't** use a pop colour for anything other than its puzzle, or show it without the puzzle's name.
- **Don't** use emoji as icons; icons are drawn in the rounded 2px stroke set.
- **Don't** put large Volt or white fills on planning screens at night; big Volt belongs to the ringing screen.
- **Don't** add a second primary button to a screen.

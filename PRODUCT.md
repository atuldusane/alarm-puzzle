# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users

Students and young professionals who want a better-looking alarm that actually gets them up on time. They set alarms at night, often half-asleep, and dismiss them in the morning while barely awake. The phone usually sits on a nightstand in a dark room.

## Product Purpose

An alarm clock for phones where an alarm stops only after you solve a quick puzzle, so switching it off half-asleep does not count as getting up. Around that core it handles multiple alarms (one-off, dated, or repeating on chosen weekdays), a calendar for planning alarms on specific dates, a world clock and a stopwatch.

Success means the user is awake and up at the time they chose, and setting an alarm the night before takes seconds.

## Positioning

The alarm cannot be dismissed without proving you are awake. Each alarm has one or more puzzles (Math, Memory, Sequence, Affirmations, Shake, Colors, Unscramble; with several, each time the alarm goes off uses the next one in turn), plus a difficulty, number of rounds and snooze limit. A plain Stop button is available per alarm when the user opts out.

## Operating Context

- **Setting alarms:** at night, in a dark room, sometimes already sleepy. Night comfort forces dark mode from 9 PM to 7 AM.
- **Dismissing alarms:** at waking, groggy, with the phone possibly across the room. The ringing and puzzle screens are always dark and must read at a glance.
- **Where it runs:** iPhone and Android phones. Android rings on silent and vibrate. iPhone follows the ringer switch when the app is closed, and the app can ring anyway while it stays open on the nightstand.

## Capabilities and Constraints

- Built with Expo (React Native) and Expo Router; the native projects are generated (no hand-edited `ios/` or `android/`).
- Everything stays on the device (local storage). No account, no data collection, no ads.
- Up to a fixed maximum number of alarms (`MAX_ALARMS`).
- Per alarm: time, name, repeat days or a specific date, tone, volume, vibration, gentle ringing screen, puzzle type, difficulty and rounds, snooze length and limit.
- App name: **UpHype** (decided 2026-12-06; replaces the placeholder "Alarm"). Internal identifiers (slug `alarm-clock`, bundle ID / package `com.atul.alarmclock`) are unchanged.
- Open Android launch blockers, such as ringing over the lock screen, are tracked in `docs/launch-checklist-android.md`.

## Brand Commitments

- **Voice: calm and classy.** Plain, polished wording everywhere ("All alarms are off"). No cheeky or slang lines. This replaces the earlier "Gen Z, playful, a bit cheeky" voice in `design-system/alarm-clock/MASTER.md`.
- Mascot "Snooz" and the original puzzle tile art exist in the codebase (`src/components/stickers.tsx`, `src/components/puzzleUI.tsx`). Whether they stay under the calmer voice is undecided.
- Our own design, not a copy of any built-in clock app.

## Evidence on Hand

No testimonials, user numbers, reviews or press exist yet. Do not invent any.

## Product Principles

1. **Up means up.** The alarm keeps going until the user proves they are awake, but it never traps them: puzzles stay accessible, and easier fallbacks exist after repeated misses.
2. **Seconds to set.** Making or changing an alarm at night is quick, needs no thought, and is hard to get wrong.
3. **Readable half-asleep.** Anything seen while ringing or solving reads at a glance in the dark.
4. **Quiet confidence.** Polished and calm in wording and behaviour. Nothing shouts unless it is ringing.
5. **Respect the platform.** Follow Android conventions on Android and iPhone conventions on iPhone.

## Accessibility & Inclusion

- Every puzzle works with VoiceOver and TalkBack. Respect Reduce Motion.
- Text contrast is at least 4.5:1, and no text is smaller than 13pt.
- Text scales with the system font size, capped on big numerals so layouts hold.

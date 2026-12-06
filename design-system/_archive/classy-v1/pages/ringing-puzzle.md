# Page Override — Ringing & Puzzle Dismiss

> Overrides MASTER.md for the full-screen ringing state and the puzzle that stops the alarm.
> This is the signature screen of the app. It must be beautiful and usable by someone who is half-asleep.

## Flow
1. **Ringing** — full screen, `bg`, with a hero time of **96pt** SF Pro Rounded `.light` (overrides 76pt). The alarm label is shown in New York `.title2`. A soft `accent` radial glow behind the time "breathes" (opacity 0.15↔0.30, `motion.gentle`), and stops under Reduce Motion.
2. Two buttons stacked at the bottom: **Primary "Solve to stop"** and **Secondary "Snooze · 9 min"**. The Snooze button shows how many snoozes remain ("2 left"). After the last snooze, it is replaced with plain text, not hidden silently.
3. **Puzzle** — the sound drops to 40% volume while the user is solving and returns to full volume after 30s with no interaction (shown with a visible countdown ring in `accent`).
4. **Solved** — `success` check symbol, success haptic, the sound stops, then "Good morning" in New York `.largeTitle` with today's first calendar event. Auto-closes after 4s, or on tap.

## Puzzle types (all simple and solvable in under 30s)
| Type | Example | Input |
|---|---|---|
| **Math** | `27 + 48 = ?` (difficulty sets the digit count) | Custom 3×4 keypad, **72pt** keys |
| **Sequence** | Tap the tiles 1 → 6 in order | 2×3 grid, tiles ≥ 88pt |
| **Pattern recall** | Remember 4 lit tiles, then repeat them | 3×3 grid, tiles ≥ 88pt |
| **Type the phrase** | "Today is a good day" | System keyboard (accessible fallback) |

## Puzzle styles
- Problem text: SF Pro Rounded **48pt** `.medium` `.monospacedDigit()`, `textPrimary`.
- Tiles and keys: `surfaceRaised` fill, `radius.md`, digits 32pt `.medium`. Pressed state is `accent` at 20% fill. Gap between them is `sm` (12).
- Wrong answer: horizontal shake (6pt, 3×, under 300ms; under Reduce Motion it fades instead), `danger` stroke + `xmark` + error haptic, and the input is cleared. After 3 wrong answers, an easier puzzle of the same type is offered.
- Progress: a thin `accent` ring around the problem shows steps (e.g. 2 of 3 problems).

## Accessibility (required)
- Every tile and key has a VoiceOver label ("Tile 4", "Seven"). The problem is read as a sentence ("What is 27 plus 48?").
- **Non-visual alternative:** with VoiceOver running, *Math* and *Type the phrase* are offered by default. Pattern recall is never assigned to VoiceOver users.
- No time-limited inputs. The 30s volume ramp never erases progress.
- Supports Dynamic Type up to accessibility3: the keypad switches to a scrolling single column if needed.

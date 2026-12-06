# Page Override — Ringing & Puzzle Dismiss

> Overrides MASTER.md for the full-screen ringing state and the puzzle that stops the alarm. This is the signature screen.

## Ringing
- **Default ("Wake up loud"):** `bg` canvas with a big **Volt blob** (an organic, rounded shape covering about 60% of the screen) pulsing behind the time (scale 0.96↔1.04, `motion.pulse`). The time is **104pt** SF Pro Rounded Bold in ink, sitting on the blob. The alarm label is in Bricolage 28pt `textPrimary` above it, and a cheeky subline (e.g. "up up up") is in `.headline` `textSecondary`.
- **Optional ("Gentle wake", per alarm):** no blob. The time is in Volt on `bg`. Use this for light sleepers or shared rooms.
- Bottom area: **Primary "Solve to stop"**, then **Secondary "Snooze · 9 min (2 left)"**. When snoozes run out, the button becomes the text "no snoozes left" in `textTertiary`.
- Reduce Motion: the blob is static.

## Puzzle
- Header: the puzzle name in a pop-colour capsule (e.g. lilac "Math") and a progress row of pills ("2 / 3"), with the current pill in Volt.
- The volume drops to 40% while the user is actively solving and returns to full after 30s idle. A thin Volt ring countdown shows when that will happen; it never erases progress.

| Type | Pop colour | Example | Input |
|---|---|---|---|
| **Math** | Lilac | `27 + 48 = ?` | 3×4 keypad, keys **≥ 72pt**, radius `sm`, `surfaceRaised`, digits Rounded Bold 32pt |
| **Sequence tap** | Sky | Tap 1 → 6 in order | 2×3 grid of Sky tiles, ≥ 96pt |
| **Pattern memory** | Coral | Remember 4 lit tiles | 3×3 grid, ≥ 88pt; lit tile = Coral, idle = `surfaceRaised` |
| **Type the phrase** | Bubblegum | "today is my day" | System keyboard |

- The problem is shown in SF Pro Rounded Bold **52pt** mono, `textPrimary`.
- **Correct step:** the tile pops (scale 1.08 → 1), turns Mint with a `checkmark`, and a `.success`-light haptic plays.
- **Wrong answer:** a horizontal shake (6pt ×3, under 300ms; a fade under Reduce Motion), a `danger` 3pt ring plus an `xmark`, an `.error` haptic, and the input is cleared. After 3 misses, an easier puzzle of the same type is offered.
- **Solved:** sticker confetti, the sound stops, then the "Good morning" screen: Snooz waking up, "morning, legend" in Bricolage 36pt, and today's first event and weather in a `surface` card. It closes after 5s or on tap.

## Puzzle setup (in the alarm editor)
- Title "pick your poison" (Bricolage 36pt). A 2-column grid of pop-colour puzzle tiles, each with a name and an original sticker illustration.
- Below the grid: difficulty chips (Easy / Medium / Hard), the number of rounds (stepper with 44pt buttons), and a **Pop "Preview puzzle"** button. **Primary "Save"** stays fixed at the bottom.

## Accessibility (required)
- Every key and tile is labelled ("Seven", "Tile 4"), and the problem is spoken as a sentence.
- With VoiceOver on, **Math** or **Type the phrase** is the default. Pattern memory is never assigned.
- No time limits on input. Supports Dynamic Type up to accessibility3: the keypad switches to a scrolling single column.

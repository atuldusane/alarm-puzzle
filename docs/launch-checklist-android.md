# Android launch checklist

Status as of 2026-11-27. `[x]` = done, `[ ]` = to do. Blockers first.

## 1. Blockers (an alarm app can't ship without these)

- [ ] **Ring over the lock screen (full-screen intent).** Today a closed app's alarm is a heads-up notification. It rings on the alarm stream for ~3 min (6 × 26s), but the puzzle screen only opens if the user taps it. **Swiping the notification away skips the puzzle.** expo-notifications has no full-screen-intent support, so this needs a small local Expo module (`modules/alarm-ringer`, Kotlin) with:
  - an `AlarmManager.setAlarmClock` receiver that starts a foreground service playing the tone on loop (`USAGE_ALARM`) until the ring screen says stop,
  - a full-screen-intent notification that launches the app straight into `/ring` (`USE_FULL_SCREEN_INTENT`; Play allows it for alarm apps),
  - the JS side swapping `scheduler.ts` over to it on Android.
- [ ] **In-app ringing volume on Android.** While the app is open, the alarm plays through expo-audio on the *media* stream. If media volume is 0, the in-app ring is silent (the notification sound is suppressed in the foreground). The native module above fixes this too: play on the alarm stream.
- [ ] **Commit the work.** The repo has only the initial commit; everything since is uncommitted.

## 2. Google Play Console

- [ ] Developer account. New personal accounts must run a **closed test with 12+ testers for 14 days** before production.
- [ ] Final app name. "Alarm" is too generic to find or trademark. Rename `expo.name` (and pick a brand).
- [ ] Confirm the package id `com.atul.alarmclock`. It can never change after the first upload.
- [ ] Version `0.1.0` → `1.0.0` in `app.json`. EAS now auto-increments `versionCode` remotely (`eas.json`).
- [ ] **Permission declarations:**
  - [ ] `USE_EXACT_ALARM`: declare "alarm clock is the core function".
  - [ ] Foreground service `mediaPlayback` (from expo-audio background playback): declaration + short video.
  - [ ] `USE_FULL_SCREEN_INTENT`, once the blocker above lands.
- [ ] Data safety form: no data collected or shared (everything is on-device in SQLite KV).
- [ ] Privacy policy URL. Required with these permissions even when nothing is collected.
- [ ] Content rating questionnaire, target audience, ads = none.
- [ ] Store listing: 512px icon, 1024×500 feature graphic, 4–8 phone screenshots, short and full description.
- [ ] First build: `bunx`/`npx eas-cli@latest build -p android --profile production`, then `eas submit -p android` (goes to the internal track as a draft).

## 3. Device testing (on real phones, not the emulator)

Matrix: a Pixel on Android 14/15/16, a Samsung (One UI), and a Xiaomi or OnePlus (aggressive battery killers).

- [ ] Rings on time with the app: open / backgrounded / swiped from recents / after reboot.
- [ ] Rings on **silent**, **vibrate**, and **Do Not Disturb** (DND needs the user to allow the app under DND settings).
- [ ] Each tone plays; vibration on/off is respected (in-app and closed).
- [ ] Snooze: two different alarms snoozed at once both come back.
- [ ] Tapping the notification from a killed app opens the puzzle.
- [ ] Shake puzzle on a real device; Colors and Unscramble at all difficulties.
- [ ] Timezone change and DST change (re-plans on next app open).
- [ ] The "Alarms may ring late" card on Android 12 when "Alarms & reminders" is off.
- [ ] TalkBack pass: every screen is reachable; Memory and Colors fall back to Math.
- [ ] Large font sizes (accessibility text scaling) on every screen.
- [ ] Battery saver / "restricted" app state. Document a help line, or link dontkillmyapp.com for OEMs.

## 4. Nice to have before 1.0

- [ ] Crash reporting (e.g. Sentry via its Expo config plugin).
- [ ] "Skip next" for repeating alarms (skip one day without turning the alarm off).
- [ ] Gradual volume ramp option (fade in over 30–60s).
- [ ] Custom tone from the user's files.
- [ ] Repo tidy: decide on `archive/swiftui` and `design-system/_archive`; restore `LICENSE` if the deletion wasn't intended.

## 5. iOS (separate launch; recorded here so it isn't lost)

- [ ] Alarms are planned 3 rings ahead (64-notification cap). If the app isn't opened for ~3 days, repeating alarms stop. Add weekly repeating triggers as a safety net.
- [ ] Closed app + silent switch = no sound. Only Apple's Critical Alerts entitlement gets around it, and Apple rarely grants it to alarm apps.

## Done in this pass

- [x] Android alarms use `setAlarmClock` (exact, not deferred by Doze) + `USE_EXACT_ALARM` / `SCHEDULE_EXACT_ALARM`.
- [x] Android notification channels play on the **alarm stream**, so they ring in silent / vibrate mode.
- [x] Android plans 14 days ahead (was 3 rings).
- [x] 4 alarm tones with tap-to-preview; per-alarm volume (Soft / Medium / Loud); vibration toggle.
- [x] "Solve a puzzle to stop" can be turned off (plain Stop button).
- [x] Date picker for one-time alarms in the editor (plus the calendar tab).
- [x] Alarm limit: 10 (`MAX_ALARMS`), enforced on add, duplicate, and calendar.
- [x] 3 new puzzles: Colors (Stroop), Unscramble, Shake.
- [x] Stopwatch tab with laps; keeps time across app restarts.
- [x] Bug fix: snoozing a second alarm used to cancel the first alarm's snooze.
- [x] Removed unused `RECORD_AUDIO`, `SYSTEM_ALERT_WINDOW`, and storage permissions; added `expo-system-ui` so dark mode works on Android.
- [x] `eas.json`: remote version numbers, AAB production builds, submit to the internal track.

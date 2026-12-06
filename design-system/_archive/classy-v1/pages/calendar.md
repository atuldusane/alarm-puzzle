# Page Override — Calendar

> Overrides MASTER.md for the Calendar tab.

- **Header:** month name in New York `.title2` `.medium`, year in SF Pro `.title2` `textSecondary`. Previous/next chevrons are icon buttons (44×44), labelled "Previous month" / "Next month". Swiping horizontally between months is allowed **in addition to** the buttons.
- **Weekday row:** SF Pro `.footnote` `.semibold`, `textSecondary`, single letters with a full-name accessibility label ("Monday").
- **Day grid:** 7 columns, cells ≥ 44×44pt, digits in SF Pro `.body` `.monospacedDigit()`.
  - Today: 1.5pt `accent` ring.
  - Selected: `accent` fill, `onAccent` text.
  - Past days: `textTertiary`.
  - Days with alarms: a 4pt `accent` dot under the digit. VoiceOver reads "November 24, 2 alarms".
- **Agenda below the grid:** for the selected day, show its alarms (compact alarm rows, 28pt card time) followed by calendar events from EventKit (`.headline` title, `.subheadline` time in `textSecondary`). Use event calendar colours only as a 4pt leading bar, never as text colour.
- **Empty day:** "Nothing planned" in `.body` `textSecondary`, with a tertiary "Add alarm for this day" button.
- **Permission:** request EventKit access in context (the first time the Calendar tab opens), with a pre-prompt card that explains why. If access is denied, still show alarms, with a "Connect Calendar" tertiary button that opens Settings.

# Page Override — Calendar

> Overrides MASTER.md for the Calendar tab.

- **Header:** the month in Bricolage Bold 28pt lowercase ("november") with the year in SF Pro `.title3` `textSecondary`. Previous/next chevrons are 44×44 icon buttons labelled "Previous month" / "Next month". Horizontal swiping works **in addition to** the buttons.
- **Weekday row:** SF Pro `.footnote` `.semibold` `textSecondary`, with full-day accessibility labels.
- **Day grid:** 7 columns, cells ≥ 44×44, SF Pro Rounded `.body` `.semibold` mono.
  - Today: 2pt Volt ring.
  - Selected: Volt fill, ink text, with a `motion.bouncy` pop when chosen.
  - Past days: `textTertiary`.
  - Alarm days: a 5pt dot in that alarm's pop colour (up to 3 dots). VoiceOver reads "November 24, 2 alarms".
- **Week strip mode:** pulling up collapses the month into a single week strip, giving the agenda more room.
- **Agenda (selected day):** compact alarm rows (time in 28pt Rounded semibold, with a pop chip) followed by EventKit events: a `surface` card, a 4pt leading bar in the event's calendar colour, the title in `.headline`, and the time in `.subheadline` `textSecondary`.
- **Empty day:** a small Snooz illustration, "nothing planned. iconic." in `.body` `textSecondary`, and a tertiary "Add alarm for this day" button.
- **Permission:** a pre-prompt card ("hook up your calendar so mornings know what's coming"), then the system prompt. If access is denied, alarms still show, along with a "Connect calendar" tertiary button.

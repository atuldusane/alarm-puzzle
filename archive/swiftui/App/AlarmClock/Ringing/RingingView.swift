import SwiftUI

/// Full-screen ringing state. Spec: design-system/alarm-clock/pages/ringing-puzzle.md
struct RingingView: View {
    let model: RingingModel

    private var gentle: Bool { model.alarm.gentle }

    var body: some View {
        VStack(spacing: 0) {
            Spacer(minLength: Space.xxl)

            Text(model.alarm.label)
                .font(Font.ds.display)
                .foregroundStyle(Color.ds.textPrimary)
                .multilineTextAlignment(.center)

            TimelineView(.periodic(from: .now, by: 1)) { context in
                ZStack {
                    if !gentle {
                        VoltBlob().frame(width: 340, height: 300)
                    }
                    VStack(spacing: 0) {
                        Text(context.date, format: .dateTime.hour(.defaultDigits(amPM: .omitted)).minute())
                            .dsTime(104, .bold)
                            .lineLimit(1)
                            .minimumScaleFactor(0.5)
                        if let period = Self.amPM(context.date) {
                            Text(period).font(Font.ds.headline)
                        }
                    }
                    .foregroundStyle(gentle ? Color.ds.volt : Color.ds.ink)
                }
                .padding(.vertical, Space.xl)
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(Text(context.date, format: .dateTime.hour().minute()))
                .accessibilityAddTraits(.updatesFrequently)
            }

            Text("up up up")
                .font(Font.ds.headline)
                .foregroundStyle(Color.ds.textSecondary)

            Spacer(minLength: Space.xxl)

            VStack(spacing: Space.sm) {
                Button("Solve to stop") { model.beginPuzzle() }
                    .buttonStyle(.dsPrimary)

                if model.snooze.canSnooze {
                    Button(model.snooze.buttonLabel) { model.snoozeNow() }
                        .buttonStyle(.dsSecondary)
                } else {
                    Text("no snoozes left")
                        .font(Font.ds.subheadline)
                        .foregroundStyle(Color.ds.textTertiary)
                        .frame(minHeight: Size.button)
                }
            }
            .padding(.horizontal, Space.md)
            .padding(.bottom, Space.md)
        }
        .frame(maxWidth: .infinity)
        .background(Color.ds.bg.ignoresSafeArea())
    }

    /// "am"/"pm" for 12-hour locales, nil for 24-hour ones (so AM/PM is never ambiguous or redundant).
    static func amPM(_ date: Date) -> String? {
        let pattern = DateFormatter.dateFormat(fromTemplate: "j", options: 0, locale: .autoupdatingCurrent) ?? ""
        guard pattern.contains("a") else { return nil }
        let f = DateFormatter()
        f.locale = .autoupdatingCurrent
        f.dateFormat = "a"
        return f.string(from: date).lowercased()
    }
}

import SwiftUI

/// Ringing → puzzle → good morning (or snoozed). Always presented dark.
struct RingingFlowView: View {
    @State private var model: RingingModel
    let onFinish: () -> Void

    init(alarm: AlarmInfo, onFinish: @escaping () -> Void) {
        _model = State(initialValue: RingingModel(alarm: alarm))
        self.onFinish = onFinish
    }

    var body: some View {
        ZStack {
            switch model.phase {
            case .ringing:
                RingingView(model: model)
                    .transition(.opacity)
            case .puzzle:
                PuzzleView(model: model)
                    .transition(.move(edge: .bottom).combined(with: .opacity))
            case .solved:
                GoodMorningView(alarm: model.alarm, onDone: finish)
                    .transition(.opacity)
            case .snoozed:
                SnoozedView(minutes: model.snooze.minutes, remaining: model.snooze.remaining, onDone: finish)
                    .transition(.opacity)
            }
        }
        .animation(Motion.standard, value: model.phase)
        .environment(\.colorScheme, .dark)
        .statusBarHidden(model.phase == .ringing)
        .interactiveDismissDisabled()
        .onAppear { model.start() }
        .onDisappear { model.teardown() }
    }

    private func finish() {
        model.teardown()
        onFinish()
    }
}

// MARK: - Good morning

struct GoodMorningView: View {
    let alarm: AlarmInfo
    let onDone: () -> Void

    @State private var appeared = false
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        VStack(spacing: Space.xl) {
            Spacer()
            ZStack {
                ConfettiBurst()
                Snooz(mood: .awake, size: 160)
                    .scaleEffect(appeared || reduceMotion ? 1 : 0.6)
                    .rotationEffect(.degrees(appeared || reduceMotion ? -4 : 8))
            }
            Text("morning, legend")
                .font(Font.ds.display)
                .foregroundStyle(Color.ds.textPrimary)
                .multilineTextAlignment(.center)

            VStack(alignment: .leading, spacing: Space.xs) {
                Text(Date.now, format: .dateTime.weekday(.wide).month(.wide).day())
                    .font(Font.ds.headline)
                    .foregroundStyle(Color.ds.textPrimary)
                Text("Alarm off. Have a great one.")
                    .font(Font.ds.subheadline)
                    .foregroundStyle(Color.ds.textSecondary)
            }
            .dsCard()
            .padding(.horizontal, Space.md)

            Spacer()
            Text("Tap anywhere to continue")
                .font(Font.ds.footnote)
                .foregroundStyle(Color.ds.textSecondary)
                .padding(.bottom, Space.md)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color.ds.bg.ignoresSafeArea())
        .contentShape(Rectangle())
        .onTapGesture(perform: onDone)
        .accessibilityAction(named: "Continue", onDone)
        .onAppear { withAnimation(Motion.bouncy) { appeared = true } }
        .task {
            try? await Task.sleep(for: .seconds(5))
            onDone()
        }
    }
}

// MARK: - Snoozed

struct SnoozedView: View {
    let minutes: Int
    let remaining: Int
    let onDone: () -> Void

    var body: some View {
        VStack(spacing: Space.lg) {
            Spacer()
            Snooz(mood: .sleepy, size: 140)
            Text("snoozing")
                .font(Font.ds.display)
                .foregroundStyle(Color.ds.textPrimary)
            Text("Ringing again at \(Date.now.addingTimeInterval(Double(minutes) * 60), format: .dateTime.hour().minute()). \(remaining) snooze\(remaining == 1 ? "" : "s") left.")
                .font(Font.ds.body)
                .foregroundStyle(Color.ds.textSecondary)
                .multilineTextAlignment(.center)
            Spacer()
            Button("Done", action: onDone)
                .buttonStyle(.dsSecondary)
                .padding(.horizontal, Space.md)
                .padding(.bottom, Space.md)
        }
        .padding(.horizontal, Space.md)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color.ds.bg.ignoresSafeArea())
    }
}

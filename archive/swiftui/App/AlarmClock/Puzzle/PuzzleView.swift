import SwiftUI
import PuzzleKit

/// The puzzle that stops the alarm. Spec: design-system/alarm-clock/pages/ringing-puzzle.md
struct PuzzleView: View {
    let model: RingingModel

    @State private var shakes: CGFloat = 0
    @State private var showWrong = false
    @State private var notice: String?

    private var session: PuzzleSession { model.session }

    var body: some View {
        VStack(spacing: Space.xl) {
            header
            content
                .modifier(Shake(animatableData: shakes))
                .overlay(alignment: .top) { wrongBadge }
            Spacer(minLength: 0)
        }
        .padding(.horizontal, Space.md)
        .padding(.top, Space.md)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .background(Color.ds.bg.ignoresSafeArea())
        .contentShape(Rectangle())
        .simultaneousGesture(TapGesture().onEnded { model.registerInteraction() })
        .sensoryFeedback(trigger: model.feedbackTick) { _, _ in
            switch model.lastResult {
            case .wrong, .easedUp: .error
            case .roundComplete, .solved: .success
            case .progress: .selection
            case nil: nil
            }
        }
        .onChange(of: model.feedbackTick) { react(to: model.lastResult) }
    }

    // MARK: Header — kind chip, round pills, idle ring

    private var header: some View {
        VStack(alignment: .leading, spacing: Space.md) {
            HStack {
                PuzzleChip(kind: session.kind, detail: session.difficulty.title)
                Spacer()
                IdleRing(fraction: model.idleFraction)
            }
            HStack(spacing: Space.xs) {
                ForEach(1...session.totalRounds, id: \.self) { i in
                    Capsule()
                        .fill(i < session.round ? Color.ds.success
                              : i == session.round ? Color.ds.volt : Color.ds.surfaceRaised)
                        .frame(height: 8)
                }
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("Round \(session.round) of \(session.totalRounds)")

            if let notice {
                Text(notice)
                    .font(Font.ds.subheadline)
                    .foregroundStyle(Color.ds.textSecondary)
                    .transition(.opacity)
            }
        }
    }

    // MARK: Body per kind

    @ViewBuilder private var content: some View {
        switch session.puzzle {
        case .math(let p):
            MathPadView(problem: p, wrongTick: wrongTick) { model.submit(number: $0) }
                .id(session.round * 100 + session.difficulty.rawValue)
        case .sequence(let p):
            SequenceGridView(problem: p, tapped: session.tapped) { model.tap(tile: $0) }
        case .pattern(let p):
            PatternGridView(problem: p, tapped: session.tapped, replayToken: wrongTick) { model.tap(tile: $0) }
        case .phrase(let p):
            PhraseInputView(problem: p, wrongTick: wrongTick) { model.submit(text: $0) }
        }
    }

    /// Increments on every miss — children use it to clear input / replay.
    @State private var wrongTick = 0

    private var wrongBadge: some View {
        Image(systemName: "xmark")
            .font(.title2.weight(.bold))
            .foregroundStyle(Color.ds.onDanger)
            .frame(width: 44, height: 44)
            .background(Color.ds.danger, in: Circle())
            .offset(y: -22)
            .scaleEffect(showWrong ? 1 : 0.4)
            .opacity(showWrong ? 1 : 0)
            .accessibilityHidden(true)
    }

    // MARK: Feedback

    private func react(to result: StepResult?) {
        switch result {
        case .wrong, .easedUp:
            wrongTick += 1
            withAnimation(.linear(duration: 0.28)) { shakes += 1 }
            withAnimation(Motion.bouncy) { showWrong = true }
            Task {
                try? await Task.sleep(for: .milliseconds(700))
                withAnimation(.easeOut(duration: 0.2)) { showWrong = false }
            }
            let message = result == .easedUp ? "Made it a bit easier. You got this." : "Not quite. Try again."
            withAnimation { notice = result == .easedUp ? message : nil }
            AccessibilityNotification.Announcement(message).post()
        case .roundComplete:
            withAnimation { notice = "Nice. Round \(session.round) of \(session.totalRounds)." }
            AccessibilityNotification.Announcement("Correct. Round \(session.round) of \(session.totalRounds).").post()
        default:
            break
        }
    }
}

/// Countdown ring: fills as the user idles; at full, the alarm volume comes back up.
private struct IdleRing: View {
    let fraction: Double

    var body: some View {
        ZStack {
            Circle().stroke(Color.ds.surfaceRaised, lineWidth: 4)
            Circle()
                .trim(from: 0, to: fraction)
                .stroke(Color.ds.volt, style: StrokeStyle(lineWidth: 4, lineCap: .round))
                .rotationEffect(.degrees(-90))
                .animation(.linear(duration: 0.25), value: fraction)
            Image(systemName: fraction >= 1 ? "speaker.wave.3.fill" : "speaker.wave.1.fill")
                .font(.footnote.weight(.bold))
                .foregroundStyle(Color.ds.textSecondary)
        }
        .frame(width: 36, height: 36)
        .frame(minWidth: Size.minTap, minHeight: Size.minTap)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(fraction >= 1 ? "Alarm volume is back to full" : "Alarm is quieter while you solve")
    }
}

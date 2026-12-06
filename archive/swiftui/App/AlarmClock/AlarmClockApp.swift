import SwiftUI
import PuzzleKit

@main
struct AlarmClockApp: App {
    var body: some Scene {
        WindowGroup {
            PuzzleLabView()
        }
    }
}

/// Temporary home screen: pick a puzzle and preview the full ringing flow.
/// Becomes the "pick your poison" step of the alarm editor once the alarm list exists.
struct PuzzleLabView: View {
    @State private var kind: PuzzleKind = .math
    @State private var difficulty: Difficulty = .medium
    @State private var rounds = 2
    @State private var gentle = false
    @State private var ringing: AlarmInfo?

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Space.xl) {
                Text("pick your poison")
                    .font(Font.ds.display)
                    .foregroundStyle(Color.ds.textPrimary)
                    .padding(.top, Space.lg)

                LazyVGrid(columns: [GridItem(.adaptive(minimum: Size.pickerTile), spacing: Space.sm)],
                          spacing: Space.sm) {
                    ForEach(PuzzleKind.allCases, id: \.self) { k in
                        Button { withAnimation(Motion.bouncy) { kind = k } } label: {
                            VStack(alignment: .leading, spacing: Space.xxs) {
                                Text(k.title).font(Font.ds.tileLabel)
                                Text(k.blurb).font(Font.ds.footnote)
                                Spacer(minLength: Space.md)
                                Image(systemName: k.symbol)
                                    .font(.system(size: 44, weight: .bold))
                                    .rotationEffect(.degrees(-6))
                                    .frame(maxWidth: .infinity, alignment: .trailing)
                                    .accessibilityHidden(true)
                            }
                            .dsPopTile(k.popColor, selected: kind == k)
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel("\(k.title), \(k.blurb)")
                    }
                }

                VStack(alignment: .leading, spacing: Space.sm) {
                    Text("Difficulty").font(Font.ds.headline).foregroundStyle(Color.ds.textPrimary)
                    HStack(spacing: Space.xs) {
                        ForEach(Difficulty.allCases, id: \.self) { d in
                            Button(d.title) { withAnimation(Motion.snappy) { difficulty = d } }
                                .font(Font.ds.footnote)
                                .foregroundStyle(difficulty == d ? Color.ds.bg : Color.ds.textPrimary)
                                .padding(.horizontal, Space.md)
                                .frame(minHeight: Size.minTap)
                                .background(difficulty == d ? Color.ds.textPrimary : Color.ds.surfaceRaised, in: Capsule())
                                .accessibilityAddTraits(difficulty == d ? .isSelected : [])
                        }
                    }
                }

                Stepper(value: $rounds, in: PuzzleConfig.roundRange) {
                    Text("Rounds: \(rounds)").font(Font.ds.headline)
                }
                .foregroundStyle(Color.ds.textPrimary)

                Toggle(isOn: $gentle) {
                    VStack(alignment: .leading, spacing: Space.xxs) {
                        Text("Gentle wake").font(Font.ds.headline)
                        Text("No big lime blob. Easier on light sleepers.")
                            .font(Font.ds.subheadline)
                            .foregroundStyle(Color.ds.textSecondary)
                    }
                }
                .tint(Color.ds.volt)
                .foregroundStyle(Color.ds.textPrimary)
            }
            .padding(.horizontal, Space.md)
            .padding(.bottom, 120)
        }
        .background(Color.ds.bg.ignoresSafeArea())
        .safeAreaInset(edge: .bottom) {
            Button("Preview alarm") {
                ringing = AlarmInfo(time: .now, label: "gym",
                                    puzzle: PuzzleConfig(kind: kind, difficulty: difficulty, rounds: rounds),
                                    gentle: gentle)
            }
            .buttonStyle(.dsPrimary)
            .padding(.horizontal, Space.md)
            .padding(.bottom, Space.xs)
        }
        .fullScreenCover(item: $ringing) { alarm in
            RingingFlowView(alarm: alarm) { ringing = nil }
        }
    }
}

extension AlarmInfo: Identifiable {
    var id: Date { time }
}

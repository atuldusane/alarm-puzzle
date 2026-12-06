import SwiftUI
import PuzzleKit

// MARK: - Math keypad

struct MathPadView: View {
    let problem: MathProblem
    let wrongTick: Int
    let onSubmit: (Int) -> Void

    @State private var entry = ""
    private static let maxDigits = 4

    var body: some View {
        VStack(spacing: Space.xl) {
            VStack(spacing: Space.sm) {
                Text("\(problem.prompt) =")
                    .dsTime(52, .bold)
                    .foregroundStyle(Color.ds.textPrimary)
                    .lineLimit(1)
                    .minimumScaleFactor(0.5)
                    .accessibilityLabel(problem.spoken)

                Text(entry.isEmpty ? "?" : entry)
                    .dsTime(44, .bold)
                    .foregroundStyle(entry.isEmpty ? Color.ds.textTertiary : Color.ds.textPrimary)
                    .frame(maxWidth: .infinity, minHeight: 72)
                    .background(Color.ds.surface, in: RoundedRectangle(cornerRadius: Radius.md, style: .continuous))
                    .contentTransition(.numericText())
                    .accessibilityLabel(entry.isEmpty ? "No answer yet" : "Your answer, \(entry)")
            }

            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: Space.sm), count: 3), spacing: Space.sm) {
                ForEach(1...9, id: \.self) { n in key("\(n)") { append(n) } }
                key(symbol: "delete.left", label: "Delete") { if !entry.isEmpty { entry.removeLast() } }
                key("0") { append(0) }
                key(symbol: "checkmark", label: "Submit answer", primary: true) {
                    if let value = Int(entry) { onSubmit(value) }
                }
                .disabled(entry.isEmpty)
            }
        }
        .onChange(of: wrongTick) { entry = "" }
    }

    private func append(_ digit: Int) {
        guard entry.count < Self.maxDigits else { return }
        withAnimation(Motion.snappy) { entry += "\(digit)" }
    }

    private func key(_ title: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(title).dsTime(32, .bold)
        }
        .buttonStyle(KeyStyle(primary: false))
    }

    private func key(symbol: String, label: String, primary: Bool = false, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Image(systemName: symbol).font(.title2.weight(.bold))
        }
        .buttonStyle(KeyStyle(primary: primary))
        .accessibilityLabel(label)
    }
}

private struct KeyStyle: ButtonStyle {
    let primary: Bool
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .foregroundStyle(primary ? Color.ds.onVolt : Color.ds.textPrimary)
            .frame(maxWidth: .infinity, minHeight: Size.puzzleKey)
            .background(
                primary ? Color.ds.volt
                    : configuration.isPressed ? Color.ds.volt.opacity(0.25) : Color.ds.surfaceRaised,
                in: RoundedRectangle(cornerRadius: Radius.sm, style: .continuous)
            )
            .scaleEffect(configuration.isPressed && !reduceMotion ? 0.94 : 1)
            .opacity(isEnabled ? 1 : 0.4)
            .animation(reduceMotion ? nil : Motion.bouncy, value: configuration.isPressed)
    }
}

// MARK: - Sequence (tap 1 → n)

struct SequenceGridView: View {
    let problem: SequenceProblem
    let tapped: [Int]
    let onTap: (Int) -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: Space.md) {
            Text("tap 1 → \(problem.numbers.count)")
                .font(Font.ds.title)
                .foregroundStyle(Color.ds.textPrimary)

            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: Space.sm), count: problem.columns),
                      spacing: Space.sm) {
                ForEach(problem.numbers.indices, id: \.self) { i in
                    let done = tapped.contains(i)
                    Button { onTap(i) } label: {
                        ZStack {
                            Text("\(problem.numbers[i])").dsTime(40, .bold)
                            if done {
                                Image(systemName: "checkmark.circle.fill")
                                    .font(.title3.weight(.bold))
                                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topTrailing)
                                    .padding(Space.xs)
                            }
                        }
                    }
                    .buttonStyle(TileStyle(fill: done ? Color.ds.popMint : Color.ds.popSky))
                    .disabled(done)
                    .accessibilityLabel("Tile \(problem.numbers[i])")
                    .accessibilityAddTraits(done ? .isSelected : [])
                }
            }
        }
        .animation(Motion.bouncy, value: tapped)
    }
}

// MARK: - Pattern memory

struct PatternGridView: View {
    let problem: PatternProblem
    let tapped: [Int]
    let replayToken: Int
    let onTap: (Int) -> Void

    @State private var showing = true

    var body: some View {
        VStack(alignment: .leading, spacing: Space.md) {
            Text(showing ? "remember these" : "now tap them")
                .font(Font.ds.title)
                .foregroundStyle(Color.ds.textPrimary)
                .contentTransition(.opacity)

            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: Space.sm), count: problem.columns),
                      spacing: Space.sm) {
                ForEach(0..<problem.tileCount, id: \.self) { i in
                    let lit = showing ? problem.lit.contains(i) : tapped.contains(i)
                    Button { onTap(i) } label: {
                        Image(systemName: "checkmark")
                            .font(.title2.weight(.heavy))
                            .opacity(!showing && lit ? 1 : 0)
                    }
                    .buttonStyle(TileStyle(fill: lit ? Color.ds.popCoral : Color.ds.surfaceRaised))
                    .disabled(showing)
                    .accessibilityLabel("Tile \(i + 1)")
                    .accessibilityAddTraits(lit ? .isSelected : [])
                }
            }
        }
        .animation(Motion.standard, value: showing)
        .animation(Motion.bouncy, value: tapped)
        .task(id: "\(problem.lit.sorted())-\(replayToken)") {
            showing = true
            try? await Task.sleep(for: .seconds(1.2 + 0.4 * Double(problem.lit.count)))
            showing = false
        }
    }
}

private struct TileStyle: ButtonStyle {
    let fill: Color
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .foregroundStyle(Color.ds.ink)
            .frame(maxWidth: .infinity, minHeight: Size.puzzleTile)
            .aspectRatio(1, contentMode: .fit)
            .background(fill, in: RoundedRectangle(cornerRadius: Radius.md, style: .continuous))
            .scaleEffect(configuration.isPressed && !reduceMotion ? 0.93 : 1)
            .animation(reduceMotion ? nil : Motion.bouncy, value: configuration.isPressed)
    }
}

// MARK: - Type the phrase

struct PhraseInputView: View {
    let problem: PhraseProblem
    let wrongTick: Int
    let onSubmit: (String) -> Void

    @State private var text = ""
    @FocusState private var focused: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: Space.lg) {
            Text("type this")
                .font(Font.ds.title)
                .foregroundStyle(Color.ds.textPrimary)

            Text(problem.phrase)
                .font(.system(.title, design: .rounded, weight: .semibold))
                .foregroundStyle(Color.ds.ink)
                .padding(Space.lg)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(Color.ds.popBubble, in: RoundedRectangle(cornerRadius: Radius.lg, style: .continuous))

            TextField("Type the phrase", text: $text)
                .font(Font.ds.body)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                .submitLabel(.done)
                .focused($focused)
                .onSubmit(submit)
                .padding(.horizontal, Space.md)
                .frame(minHeight: 56)
                .background(Color.ds.surfaceRaised, in: RoundedRectangle(cornerRadius: Radius.sm, style: .continuous))
                .accessibilityHint("Type: \(problem.phrase)")

            Button("Submit", action: submit)
                .buttonStyle(.dsPrimary)
                .disabled(text.trimmingCharacters(in: .whitespaces).isEmpty)
        }
        .onAppear { focused = true }
        .onChange(of: wrongTick) { text = "" }
        .onChange(of: problem) { text = "" }
    }

    private func submit() { onSubmit(text) }
}

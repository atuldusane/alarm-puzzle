import SwiftUI
import PuzzleKit

/// Each puzzle kind owns one pop colour everywhere (picker tile, alarm chip, ringing header).
extension PuzzleKind {
    var popColor: Color {
        switch self {
        case .math: Color.ds.popLilac
        case .sequence: Color.ds.popSky
        case .pattern: Color.ds.popCoral
        case .phrase: Color.ds.popBubble
        }
    }

    var symbol: String {
        switch self {
        case .math: "plus.forwardslash.minus"
        case .sequence: "number"
        case .pattern: "square.grid.3x3.fill"
        case .phrase: "character.cursor.ibeam"
        }
    }

    var blurb: String {
        switch self {
        case .math: "quick sums"
        case .sequence: "tap 1 → n"
        case .pattern: "remember the lights"
        case .phrase: "type a vibe"
        }
    }
}

/// Small capsule chip: pop fill, ink label. Never colour-only — always icon + name.
struct PuzzleChip: View {
    let kind: PuzzleKind
    var detail: String?

    var body: some View {
        Label {
            Text(detail.map { "\(kind.title) · \($0)" } ?? kind.title)
        } icon: {
            Image(systemName: kind.symbol).accessibilityHidden(true)
        }
        .font(Font.ds.footnote)
        .foregroundStyle(Color.ds.ink)
        .padding(.horizontal, Space.sm)
        .frame(minHeight: Size.chip)
        .background(kind.popColor, in: Capsule())
    }
}

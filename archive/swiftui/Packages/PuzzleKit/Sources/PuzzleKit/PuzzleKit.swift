// PuzzleKit — pure puzzle logic for the alarm-dismiss flow. No UI, fully unit-tested.
// Spec: design-system/alarm-clock/pages/ringing-puzzle.md

// MARK: - Basics

public enum PuzzleKind: String, CaseIterable, Codable, Sendable {
    case math, sequence, pattern, phrase

    public var title: String {
        switch self {
        case .math: "Math"
        case .sequence: "Sequence"
        case .pattern: "Memory"
        case .phrase: "Type it"
        }
    }
}

public enum Difficulty: Int, CaseIterable, Codable, Comparable, Sendable {
    case easy, medium, hard

    public static func < (a: Self, b: Self) -> Bool { a.rawValue < b.rawValue }
    public var easier: Difficulty { Difficulty(rawValue: max(0, rawValue - 1))! }
    public var title: String { ["Easy", "Medium", "Hard"][rawValue] }

    var sequenceCount: Int { [4, 6, 9][rawValue] }
    var patternLitCount: Int { [3, 4, 5][rawValue] }
}

/// Deterministic RNG (SplitMix64) so puzzles are reproducible in tests and previews.
public struct SeededRNG: RandomNumberGenerator, Sendable {
    private var state: UInt64
    public init(seed: UInt64) { state = seed }
    public init() { state = UInt64.random(in: .min ... .max) }
    public mutating func next() -> UInt64 {
        state &+= 0x9E37_79B9_7F4A_7C15
        var z = state
        z = (z ^ (z >> 30)) &* 0xBF58_476D_1CE4_E5B9
        z = (z ^ (z >> 27)) &* 0x94D0_49BB_1331_11EB
        return z ^ (z >> 31)
    }
}

// MARK: - Problems

public struct MathProblem: Equatable, Sendable {
    public enum Op: Equatable, Sendable { case add, subtract, multiply }
    public let lhs: Int, rhs: Int, op: Op

    public init(lhs: Int, rhs: Int, op: Op) { self.lhs = lhs; self.rhs = rhs; self.op = op }

    public var answer: Int {
        switch op {
        case .add: lhs + rhs
        case .subtract: lhs - rhs
        case .multiply: lhs * rhs
        }
    }

    private var symbol: String { switch op { case .add: "+"; case .subtract: "−"; case .multiply: "×" } }
    private var word: String { switch op { case .add: "plus"; case .subtract: "minus"; case .multiply: "times" } }

    public var prompt: String { "\(lhs) \(symbol) \(rhs)" }
    public var spoken: String { "What is \(lhs) \(word) \(rhs)?" }

    static func make<R: RandomNumberGenerator>(_ d: Difficulty, using rng: inout R) -> MathProblem {
        switch d {
        case .easy:
            return .init(lhs: .random(in: 10...49, using: &rng), rhs: .random(in: 2...9, using: &rng), op: .add)
        case .medium:
            if Bool.random(using: &rng) {
                return .init(lhs: .random(in: 12...89, using: &rng), rhs: .random(in: 12...89, using: &rng), op: .add)
            }
            let a = Int.random(in: 30...99, using: &rng)
            return .init(lhs: a, rhs: .random(in: 11...(a - 5), using: &rng), op: .subtract)
        case .hard:
            if Bool.random(using: &rng) {
                return .init(lhs: .random(in: 12...29, using: &rng), rhs: .random(in: 3...9, using: &rng), op: .multiply)
            }
            return .init(lhs: .random(in: 120...499, using: &rng), rhs: .random(in: 25...99, using: &rng), op: .add)
        }
    }
}

/// Tap tiles 1 → n in order. `numbers[i]` is the number shown on tile i.
public struct SequenceProblem: Equatable, Sendable {
    public let numbers: [Int]
    public var columns: Int { numbers.count == 9 ? 3 : 2 }

    static func make<R: RandomNumberGenerator>(_ d: Difficulty, using rng: inout R) -> SequenceProblem {
        .init(numbers: Array(1...d.sequenceCount).shuffled(using: &rng))
    }
}

/// Remember which tiles of a 3×3 grid lit up, then tap them (any order).
public struct PatternProblem: Equatable, Sendable {
    public let tileCount = 9
    public let columns = 3
    public let lit: Set<Int>

    static func make<R: RandomNumberGenerator>(_ d: Difficulty, using rng: inout R) -> PatternProblem {
        .init(lit: Set(Array(0..<9).shuffled(using: &rng).prefix(d.patternLitCount)))
    }
}

public struct PhraseProblem: Equatable, Sendable {
    public let phrase: String
    public init(phrase: String) { self.phrase = phrase }

    static let pool: [Difficulty: [String]] = [
        .easy: ["rise and shine", "good morning", "up i get", "new day"],
        .medium: ["today is my day", "i am awake now", "coffee then conquer", "out of bed i go"],
        .hard: ["main character energy starts now", "i choose to get up and go", "small steps make big mornings"],
    ]

    static func make<R: RandomNumberGenerator>(_ d: Difficulty, using rng: inout R) -> PhraseProblem {
        .init(phrase: pool[d]!.randomElement(using: &rng)!)
    }

    static func normalize(_ s: String) -> String {
        s.lowercased()
            .filter { $0.isLetter || $0.isNumber || $0.isWhitespace }
            .split(whereSeparator: \.isWhitespace)
            .joined(separator: " ")
    }

    public func matches(_ input: String) -> Bool { Self.normalize(input) == Self.normalize(phrase) }
}

public enum Puzzle: Equatable, Sendable {
    case math(MathProblem)
    case sequence(SequenceProblem)
    case pattern(PatternProblem)
    case phrase(PhraseProblem)

    public static func make<R: RandomNumberGenerator>(_ kind: PuzzleKind, _ d: Difficulty, using rng: inout R) -> Puzzle {
        switch kind {
        case .math: .math(.make(d, using: &rng))
        case .sequence: .sequence(.make(d, using: &rng))
        case .pattern: .pattern(.make(d, using: &rng))
        case .phrase: .phrase(.make(d, using: &rng))
        }
    }
}

// MARK: - Session

public struct PuzzleConfig: Equatable, Codable, Sendable {
    public static let roundRange = 1...5
    public var kind: PuzzleKind
    public var difficulty: Difficulty
    public var rounds: Int {
        didSet { rounds = rounds.clamped(to: Self.roundRange) }
    }

    public init(kind: PuzzleKind, difficulty: Difficulty, rounds: Int) {
        self.kind = kind
        self.difficulty = difficulty
        self.rounds = rounds.clamped(to: Self.roundRange)
    }
}

public enum StepResult: Equatable, Sendable {
    /// A correct partial step (tile tapped); round not finished yet.
    case progress
    case wrong
    /// Third miss in a row: a fresh, easier puzzle of the same kind is now shown.
    case easedUp
    case roundComplete
    case solved
}

public struct PuzzleSession: Sendable {
    public static let missesBeforeEaseUp = 3

    public let kind: PuzzleKind
    public let totalRounds: Int
    public private(set) var difficulty: Difficulty
    public private(set) var round = 1
    public private(set) var puzzle: Puzzle
    public private(set) var misses = 0
    public private(set) var tapped: [Int] = []
    public private(set) var isSolved = false

    private var rng: SeededRNG

    public init(config: PuzzleConfig, voiceOverRunning: Bool = false, rng: SeededRNG = SeededRNG()) {
        // Memory is visual-only; VoiceOver users always get a solvable puzzle.
        kind = (voiceOverRunning && config.kind == .pattern) ? .math : config.kind
        totalRounds = config.rounds
        difficulty = config.difficulty
        self.rng = rng
        puzzle = Puzzle.make(kind, difficulty, using: &self.rng)
    }

    // Inputs

    public mutating func submit(number: Int) -> StepResult {
        guard !isSolved, case .math(let p) = puzzle else { return .wrong }
        return p.answer == number ? advance() : miss()
    }

    public mutating func submit(text: String) -> StepResult {
        guard !isSolved, case .phrase(let p) = puzzle else { return .wrong }
        return p.matches(text) ? advance() : miss()
    }

    public mutating func tap(tile: Int) -> StepResult {
        guard !isSolved else { return .wrong }
        switch puzzle {
        case .sequence(let p):
            guard p.numbers.indices.contains(tile), p.numbers[tile] == tapped.count + 1 else {
                tapped = []
                return miss()
            }
            tapped.append(tile)
            return tapped.count == p.numbers.count ? advance() : .progress
        case .pattern(let p):
            guard p.lit.contains(tile) else {
                tapped = []
                return miss()
            }
            if !tapped.contains(tile) { tapped.append(tile) }
            return Set(tapped) == p.lit ? advance() : .progress
        default:
            return .wrong
        }
    }

    // Transitions

    private mutating func advance() -> StepResult {
        misses = 0
        tapped = []
        if round >= totalRounds {
            isSolved = true
            return .solved
        }
        round += 1
        puzzle = Puzzle.make(kind, difficulty, using: &rng)
        return .roundComplete
    }

    private mutating func miss() -> StepResult {
        misses += 1
        guard misses >= Self.missesBeforeEaseUp else { return .wrong }
        misses = 0
        tapped = []
        difficulty = difficulty.easier
        puzzle = Puzzle.make(kind, difficulty, using: &rng)
        return .easedUp
    }
}

// MARK: - Snooze

public struct SnoozePolicy: Equatable, Codable, Sendable {
    public let limit: Int
    public let minutes: Int
    public private(set) var used = 0

    public init(limit: Int = 3, minutes: Int = 9) {
        self.limit = max(0, limit)
        self.minutes = max(1, minutes)
    }

    public var remaining: Int { max(0, limit - used) }
    public var canSnooze: Bool { remaining > 0 }
    public var buttonLabel: String { "Snooze · \(minutes) min (\(remaining) left)" }

    @discardableResult
    public mutating func snooze() -> Bool {
        guard canSnooze else { return false }
        used += 1
        return true
    }
}

extension Comparable {
    func clamped(to r: ClosedRange<Self>) -> Self { min(max(self, r.lowerBound), r.upperBound) }
}

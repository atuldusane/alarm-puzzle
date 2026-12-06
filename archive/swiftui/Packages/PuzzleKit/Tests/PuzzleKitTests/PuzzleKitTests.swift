import Testing
@testable import PuzzleKit

// MARK: - Generators

@Suite("Math generator")
struct MathGeneratorTests {
    @Test("answers are correct and non-negative", arguments: Difficulty.allCases)
    func answersCorrect(difficulty: Difficulty) {
        var rng = SeededRNG(seed: 42)
        for _ in 0..<500 {
            let p = MathProblem.make(difficulty, using: &rng)
            let expected: Int = switch p.op {
            case .add: p.lhs + p.rhs
            case .subtract: p.lhs - p.rhs
            case .multiply: p.lhs * p.rhs
            }
            #expect(p.answer == expected)
            #expect(p.answer >= 0)
            #expect(p.answer < 1000, "answers stay short enough for a groggy user")
        }
    }

    @Test func easyUsesAdditionOnly() {
        var rng = SeededRNG(seed: 1)
        for _ in 0..<200 { #expect(MathProblem.make(.easy, using: &rng).op == .add) }
    }

    @Test func promptAndSpokenText() {
        let p = MathProblem(lhs: 27, rhs: 48, op: .add)
        #expect(p.prompt == "27 + 48")
        #expect(p.spoken == "What is 27 plus 48?")
        #expect(MathProblem(lhs: 12, rhs: 4, op: .multiply).prompt == "12 × 4")
    }
}

@Suite("Grid generators")
struct GridGeneratorTests {
    @Test("sequence contains each number 1…n exactly once", arguments: Difficulty.allCases)
    func sequenceIsPermutation(difficulty: Difficulty) {
        var rng = SeededRNG(seed: 7)
        let p = SequenceProblem.make(difficulty, using: &rng)
        #expect(p.numbers.sorted() == Array(1...p.numbers.count))
        #expect(p.columns == (p.numbers.count == 9 ? 3 : 2))
    }

    @Test("pattern lights distinct tiles inside the grid", arguments: Difficulty.allCases)
    func patternDistinct(difficulty: Difficulty) {
        var rng = SeededRNG(seed: 9)
        let p = PatternProblem.make(difficulty, using: &rng)
        #expect(p.lit.count == difficulty.patternLitCount)
        #expect(p.lit.allSatisfy { (0..<p.tileCount).contains($0) })
        #expect(p.tileCount == 9)
    }

    @Test func seededGenerationIsDeterministic() {
        var a = SeededRNG(seed: 123), b = SeededRNG(seed: 123)
        #expect(Puzzle.make(.math, .medium, using: &a) == Puzzle.make(.math, .medium, using: &b))
    }
}

@Suite("Phrase")
struct PhraseTests {
    @Test func matchingIgnoresCaseSpacingAndTrailingPunctuation() {
        let p = PhraseProblem(phrase: "today is my day")
        #expect(p.matches("Today is my day"))
        #expect(p.matches("  today   is my day. "))
        #expect(!p.matches("today is my"))
        #expect(!p.matches("today is my dya"))
    }
}

// MARK: - Session

@Suite("Puzzle session")
struct SessionTests {
    func session(_ kind: PuzzleKind, _ d: Difficulty = .medium, rounds: Int = 2, voiceOver: Bool = false) -> PuzzleSession {
        PuzzleSession(config: .init(kind: kind, difficulty: d, rounds: rounds), voiceOverRunning: voiceOver, rng: SeededRNG(seed: 5))
    }

    @Test func solvingAllRoundsFinishes() {
        var s = session(.math, rounds: 2)
        guard case .math(let p1) = s.puzzle else { Issue.record("expected math"); return }
        do { let r = s.submit(number: p1.answer); #expect(r == .roundComplete) }
        #expect(s.round == 2)
        guard case .math(let p2) = s.puzzle else { Issue.record("expected math"); return }
        do { let r = s.submit(number: p2.answer); #expect(r == .solved) }
        #expect(s.isSolved)
    }

    @Test func wrongAnswerKeepsPuzzle() {
        var s = session(.math)
        let before = s.puzzle
        guard case .math(let p) = before else { return }
        do { let r = s.submit(number: p.answer + 1); #expect(r == .wrong) }
        #expect(s.puzzle == before)
        #expect(s.misses == 1)
    }

    @Test func threeMissesEaseUpTheSameKind() {
        var s = session(.math, .hard)
        for _ in 0..<2 { _ = s.submit(number: -1) }
        do { let r = s.submit(number: -1); #expect(r == .easedUp) }
        #expect(s.difficulty == .medium)
        #expect(s.misses == 0)
        guard case .math = s.puzzle else { Issue.record("kind must stay the same"); return }
    }

    @Test func easeUpStopsAtEasy() {
        var s = session(.math, .easy)
        for _ in 0..<3 { _ = s.submit(number: -1) }
        #expect(s.difficulty == .easy)
    }

    @Test func sequenceTapsInOrder() {
        var s = session(.sequence, rounds: 1)
        guard case .sequence(let p) = s.puzzle else { return }
        let indexOf = { (n: Int) in p.numbers.firstIndex(of: n)! }
        #expect(s.tap(tile: indexOf(1)) == .progress)
        #expect(s.tap(tile: indexOf(3)) == .wrong)
        #expect(s.tapped.isEmpty, "a wrong tap resets the sequence")
        var last: StepResult = .progress
        for n in 1...p.numbers.count { last = s.tap(tile: indexOf(n)) }
        #expect(last == .solved)
    }

    @Test func patternTapsAnyOrderAndIgnoresRepeats() {
        var s = session(.pattern, rounds: 1)
        guard case .pattern(let p) = s.puzzle else { return }
        let lit = Array(p.lit).sorted().reversed()
        let first = lit.first!
        do { let r = s.tap(tile: first); #expect(r == .progress) }
        do { let r = s.tap(tile: first); #expect(r == .progress, "repeat tap is harmless") }
        let wrongTile = (0..<p.tileCount).first { !p.lit.contains($0) }!
        do { let r = s.tap(tile: wrongTile); #expect(r == .wrong) }
        var last: StepResult = .progress
        for t in lit { last = s.tap(tile: t) }
        #expect(last == .solved)
    }

    @Test func phraseSubmit() {
        var s = session(.phrase, rounds: 1)
        guard case .phrase(let p) = s.puzzle else { return }
        do { let r = s.submit(text: "nope"); #expect(r == .wrong) }
        #expect(s.submit(text: p.phrase.uppercased()) == .solved)
    }

    @Test func voiceOverNeverGetsPattern() {
        let s = session(.pattern, voiceOver: true)
        guard case .math = s.puzzle else { Issue.record("pattern must fall back to math under VoiceOver"); return }
        #expect(s.kind == .math)
    }

    @Test func roundsAreClamped() {
        #expect(PuzzleConfig(kind: .math, difficulty: .easy, rounds: 0).rounds == 1)
        #expect(PuzzleConfig(kind: .math, difficulty: .easy, rounds: 99).rounds == 5)
    }
}

// MARK: - Snooze

@Suite("Snooze policy")
struct SnoozeTests {
    @Test func finiteSnoozes() {
        var s = SnoozePolicy(limit: 3, minutes: 9)
        #expect(s.remaining == 3)
        let results = (0..<4).map { _ in s.snooze() }
        #expect(results == [true, true, true, false])
        #expect(!s.canSnooze)
        #expect(s.remaining == 0)
    }

    @Test func labelShowsRemaining() {
        var s = SnoozePolicy(limit: 3, minutes: 9)
        _ = s.snooze()
        #expect(s.buttonLabel == "Snooze · 9 min (2 left)")
    }
}

import SwiftUI
import Observation
import PuzzleKit

/// The alarm that is currently ringing.
struct AlarmInfo: Equatable {
    var time: Date
    var label: String
    var puzzle: PuzzleConfig
    var snoozeLimit = 3
    var snoozeMinutes = 9
    /// "Gentle wake": no big Volt blob, Volt digits on black.
    var gentle = false

    static let sample = AlarmInfo(
        time: .now,
        label: "gym",
        puzzle: PuzzleConfig(kind: .math, difficulty: .medium, rounds: 3)
    )
}

/// Drives ringing → puzzle → solved (or snoozed). Owns the sound and the idle volume rule.
@MainActor @Observable
final class RingingModel {
    enum Phase: Equatable { case ringing, puzzle, solved, snoozed }

    static let solvingVolume: Float = 0.4
    static let idleRestoreAfter: TimeInterval = 30

    let alarm: AlarmInfo
    private(set) var phase: Phase = .ringing
    private(set) var session: PuzzleSession
    private(set) var snooze: SnoozePolicy

    /// Result of the latest input; `feedbackTick` changes on every input so views can react to repeats.
    private(set) var lastResult: StepResult?
    private(set) var feedbackTick = 0

    /// 0…1 — how far we are towards restoring full volume because the user stopped interacting.
    private(set) var idleFraction: Double = 0

    @ObservationIgnored private let sound = AlarmSound()
    @ObservationIgnored private var lastInteraction = Date()
    @ObservationIgnored private var idleTask: Task<Void, Never>?

    init(alarm: AlarmInfo, voiceOverRunning: Bool? = nil) {
        self.alarm = alarm
        session = PuzzleSession(config: alarm.puzzle, voiceOverRunning: voiceOverRunning ?? UIAccessibility.isVoiceOverRunning)
        snooze = SnoozePolicy(limit: alarm.snoozeLimit, minutes: alarm.snoozeMinutes)
    }

    // MARK: Lifecycle

    func start() { sound.play(volume: 1) }

    func teardown() {
        idleTask?.cancel()
        sound.stop()
    }

    func beginPuzzle() {
        phase = .puzzle
        registerInteraction()
        idleTask?.cancel()
        idleTask = Task { [weak self] in
            while !Task.isCancelled {
                try? await Task.sleep(for: .milliseconds(250))
                self?.tickIdle()
            }
        }
    }

    func snoozeNow() {
        guard snooze.snooze() else { return }
        idleTask?.cancel()
        sound.stop()
        phase = .snoozed
    }

    // MARK: Puzzle input

    func submit(number: Int) { record(session.submit(number: number)) }
    func submit(text: String) { record(session.submit(text: text)) }
    func tap(tile: Int) { record(session.tap(tile: tile)) }

    /// Any touch on the puzzle counts as "actively solving".
    func registerInteraction() {
        lastInteraction = .now
        idleFraction = 0
        if phase == .puzzle { sound.setVolume(Self.solvingVolume) }
    }

    // MARK: Private

    private func record(_ result: StepResult) {
        registerInteraction()
        lastResult = result
        feedbackTick &+= 1
        if result == .solved {
            idleTask?.cancel()
            sound.stop()
            withAnimation(Motion.standard) { phase = .solved }
        }
    }

    private func tickIdle() {
        guard phase == .puzzle else { return }
        let elapsed = Date.now.timeIntervalSince(lastInteraction)
        idleFraction = min(1, elapsed / Self.idleRestoreAfter)
        if idleFraction >= 1 { sound.setVolume(1) }
    }
}

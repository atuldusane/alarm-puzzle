// AlarmKit (iOS 26+): real system alarms that ring through Silent mode and Focus, at alarm volume,
// with a full-screen alert on the Lock Screen.
//
// Everything lives in this one file on purpose: it is an Expo inline module, so it compiles into the
// app target. The stop / open intents must be in the app target for AlarmKit to find and run them.
//
// Puzzle enforcement: iOS 26.1+ always shows a system Stop control. Stopping an alarm that needs a
// puzzle re-arms a "nag" alarm 7 seconds later, and keeps doing so until the app reports it handled.

internal import ExpoModulesCore
import Foundation
import SwiftUI
#if canImport(AlarmKit)
import ActivityKit
import AlarmKit
import AppIntents
#endif

// MARK: - Persisted state (shared by the module and the intents; both run in the app process)

struct RingItem: Codable, Equatable {
  var alarmId: String
  /** When the ring started (ms). Same as `at` except for nags. */
  var fireAt: Double
  /** When this system alarm goes off (ms). */
  var at: Double
  var snoozesLeft: Int?
  var title: String
  var sound: String
  var requirePuzzle: Bool
  var nag: Bool = false

  var key: String { "\(alarmId)|\(Int64(at))|\(title)|\(sound)|\(requirePuzzle)|\(snoozesLeft ?? -1)" }
}

/** A ring that was stopped or opened from the system alert but not yet dealt with in the app. */
struct LiveRing: Codable {
  var alarmId: String
  var fireAt: Double
  var snoozesLeft: Int?
}

final class AlarmBook: @unchecked Sendable {
  static let shared = AlarmBook()

  private let defaults = UserDefaults.standard
  private let lock = NSLock()
  private let itemsKey = "uphype.alarmkit.items.v1" // [uuid: RingItem]
  private let liveKey = "uphype.alarmkit.live.v1" // [alarmId: LiveRing]
  private let stopsKey = "uphype.alarmkit.stops.v1" // [LiveRing], no-puzzle alarms stopped from the system alert

  private func read<T: Decodable>(_ key: String, _ fallback: T) -> T {
    guard let data = defaults.data(forKey: key), let v = try? JSONDecoder().decode(T.self, from: data) else { return fallback }
    return v
  }

  private func write<T: Encodable>(_ key: String, _ value: T) {
    if let data = try? JSONEncoder().encode(value) { defaults.set(data, forKey: key) }
  }

  func withItems<R>(_ body: (inout [String: RingItem]) -> R) -> R {
    lock.lock()
    defer { lock.unlock() }
    var items: [String: RingItem] = read(itemsKey, [:])
    let r = body(&items)
    write(itemsKey, items)
    return r
  }

  func withLive<R>(_ body: (inout [String: LiveRing]) -> R) -> R {
    lock.lock()
    defer { lock.unlock() }
    var live: [String: LiveRing] = read(liveKey, [:])
    let r = body(&live)
    write(liveKey, live)
    return r
  }

  func pushStop(_ ring: LiveRing) {
    lock.lock()
    defer { lock.unlock() }
    var stops: [LiveRing] = read(stopsKey, [])
    stops.append(ring)
    write(stopsKey, Array(stops.suffix(50)))
  }

  /** In memory: when each alarm's ring was last ended, so a nag armed concurrently can't outlive it. */
  private var endedAt: [String: Date] = [:]

  func markEnded(_ alarmId: String) {
    lock.lock()
    defer { lock.unlock() }
    endedAt[alarmId] = Date()
  }

  func endedSince(_ alarmId: String, _ date: Date) -> Bool {
    lock.lock()
    defer { lock.unlock() }
    return (endedAt[alarmId] ?? .distantPast) >= date
  }

  func drainStops() -> [LiveRing] {
    lock.lock()
    defer { lock.unlock() }
    let stops: [LiveRing] = read(stopsKey, [])
    defaults.removeObject(forKey: stopsKey)
    return stops
  }
}

#if canImport(AlarmKit)

// MARK: - AlarmKit engine

@available(iOS 26.0, *)
struct UpHypeAlarmMetadata: AlarmMetadata {}

@available(iOS 26.0, *)
enum AlarmEngine {
  /** Nag delay after the system Stop control. Short: the user is likely still in bed. */
  static let nagAfterStop: TimeInterval = 7
  /** Nag delay while the app's ringing screen is up; the screen keeps pushing it back. */
  static let nagWhileOpen: TimeInterval = 120

  private static let volt = Color(red: 0xD7 / 255, green: 0xFF / 255, blue: 0x3D / 255)

  static func schedule(_ id: UUID, _ item: RingItem) async throws {
    let button = AlarmButton(
      text: item.requirePuzzle ? "Solve" : "Open",
      textColor: .black,
      systemImageName: item.requirePuzzle ? "zzz" : "arrow.up.forward.app"
    )
    let title = LocalizedStringResource(stringLiteral: item.title)
    let alert: AlarmPresentation.Alert
    if #available(iOS 26.1, *) {
      alert = AlarmPresentation.Alert(title: title, secondaryButton: button, secondaryButtonBehavior: .custom)
    } else {
      let stop = AlarmButton(text: "Stop", textColor: .white, systemImageName: "stop.circle")
      alert = AlarmPresentation.Alert(title: title, stopButton: stop, secondaryButton: button, secondaryButtonBehavior: .custom)
    }
    let attributes = AlarmAttributes<UpHypeAlarmMetadata>(presentation: AlarmPresentation(alert: alert), tintColor: volt)
    let config = AlarmManager.AlarmConfiguration<UpHypeAlarmMetadata>(
      schedule: .fixed(Date(timeIntervalSince1970: item.at / 1000)),
      attributes: attributes,
      stopIntent: StopUpHypeAlarmIntent(alarmID: id.uuidString),
      secondaryIntent: OpenUpHypeAlarmIntent(alarmID: id.uuidString),
      sound: .named(item.sound)
    )
    _ = try await AlarmManager.shared.schedule(id: id, configuration: config)
  }

  static func alertingIds() -> Set<UUID> {
    let alarms = (try? AlarmManager.shared.alarms) ?? []
    return Set(alarms.filter { $0.state == .alerting }.map(\.id))
  }

  /** Replace the scheduled plan with `desired`, touching only what changed. Nags and ringing alarms are left alone. */
  static func replacePlan(_ desired: [RingItem]) async throws -> Int {
    let alerting = alertingIds()
    let existing = AlarmBook.shared.withItems { $0 }
    let systemIds = Set(((try? AlarmManager.shared.alarms) ?? []).map(\.id))

    var keep = Set<String>()
    var toCancel: [UUID] = []
    for (uuid, item) in existing where !item.nag {
      guard let id = UUID(uuidString: uuid) else { continue }
      if alerting.contains(id) { continue }
      if desired.contains(where: { $0.key == item.key }) && systemIds.contains(id) {
        keep.insert(item.key)
      } else {
        toCancel.append(id)
      }
    }
    for id in toCancel { try? AlarmManager.shared.cancel(id: id) }
    AlarmBook.shared.withItems { items in
      for id in toCancel { items.removeValue(forKey: id.uuidString) }
      // Forget items whose system alarm is gone (fired and stopped, or cancelled elsewhere), except nags in flight.
      items = items.filter { systemIds.contains(UUID(uuidString: $0.key) ?? UUID()) || $0.value.nag }
    }

    var scheduled = 0
    for item in desired where !keep.contains(item.key) {
      let id = UUID()
      do {
        try await schedule(id, item)
      } catch AlarmManager.AlarmError.maximumLimitReached {
        break // plan is sorted soonest-first, so the near alarms made it
      }
      AlarmBook.shared.withItems { $0[id.uuidString] = item }
      scheduled += 1
    }
    return scheduled
  }

  /** (Re)arm the single nag alarm for `ring` to go off `after` seconds from now. */
  static func armNag(_ ring: LiveRing, after: TimeInterval) async {
    let started = Date()
    cancelNag(ring.alarmId)
    let template = AlarmBook.shared.withItems { items in
      items.values.first { $0.alarmId == ring.alarmId && $0.fireAt == ring.fireAt }
        ?? items.values.first { $0.alarmId == ring.alarmId }
    }
    var nag = template ?? RingItem(alarmId: ring.alarmId, fireAt: ring.fireAt, at: 0, snoozesLeft: ring.snoozesLeft, title: "Alarm", sound: "tone_classic.wav", requirePuzzle: true)
    nag.fireAt = ring.fireAt
    nag.snoozesLeft = ring.snoozesLeft
    nag.at = (Date().timeIntervalSince1970 + after) * 1000
    nag.nag = true
    let id = UUID()
    guard (try? await schedule(id, nag)) != nil else { return }
    if AlarmBook.shared.endedSince(ring.alarmId, started) {
      try? AlarmManager.shared.cancel(id: id) // solved while we were scheduling
      return
    }
    // Concurrent arms (Stop intent + ringing screen) can each cancel before the other schedules, leaving
    // two nags. Last one in wins: drop every other nag for this alarm.
    let stale = AlarmBook.shared.withItems { items -> [String] in
      items[id.uuidString] = nag
      let others = items.filter { $0.value.nag && $0.value.alarmId == ring.alarmId && $0.key != id.uuidString }.map(\.key)
      for key in others { items.removeValue(forKey: key) }
      return others
    }
    for staleId in stale.compactMap(UUID.init(uuidString:)) {
      try? AlarmManager.shared.cancel(id: staleId)
    }
  }

  static func cancelNag(_ alarmId: String) {
    let ids = AlarmBook.shared.withItems { items -> [String] in
      let ids = items.filter { $0.value.nag && $0.value.alarmId == alarmId }.map(\.key)
      for id in ids { items.removeValue(forKey: id) }
      return ids
    }
    for id in ids.compactMap(UUID.init(uuidString:)) {
      try? AlarmManager.shared.stop(id: id)
      try? AlarmManager.shared.cancel(id: id)
    }
  }

  /** Silence any system alert for `alarmId` (the app is ringing it itself now). */
  static func stopAlerting(_ alarmId: String) {
    let alerting = alertingIds()
    let items = AlarmBook.shared.withItems { $0 }
    for (uuid, item) in items where item.alarmId == alarmId {
      if let id = UUID(uuidString: uuid), alerting.contains(id) { try? AlarmManager.shared.stop(id: id) }
    }
  }

  /** The ring that should be on screen: one the user stopped/opened from the system alert, or one alerting right now. */
  static func liveRing() -> LiveRing? {
    if let r = AlarmBook.shared.withLive({ $0.values.max { $0.fireAt < $1.fireAt } }) { return r }
    let alerting = alertingIds()
    let items = AlarmBook.shared.withItems { $0 }
    return items
      .filter { alerting.contains(UUID(uuidString: $0.key) ?? UUID()) }
      .map { LiveRing(alarmId: $0.value.alarmId, fireAt: $0.value.fireAt, snoozesLeft: $0.value.snoozesLeft) }
      .max { $0.fireAt < $1.fireAt }
  }

  /** Called by both intents when the user acts on the system alert. */
  static func handleAlertAction(alarmID: String, openingApp: Bool) async {
    guard let id = UUID(uuidString: alarmID) else { return }
    try? AlarmManager.shared.stop(id: id)
    guard let item = AlarmBook.shared.withItems({ $0[alarmID] }) else { return }
    let ring = LiveRing(alarmId: item.alarmId, fireAt: item.fireAt, snoozesLeft: item.snoozesLeft)
    // Every alarm, puzzle or not, is only over once it's handled on the app's ringing screen
    // (solve / stop, snooze, or snooze until). The system Stop just quiets it for a moment: the nag
    // rings it again until the app opens.
    AlarmBook.shared.withLive { $0[item.alarmId] = ring }
    await armNag(ring, after: openingApp ? nagWhileOpen : nagAfterStop)
  }
}

// MARK: - Intents (run by the system from the alarm alert)

@available(iOS 26.0, *)
struct StopUpHypeAlarmIntent: LiveActivityIntent {
  static let title: LocalizedStringResource = "Stop Alarm"
  static let isDiscoverable = false
  // Runs in the background first (so the nag is always armed, even if the phone stays locked),
  // then asks to bring the app forward: after unlocking, the ringing screen is waiting.
  static let supportedModes: IntentModes = [.background, .foreground(.dynamic)]

  @Parameter(title: "Alarm ID") var alarmID: String

  init() {}
  init(alarmID: String) { self.alarmID = alarmID }

  func perform() async throws -> some IntentResult {
    await AlarmEngine.handleAlertAction(alarmID: alarmID, openingApp: false)
    try? await continueInForeground(alwaysConfirm: false)
    return .result()
  }
}

@available(iOS 26.0, *)
struct OpenUpHypeAlarmIntent: LiveActivityIntent {
  static let title: LocalizedStringResource = "Open Alarm"
  static let isDiscoverable = false
  static let supportedModes: IntentModes = .foreground(.immediate)

  @Parameter(title: "Alarm ID") var alarmID: String

  init() {}
  init(alarmID: String) { self.alarmID = alarmID }

  func perform() async throws -> some IntentResult {
    await AlarmEngine.handleAlertAction(alarmID: alarmID, openingApp: true)
    return .result()
  }
}

#endif

// MARK: - Expo module

struct PlanItemRecord: Record {
  @Field var alarmId: String = ""
  @Field var fireAt: Double = 0
  @Field var at: Double = 0
  @Field var snoozesLeft: Int? = nil
  @Field var title: String = "Alarm"
  @Field var sound: String = "tone_classic.wav"
  @Field var requirePuzzle: Bool = true
}

private func ringDict(_ r: LiveRing) -> [String: Any] {
  var d: [String: Any] = ["alarmId": r.alarmId, "fireAt": r.fireAt]
  if let left = r.snoozesLeft { d["snoozesLeft"] = left }
  return d
}

class UpHypeAlarmKit: Module {
  func definition() -> ModuleDefinition {
    Name("UpHypeAlarmKit")

    Function("isSupported") { () -> Bool in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) { return true }
      #endif
      return false
    }

    Function("authorizationStatus") { () -> String in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        switch AlarmManager.shared.authorizationState {
        case .authorized: return "granted"
        case .denied: return "denied"
        default: return "undetermined"
        }
      }
      #endif
      return "denied"
    }

    AsyncFunction("requestAuthorization") { () async -> String in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        let state = (try? await AlarmManager.shared.requestAuthorization()) ?? AlarmManager.shared.authorizationState
        return state == .authorized ? "granted" : state == .denied ? "denied" : "undetermined"
      }
      #endif
      return "denied"
    }

    AsyncFunction("replacePlan") { (records: [PlanItemRecord]) async throws -> Int in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        let items = records.map {
          RingItem(alarmId: $0.alarmId, fireAt: $0.fireAt, at: $0.at, snoozesLeft: $0.snoozesLeft, title: $0.title, sound: $0.sound, requirePuzzle: $0.requirePuzzle)
        }
        return try await AlarmEngine.replacePlan(items)
      }
      #endif
      return 0
    }

    Function("liveRing") { () -> [String: Any]? in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) { return AlarmEngine.liveRing().map(ringDict) }
      #endif
      return nil
    }

    /** The app's ringing screen is up: silence the system alert and keep a nag armed in case the app is killed. */
    AsyncFunction("beginRing") { (alarmId: String, fireAt: Double, snoozesLeft: Int?) async in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        AlarmEngine.stopAlerting(alarmId)
        await AlarmEngine.armNag(LiveRing(alarmId: alarmId, fireAt: fireAt, snoozesLeft: snoozesLeft), after: AlarmEngine.nagWhileOpen)
      }
      #endif
    }

    /** Solved, snoozed, or the alarm is gone: drop the nag and the live record. */
    AsyncFunction("endRing") { (alarmId: String) in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        AlarmBook.shared.markEnded(alarmId)
        AlarmEngine.cancelNag(alarmId)
        AlarmEngine.stopAlerting(alarmId)
        _ = AlarmBook.shared.withLive { $0.removeValue(forKey: alarmId) }
      }
      #endif
    }

    Function("drainStops") { () -> [[String: Any]] in
      AlarmBook.shared.drainStops().map(ringDict)
    }
  }
}

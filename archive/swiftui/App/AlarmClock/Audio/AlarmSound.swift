import AVFoundation
#if canImport(CoreAudio)
import CoreAudio
#endif

/// Synthesised two-tone alarm chime with smooth volume changes.
/// Placeholder until real sound assets ship; the volume behaviour is what the spec requires:
/// full volume while ringing, 40% while the user actively solves, back to full after 30s idle.
final class AlarmSound {
    private let engine = AVAudioEngine()
    private var source: AVAudioSourceNode?
    private var rampTask: Task<Void, Never>?

    private final class ToneState { var phase = 0.0; var time = 0.0 }

    init() {
        let sampleRate = 44_100.0
        let state = ToneState()
        let format = AVAudioFormat(standardFormatWithSampleRate: sampleRate, channels: 1)!

        // "ding-dong … ding-dong" with soft attack/release so it's urgent without being harsh.
        let node = AVAudioSourceNode { _, _, frameCount, audioBufferList -> OSStatus in
            let buffers = UnsafeMutableAudioBufferListPointer(audioBufferList)
            for frame in 0..<Int(frameCount) {
                let t = state.time.truncatingRemainder(dividingBy: 1.2)
                var amp = 0.0, freq = 880.0
                if t < 0.18 {
                    amp = Self.envelope(t, length: 0.18)
                } else if t >= 0.26 && t < 0.44 {
                    amp = Self.envelope(t - 0.26, length: 0.18); freq = 1318.5
                }
                state.phase += 2 * .pi * freq / sampleRate
                if state.phase > 2 * .pi { state.phase -= 2 * .pi }
                // Add a soft octave partial for a rounder, "bell" tone.
                let sample = (sin(state.phase) * 0.8 + sin(state.phase * 2) * 0.2) * amp * 0.6
                state.time += 1 / sampleRate
                for buffer in buffers {
                    buffer.mData?.assumingMemoryBound(to: Float.self)[frame] = Float(sample)
                }
            }
            return noErr
        }
        engine.attach(node)
        engine.connect(node, to: engine.mainMixerNode, format: format)
        source = node
    }

    private static func envelope(_ t: Double, length: Double) -> Double {
        let attack = 0.012, release = 0.08
        if t < attack { return t / attack }
        if t > length - release { return max(0, (length - t) / release) }
        return 1
    }

    func play(volume: Float = 1) {
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default)
        try? AVAudioSession.sharedInstance().setActive(true)
        engine.mainMixerNode.outputVolume = volume
        if !engine.isRunning { try? engine.start() }
    }

    /// Smoothly ramps to `target` over `duration` seconds.
    func setVolume(_ target: Float, duration: Double = 0.6) {
        rampTask?.cancel()
        let mixer = engine.mainMixerNode
        let start = mixer.outputVolume
        guard abs(start - target) > 0.01 else { return }
        rampTask = Task { @MainActor in
            let steps = 20
            for i in 1...steps {
                if Task.isCancelled { return }
                mixer.outputVolume = start + (target - start) * Float(i) / Float(steps)
                try? await Task.sleep(for: .seconds(duration / Double(steps)))
            }
        }
    }

    func stop() {
        rampTask?.cancel()
        engine.stop()
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }
}

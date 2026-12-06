import SwiftUI

// MARK: - Volt blob (ringing screen)

/// Organic rounded blob. `phase` wobbles the outline; animatable.
struct Blob: Shape {
    var phase: Double

    var animatableData: Double {
        get { phase }
        set { phase = newValue }
    }

    func path(in rect: CGRect) -> Path {
        let c = CGPoint(x: rect.midX, y: rect.midY)
        let base = min(rect.width, rect.height) / 2 * 0.88
        let samples = 120
        var path = Path()
        for i in 0...samples {
            let a = Double(i) / Double(samples) * 2 * .pi
            let r = base * (1
                + 0.055 * sin(3 * a + phase)
                + 0.035 * sin(5 * a - phase * 0.7)
                + 0.02 * cos(2 * a + phase * 1.3))
            let p = CGPoint(x: c.x + r * cos(a) * rect.width / min(rect.width, rect.height),
                            y: c.y + r * sin(a))
            i == 0 ? path.move(to: p) : path.addLine(to: p)
        }
        path.closeSubpath()
        return path
    }
}

/// Pulsing, slowly morphing Volt blob. Static under Reduce Motion.
struct VoltBlob: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        TimelineView(.animation(minimumInterval: 1 / 30, paused: reduceMotion)) { context in
            let t = reduceMotion ? 0 : context.date.timeIntervalSinceReferenceDate
            Blob(phase: t * 0.8)
                .fill(Color.ds.volt)
                .scaleEffect(1 + 0.04 * sin(t * 2 * .pi / 1.8))
        }
        .accessibilityHidden(true)
    }
}

// MARK: - Snooz the mascot

/// Sleepy crescent-moon mascot. Used only in onboarding, empty states and Good Morning.
struct Snooz: View {
    enum Mood { case sleepy, awake }
    var mood: Mood = .sleepy
    var size: CGFloat = 120

    private var crescent: some Shape {
        Circle().subtracting(
            Circle()
                .scale(0.78)
                .offset(x: size * 0.42, y: -size * 0.12)
        )
    }

    var body: some View {
        ZStack {
            crescent
                .fill(Color.ds.volt)
                .overlay(crescent.stroke(Color.ds.ink, lineWidth: max(2, size * 0.02)))

            // Blush
            Circle().fill(Color.ds.popBubble).frame(width: size * 0.09)
                .position(x: size * 0.15, y: size * 0.63)

            // Eyes
            eye.position(x: size * 0.21, y: size * 0.50)
            eye.position(x: size * 0.38, y: size * 0.55)

            // Mouth
            Path { p in
                p.addArc(center: CGPoint(x: size * 0.29, y: size * 0.63),
                         radius: size * (mood == .awake ? 0.055 : 0.035),
                         startAngle: .degrees(20), endAngle: .degrees(160), clockwise: false)
            }
            .stroke(Color.ds.ink, style: StrokeStyle(lineWidth: size * 0.03, lineCap: .round))

            if mood == .sleepy {
                Text("z")
                    .font(.system(size: max(15, size * 0.16), weight: .bold, design: .rounded))
                    .foregroundStyle(Color.ds.popLilac)
                    .position(x: size * 0.62, y: size * 0.12)
                Text("z")
                    .font(.system(size: max(15, size * 0.12), weight: .bold, design: .rounded))
                    .foregroundStyle(Color.ds.popLilac)
                    .position(x: size * 0.76, y: size * 0.0)
            }
        }
        .frame(width: size, height: size)
        .accessibilityHidden(true)
    }

    @ViewBuilder private var eye: some View {
        switch mood {
        case .sleepy:
            Path { p in
                p.addArc(center: .zero, radius: size * 0.04,
                         startAngle: .degrees(10), endAngle: .degrees(170), clockwise: false)
            }
            .stroke(Color.ds.ink, style: StrokeStyle(lineWidth: size * 0.03, lineCap: .round))
            .frame(width: size * 0.1, height: size * 0.1)
            .offset(x: size * 0.05, y: size * 0.03)
        case .awake:
            Circle().fill(Color.ds.ink).frame(width: size * 0.075)
                .overlay(alignment: .topTrailing) {
                    Circle().fill(.white).frame(width: size * 0.025).offset(x: -size * 0.01, y: size * 0.01)
                }
        }
    }
}

// MARK: - Sticker confetti

struct ConfettiBurst: View {
    private struct Piece: Identifiable {
        let id: Int
        let shape: AnyShape
        let color: Color
        let size: CGFloat
        let vector: CGSize
        let spin: Angle
    }

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var burst = false
    @State private var fade = false

    private let pieces: [Piece] = {
        let colors = [Color.ds.volt, .ds.popLilac, .ds.popCoral, .ds.popSky, .ds.popBubble, .ds.popMint]
        let shapes = [AnyShape(Circle()), AnyShape(RoundedRectangle(cornerRadius: 4, style: .continuous)),
                      AnyShape(Capsule()), AnyShape(StarShape())]
        return (0..<10).map { i in
            let angle = Double(i) / 10 * 2 * .pi + .random(in: -0.25...0.25)
            let distance = CGFloat.random(in: 120...190)
            return Piece(id: i,
                         shape: shapes[i % shapes.count],
                         color: colors[i % colors.count],
                         size: .random(in: 16...26),
                         vector: CGSize(width: CGFloat(cos(angle)) * distance, height: CGFloat(sin(angle)) * distance),
                         spin: .degrees(.random(in: -200...200)))
        }
    }()

    var body: some View {
        ZStack {
            if !reduceMotion {
                ForEach(pieces) { p in
                    p.shape
                        .fill(p.color)
                        .frame(width: p.size, height: p.size)
                        .rotationEffect(burst ? p.spin : .zero)
                        .offset(burst ? p.vector : .zero)
                        .scaleEffect(burst ? 1 : 0.2)
                        .opacity(fade ? 0 : 1)
                }
            }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
        .onAppear {
            guard !reduceMotion else { return }
            withAnimation(.spring(response: 0.7, dampingFraction: 0.72)) { burst = true }
            withAnimation(.easeIn(duration: 0.3).delay(0.6)) { fade = true }
        }
    }
}

struct StarShape: Shape {
    func path(in rect: CGRect) -> Path {
        let c = CGPoint(x: rect.midX, y: rect.midY)
        let outer = min(rect.width, rect.height) / 2, inner = outer * 0.48
        var p = Path()
        for i in 0..<10 {
            let r = i.isMultiple(of: 2) ? outer : inner
            let a = CGFloat(i) * .pi / 5 - .pi / 2
            let pt = CGPoint(x: c.x + r * cos(a), y: c.y + r * sin(a))
            i == 0 ? p.move(to: pt) : p.addLine(to: pt)
        }
        p.closeSubpath()
        return p
    }
}

// MARK: - Shake (wrong answer)

struct Shake: GeometryEffect {
    var travel: CGFloat = 6
    var shakes: CGFloat = 3
    var animatableData: CGFloat

    func effectValue(size: CGSize) -> ProjectionTransform {
        ProjectionTransform(CGAffineTransform(translationX: travel * sin(animatableData * .pi * 2 * shakes), y: 0))
    }
}

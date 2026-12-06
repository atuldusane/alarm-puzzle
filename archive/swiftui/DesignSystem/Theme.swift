//  Theme.swift — Design System v2 "Gen Z Premium"
//  Source of truth: design-system/alarm-clock/MASTER.md — keep in sync.
//
//  Font setup: add BricolageGrotesque[opsz,wdth,wght].ttf (Google Fonts, SIL OFL) to the app target
//  and list it under `UIAppFonts` in Info.plist. If the font is missing, display text falls back to
//  SF Pro Rounded Heavy automatically.

import SwiftUI
import UIKit

// MARK: - Color

private extension UIColor {
    convenience init(hex: UInt32) {
        self.init(red: CGFloat((hex >> 16) & 0xFF) / 255,
                  green: CGFloat((hex >> 8) & 0xFF) / 255,
                  blue: CGFloat(hex & 0xFF) / 255,
                  alpha: 1)
    }
}

private func adaptive(light: UInt32, dark: UInt32) -> Color {
    Color(UIColor { $0.userInterfaceStyle == .dark ? UIColor(hex: dark) : UIColor(hex: light) })
}

private func fixed(_ hex: UInt32) -> Color { Color(UIColor(hex: hex)) }

extension Color {
    enum ds {
        // Surfaces
        static let bg            = adaptive(light: 0xFBF7EE, dark: 0x0B0B0C)
        static let surface       = adaptive(light: 0xFFFFFF, dark: 0x1A1A1E)
        static let surfaceRaised = adaptive(light: 0xF1ECE0, dark: 0x26262B)
        static let separator     = adaptive(light: 0xE2DCCD, dark: 0x34343A)
        static let ink           = fixed(0x0B0B0C)            // outlines, text on pop/volt fills

        // Text
        static let textPrimary   = adaptive(light: 0x0B0B0C, dark: 0xF7F5F0)
        static let textSecondary = adaptive(light: 0x55524B, dark: 0xB4B1AA)
        static let textTertiary  = adaptive(light: 0x6B675F, dark: 0x97938C)

        // Accent — Volt. Fill colour in both modes; never text on light backgrounds.
        static let volt          = fixed(0xD7FF3D)
        static let voltPressed   = fixed(0xC2EB24)
        static let onVolt        = fixed(0x0B0B0C)
        /// Use when Volt must appear as text or a stroke (it adapts to stay readable in light mode).
        static let voltText      = adaptive(light: 0x3F5A00, dark: 0xD7FF3D)

        // Semantic
        static let success       = adaptive(light: 0x1F6E46, dark: 0x7FE3B5)
        static let danger        = adaptive(light: 0xC4361F, dark: 0xFF6B57)
        static let onDanger      = adaptive(light: 0xFFFFFF, dark: 0x0B0B0C)

        // Pop palette — tile/illustration fills, always with `ink` text
        static let popLilac      = fixed(0xB8A4FF)   // Math
        static let popCoral      = fixed(0xFF8A66)   // Pattern memory
        static let popSky        = fixed(0x7CCBFF)   // Sequence tap
        static let popBubble     = fixed(0xFF9ED6)   // Type the phrase
        static let popMint       = fixed(0x7FE3B5)   // Shake / steps
        static let popSun        = fixed(0xFFD25E)   // QR scan

        // Charts (fixed order)
        static let chart: [Color] = [
            adaptive(light: 0x3F5A00, dark: 0xD7FF3D),
            adaptive(light: 0x5B3FD9, dark: 0xB8A4FF),
            adaptive(light: 0xB44A2A, dark: 0xFF8A66),
            adaptive(light: 0x1F6FA8, dark: 0x7CCBFF),
            adaptive(light: 0x1F6E46, dark: 0x7FE3B5),
        ]
    }
}

// MARK: - Typography (Dynamic Type aware)

private let bricolage = "Bricolage Grotesque"
private let hasBricolage = UIFont.familyNames.contains(bricolage)

private func displayFont(_ size: CGFloat, _ weight: Font.Weight, relativeTo style: Font.TextStyle) -> Font {
    hasBricolage
        ? Font.custom(bricolage, size: size, relativeTo: style).weight(weight)
        : Font.system(style, design: .rounded, weight: .heavy)
}

extension Font {
    enum ds {
        // Display — Bricolage Grotesque, never below 22pt
        static let display   = displayFont(36, .heavy, relativeTo: .largeTitle)
        static let title     = displayFont(24, .bold,  relativeTo: .title2)
        static let tileLabel = displayFont(22, .bold,  relativeTo: .title3)

        // UI & body — SF Pro
        static let headline    = Font.system(.headline, weight: .semibold)
        static let button      = Font.system(.headline, weight: .bold)
        static let body        = Font.system(.body)
        static let subheadline = Font.system(.subheadline, weight: .medium)
        static let footnote    = Font.system(.footnote, weight: .semibold)   // smallest allowed
    }
}

/// Big numerals: SF Pro Rounded, monospaced digits, scaled with Dynamic Type.
/// Use `.dsTime(104, .bold)` (ringing), `.dsTime(72, .bold)` (hero), `.dsTime(40, .semibold)` (card).
struct DSTimeFont: ViewModifier {
    @ScaledMetric private var size: CGFloat
    let weight: Font.Weight
    init(_ base: CGFloat, weight: Font.Weight) {
        _size = ScaledMetric(wrappedValue: base, relativeTo: .largeTitle)
        self.weight = weight
    }
    func body(content: Content) -> some View {
        content.font(.system(size: size, weight: weight, design: .rounded).monospacedDigit())
    }
}

extension View {
    func dsTime(_ base: CGFloat, _ weight: Font.Weight = .bold) -> some View {
        modifier(DSTimeFont(base, weight: weight))
    }
}

// MARK: - Spacing, Radius, Size

enum Space {
    static let xxs: CGFloat = 4,  xs: CGFloat = 8,  sm: CGFloat = 12, md: CGFloat = 16
    static let lg: CGFloat = 20,  xl: CGFloat = 24, xxl: CGFloat = 32, xxxl: CGFloat = 48
    static let huge: CGFloat = 64
}

enum Radius {
    static let sm: CGFloat = 12, md: CGFloat = 20, lg: CGFloat = 28, xl: CGFloat = 36
}

enum Size {
    static let minTap: CGFloat = 44
    static let chip: CGFloat = 36
    static let button: CGFloat = 60
    static let fab: CGFloat = 64
    static let puzzleKey: CGFloat = 72
    static let puzzleTile: CGFloat = 88
    static let pickerTile: CGFloat = 150
    static let outline: CGFloat = 2      // light mode / marketing only
    static let hardShadow: CGFloat = 4   // offset y, no blur
}

// MARK: - Motion

enum Motion {
    static let snappy   = Animation.spring(response: 0.22, dampingFraction: 0.80)
    static let bouncy   = Animation.spring(response: 0.35, dampingFraction: 0.62)
    static let standard = Animation.spring(response: 0.45, dampingFraction: 0.85)
    static let pulse    = Animation.easeInOut(duration: 0.9).repeatForever(autoreverses: true)
}

// MARK: - Pop-block chrome (outline + hard shadow, light mode only)

struct PopBlock<S: InsettableShape>: ViewModifier {
    @Environment(\.colorScheme) private var scheme
    let shape: S
    var pressed = false
    func body(content: Content) -> some View {
        let light = scheme == .light
        content
            .overlay(shape.strokeBorder(Color.ds.ink, lineWidth: light ? Size.outline : 0))
            .background(shape.fill(Color.ds.ink)
                .offset(y: light && !pressed ? Size.hardShadow : 0)
                .opacity(light ? 1 : 0))
            .offset(y: light && pressed ? Size.hardShadow / 2 : 0)
    }
}

// MARK: - Buttons

struct DSPrimaryButtonStyle: ButtonStyle {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(Font.ds.button)
            .foregroundStyle(Color.ds.onVolt)
            .frame(maxWidth: .infinity, minHeight: Size.button)
            .background(configuration.isPressed ? Color.ds.voltPressed : Color.ds.volt, in: Capsule())
            .modifier(PopBlock(shape: Capsule(), pressed: configuration.isPressed))
            .scaleEffect(configuration.isPressed && !reduceMotion ? 0.95 : 1)
            .opacity(isEnabled ? 1 : 0.4)
            .animation(reduceMotion ? nil : Motion.bouncy, value: configuration.isPressed)
            .sensoryFeedback(.impact(weight: .medium), trigger: configuration.isPressed) { _, new in new }
    }
}

struct DSSecondaryButtonStyle: ButtonStyle {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(Font.ds.button)
            .foregroundStyle(Color.ds.textPrimary)
            .frame(maxWidth: .infinity, minHeight: Size.button)
            .background(Color.ds.surfaceRaised, in: Capsule())
            .scaleEffect(configuration.isPressed && !reduceMotion ? 0.95 : 1)
            .opacity(isEnabled ? 1 : 0.4)
            .animation(reduceMotion ? nil : Motion.bouncy, value: configuration.isPressed)
    }
}

/// Pop-colour capsule, puzzle context only (e.g. "Preview puzzle").
struct DSPopButtonStyle: ButtonStyle {
    let fill: Color
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(Font.ds.button)
            .foregroundStyle(Color.ds.ink)
            .frame(maxWidth: .infinity, minHeight: Size.button)
            .background(fill, in: Capsule())
            .modifier(PopBlock(shape: Capsule(), pressed: configuration.isPressed))
            .scaleEffect(configuration.isPressed && !reduceMotion ? 0.95 : 1)
            .animation(reduceMotion ? nil : Motion.bouncy, value: configuration.isPressed)
    }
}

extension ButtonStyle where Self == DSPrimaryButtonStyle   { static var dsPrimary: Self { .init() } }
extension ButtonStyle where Self == DSSecondaryButtonStyle { static var dsSecondary: Self { .init() } }
extension ButtonStyle where Self == DSPopButtonStyle {
    static func dsPop(_ fill: Color) -> Self { .init(fill: fill) }
}

// MARK: - Cards & tiles

extension View {
    /// Alarm card / content card: surface fill, radius 28, padding 20. Outline + hard shadow in light mode.
    func dsCard() -> some View {
        let shape = RoundedRectangle(cornerRadius: Radius.lg, style: .continuous)
        return self
            .padding(Space.lg)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.ds.surface, in: shape)
            .modifier(PopBlock(shape: shape))
    }

    /// Puzzle tile: solid pop-colour fill with ink content.
    func dsPopTile(_ fill: Color, selected: Bool = false) -> some View {
        let shape = RoundedRectangle(cornerRadius: Radius.lg, style: .continuous)
        return self
            .foregroundStyle(Color.ds.ink)
            .padding(Space.md)
            .frame(maxWidth: .infinity, minHeight: Size.pickerTile, alignment: .topLeading)
            .background(fill, in: shape)
            .modifier(PopBlock(shape: shape))
            .padding(selected ? 6 : 0)
            .overlay(
                RoundedRectangle(cornerRadius: Radius.lg + 6, style: .continuous)
                    .strokeBorder(Color.ds.voltText, lineWidth: selected ? 3 : 0)
            )
            .overlay(alignment: .topTrailing) {
                if selected {
                    Image(systemName: "checkmark.circle.fill")
                        .font(.title2.weight(.bold))
                        .symbolRenderingMode(.palette)
                        .foregroundStyle(Color.ds.ink, Color.ds.volt)
                        .padding(Space.sm)
                        .accessibilityHidden(true)
                }
            }
            .accessibilityAddTraits(selected ? .isSelected : [])
    }
}

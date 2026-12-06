//  Theme.swift
//  Design tokens for the Alarm Clock app.
//  Source of truth: design-system/alarm-clock/MASTER.md — keep in sync.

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

extension Color {
    enum ds {
        // Surfaces
        static let bg            = adaptive(light: 0xF6F4EF, dark: 0x0A0A0D)
        static let surface       = adaptive(light: 0xFFFFFF, dark: 0x16161B)
        static let surfaceRaised = adaptive(light: 0xEFECE5, dark: 0x202027)
        static let separator     = adaptive(light: 0xDCD7CC, dark: 0x34343D)
        // Text
        static let textPrimary   = adaptive(light: 0x17161B, dark: 0xF4F1EA)
        static let textSecondary = adaptive(light: 0x5C5850, dark: 0xADA9A1)
        static let textTertiary  = adaptive(light: 0x66625A, dark: 0x918D85)
        // Accent
        static let accent        = adaptive(light: 0x7C5A1E, dark: 0xDDBF8A)
        static let accentPressed = adaptive(light: 0x664A17, dark: 0xC7A66F)
        static let onAccent      = adaptive(light: 0xFFFFFF, dark: 0x1B1509)
        // Semantic
        static let success       = adaptive(light: 0x2A6E48, dark: 0x86CFA6)
        static let warning       = adaptive(light: 0x765A0A, dark: 0xEBC867)
        static let danger        = adaptive(light: 0xC2362A, dark: 0xFF7A6B)
        static let onDanger      = adaptive(light: 0xFFFFFF, dark: 0x1B0A08)
        // Charts (fixed order)
        static let chart: [Color] = [
            adaptive(light: 0x7C5A1E, dark: 0xDDBF8A),
            adaptive(light: 0x2F5FA8, dark: 0x8FB3E8),
            adaptive(light: 0x2A6E48, dark: 0x86CFA6),
            adaptive(light: 0xA8436A, dark: 0xE59AB4),
            adaptive(light: 0x6A52B8, dark: 0xB6A3EA),
        ]
    }
}

// MARK: - Typography (all Dynamic Type aware)

extension Font {
    enum ds {
        static let heroTime    = Font.system(size: 76, weight: .light, design: .rounded).monospacedDigit()
        static let ringingTime = Font.system(size: 96, weight: .light, design: .rounded).monospacedDigit()
        static let cardTime    = Font.system(size: 44, weight: .light, design: .rounded).monospacedDigit()
        static let puzzle      = Font.system(size: 48, weight: .medium, design: .rounded).monospacedDigit()
        static let display     = Font.system(.largeTitle, design: .serif, weight: .medium)  // New York
        static let section     = Font.system(.title2, design: .serif, weight: .medium)      // New York
        static let headline    = Font.system(.headline)
        static let body        = Font.system(.body)
        static let callout     = Font.system(.callout)
        static let subheadline = Font.system(.subheadline)
        static let footnote    = Font.system(.footnote, weight: .medium)  // smallest allowed size
    }
}

/// Large numeric fonts must scale with Dynamic Type. Use `.dsScaledTime(76)` instead of a fixed size.
struct ScaledTimeFont: ViewModifier {
    @ScaledMetric(relativeTo: .largeTitle) private var size: CGFloat
    let weight: Font.Weight
    init(_ base: CGFloat, weight: Font.Weight = .light) {
        _size = ScaledMetric(wrappedValue: base, relativeTo: .largeTitle)
        self.weight = weight
    }
    func body(content: Content) -> some View {
        content.font(.system(size: size, weight: weight, design: .rounded).monospacedDigit())
    }
}

extension View {
    func dsScaledTime(_ base: CGFloat, weight: Font.Weight = .light) -> some View {
        modifier(ScaledTimeFont(base, weight: weight))
    }
}

// MARK: - Spacing & Radius

enum Space {
    static let xxs: CGFloat = 4,  xs: CGFloat = 8,  sm: CGFloat = 12, md: CGFloat = 16
    static let lg: CGFloat = 20,  xl: CGFloat = 24, xxl: CGFloat = 32, xxxl: CGFloat = 48
    static let huge: CGFloat = 64
}

enum Radius {
    static let sm: CGFloat = 10, md: CGFloat = 16, lg: CGFloat = 22, xl: CGFloat = 32
}

enum Size {
    static let minTap: CGFloat = 44
    static let button: CGFloat = 56
    static let puzzleKey: CGFloat = 72
    static let puzzleTile: CGFloat = 88
}

// MARK: - Motion

enum Motion {
    static let quick    = Animation.spring(response: 0.25, dampingFraction: 0.85)
    static let standard = Animation.spring(response: 0.40, dampingFraction: 0.85)
    static let gentle   = Animation.easeInOut(duration: 0.6)
}

// MARK: - Buttons

struct DSPrimaryButtonStyle: ButtonStyle {
    @Environment(\.isEnabled) private var isEnabled
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(Font.ds.headline)
            .foregroundStyle(Color.ds.onAccent)
            .frame(maxWidth: .infinity, minHeight: Size.button)
            .background(configuration.isPressed ? Color.ds.accentPressed : Color.ds.accent, in: Capsule())
            .scaleEffect(configuration.isPressed ? 0.97 : 1)
            .opacity(isEnabled ? 1 : 0.4)
            .animation(Motion.quick, value: configuration.isPressed)
            .sensoryFeedback(.impact(weight: .light), trigger: configuration.isPressed) { _, new in new }
    }
}

struct DSSecondaryButtonStyle: ButtonStyle {
    @Environment(\.isEnabled) private var isEnabled
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(Font.ds.headline)
            .foregroundStyle(Color.ds.textPrimary)
            .frame(maxWidth: .infinity, minHeight: Size.button)
            .background(Color.ds.surfaceRaised, in: Capsule())
            .scaleEffect(configuration.isPressed ? 0.97 : 1)
            .opacity(isEnabled ? 1 : 0.4)
            .animation(Motion.quick, value: configuration.isPressed)
    }
}

extension ButtonStyle where Self == DSPrimaryButtonStyle { static var dsPrimary: Self { .init() } }
extension ButtonStyle where Self == DSSecondaryButtonStyle { static var dsSecondary: Self { .init() } }

// MARK: - Card

struct DSCard: ViewModifier {
    @Environment(\.colorScheme) private var scheme
    func body(content: Content) -> some View {
        content
            .padding(Space.lg)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.ds.surface,
                        in: RoundedRectangle(cornerRadius: Radius.lg, style: .continuous))
            .shadow(color: .black.opacity(scheme == .light ? 0.06 : 0), radius: 12, y: 2)
    }
}

extension View {
    func dsCard() -> some View { modifier(DSCard()) }
}

// swift-tools-version: 5.10
import PackageDescription

let package = Package(
    name: "PuzzleKit",
    platforms: [.iOS(.v17), .macOS(.v14)],
    products: [.library(name: "PuzzleKit", targets: ["PuzzleKit"])],
    targets: [
        .target(name: "PuzzleKit"),
        .testTarget(name: "PuzzleKitTests", dependencies: ["PuzzleKit"]),
    ]
)
